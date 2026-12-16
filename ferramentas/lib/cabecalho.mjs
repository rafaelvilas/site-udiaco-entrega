// O cabeçalho de dados no alto de cada página, molde e texto do blog:
//   ---
//   titulo: Como funciona o corte e dobra · Udiaço
//   descricao: Você manda o projeto...
//   ---
//   (daqui para baixo, o miolo)
// Uma linha por dado, "nome: valor". O valor vai até o fim da linha e não precisa de aspas. Linha começada por # é anotação.
import { para } from './erros.mjs';

export function separa(texto, onde) {
  const bloco = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(texto);
  if (!bloco) para(`${onde}: falta o cabeçalho no alto do arquivo, entre duas linhas com ---.`);
  const dados = {};
  bloco[1].split('\n').forEach((linha, i) => {
    if (!linha.trim() || linha.trimStart().startsWith('#')) return;
    const par = /^\s*([a-z0-9-]+)\s*:\s*(.*)$/.exec(linha);
    if (!par) para(`${onde}, linha ${i + 2}: não entendi "${linha.trim().slice(0, 60)}". Cada linha do cabeçalho é "nome: valor", com o nome em minúsculas e sem acento.`);
    if (par[1] in dados) para(`${onde}, linha ${i + 2}: "${par[1]}" aparece duas vezes no cabeçalho.`);
    dados[par[1]] = par[2].trim().replace(/^(["'])((?:(?!\1).)*)\1$/, '$2');
  });
  return { dados, corpo: texto.slice(bloco[0].length), linhas: bloco[0].split('\n').length - 1 };
}

/** "a, b, c" vira ['a', 'b', 'c']; vazio vira lista vazia. */
export const lista = (valor) => (valor || '').split(',').map((v) => v.trim()).filter(Boolean);
/** sim ou não; em branco vale o padrão. */
export function simOuNao(valor, padrao, onde) {
  if (valor === undefined || valor === '') return padrao;
  if (/^(sim|s)$/i.test(valor)) return true;
  if (/^(n[aã]o|n)$/i.test(valor)) return false;
  return para(`${onde}: escreva sim ou não (está "${valor}").`);
}
