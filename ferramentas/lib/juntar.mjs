// O caminho entre este computador e o GitHub, quando há mais de um computador ou mais de uma pessoa: traz antes o que o outro guardou, junta
// com o que está aqui e só então envia. Se os dois mexeram no mesmo trecho, ninguém ganha sozinho: o programa para e mostra as duas versões.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ } from './caminhos.mjs';
import { exigeFechado } from './documentos-internos.mjs';
import { para } from './erros.mjs';
import { contem, git, tentaGit, versao } from './git.mjs';
import { ENTRAR, SEM_INTERNET, SEM_PERMISSAO } from './github.mjs';
import { mudancas, nomeDoArquivo } from './mudancas.mjs';
import { NO_AR, RASCUNHO, arquivosEmConflito, copias, esqueceOutroRamo } from './repositorio.mjs';

/** Por que o Git não conseguiu falar com o GitHub, em uma frase. */
function motivo(erro) {
  if (/workflow.? scope/i.test(erro)) return SEM_PERMISSAO;
  if (/Authentication failed|could not read Username|Permission to .* denied|error: 40[13]/i.test(erro)) return `o GitHub não aceitou a entrada deste computador, ou esta conta não pode gravar neste repositório. Confira com gh auth status. Se for preciso entrar de novo, ${ENTRAR}`;
  if (/not found|does not appear to be a git repository|does not exist/i.test(erro)) return 'o GitHub não achou o repositório. Ou ele mudou de nome ou de dono, ou a conta que entrou neste computador não tem acesso a ele. Confira com gh auth status e git remote -v';
  if (/unable to access|Could not resolve|Failed to connect|timed out|Connection|unexpected disconnect|early EOF/i.test(erro)) return SEM_INTERNET;
  return `o GitHub não aceitou. O Git disse: ${erro.split('\n').filter(Boolean).slice(-3).join(' / ')}`;
}

/** Traz do GitHub as novidades, sem mexer na pasta. Com `obrigatorio` falso, devolve false se não há internet, em vez de parar. */
export function buscaNovidades({ obrigatorio = true } = {}) {
  const { codigo, erro } = tentaGit(['fetch', '--quiet', '--prune', '--tags', 'origin']);
  if (codigo === 0) return true;
  const porque = motivo(erro);
  return porque === SEM_INTERNET && !obrigatorio ? false : para(porque);
}

const quemGuardou = (qual, arquivo) => git('log', '-1', '--format=%an, em %ad', '--date=format:%d/%m/%Y às %H:%M', qual, '--', arquivo)?.trim() ?? '';
const semMarca = (t) => t.replace(/\s+$/, '') || '(nada: o trecho foi apagado)';

/**
 * Mostra cada trecho em que as duas versões se atrapalham. `outra`: a versão que chegou (um nome do Git), ou null quando ela vem de uma cópia.
 * Devolve quantos arquivos ainda esperam uma escolha.
 */
export function explicaConflitos(outra) {
  const la = outra ? 'no GitHub' : 'na cópia';
  let faltam = 0;
  for (const arquivo of arquivosEmConflito()) {
    const lados = git('ls-files', '--unmerged', '-z', '--', arquivo).split('\0').filter(Boolean).map((l) => l.split('\t')[0].split(' ')[2]);
    const nome = nomeDoArquivo(arquivo), quem = outra ? quemGuardou(outra, arquivo) : '';
    const titulo = `\n${nome === arquivo ? arquivo : `${nome} (${arquivo})`}${quem ? `: no GitHub, a mudança é de ${quem}` : ''}`;
    let texto = '';
    try { texto = readFileSync(join(RAIZ, arquivo), 'utf8'); } catch { /* apagado na pasta: a escolha já foi feita, ou é a de baixo */ }
    const trechos = [...texto.matchAll(TRECHO)];
    if (trechos.length || /^(?:<{7}|>{7}) /m.test(texto)) {
      console.log(titulo);
      trechos.forEach(([, daqui, dela], i) => console.log(`  Trecho ${i + 1} de ${trechos.length}\n    Aqui está:\n${recua(daqui)}\n    ${la === 'no GitHub' ? 'No GitHub' : 'Na cópia'} está:\n${recua(dela)}`));
      if (arquivo === 'package.json' && trechos.length) {
        // com as marcas dentro dele, nenhum comando do projeto rodaria, nem o que desfaz a junção
        writeFileSync(join(RAIZ, arquivo), texto.replace(TRECHO, (_, daqui) => daqui.replace(/\r?\n$/, '')));
        console.log('  Está valendo o daqui, já sem as marcas, porque é deste arquivo que os comandos dependem. Para ficar com o outro, escreva nele as linhas de cima.');
      } else faltam++;
    } else if (!lados.includes('3')) console.log(`${titulo}\n  Aqui ele mudou, e ${la} foi apagado. Está valendo o daqui; para ficar sem ele, apague o arquivo.`);
    else if (!lados.includes('2')) console.log(`${titulo}\n  Aqui ele foi apagado, e ${la} mudou. Está valendo o que mudou; para ficar sem ele, apague o arquivo.`);
    else if (texto.includes('\0')) console.log(`${titulo}\n  É uma foto ou um vídeo, trocado nos dois lugares. Está valendo o daqui. Para ficar com o outro: git checkout --theirs -- "${arquivo}"`);
  }
  return faltam;
}
/** Um trecho em que o Git não soube escolher: o daqui e o de lá, entre as marcas dele. */
const TRECHO = /^<{7} .*\n([\s\S]*?)^={7}\r?\n([\s\S]*?)^>{7} .*$/gm;
const recua = (t) => semMarca(t).split('\n').slice(0, 12).map((l) => `      ${l.trimEnd().slice(0, 220)}`).join('\n');

/** Para, pedindo que a pessoa escolha. `outra`: o mesmo de explicaConflitos. */
export const paraEDecide = (outra) => para(`${outra ? 'duas pessoas (ou dois computadores) mudaram a mesma coisa' : 'a cópia e o que está aqui têm a mesma coisa escrita de dois jeitos'}, e os trechos estão logo acima. Nada se perdeu e nada foi enviado. Pergunte à pessoa qual fica, ou como juntar as duas; deixe nos arquivos só a versão escolhida, sem as linhas <<<<<<<, ======= e >>>>>>>; e rode npm run guardar${outra ? '' : ' -- "o que mudou"'}. Para deixar para depois: npm run desfazer`);

/**
 * Junta ao que está aqui o que chegou do GitHub (e `mais`, uma versão que ficou em outro ramo). Tudo daqui já tem de estar guardado. Devolve
 * as mudanças que vieram, ou null se não veio nada. Para, com a explicação, se as duas pontas mudaram o mesmo trecho.
 */
export function junta(mais = null) {
  const antes = versao('HEAD');
  for (const qual of [mais, `refs/remotes/origin/${RASCUNHO}`, `refs/remotes/origin/${NO_AR}`]) {
    if (!qual || !versao(qual) || contem('HEAD', qual)) continue;
    const { codigo, erro } = tentaGit(['merge', '--quiet', '--no-edit', '-m', 'Juntar o que foi guardado em outro computador', qual]);
    if (codigo === 0) continue;
    if (!arquivosEmConflito().length) para(`não consegui juntar o que veio do GitHub. O Git disse: ${erro.split('\n').filter(Boolean).slice(0, 3).join(' / ')}. Nenhum trabalho se perdeu. Mostre esta mensagem ao Claude.`);
    explicaConflitos(qual);
    paraEDecide(qual);
  }
  if (mais) esqueceOutroRamo();
  return antes === versao('HEAD') ? null : mudancas(antes, 'HEAD');
}

/**
 * Envia versões ao GitHub: { rascunho: 'HEAD', main: '...' }. Vão todas ou nenhuma, e nunca à força: se alguém enviou antes, o GitHub recusa.
 * Devolve 'foi', 'nada' (já estava lá), 'atrasado' (há novidade lá que não está aqui) ou 'sem-internet'.
 */
export function envia(repositorio, oque) {
  exigeFechado(repositorio);                     // a última porta antes da internet, e para tudo: documento interno pode estar em qualquer pasta
  const destinos = Object.entries(oque).filter(([ramo, qual]) => versao(`refs/remotes/origin/${ramo}`) !== versao(qual));
  if (!destinos.length) return 'nada';
  const { codigo, erro } = tentaGit(['push', '--quiet', '--atomic', 'origin', ...destinos.map(([ramo, qual]) => `${versao(qual)}:refs/heads/${ramo}`)]);
  if (codigo === 0) return 'foi';
  if (/\[rejected\]|fetch first|non-fast-forward|stale info|cannot lock ref/.test(erro)) return 'atrasado';
  const porque = motivo(erro);
  return porque === SEM_INTERNET ? 'sem-internet' : para(porque);
}

/** Leva ao GitHub as cópias que só existem neste computador, para valerem também no outro. Devolve quantas foram. */
export function enviaCopias(repositorio) {
  const soAqui = copias().filter((nome) => !versao(`refs/remotes/origin/${nome}`));
  return soAqui.length && envia(repositorio, Object.fromEntries(soAqui.map((nome) => [nome, `refs/heads/${nome}`]))) === 'foi' ? soAqui.length : 0;
}
