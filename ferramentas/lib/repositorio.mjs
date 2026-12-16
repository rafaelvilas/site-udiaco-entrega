// O projeto guardado no Git, do jeito que os comandos usam. Há dois ramos no GitHub, e a pessoa não precisa saber deles:
//   rascunho    onde se trabalha e se guarda (npm run guardar)
//   main        o que foi mandado para o ar (npm run publicar); só anda para a frente, e nunca se mexe nele à mão
// E há as cópias, em ramos guardado/AAAA-MM-DD-HHMM: o trabalho que o npm run voltar e o npm run desfazer tiraram da frente.
// Nenhum comando apaga versão guardada nem reescreve a história: desfazer e voltar criam uma versão nova.
import { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CONFIGURACAO, RAIZ } from './caminhos.mjs';
import { agora } from './datas.mjs';
import { para } from './erros.mjs';
import { contem, fazGit, git, tentaGit, versao } from './git.mjs';
import { conta } from './github.mjs';

export const RASCUNHO = 'rascunho', NO_AR = 'main', COPIAS = 'guardado/';
const POR_JUNTAR = 'por-juntar';                // arquivo interno: a versão que ficou em outro ramo, até ser juntada
export const TUDO = ':/';                        // todos os arquivos do projeto, na língua do Git

/** Um arquivo da pasta interna do Git (que muda de lugar quando o Claude trabalha numa cópia separada do projeto). */
export const interno = (nome) => resolve(RAIZ, git('rev-parse', '--git-path', nome).trim());

/** O nome do repositório, conta/projeto, pelo endereço que o Git guarda. Vazio quando não há, ou quando não é do GitHub. */
export const nomeDoRepositorio = () => /github\.com[:/]+([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(git('config', '--get', 'remote.origin.url')?.trim() ?? '')?.[1] ?? '';

export function exigeGit() {
  if (tentaGit(['--version']).codigo !== 0) para('falta o Git. Instale: no Windows, winget install --id Git.Git -e; no Mac, xcode-select --install. Depois feche e abra o aplicativo do Claude, e rode de novo.');
}

/** Para se o projeto ainda não é de ninguém. Devolve o nome do repositório. */
export function exigeRepositorio() {
  exigeGit();
  const nome = nomeDoRepositorio();
  if (!CONFIGURACAO.repositorio || !nome) para('este projeto ainda não tem um repositório seu no GitHub, e sem ele não há onde guardar. Rode npm run criar-repositorio: é uma vez só.');
  return nome;
}

/** Cada versão guardada leva o nome de quem guardou. Num computador novo, o Git ainda não sabe: quem diz é a conta do GitHub. */
export function assina(pessoa) {
  if (!pessoa && git('config', 'user.email')?.trim()) return;
  const { nome, email } = pessoa ?? conta();
  fazGit(['config', '--local', 'user.name', nome]);
  fazGit(['config', '--local', 'user.email', email]);
}

/**
 * O trabalho é sempre no rascunho. Se a pasta estiver em outro ramo, passa para ele, levando o que ainda não foi guardado. Devolve a versão em
 * que estava, para juntar também o que já tinha sido guardado lá; ou null, se não há o que juntar.
 * Se as mudanças da pasta se atrapalham com as do rascunho, elas só vão pelo npm run guardar, que dá a `mensagem`: viram uma versão no ramo em
 * que estão, e quem chama junta as duas.
 */
export function vaiParaORascunho(mensagem = '') {
  const ramo = git('symbolic-ref', '--short', '-q', 'HEAD')?.trim(), anotada = interno(POR_JUNTAR);
  if (ramo === RASCUNHO) {
    // a vez anterior pode ter parado depois de mudar de ramo e antes de juntar
    const falta = existsSync(anotada) && versao(readFileSync(anotada, 'utf8'));
    return falta && !contem('HEAD', falta) ? falta : null;
  }
  const existe = versao(`refs/heads/${RASCUNHO}`) ?? versao(`refs/remotes/origin/${RASCUNHO}`);
  const muda = () => { writeFileSync(anotada, versao('HEAD')); return tentaGit(['switch', ...(existe ? [] : ['-c']), RASCUNHO]); };
  let { codigo, erro } = muda();
  // numa cópia separada (worktree), o rascunho está aberto na pasta principal: guarda-se daqui mesmo, e o envio vai para o rascunho
  if (codigo !== 0 && !/already (?:used|checked out)/.test(erro)) {
    if (!mensagem) para(`a pasta está em outro ramo (${ramo ?? 'nenhum'}), com mudanças que se atrapalham com as do rascunho. Rode npm run guardar -- "o que mudou", que junta os dois.`);
    registra(mensagem);
    ({ codigo, erro } = muda());
    if (codigo !== 0) para(`não consegui passar para o rascunho. O Git disse: ${erro.split('\n')[0]}. Está tudo guardado no ramo ${ramo ?? 'em que a pasta estava'}. Mostre esta mensagem ao Claude.`);
  }
  const antes = readFileSync(anotada, 'utf8');
  // fora de ramo, a versão não tem nome nenhum, e o Git acabaria por esquecê-la
  if (!ramo && existe && !contem(existe, antes)) criaCopia(nomeDeCopia(), antes);
  return antes;
}
/** O que estava em outro ramo já foi juntado, ou a pessoa deixou para depois. */
export const esqueceOutroRamo = () => rmSync(interno(POR_JUNTAR), { force: true });

/** Há uma junção de trabalhos parada no meio, esperando alguém escolher? */
export const arquivosEmConflito = () => [...new Set((git('ls-files', '--unmerged', '-z') ?? '').split('\0').filter(Boolean).map((l) => l.split('\t')[1]))];
export const juntando = () => existsSync(interno('MERGE_HEAD'));
export function exigeSemConflito() {
  if (juntando() || arquivosEmConflito().length) para('há uma junção de trabalhos pela metade. Rode npm run guardar, que mostra o que falta decidir, ou npm run desfazer, para deixar como estava antes.');
}

export const haMudanca = () => fazGit(['status', '--porcelain', '--untracked-files=all']) !== '';

/** Monta uma lista de arquivos à parte, sem mexer na pasta nem no que o Git tem como atual, e devolve o código do conjunto. */
export function conjunto(monta, { comecaDaPasta = false } = {}) {
  const indice = interno('conjunto-do-site');
  try {
    rmSync(indice, { force: true });
    if (comecaDaPasta && existsSync(interno('index'))) copyFileSync(interno('index'), indice);
    monta((pedido, opcoes) => fazGit(pedido, { ...opcoes, indice }));
    return fazGit(['write-tree'], { indice });
  } finally { rmSync(indice, { force: true }); }
}

/** A pasta como está agora, com o que ainda não foi guardado. */
export const fotografia = () => conjunto((faz) => faz(['add', '--all', TUDO]), { comecaDaPasta: true });

/** Guarda numa versão um conjunto de arquivos, sem mexer na pasta. `depoisDe`: as versões de que ela é continuação. */
export const versaoCom = (arquivos, depoisDe, mensagem) => fazGit(['commit-tree', arquivos, ...depoisDe.flatMap((v) => ['-p', v]), '-F', '-'], { entrada: `${mensagem}\n` });

/** Dá a uma versão um nome de cópia que ninguém usou ainda, como guardado/2026-12-31-0915. Não troca nada na pasta. */
export function nomeDeCopia(jaDados = []) {
  const base = `${COPIAS}${agora()}`;
  for (let n = 1; ; n++) {
    const nome = n === 1 ? base : `${base}-${n}`;
    if (!jaDados.includes(nome) && !versao(`refs/heads/${nome}`) && !versao(`refs/remotes/origin/${nome}`)) return nome;
  }
}
export const criaCopia = (nome, qual) => fazGit(['update-ref', `refs/heads/${nome}`, qual, '']);

/** Os nomes das cópias, da mais nova à mais velha. As que outro computador deixou no GitHub passam a existir aqui também. */
export function copias() {
  for (const longe of (git('for-each-ref', '--format=%(refname)', `refs/remotes/origin/${COPIAS}`) ?? '').split('\n').filter(Boolean)) {
    const nome = longe.replace('refs/remotes/origin/', '');
    if (!versao(`refs/heads/${nome}`)) criaCopia(nome, longe);
  }
  return (git('for-each-ref', '--sort=-refname', '--format=%(refname:short)', `refs/heads/${COPIAS}`) ?? '').split('\n').filter(Boolean);
}

/** Deixa a pasta igual à versão atual, ou a outra. Quem chama já guardou numa cópia o que havia de diferente. */
export function limpaAPasta(qual = 'HEAD') {
  fazGit(['add', '--all', TUDO]);                // o arquivo novo só sai da pasta se o Git souber dele
  fazGit(['restore', `--source=${qual}`, '--staged', '--worktree', '--', TUDO]);
}

/** Passa a uma versão nova, que já existe no Git. Primeiro a pasta: na ordem contrária, uma queda no meio faria o trabalho antigo parecer mudança nova. */
export function passaPara(qual) {
  limpaAPasta(qual);
  fazGit(['update-ref', 'HEAD', qual]);
}

/** Grava como uma versão nova tudo o que mudou na pasta, ou só numa parte dela. */
export function registra(mensagem, parte = null) {
  fazGit(['add', '--all', '--', parte ?? TUDO]);
  fazGit(['commit', '--quiet', '--allow-empty', '--file=-', ...(parte ? ['--', parte] : [])], { entrada: `${mensagem}\n` });
}

// ---------- as versões que estiveram no ar ----------
/** Da mais nova à mais velha: [{ etiqueta, quando }]. A etiqueta, como no-ar/2026-12-31-0915, é posta pelo GitHub depois de ver o site no ar. */
export const versoesNoAr = () => (git('tag', '--list', 'no-ar/*', '--sort=-refname') ?? '').split('\n').filter(Boolean).map((etiqueta) => ({ etiqueta, quando: quando(etiqueta) }));
/** no-ar/2026-12-31-0915 vira "31/12/2026, 9h15". */
export function quando(nome) {
  const [, ano, mes, dia, hora, minuto] = /(\d{4})-(\d\d)-(\d\d)-(\d\d)(\d\d)/.exec(nome) ?? [];
  return ano ? `${dia}/${mes}/${ano}, ${Number(hora)}h${minuto}` : nome;
}

