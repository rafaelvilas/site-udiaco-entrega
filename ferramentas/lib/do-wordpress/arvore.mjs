// Lê o HTML que o WordPress entrega e devolve uma árvore simples: { nome, atributos, filhos } e { texto }.
// O HTML dos textos antigos tem etiqueta sem fechar e parágrafo dentro de parágrafo. Aqui vale a mesma regra do navegador: um bloco que
// começa fecha o parágrafo que estava aberto, e o negrito ou o link que estava no meio continua no bloco seguinte.
const SEM_FIM = new Set(['area', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const FECHA_PARAGRAFO = new Set(['address', 'article', 'aside', 'blockquote', 'div', 'dl', 'fieldset', 'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'ul']);
const NA_LINHA = new Set(['a', 'b', 'cite', 'del', 'em', 'font', 'i', 'ins', 's', 'small', 'span', 'strike', 'strong', 'sub', 'sup', 'u']);
// o que um item novo fecha: <li> fecha o <li> anterior da mesma lista, e assim por diante
const IRMAOS = { li: [['li'], ['ul', 'ol']], tr: [['tr', 'td', 'th'], ['table']], td: [['td', 'th'], ['tr', 'table']], th: [['td', 'th'], ['tr', 'table']], dt: [['dt', 'dd'], ['dl']], dd: [['dt', 'dd'], ['dl']] };
const PEDACO = /<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?|\s*\/(?!>))*)\s*(\/?)>/gi;
const ATRIBUTO = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

const NOMES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', ndash: '–', mdash: '—', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', deg: '°', ordm: 'º', ordf: 'ª', bull: '•', middot: '·', times: '×', shy: '\u00ad', zwj: '\u200d', zwnj: '\u200c' };
/** &#8220; e &nbsp; viram as letras que representam. */
export const semCodigo = (t) => t.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (tudo, hexa, numero, nome) => {
  if (nome) return NOMES[nome] ?? tudo;
  return String.fromCodePoint(hexa ? parseInt(hexa, 16) : Number(numero));
});

export function arvore(html) {
  const raiz = { nome: 'raiz', atributos: {}, filhos: [] };
  const abertas = [raiz];
  const aqui = () => abertas.at(-1);
  const novo = (nome, atributos) => {
    const no = { nome, atributos, filhos: [] };
    aqui().filhos.push(no);
    return no;
  };
  /** Fecha até a etiqueta da posição `i` e devolve o negrito, o link... que ficaram no caminho, para reabrir depois. */
  const fechaAte = (i) => abertas.splice(i).slice(1).filter((no) => NA_LINHA.has(no.nome));
  const reabre = (nos) => nos.forEach((no) => abertas.push(novo(no.nome, no.atributos)));
  const ultima = (nomes, limite = []) => {
    for (let i = abertas.length - 1; i > 0; i--) {
      if (nomes.includes(abertas[i].nome)) return i;
      if (limite.includes(abertas[i].nome)) return -1;
    }
    return -1;
  };

  const texto = (cru) => { if (cru) aqui().filhos.push({ texto: semCodigo(cru) }); };
  let fim = 0;
  for (const m of html.matchAll(PEDACO)) {
    texto(html.slice(fim, m.index));
    fim = m.index + m[0].length;
    if (!m[2]) continue;                                  // comentário, como o <!--more-->
    const nome = m[2].toLowerCase();
    if (m[1]) {
      const i = ultima([nome]);
      if (i > 0) reabre(fechaAte(i));
      continue;
    }
    const atributos = {};
    for (const a of m[3].matchAll(ATRIBUTO)) atributos[a[1].toLowerCase()] = semCodigo(a[2] ?? a[3] ?? a[4] ?? '');
    let continuam = [];
    if (FECHA_PARAGRAFO.has(nome)) {
      const i = ultima(['p'], ['li', 'td', 'th', 'blockquote', 'figure', 'div', 'section', 'table']);
      if (i > 0) continuam = fechaAte(i);
    }
    if (IRMAOS[nome]) {
      const [irmaos, limite] = IRMAOS[nome];
      for (let i; (i = ultima(irmaos, limite)) > 0;) fechaAte(i);
    }
    const no = novo(nome, atributos);
    if (!SEM_FIM.has(nome) && !m[4]) {
      abertas.push(no);
      reabre(continuam);
    }
  }
  texto(html.slice(fim));
  return raiz;
}

/** Todos os nós de uma árvore, na ordem do texto. */
export function* nos(no) {
  for (const filho of no.filhos ?? []) { yield filho; yield* nos(filho); }
}
/** O texto corrido de um pedaço da árvore. */
export const textoDe = (no) => (no.texto ?? no.filhos.map(textoDe).join(''));
