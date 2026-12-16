// Os documentos internos da empresa (contas, servidores, pendências) vêm à parte, num documentos-internos.zip, e ficam em guias/internos/. Só
// podem entrar num repositório que tem dono e está fechado: o que vai uma vez para um repositório aberto já pode ter sido copiado por alguém.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { RAIZ } from './caminhos.mjs';
import { para } from './erros.mjs';
import { fazGit, git } from './git.mjs';
import { repositorioNoGitHub } from './github.mjs';
import { abreZip } from './zip.mjs';

export const INTERNOS = 'guias/internos';

/** O que chegou e ainda não foi posto em guias/internos: o .zip dos documentos, ou a pasta em que alguém o descompactou. O Git não leva nenhum dos dois. */
export function documentosQueChegaram(pasta = RAIZ) {
  try { return readdirSync(pasta, { withFileTypes: true }).filter((f) => /^documentos-internos/i.test(f.name) && (f.isDirectory() || /\.zip$/i.test(f.name))).map((f) => join(pasta, f.name)); } catch { return []; }
}

/** Os documentos internos que estão na pasta ou já foram guardados no Git. */
export function documentosInternos() {
  const pasta = join(RAIZ, INTERNOS);
  const naPasta = existsSync(pasta) ? readdirSync(pasta, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${INTERNOS}/${f.name}`) : [];
  return [...new Set([...naPasta, ...(git('ls-files', '--', INTERNOS) ?? '').split('\n').filter(Boolean)])];
}

export const ABERTO = (nome) => `o repositório ${nome} está ABERTO na internet, e ele só pode ficar fechado: é onde moram o trabalho e os documentos internos da empresa. Feche já: em https://github.com/${nome}/settings, no fim da página, Change visibility, Make private. Só a pessoa pode fazer isso`;

/** Para se o repositório não estiver fechado. Devolve o que o GitHub disse dele. */
export function exigeFechado(nome) {
  const r = repositorioNoGitHub(nome);
  if (!r) para(`o GitHub não achou o repositório ${nome}, e sem ver que ele está fechado nada é enviado. Confira com gh auth status se a conta é a certa.`);
  if (!r.fechado) para(`${ABERTO(nome)}. Depois, rode de novo. Nada foi enviado agora.`);
  return r;
}

/** Os arquivos de uma pasta descompactada, do jeito que o abreZip devolve os de um .zip. */
const abrePasta = (pasta) => readdirSync(pasta, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath ?? f.path, f.name))
  .map((arquivo) => ({ nome: arquivo.slice(pasta.length + 1).replaceAll('\\', '/'), conteudo: readFileSync(arquivo) }));

/** Os documentos de um .zip, ou da pasta descompactada dele, já conferidos: [{ nome, conteudo }]. */
function leDocumentos(zip) {
  if (!existsSync(zip)) para(`não achei o arquivo ${zip}.`);
  const servem = (statSync(zip).isDirectory() ? abrePasta(zip) : abreZip(readFileSync(zip))).filter(({ nome }) => !/(?:^|\/)(?:__MACOSX\/|\.|thumbs\.db$|desktop\.ini$)/i.test(nome));
  const estranho = servem.find(({ nome }) => !/\.(?:md|txt|json|csv|pdf|png|jpe?g|webp)$/i.test(nome));
  if (estranho) para(`${basename(zip)} tem "${estranho.nome}", que não é documento. Confira se é o arquivo certo: ele só traz textos, planilhas .csv, PDF e imagens.`);
  if (!servem.length) para(`${basename(zip)} está vazio. Peça o arquivo de novo a quem mandou.`);
  // só o nome do arquivo vale, e nunca a pasta que vem escrita no .zip: ela poderia apontar para fora do projeto
  const nomes = servem.map(({ nome }) => basename(nome)), repetido = nomes.find((n, i) => nomes.indexOf(n) !== i);
  if (repetido) para(`${basename(zip)} tem dois documentos chamados ${repetido}. Mude o nome de um e faça o zip de novo.`);
  return servem.map(({ conteudo }, i) => ({ nome: nomes[i], conteudo }));
}

const falta = ({ nome }) => !existsSync(join(RAIZ, INTERNOS, nome));
/** Há ali algum documento que ainda não está em guias/internos? */
export function trazAlgoNovo(zip) {
  try { return leDocumentos(zip).some(falta); } catch { return !existsSync(join(RAIZ, INTERNOS)); }
}

/** Põe em guias/internos/ só os documentos que faltam. O que já está lá pode ter anotações da empresa, e fica como está. */
export function poeDocumentos(zip) {
  const vieram = leDocumentos(zip), novos = vieram.filter(falta), nomes = (lista) => lista.map(({ nome }) => nome);
  mkdirSync(join(RAIZ, INTERNOS), { recursive: true });
  for (const { nome, conteudo } of novos) writeFileSync(join(RAIZ, INTERNOS, nome), conteudo);
  return { postos: nomes(novos), ficaram: nomes(vieram.filter((d) => !novos.includes(d))) };
}

/** Traz do Git a última versão de cada documento que já esteve em guias/internos/ e sumiu da pasta, com o que foi anotado nele. Devolve os nomes. */
export function trazDeVolta() {
  const jaHouve = [...new Set((git('log', '--format=', '--name-only', 'HEAD', '--', INTERNOS) ?? '').split('\n').filter(Boolean))];
  const sumiram = jaHouve.filter((f) => !existsSync(join(RAIZ, f)));
  for (const f of sumiram) fazGit(['restore', `--source=${fazGit(['log', '-1', '--diff-filter=AM', '--format=%H', 'HEAD', '--', f])}`, '--staged', '--worktree', '--', f]);
  return sumiram.map((f) => basename(f));
}
