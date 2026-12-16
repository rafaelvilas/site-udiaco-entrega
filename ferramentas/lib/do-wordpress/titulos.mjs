// Os títulos de dentro do texto. No WordPress eles foram escolhidos pelo tamanho da letra: tem texto que começa no h4, parágrafo inteiro
// vestido de título e título que é só um parágrafo em negrito. Aqui cada um vira o que é.
import { arruma, letras, palavras } from './blocos.mjs';

const MAIS_QUE_ISSO_E_PARAGRAFO = 18;
const TITULO_EM_NEGRITO = 14;
const CONTATO = /\b(?:tel|www|https?|whatsapp)\b|\(\d{2}\)\s?\d{4}|@/i;
const temLetra = (p) => p.v !== undefined && /[\p{L}\p{N}]/u.test(p.v);
const semNegrito = (linha) => arruma(linha.map(({ forte, ...p }) => p));
const igual = (a, b) => a.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '') === b.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** Um parágrafo curto, todo em negrito, sem ponto no fim, sem link e sem contato, com mais texto depois dele. */
function tituloDisfarcado(b, depois) {
  if (b.t !== 'p' || !depois || depois.t === 'titulo' || b.linha.some((p) => p.quebra || p.link)) return false;
  const comLetra = b.linha.filter(temLetra), texto = letras(b.linha), n = palavras(b.linha);
  return comLetra.length > 0 && comLetra.every((p) => p.forte) && n <= TITULO_EM_NEGRITO && !/[.;,]$/.test(texto)
    && !/^[–—•·*-]/.test(texto) && !(/!$/.test(texto) && n > 6) && !CONTATO.test(texto);
}

/** `titulo` é o do texto: repetido na primeira linha, ele sai, porque a página já o mostra no alto. */
export function arrumaTitulos(blocos, titulo) {
  const ehTitulo = (b, depois) => {
    if (b.fixo) return b.t === 'titulo';
    if (b.t !== 'titulo') return tituloDisfarcado(b, depois);
    const n = palavras(b.linha);
    if (n > MAIS_QUE_ISSO_E_PARAGRAFO + (/\?$/.test(letras(b.linha)) ? 4 : 0)) return false;
    return Boolean(depois);            // no fim do texto, sem nada embaixo, é uma frase de despedida
  };
  // primeiro o que é cada um; depois o nível, contado pelos títulos que estão abertos acima dele
  const marcados = blocos.map((b, i) => {
    if (b.t !== 'titulo' && b.t !== 'p') return b;
    if (ehTitulo(b, blocos[i + 1])) return { t: 'titulo', nivel: b.nivel ?? 7, linha: semNegrito(b.linha) };
    return { t: 'p', linha: b.linha };
  });
  if (marcados[0]?.t === 'titulo' && igual(letras(marcados[0].linha), titulo)) marcados.shift();
  const abertos = [];
  for (const b of marcados) {
    if (b.t !== 'titulo') continue;
    while (abertos.length && abertos.at(-1) >= b.nivel) abertos.pop();
    abertos.push(b.nivel);
    b.nivel = Math.min(abertos.length + 1, 4);
  }
  return marcados;
}

const BOLINHA = /^\s*[•·*–—-]\s*/, NUMERO = /^\s*(\d{1,2})\s?[.)ºª-]\s*/;
/** Tira a bolinha ou o número escrito à mão do começo da linha. */
function semMarca(linha, marca) {
  const resto = linha.map((p) => ({ ...p }));
  let falta = marca.exec(letras(linha))[0].length;
  for (const p of resto) { if (!falta || p.quebra) break; const n = Math.min(falta, p.v.length); p.v = p.v.slice(n); falta -= n; }
  return arruma(resto);
}

/** As linhas de um parágrafo, separadas nas quebras. */
const emLinhas = (linha) => linha.reduce((l, p) => { if (p.quebra) l.push([]); else l.at(-1).push(p); return l; }, [[]]).map(arruma);

/** "- Vigas e colunas:" sozinho numa lista, com a explicação num parágrafo embaixo: os dois são o mesmo item. */
function rotulosSoltos(blocos) {
  const saida = [];
  for (let i = 0; i < blocos.length; i++) {
    const b = blocos[i], depois = blocos[i + 1], rotulo = b.t === 'lista' && b.itens.length === 1 && b.itens[0].length === 1 && b.itens[0][0].linha;
    if (!rotulo || !/:$/.test(letras(rotulo)) || palavras(rotulo) > 8 || depois?.t !== 'p') { saida.push(b); continue; }
    const item = [{ t: 'p', linha: arruma([...rotulo.map((p) => ({ ...p, forte: true })), { v: ' ' }, ...depois.linha]) }], antes = saida.at(-1);
    if (antes?.rotulos) antes.itens.push(item); else saida.push({ ...b, itens: [item], rotulos: true });
    i++;
  }
  return saida;
}

/** Dois ou mais parágrafos seguidos (ou linhas do mesmo parágrafo) que começam com bolinha, traço ou 1, 2, 3 escritos à mão são uma lista. */
export function listasAMao(vindos) {
  const blocos = rotulosSoltos(vindos).flatMap((b) => {
    const partes = b.t === 'p' ? emLinhas(b.linha) : [];
    return partes.length > 1 && partes.every((l) => BOLINHA.test(letras(l))) ? partes.map((linha) => ({ t: 'p', linha })) : [b];
  });
  const saida = [];
  for (let i = 0; i < blocos.length;) {
    const inicio = (n) => (blocos[n]?.t === 'p' ? letras(blocos[n].linha) : '');
    let fim = i;
    while (BOLINHA.test(inicio(fim)) && palavras(blocos[fim].linha)) fim++;
    const ordem = fim === i && NUMERO.exec(inicio(i))?.[1] === '1';
    if (ordem) while (Number(NUMERO.exec(inicio(fim))?.[1]) === fim - i + 1) fim++;
    if (fim - i < 2) { saida.push(blocos[i++]); continue; }
    saida.push({ t: 'lista', ordem, comeco: 1, itens: blocos.slice(i, fim).map((b) => [{ t: 'p', linha: semMarca(b.linha, ordem ? NUMERO : BOLINHA) }]) });
    i = fim;
  }
  return saida;
}
