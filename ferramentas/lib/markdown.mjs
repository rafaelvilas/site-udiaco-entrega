// Markdown para HTML, do tamanho que o blog precisa: títulos, parágrafos, listas (uma dentro da outra), tabelas, citação, imagem com
// legenda, linha divisória e HTML escrito direto no texto. O que vai dentro da linha (negrito, link...) está em markdown-linha.mjs.
//
//   ## Título da seção                           (o # sozinho é do título do texto, que vem do cabeçalho; aqui ele vale como ##)
//   ![descrição da foto](/img/blog/foto.webp "legenda")    sozinha na linha, vira figura com legenda. Fotos em linhas seguidas, sem linha
//                                                          em branco entre elas, ficam lado a lado. Aspas na legenda levam barra: \"
//   [![descrição](/img/blog/foto.webp)](https://...)       a foto leva a outro lugar (a capa de um vídeo, por exemplo)
//   | Bitola | Peso |                            tabela: a segunda linha é de traços, | --- | ---: |
//   <div>...</div>                               bloco de HTML passa como está
import { linha, escapaTexto } from './markdown-linha.mjs';

const VAZIA = /^\s*$/;
const TITULO = /^ {0,3}(#{1,6})[ \t]+(.+?)[ \t]*#*[ \t]*$/;
const DIVISORIA = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const CITACAO = /^ {0,3}>/;
const ITEM = /^( *)([-*+]|\d{1,9}[.)])([ \t]+|$)(.*)$/;
const CERCA = /^ {0,3}(```+|~~~+)/;
const FIGURA = /^(\[)?!\[([^\]]*)\]\(\s*<?([^\s>)]+)>?(?:\s+"((?:[^"\\]|\\.)*)")?\s*\)(?:\]\(\s*<?([^\s>)]+)>?\s*\))?$/;
const TRACOS = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
const BLOCO_HTML = /^ {0,3}<(\/?)(address|article|aside|blockquote|center|details|div|dl|figcaption|figure|footer|form|h[1-6]|header|hr|iframe|img|nav|ol|p|picture|pre|section|style|script|summary|table|ul|video|audio|svg|noscript)(?=[\s/>])/i;
const SEM_FIM = /^(hr|img)$/i;

const recuo = (l) => l.length - l.trimStart().length;

/** Separa as células de uma linha de tabela. \| é uma barra de verdade. */
function celulas(l) {
  const meio = l.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '');
  return meio.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
}

/** Um bloco de HTML vai até fechar a etiqueta que o abriu, mesmo com linhas em branco no meio. Devolve a linha seguinte ao fim. */
function fimDoHtml(linhas, i) {
  const abre = BLOCO_HTML.exec(linhas[i]);
  if (abre && !abre[1] && !SEM_FIM.test(abre[2])) {
    const etiqueta = new RegExp(`<(/?)${abre[2]}(?=[\\s/>])[^>]*?(/?)>`, 'gi');
    let aberto = 0;
    for (let j = i; j < linhas.length; j++) {
      for (const m of linhas[j].matchAll(etiqueta)) aberto += m[1] ? -1 : m[2] ? 0 : 1;
      if (aberto <= 0) { i = j; break; }
    }
  }
  while (i < linhas.length && !VAZIA.test(linhas[i])) i++;
  return i;
}

const ehTabela = (linhas, i) => linhas[i].includes('|') && TRACOS.test(linhas[i + 1] ?? '') && celulas(linhas[i]).length === celulas(linhas[i + 1]).length;

const comecaBloco = (linhas, i) => {
  const l = linhas[i];
  if (TITULO.test(l) || DIVISORIA.test(l) || CITACAO.test(l) || CERCA.test(l) || BLOCO_HTML.test(l) || /^ {0,3}<!--/.test(l) || ehTabela(linhas, i)) return true;
  const item = ITEM.exec(l);          // só lista que começa no 1 interrompe um parágrafo: "em\n2026. Depois" continua texto
  return Boolean(item && item[4] && recuo(l) < 4 && (!/\d/.test(item[2]) || parseInt(item[2], 10) === 1));
};

function tabela(linhas, i, opcoes) {
  const lados = celulas(linhas[i + 1]).map((t) => (/^:-+:$/.test(t) ? 'center' : /-:$/.test(t) ? 'right' : ''));
  const cabeca = celulas(linhas[i]);
  const faz = (tag, lista) => cabeca.map((_, n) => `<${tag}${lados[n] ? ` style="text-align:${lados[n]}"` : ''}>${linha(lista[n] || '', opcoes)}</${tag}>`).join('');
  const corpo = [];
  for (i += 2; i < linhas.length && !VAZIA.test(linhas[i]) && !comecaBloco(linhas, i); i++) corpo.push(`<tr>${faz('td', celulas(linhas[i]))}</tr>`);
  return [`<div class="tabela"><table>\n<thead><tr>${faz('th', cabeca)}</tr></thead>\n<tbody>\n${corpo.join('\n')}\n</tbody>\n</table></div>`, i];
}

function listaDe(linhas, i, opcoes) {
  const tipo = (marca) => (/\d/.test(marca) ? 'ol' : 'ul');
  const [, , primeira] = ITEM.exec(linhas[i]);
  const base = recuo(linhas[i]);
  const itens = [];
  let solta = false, vazia = false;
  for (; i < linhas.length; i++) {
    const l = linhas[i];
    if (VAZIA.test(l)) { vazia = true; if (itens.length) itens.at(-1).linhas.push(''); continue; }
    const item = ITEM.exec(l), dentro = itens.length ? itens.at(-1).recuo : 0;
    if (item && recuo(l) < base + 2 && !DIVISORIA.test(l)) {
      if (tipo(item[2]) !== tipo(primeira)) break;
      if (vazia && itens.length) solta = true;
      const espaco = item[3].length > 4 || !item[4] ? 1 : item[3].length;
      itens.push({ recuo: item[1].length + item[2].length + espaco, linhas: [item[4]] });
    } else if (recuo(l) >= Math.min(dentro, base + 2)) {            // continuação: parágrafo, sublista ou outro bloco do mesmo item
      itens.at(-1).linhas.push(l.slice(Math.min(recuo(l), dentro)));
      if (vazia && !item) solta = true;
    } else if (!vazia && !comecaBloco(linhas, i)) itens.at(-1).linhas.push(l.trim());     // linha solta, sem recuo, logo abaixo
    else break;
    vazia = false;
  }
  const tag = tipo(primeira), comeco = parseInt(primeira, 10);
  const html = itens.map((item) => {
    const dentro = blocos(item.linhas, { ...opcoes, justa: !solta });
    return `<li>${dentro.includes('\n') && !dentro.startsWith('<p>') ? `${dentro}\n` : dentro}</li>`;
  }).join('\n');
  return [`<${tag}${tag === 'ol' && comeco !== 1 ? ` start="${comeco}"` : ''}>\n${html}\n</${tag}>`, i];
}

function codigo(linhas, i) {
  const cerca = CERCA.exec(linhas[i])[1], dentro = [];
  for (i++; i < linhas.length && !linhas[i].trim().startsWith(cerca); i++) dentro.push(linhas[i]);
  return [`<pre><code>${escapaTexto(dentro.join('\n'))}</code></pre>`, i + 1];
}

function titulo(linhas, i, opcoes) {
  const [, sinais, texto] = TITULO.exec(linhas[i]);
  const n = Math.max(2, sinais.length);
  return [`<h${n}>${linha(texto, opcoes)}</h${n}>`, i + 1];
}

function citacao(linhas, i, opcoes) {
  const dentro = [];
  const continua = () => CITACAO.test(linhas[i]) || (!VAZIA.test(linhas[i]) && !comecaBloco(linhas, i));
  for (; i < linhas.length && continua(); i++) dentro.push(linhas[i].replace(/^ {0,3}> ?/, ''));
  return [`<blockquote>\n${blocos(dentro, { ...opcoes, justa: false })}\n</blockquote>`, i];
}

function comentario(linhas, i) {
  while (i < linhas.length && !linhas[i].includes('-->')) i++;
  return ['', i + 1];
}

function htmlDireto(linhas, i) {
  const fim = fimDoHtml(linhas, i);
  return [linhas.slice(i, fim).join('\n').trim(), fim];
}

/** Uma linha que é só uma foto, com ou sem legenda e link. Devolve o HTML da figura ou null. */
function figura(texto, opcoes) {
  const [, abre, descricao, src, legenda, destino] = FIGURA.exec(texto.trim()) ?? [];
  if (!src || Boolean(abre) !== Boolean(destino)) return null;
  return opcoes.figura(src, descricao, legenda && linha(legenda.replace(/\\"/g, '"'), opcoes), { link: destino && opcoes.link(destino) });
}

/** O que não é nenhum dos outros. Fotos sozinhas viram figuras; em lista justa (sem linha em branco) o texto fica sem <p>. */
function paragrafo(linhas, i, opcoes) {
  const texto = [];
  do texto.push(linhas[i++].trimStart()); while (i < linhas.length && !VAZIA.test(linhas[i]) && !comecaBloco(linhas, i));
  const junto = texto.join('\n').trimEnd(), fotos = texto.map((t) => figura(t, opcoes));
  if (fotos.every(Boolean)) return [fotos.length === 1 ? fotos[0] : `<div class="galeria">\n${fotos.join('\n')}\n</div>`, i];
  return [opcoes.justa ? linha(junto, opcoes) : `<p>${linha(junto, opcoes)}</p>`, i];
}

/** Quem cuida do bloco que começa na linha i. A ordem importa: "- - -" é divisória, não lista. */
function tipoDoBloco(linhas, i) {
  const l = linhas[i];
  if (CERCA.test(l)) return codigo;
  if (TITULO.test(l)) return titulo;
  if (DIVISORIA.test(l)) return (_, n) => ['<hr>', n + 1];
  if (CITACAO.test(l)) return citacao;
  if (/^ {0,3}<!--/.test(l)) return comentario;
  if (BLOCO_HTML.test(l)) return htmlDireto;
  if (ITEM.test(l) && recuo(l) < 4) return listaDe;
  return ehTabela(linhas, i) ? tabela : paragrafo;
}

/** Cada função acima recebe a linha em que o bloco começa e devolve [html, a linha seguinte ao fim]. */
function blocos(linhas, opcoes) {
  const saida = [];
  for (let i = 0; i < linhas.length;) {
    if (VAZIA.test(linhas[i])) { i++; continue; }
    const [html, fim] = tipoDoBloco(linhas, i)(linhas, i, opcoes);
    if (html) saida.push(html);
    i = fim;
  }
  return saida.join('\n');
}

/**
 * `opcoes.link(endereco)` devolve { href, fora } e `opcoes.figura(src, alt, legendaHtml, { link, naLinha })` devolve o HTML da foto: quem chama
 * decide o que é link para fora e quais são as medidas da foto.
 */
export const markdown = (texto, opcoes) => blocos(texto.replace(/\t/g, '    ').split('\n'), { ...opcoes, justa: false });
