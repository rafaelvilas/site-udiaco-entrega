// npm run criar-repositorio: usado uma vez, na pasta recém-baixada do projeto aberto. Faz dele o projeto da pessoa: cria na conta dela um
// repositório fechado, sem ligação com o original e com a história recomeçada, e guarda ali os documentos internos da empresa.
//   -- --nome site-udiaco-2                  outro nome, se site-udiaco já estiver usado
//   -- --documentos "caminho"                o .zip dos documentos internos, ou a pasta descompactada dele, quando não estão na pasta do projeto
//   -- --mesmo-assim                         segue, mesmo numa pasta que se copia sozinha para a nuvem
// Pode ser rodado de novo quantas vezes for preciso: cada passo olha antes se já foi feito. Parou no meio, continua de onde parou.
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, parse, resolve } from 'node:path';
import { CONFIGURACAO, RAIZ } from './lib/caminhos.mjs';
import { INTERNOS, documentosQueChegaram, exigeFechado, poeDocumentos, trazAlgoNovo, trazDeVolta } from './lib/documentos-internos.mjs';
import { para, roda } from './lib/erros.mjs';
import { fazGit, git, versao } from './lib/git.mjs';
import { SEM_INTERNET, conta, criaFechado, estaVazio, hospedagemLigada, ramoPadrao, repositorioNoGitHub } from './lib/github.mjs';
import { buscaNovidades, envia } from './lib/juntar.mjs';
import { opcoes } from './lib/opcoes.mjs';
import { ondeSincroniza } from './lib/pasta-sincronizada.mjs';
import { NO_AR, RASCUNHO, TUDO, assina, conjunto, exigeGit, nomeDoRepositorio, registra, vaiParaORascunho, versaoCom } from './lib/repositorio.mjs';

const NOME = 'site-udiaco', PACOTE = join(RAIZ, 'package.json'), GUARDADO = join(RAIZ, '.git'), DOWNLOADS = join(homedir(), 'Downloads');
const ramo = (nome) => `refs/heads/${nome}`;
/** Os endereços a que a pasta está ligada, com o nome que cada um tem aqui. Quase sempre um só, o origin. */
const ligacoes = () => git('remote').split('\n').filter(Boolean);
/** O repositório escrito na última versão do rascunho, ou vazio se o projeto ainda não é de ninguém. */
const dono = () => /"repositorio": *"([^"]+)"/.exec(git('show', `${ramo(RASCUNHO)}:package.json`) ?? '')?.[1] ?? CONFIGURACAO.repositorio;

/** Cria o repositório fechado. O que já existe, fechado e vazio, é o que a vez anterior criou antes de parar no meio: serve. */
function criaNaConta(usuario, pedido = NOME) {
  if (!/^[\w.-]{1,90}$/.test(pedido)) para(`"${pedido}" não serve de nome no GitHub. Use letras sem acento, números e hífen, como ${NOME}.`);
  const nome = `${usuario}/${pedido}`, existe = repositorioNoGitHub(nome);
  if (!existe) criaFechado(nome);
  else if (!existe.fechado || !estaVazio(nome)) {
    let n = 2;
    while (repositorioNoGitHub(`${usuario}/${pedido}-${n}`)) n++;
    para(`a conta ${usuario} já tem um repositório chamado ${pedido}. Pergunte à pessoa: se é este site, criado em outro computador, não crie outro, e baixe aquele com gh repo clone ${nome}; se é outra coisa, rode npm run criar-repositorio -- --nome ${pedido}-${n}`);
  }
  return nome;
}

/**
 * Recomeça a história numa versão só, já com o nome do repositório escrito nela. Os documentos internos, se alguém já os pôs na pasta, ficam de
 * fora: só entram depois de visto que o repositório está fechado.
 */
function primeiraVersao(nome) {
  const pacote = readFileSync(PACOTE, 'utf8').replace(/\r\n/g, '\n').replace(/("repositorio": *)"[^"]*"/, `$1"${nome}"`);
  const arquivos = conjunto((faz) => {
    faz(['add', '--all', TUDO]);
    faz(['rm', '-r', '--cached', '--force', '--quiet', '--ignore-unmatch', '--', INTERNOS]);
    faz(['update-index', '--add', '--cacheinfo', `100644,${fazGit(['hash-object', '-w', '--stdin'], { entrada: pacote })},package.json`]);
  });
  fazGit(['update-ref', ramo(RASCUNHO), versaoCom(arquivos, [], 'Site da Udiaço')]);
}

/** Liga a pasta só ao repositório novo, no rascunho. Daqui em diante, o original não conta mais. */
function ligaAoNovo(nome) {
  fazGit(['symbolic-ref', 'HEAD', ramo(RASCUNHO)]);
  if (versao(ramo(NO_AR))) fazGit(['update-ref', '-d', ramo(NO_AR)]);         // o main fica só no GitHub: aqui, um main parado no tempo só confunde
  fazGit(['read-tree', 'HEAD']);
  writeFileSync(PACOTE, git('show', 'HEAD:package.json'));
  const etiquetas = git('tag', '--list').split('\n').filter(Boolean);
  if (etiquetas.length) fazGit(['tag', '--delete', ...etiquetas]);
  for (const antiga of ligacoes()) fazGit(['remote', 'remove', antiga]);
  fazGit(['remote', 'add', 'origin', `https://github.com/${nome}.git`]);      // por último: é o sinal de que esta parte terminou
}

function manda(nome, oque) {
  const ida = envia(nome, oque);
  if (ida === 'sem-internet') para(SEM_INTERNET);
  if (ida === 'atrasado') para(`o repositório ${nome} já tem trabalho que esta pasta não tem. Rode npm run guardar, que traz e junta.`);
}

/** Os documentos internos que a pessoa apontou, ou os que estão na pasta do projeto: o .zip, a pasta descompactada ou os dois. Os de outra pasta, só perguntando. */
function achaDocumentos(apontado) {
  if (apontado) return [resolve(apontado)];
  const aqui = documentosQueChegaram();
  if (aqui.length) return aqui.sort((a, b) => a.endsWith('.zip') - b.endsWith('.zip'));      // na pasta alguém pode ter mexido: vale primeiro
  const fora = [...new Set([...documentosQueChegaram(dirname(RAIZ)), ...documentosQueChegaram(DOWNLOADS)])].filter(trazAlgoNovo);
  if (fora.length) console.log(`\nFalta documento interno da empresa. Achei ${fora.join(' e ')}. Pergunte à pessoa se é o que veio com o projeto; se for: npm run criar-repositorio -- --documentos "${fora[0]}"`);
  else console.log(existsSync(join(RAIZ, INTERNOS))
    ? `\nNenhum documento interno novo na pasta do projeto nem em Downloads. Os que estão em ${INTERNOS} continuam como estavam.`
    : '\nFaltam os documentos internos da empresa, que vêm à parte, num documentos-internos.zip. Quando ele estiver na pasta do projeto, rode npm run criar-repositorio de novo: só essa parte será feita.');
  return [];
}

/** O que a pessoa pôs na pasta do projeto é dela: em vez de apagar, leva para Downloads, sem tomar o lugar de nada. Devolve onde ficou. */
function levaParaDownloads(origem) {
  const { base, name, ext } = parse(origem);
  let destino = join(DOWNLOADS, base);
  for (let n = 2; existsSync(destino); n++) destino = join(DOWNLOADS, `${name} (${n})${ext}`);
  mkdirSync(DOWNLOADS, { recursive: true });
  try { renameSync(origem, destino); } catch { cpSync(origem, destino, { recursive: true }); rmSync(origem, { recursive: true }); }      // Downloads pode estar em outro disco
  return destino;
}

function guardaDocumentos(nome, chegaram) {
  const feito = chegaram.map(poeDocumentos), postos = feito.flatMap((f) => f.postos), ficaram = [...new Set(feito.flatMap((f) => f.ficaram))].filter((n) => !postos.includes(n));
  if (postos.length) console.log(`\nDocumentos internos postos em ${INTERNOS}: ${postos.join(', ')}.`);
  if (ficaram.length) console.log(`\nFicaram como estavam, com o que já foi anotado neles: ${ficaram.join(', ')}. Se o que chegou agora é mais novo, compare os dois antes de trocar.`);
  if (git('status', '--porcelain', '--untracked-files=all', '--', INTERNOS)) registra('Documentos internos da empresa', INTERNOS);
  manda(nome, { [RASCUNHO]: 'HEAD' });
  for (const origem of chegaram) {
    const oque = origem.endsWith('.zip') ? 'o .zip' : 'a pasta descompactada';
    console.log(`Guardados no repositório fechado. ${dirname(origem) === resolve(RAIZ) ? `Levei ${oque} para ${levaParaDownloads(origem)}.` : `Ainda existe ${oque}, em ${origem}.`} A pessoa pode apagar.`);
  }
}

await roda(() => {
  const pedido = opcoes({ nome: { type: 'string' }, documentos: { type: 'string' }, 'mesmo-assim': { type: 'boolean' } }, 'Use npm run criar-repositorio. Para outro nome: npm run criar-repositorio -- --nome site-udiaco-2');
  if (Number(process.versions.node.split('.')[0]) < 20) para(`o Node deste computador é o ${process.versions.node}, e o projeto precisa do 20 ou mais novo. Instale a versão LTS de https://nodejs.org, feche e abra o aplicativo do Claude, e rode de novo.`);
  exigeGit();
  const nuvem = ondeSincroniza(RAIZ);
  if (nuvem && !pedido['mesmo-assim']) para(`esta pasta está dentro do ${nuvem}, que mexe nos arquivos enquanto o Git trabalha e pode estragar o projeto. Mova a pasta para fora dele (no Windows, C:\\Site-Udiaco; no Mac, Site-Udiaco dentro da pasta da pessoa), abra-a de lá no aplicativo do Claude e rode de novo. Se não houver outro lugar: npm run criar-repositorio -- --mesmo-assim`);
  if (pedido.documentos && !existsSync(pedido.documentos)) para(`não achei o arquivo ${pedido.documentos}. Confira o caminho, e ponha-o entre aspas.`);
  const pessoa = conta();

  let nome = existsSync(GUARDADO) ? dono() : '';
  if (!nome) {
    if (!existsSync(GUARDADO)) fazGit(['init', '--quiet', '--initial-branch', RASCUNHO]);        // o projeto veio num .zip, sem a história
    else if (versao('HEAD') && !ligacoes().length) para('esta pasta tem uma história própria e não está ligada a nenhum endereço: parece ser o projeto original, e não uma cópia baixada. Não mexi em nada. Baixe o projeto do endereço aberto e rode este comando na pasta baixada.');
    nome = criaNaConta(pessoa.usuario, pedido.nome);
    assina(pessoa);
    fazGit(['config', '--local', 'core.longpaths', 'true']);     // vale também para o Git que o Claude chama sem estes programas
    primeiraVersao(nome);
  } else if (pedido.nome && nome.split('/')[1] !== pedido.nome) para(`o projeto já tem repositório: ${nome}. Para continuar de onde parou, rode npm run criar-repositorio, sem o nome.`);
  if (nomeDoRepositorio() !== nome) ligaAoNovo(nome);

  // antes de qualquer envio, e a cada vez: está mesmo fechado, e o que há dentro é este projeto?
  const noGitHub = exigeFechado(nome);
  vaiParaORascunho();
  buscaNovidades();
  const la = versao(`refs/remotes/origin/${NO_AR}`);
  if (la && !git('merge-base', la, 'HEAD')) para(`o repositório ${nome} tem outra coisa dentro, que não é este projeto. Não mexi nele. Mostre esta mensagem ao Claude.`);
  if (!la) manda(nome, { [NO_AR]: 'HEAD', [RASCUNHO]: 'HEAD' });
  // quem baixar o projeto em outro computador já cai no rascunho, que é onde se trabalha
  if (noGitHub.padrao !== RASCUNHO) ramoPadrao(nome, RASCUNHO);
  console.log(`O projeto está na conta ${nome.split('/')[0]}, num repositório fechado: ${noGitHub.endereco}\nEle não tem mais ligação com o original.${la ? '' : ' Antes de seguir, abra uma conversa nova nesta pasta: o Claude desconfia de endereço trocado no meio da conversa.'}`);

  const voltaram = trazDeVolta();
  if (voltaram.length) console.log(`\nTinham sumido de ${INTERNOS} e voltaram do Git, com as anotações: ${voltaram.join(', ')}. Se alguém apagou de propósito, apague de novo.`);
  const chegaram = achaDocumentos(pedido.documentos);
  if (chegaram.length || existsSync(join(RAIZ, INTERNOS))) guardaDocumentos(nome, chegaram);
  if (!hospedagemLigada(nome)) console.log('\nO site ainda não está na internet: quem conduz essa parte é a habilidade /hospedagem. Para ver neste computador: npm run ver');
});
