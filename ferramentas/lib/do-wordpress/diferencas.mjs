// O que mudou entre o texto que está aqui e o do WordPress, parágrafo por parágrafo.
import { separa } from '../cabecalho.mjs';

const CAMPOS = ['titulo', 'titulo-google', 'data', 'resumo', 'descricao'];
const LARGURA = 220;

/** As linhas que estão só de um lado, na ordem: [{ aqui }] ou [{ la }]. Pela maior sequência comum, para um parágrafo novo não deslocar o resto. */
function soDeUmLado(aqui, la) {
  const n = aqui.length, m = la.length, t = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = aqui[i] === la[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const saida = [];
  for (let i = 0, j = 0; i < n || j < m;) {
    if (i < n && j < m && aqui[i] === la[j]) { i++; j++; } else if (j >= m || (i < n && t[i + 1][j] >= t[i][j + 1])) saida.push({ aqui: aqui[i++] }); else saida.push({ la: la[j++] });
  }
  return saida;
}

/** Num parágrafo comprido, mostra o pedaço em volta do que mudou. */
function trecho(linha, outra) {
  if (linha.length <= LARGURA) return linha;
  let i = 0;
  while (outra && linha[i] === outra[i]) i++;
  const comeco = Math.max(0, Math.min(i - 60, linha.length - LARGURA));
  return `${comeco ? '... ' : ''}${linha.slice(comeco, comeco + LARGURA)}${comeco + LARGURA < linha.length ? ' ...' : ''}`;
}

/** Lista de frases prontas para a tela, vazia se os dois dizem a mesma coisa. `aqui` e `la` são arquivos .md inteiros. */
export function diferencas(aqui, la) {
  const a = separa(aqui, 'o texto daqui'), b = separa(la, 'o texto do WordPress');
  const linhas = (t) => t.corpo.split('\n').map((l) => l.trim()).filter(Boolean);
  const pares = [
    ...CAMPOS.filter((c) => (a.dados[c] ?? '') !== (b.dados[c] ?? '')).flatMap((c) => [{ aqui: `${c}: ${a.dados[c] ?? '(vazio)'}` }, { la: `${c}: ${b.dados[c] ?? '(vazio)'}` }]),
    ...soDeUmLado(linhas(a), linhas(b))
  ];
  return pares.map((p, i) => ('aqui' in p ? `aqui:      ${trecho(p.aqui, pares[i + 1]?.la)}` : `WordPress: ${trecho(p.la, pares[i - 1]?.aqui)}`));
}
