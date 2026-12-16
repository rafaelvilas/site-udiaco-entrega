// Fala com o GitHub pelo programa dele, o gh, que guarda a entrada da pessoa. Nenhuma senha nem chave passa por aqui.
import { spawnSync } from 'node:child_process';
import { para } from './erros.mjs';

/** Como o Claude leva a pessoa a entrar. Chamado por ele, o gh não abre o navegador: escreve o código e fica parado até alguém entrar. */
const entrando = (comando) => `Claude: rode ${comando} em segundo plano, porque ele só termina quando a pessoa entra; leia na saída o código de 8 letras e números, abra https://github.com/login/device para ela e mostre o código. Quem entra com a conta é ela, e a senha não passa por você. Depois, rode de novo`;
export const ENTRAR = entrando('gh auth login --hostname github.com --git-protocol https --web --scopes workflow');
export const SEM_PERMISSAO = `a entrada no GitHub está sem a permissão "workflow", que o projeto precisa. ${entrando('gh auth refresh --hostname github.com --scopes workflow')}`;
export const SEM_INTERNET = 'não consegui falar com o GitHub: parece falta de internet. Nenhum trabalho se perdeu. Quando a internet voltar, rode de novo.';
const SEM_GH = 'falta o programa do GitHub, o gh. Instale: no Windows, winget install --id GitHub.cli -e; no Mac, brew install gh, ou https://cli.github.com. Depois feche e abra o aplicativo do Claude, e rode de novo.';
const SEM_ENTRADA = `falta entrar no GitHub neste computador, ou a entrada venceu. ${ENTRAR}.`;

/** { codigo, saida, erro }, com `http` quando foi o GitHub que respondeu que não. Sem gh, sem entrada ou sem internet, o programa para aqui. */
export function gh(...pedido) {
  const r = spawnSync('gh', pedido, { encoding: 'utf8', input: '', maxBuffer: 64 * 1024 * 1024, env: { ...process.env, GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1', NO_COLOR: '1' } });
  if (r.status === null) para(SEM_GH);
  const erro = r.stderr.trim(), http = Number(/\bHTTP (\d{3})\b/.exec(erro)?.[1]) || null;
  if (r.status === 4 || http === 401) para(SEM_ENTRADA);
  if (r.status && !http && /connect|internet|dial tcp|lookup|timeout|TLS|network|\bEOF\b/i.test(erro)) para(SEM_INTERNET);
  return { codigo: r.status, saida: r.stdout, erro, http };
}

const recusou = (oque, { erro }) => para(`o GitHub não ${oque}. Ele disse: ${erro.split('\n')[0] || 'nada'}. Mostre esta mensagem ao Claude.`);

/** Lê um endereço da porta de programas do GitHub. Devolve null se ele não existe, ou se a conta não pode ver. */
function le(caminho) {
  const r = gh('api', caminho);
  if (r.http === 404) return null;
  if (r.codigo) recusou(`respondeu sobre ${caminho.split('?')[0]}`, r);
  return JSON.parse(r.saida);
}

/** Quem entrou no GitHub neste computador: { usuario, nome, email }. O e-mail é o de não-resposta que o próprio GitHub dá a cada conta. */
export function conta() {
  const r = gh('api', 'user', '--include');
  if (r.codigo) recusou('disse de quem é a conta', r);
  const [cabecalhos, ...corpo] = r.saida.split(/\r?\n\r?\n/), permissoes = /^x-oauth-scopes: *(.*?)\r?$/im.exec(cabecalhos)?.[1];
  // sem esta permissão, o GitHub recusa o envio inteiro, porque o projeto leva as receitas de .github/workflows
  if (permissoes && !permissoes.split(/, */).includes('workflow')) para(`${SEM_PERMISSAO}.`);
  const { login, id, name } = JSON.parse(corpo.join('\n\n'));
  return { usuario: login, nome: name?.trim() || login, email: `${id}+${login}@users.noreply.github.com` };
}

/** Um repositório: { nome, fechado, padrao, endereco }, ou null. `nome` é conta/projeto. */
export function repositorioNoGitHub(nome) {
  const r = le(`repos/${nome}`);
  return r && { nome: r.full_name, fechado: r.private === true, padrao: r.default_branch, endereco: r.html_url };
}

/** O repositório existe, e ninguém pôs nada nele ainda? */
export const estaVazio = (nome) => le(`repos/${nome}/branches?per_page=1`)?.length === 0;

export function criaFechado(nome) {
  const r = gh('repo', 'create', nome, '--private', '--description', 'O site da Udiaço');
  if (r.codigo) recusou(`criou o repositório ${nome}`, r);
}

/** O ramo que se abre quando alguém baixa o projeto. Devolve false se o GitHub não aceitou: não é motivo para parar. */
export const ramoPadrao = (nome, ramo) => gh('api', '-X', 'PATCH', `repos/${nome}`, '-f', `default_branch=${ramo}`).codigo === 0;

/** A hospedagem ligada neste repositório: 'cloudflare', 'vercel', 'sftp' ou '' (nenhuma). Quem liga é a variável HOSPEDAGEM (.github/workflows/publicar.yml). */
export const hospedagemLigada = (nome) => le(`repos/${nome}/actions/variables/HOSPEDAGEM`)?.value.trim().toLowerCase() ?? '';
/** Esta hospedagem dá um endereço de prova ao rascunho? No servidor comum, não há onde pôr. */
export const daProva = (hospedagem) => ['cloudflare', 'vercel'].includes(hospedagem);

// ---------- as publicações, que são as execuções da receita publicar.yml ----------
const RECEITA = 'actions/workflows/publicar.yml';
const execucao = (e) => ({ id: e.id, versao: e.head_sha, andando: e.status !== 'completed', certa: e.conclusion === 'success', fim: e.conclusion, endereco: e.html_url });

/** As publicações de uma versão num ramo, da mais nova à mais velha. */
export const publicacoes = (nome, ramo, versao) => (le(`repos/${nome}/${RECEITA}/runs?branch=${ramo}&head_sha=${versao}&per_page=20`)?.workflow_runs ?? []).map(execucao);
/** A versão da última publicação do site que deu certo, ou null. */
export const ultimaCerta = (nome) => le(`repos/${nome}/${RECEITA}/runs?branch=main&status=success&per_page=1`)?.workflow_runs[0]?.head_sha ?? null;

/** Pede ao GitHub para publicar de novo um ramo que já está lá. */
export function publicaDeNovo(nome, ramo) {
  const r = gh('api', '-X', 'POST', `repos/${nome}/${RECEITA}/dispatches`, '-f', `ref=${ramo}`);
  if (r.codigo) recusou('aceitou publicar de novo', r);
}

/** Em que passo da receita uma publicação parou. */
export const passoQueFalhou = (nome, id) => le(`repos/${nome}/actions/runs/${id}/jobs`)?.jobs.flatMap((j) => j.steps ?? []).find((p) => p.conclusion === 'failure')?.name ?? '';

/** O endereço em que uma versão foi publicada. A receita o anota junto da versão, com o nome do ramo. */
export const enderecoDe = (nome, versao, ramo) => le(`repos/${nome}/commits/${versao}/statuses`)?.find((s) => s.context === `endereco/${ramo}`)?.target_url ?? '';
