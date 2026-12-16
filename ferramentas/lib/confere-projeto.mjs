// O que é do projeto e não aparece no site, mas faz estrago se estiver errado: documento interno em repositório aberto, pasta que se copia
// sozinha para a nuvem e as travas do Claude.
import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { CONFIGURACAO, RAIZ } from './caminhos.mjs';
import { ABERTO, INTERNOS, documentosInternos, documentosQueChegaram } from './documentos-internos.mjs';
import { repositorioNoGitHub } from './github.mjs';
import { erroNoJson } from './json.mjs';
import { leArquivo } from './leitura.mjs';
import { ondeSincroniza } from './pasta-sincronizada.mjs';
import { nomeDoRepositorio } from './repositorio.mjs';

/**
 * No GitHub, quem diz se o repositório está fechado é o recado que acompanha o envio; neste computador, é o gh. Sem internet não dá para saber,
 * e vira aviso: antes de enviar qualquer coisa, o npm run guardar pergunta de novo.
 */
function confereDocumentosInternos({ erro, aviso }) {
  if (CONFIGURACAO.repositorio && documentosQueChegaram().length) aviso(`há documentos internos da empresa soltos na pasta do projeto, e o Git não os guarda ali: ${documentosQueChegaram().map((d) => basename(d)).join(', ')}. Rode npm run criar-repositorio, que os põe em ${INTERNOS}.`);
  if (!documentosInternos().length) return;
  if (!CONFIGURACAO.repositorio) { erro(`há documentos internos da empresa em ${INTERNOS}, e o projeto ainda não tem um repositório fechado onde guardá-los. Rode npm run criar-repositorio, que cria o repositório e só depois os guarda.`); return; }
  const { GITHUB_EVENT_PATH: recado, GITHUB_REPOSITORY } = process.env, nome = GITHUB_REPOSITORY || nomeDoRepositorio() || CONFIGURACAO.repositorio;
  let fechado;
  try { fechado = recado ? JSON.parse(readFileSync(recado, 'utf8')).repository.private : repositorioNoGitHub(nome)?.fechado; } catch { /* sem o gh, sem entrada ou sem internet: fica sem saber */ }
  if (fechado === false) erro(`${ABERTO(nome)}.`);
  else if (!fechado) aviso('não consegui ver se o repositório continua fechado, e o projeto tem documentos internos. Com internet, o npm run guardar confere antes de enviar.');
}

// sem estas perguntas, o modo automático do Claude pode publicar sem ninguém dizer sim
const PERGUNTAS = [...['npm* publicar *--sim*', 'npm* voltar *--sim*', 'git push *'].flatMap((r) => [`Bash(${r})`, `PowerShell(${r})`]), 'Edit(/.claude/settings.json)'];

/** Com um erro de escrita, o Claude ignora o arquivo inteiro sem avisar, e as travas somem. Devolve o que há nele, ou null. */
function leConfiguracao(arquivo, { erro, aviso }) {
  if (!existsSync(join(RAIZ, arquivo))) { aviso(`falta ${arquivo}. Traga de volta com npm run desfazer, ou peça ao Claude para refazer.`); return null; }
  const texto = leArquivo(join(RAIZ, arquivo)), falha = erroNoJson(texto);
  if (falha) { erro(`${arquivo}, linha ${falha.linha}: ${falha.motivo}${falha.trecho ? ` Está assim: ${falha.trecho}` : ''}`); return null; }
  return JSON.parse(texto);
}

export function confereProjeto(anota) {
  confereDocumentosInternos(anota);
  // quem baixa o projeto num segundo computador não passa pelo npm run criar-repositorio, que é onde isto barra
  const nuvem = ondeSincroniza(RAIZ);
  if (nuvem) anota.aviso(`esta pasta está dentro do ${nuvem}, que mexe nos arquivos enquanto o Git trabalha e pode estragar o projeto. Guarde o trabalho, feche o aplicativo do Claude e mova a pasta para fora dele (no Windows, C:\\Site-Udiaco; no Mac, Site-Udiaco dentro da pasta da pessoa).`);
  const travas = leConfiguracao('.claude/settings.json', anota), servidor = leConfiguracao('.claude/launch.json', anota);
  const faltam = travas && PERGUNTAS.filter((r) => !travas.permissions?.ask?.includes(r));
  if (faltam?.length) anota.aviso(`.claude/settings.json: faltam em "ask" as regras que fazem o Claude perguntar antes de publicar ou de mudar as travas: ${faltam.join(', ')}.`);
  for (const { program } of servidor?.configurations ?? []) if (program && !existsSync(join(RAIZ, program))) anota.erro(`.claude/launch.json aponta para ${program}, que não existe. É por ele que o aplicativo do Claude mostra o site.`);
}
