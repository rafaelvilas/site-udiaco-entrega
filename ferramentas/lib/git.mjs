// Fala com o Git. git() só pergunta. tentaGit() e fazGit() também mudam: são dos programas que guardam, publicam, voltam e desfazem.
import { spawnSync } from 'node:child_process';
import { RAIZ } from './caminhos.mjs';
import { para } from './erros.mjs';

/**
 * O que vale em todo pedido: nome de arquivo com acento vem como ele é; caminho comprido serve (o blog tem nomes longos, e o Git do Windows para
 * nos 260 sinais); nada pede assinatura; e quem diz ao GitHub quem está entrando é o gh, em que a pessoa já entrou. Sem isto, o Git do Windows
 * abriria outra janela de entrada, e o programa ficaria parado atrás dela.
 */
const SEMPRE = ['core.quotepath=off', 'core.longpaths=true', 'commit.gpgsign=false', 'credential.https://github.com.helper=', 'credential.https://github.com.helper=!gh auth git-credential']
  .flatMap((c) => ['-c', c]);
/** As frases do Git em inglês, para reconhecer o motivo de uma falha, e nenhuma pergunta na tela. */
const AMBIENTE = { LC_ALL: 'C', GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', GIT_EDITOR: 'true' };

/** { codigo, saida, erro }. `codigo` null: não há Git neste computador. `indice`: usa outra lista de arquivos, sem mexer na do projeto. */
export function tentaGit(pedido, { entrada, indice } = {}) {
  const r = spawnSync('git', [...SEMPRE, ...pedido], {
    cwd: RAIZ, encoding: 'utf8', input: entrada ?? '', maxBuffer: 256 * 1024 * 1024, env: { ...process.env, ...AMBIENTE, ...(indice && { GIT_INDEX_FILE: indice }) }
  });
  return { codigo: r.status, saida: r.stdout ?? '', erro: (r.stderr ?? '').trim() };
}

/** A resposta do Git, ou null quando não há Git, a pasta não está nele ou o pedido não existe (antes da primeira versão guardada). */
export function git(...pedido) {
  const { codigo, saida } = tentaGit(pedido);
  return codigo === 0 ? saida : null;
}

/** O que tem de dar certo. Devolve a resposta, sem a quebra de linha do fim; se falhar, o programa para e mostra o que o Git disse. */
export function fazGit(pedido, opcoes) {
  const { codigo, saida, erro } = tentaGit(pedido, opcoes);
  if (codigo !== 0) para(`o Git não conseguiu fazer "git ${pedido.slice(0, 2).join(' ')}". Ele disse: ${erro.split('\n').filter(Boolean).slice(0, 3).join(' / ') || 'nada'}. Nenhum trabalho se perdeu. Mostre esta mensagem ao Claude.`);
  return saida.trimEnd();
}

/** O código da versão a que um nome leva (HEAD, origin/main, uma etiqueta), ou null se não existe. */
export const versao = (nome) => git('rev-parse', '--verify', '--quiet', `${nome}^{commit}`)?.trim() || null;
/** A versão `nova` já tem dentro dela tudo o que `velha` tinha? */
export const contem = (nova, velha) => tentaGit(['merge-base', '--is-ancestor', velha, nova]).codigo === 0;
/** Os mesmos arquivos, com o mesmo conteúdo? Vale para versão e para fotografia da pasta. */
export const iguais = (a, b) => tentaGit(['diff', '--quiet', a, b]).codigo === 0;
