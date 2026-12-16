// O resumo do texto: aparece na lista do blog e, sem uma descrição própria, no Google. O WordPress corta o dele no meio da frase, com [...];
// aqui ele vira só frases inteiras, sempre do próprio texto.
import { letras, palavras } from './blocos.mjs';

const CORTADO = /\s*\[(?:…|\.\.\.)\]\s*$/;
const CURTO = 60, BASTA = 110, LIMITE = 320;

/** Separa as frases. O ponto de abreviação, de número e de sigla não termina frase. */
export function frases(texto) {
  return texto.split(/(?<=[^\s.][^\s]{2}[.!?…]["”’)]?|\d[.!?]["”’)]?)\s+(?=["“‘(]?[\p{Lu}\d])/u).map((f) => f.trim()).filter(Boolean);
}
/** As primeiras frases inteiras, até ter tamanho de resumo. */
function comeco(todas) {
  let saida = '';
  for (const f of todas) {
    if (saida && (saida.length >= BASTA || saida.length + f.length + 1 > LIMITE)) break;
    saida += (saida ? ' ' : '') + f;
  }
  return saida;
}

/** `cru`: o resumo do WordPress, em texto. `descricao`: a escrita à mão para o Google, se houver. `blocos`: o texto. */
export function resumo(cru, descricao, blocos) {
  let inteiro = cru.replace(/[\s\u00a0]+/g, ' ').trim();
  // o resumo tirado da página às vezes começa com o título do primeiro capítulo, colado na frase
  const titulo = blocos[0]?.t === 'titulo' ? letras(blocos[0].linha).trim() : '';
  if (titulo && !/[.!?…]$/.test(titulo) && inteiro.startsWith(titulo + ' ')) inteiro = inteiro.slice(titulo.length).trim();
  if (!CORTADO.test(inteiro) && inteiro.length > CURTO) return inteiro;
  if (inteiro.length <= CURTO && descricao) return descricao;
  // os parágrafos do começo; título, legenda e linha de abertura sem ponto final não são frase
  const candidatos = blocos.flatMap((b) => (b.t === 'citacao' ? b.blocos : [b])).filter((b) => b.t === 'p' && palavras(b.linha) > 5 && !/:$/.test(letras(b.linha)));
  const comPonto = candidatos.filter((b) => /[.!?…]["”’)]*\s*$/.test(letras(b.linha)));
  const paragrafos = (comPonto.length ? comPonto : candidatos).slice(0, 4);
  return comeco(paragrafos.flatMap((b) => frases(letras(b.linha))));
}
