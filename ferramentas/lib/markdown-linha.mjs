// O Markdown de dentro da linha: **negrito**, *itálico*, [link](endereço), ![foto](endereço), `código`, quebra de linha e HTML no meio do
// texto. O negrito e o itálico seguem a regra do padrão CommonMark (pares de * e _ que abrem e fecham), que acerta os casos
// encaixados, como ***os dois*** e **negrito com *itálico* dentro**.
const ESPACO = /\s/, PONTUACAO = /[!-/:-@[-`{-~\u2010-\u2027\u2030-\u205e«»§¶¿¡]/;

export const escapaTexto = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapaAtributo = (t) => t.replace(/&(?!(?:#\d+|#x[\da-f]+|\w+);)/gi, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function ancora(endereco, titulo, html, opcoes) {
  const { href, fora } = opcoes.link(endereco);
  return `<a href="${escapaAtributo(href)}"${titulo ? ` title="${escapaAtributo(titulo)}"` : ''}${fora ? ' target="_blank" rel="noopener"' : ''}>${html}</a>`;
}

// O que se resolve olhando só o próprio trecho, na ordem. Cada regra casa a partir do ponto em que a leitura está (por isso o "y").
const REGRAS = [
  [/[^\\`<>&[!*_ ]+/y, (m) => m[0]],                                             // texto comum, de uma vez
  [/\\\n| {2,}\n/y, () => '<br>\n'],                                             // barra ou dois espaços no fim: quebra de linha
  [/\\([!-/:-@[-`{-~])/y, (m) => escapaTexto(m[1])],                             // \* é um asterisco de verdade
  [/(`+)([\s\S]*?[^`])\1(?!`)/y, (m) => `<code>${escapaTexto(m[2].replace(/\n/g, ' ').replace(/^ (.*[^ ].*) $/, '$1'))}</code>`],
  [/<(https?:\/\/[^\s<>]+)>/y, (m, opcoes) => ancora(m[1], '', escapaTexto(m[1]), opcoes)],
  [/<([\w.+-]+@[\w-]+(?:\.[\w-]+)+)>/y, (m, opcoes) => ancora(`mailto:${m[1]}`, '', m[1], opcoes)],
  [/<!--[\s\S]*?-->|<\/?[a-z][\w-]*(?:\s+[\w:@.-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?>/iy, (m) => m[0]],   // HTML passa
  [/&(?:#\d{1,7}|#x[\da-f]{1,6}|[a-z][\da-z]{1,31});/iy, (m) => m[0]]            // &nbsp; e parentes passam
];

/** Acha o ] que fecha o [ da posição i, pulando colchetes encaixados e barras de escape. */
function fechaColchete(t, i) {
  let fundo = 0;
  for (let j = i; j < t.length; j++) {
    if (t[j] === '\\') j++;
    else if (t[j] === '[') fundo++;
    else if (t[j] === ']' && --fundo === 0) return j;
  }
  return -1;
}

const DESTINO = /\(\s*(?:<([^<>\n]*)>|((?:[^\s()\\]|\\.|\((?:[^\s()\\]|\\.)*\))*))(?:\s+(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'))?\s*\)/y;

/** [texto](endereço "título") ou ![descrição](endereço) a partir da posição i. Devolve { html, fim } ou null. */
function linkOuFoto(t, i, opcoes) {
  const foto = t[i] === '!', abre = foto ? i + 1 : i, fecha = fechaColchete(t, abre);
  if (fecha < 0) return null;
  DESTINO.lastIndex = fecha + 1;
  const m = DESTINO.exec(t);
  if (!m) return null;
  const semBarra = (texto) => texto.replace(/\\([!-/:-@[-`{-~])/g, '$1');
  const endereco = semBarra(m[1] ?? m[2]), titulo = semBarra(m[3] ?? m[4] ?? ''), dentro = t.slice(abre + 1, fecha);
  const html = foto ? opcoes.figura(endereco, dentro, '', { naLinha: true }) : ancora(endereco, titulo, linha(dentro, opcoes), opcoes);
  return { html, fim: DESTINO.lastIndex };
}

/** Uma fileira de * ou _ a partir da posição i, dizendo se ela pode abrir e se pode fechar um destaque. */
function marcaDeDestaque(t, i) {
  const c = t[i];
  let n = 1;
  while (t[i + n] === c) n++;
  const antes = t[i - 1] || ' ', depois = t[i + n] || ' ';
  const abre = !ESPACO.test(depois) && (!PONTUACAO.test(depois) || ESPACO.test(antes) || PONTUACAO.test(antes));
  const fecha = !ESPACO.test(antes) && (!PONTUACAO.test(antes) || ESPACO.test(depois) || PONTUACAO.test(depois));
  const marca = { c, n, tinha: n, antes: '', depois: '', abre, fecha };
  if (c === '_') {              // o _ no meio de uma palavra (nome_de_arquivo) não é itálico
    marca.abre = abre && (!fecha || PONTUACAO.test(antes));
    marca.fecha = fecha && (!abre || PONTUACAO.test(depois));
  }
  return marca;
}

/** Junta os pares de * e _ em <em> e <strong>. `nos` é a lista de pedaços: os prontos ({ html }) e as marcas de destaque ({ c, n... }). */
function casaPares(nos) {
  for (let f = 0; f < nos.length; f++) {
    const fim = nos[f];
    if (!fim.c || !fim.fecha || !fim.n) continue;
    for (let a = f - 1; a >= 0; a--) {
      const ini = nos[a];
      if (ini.c !== fim.c || !ini.abre || !ini.n) continue;
      // regra dos três do CommonMark: não casa ** com * quando um dos lados serve tanto para abrir quanto para fechar
      if ((ini.fecha || fim.abre) && (ini.tinha + fim.tinha) % 3 === 0 && (ini.tinha % 3 || fim.tinha % 3)) continue;
      const quantos = ini.n >= 2 && fim.n >= 2 ? 2 : 1, tag = quantos === 2 ? 'strong' : 'em';
      ini.n -= quantos;
      fim.n -= quantos;
      ini.depois = `<${tag}>${ini.depois}`;
      fim.antes += `</${tag}>`;
      for (const no of nos.slice(a + 1, f)) if (no.c) no.abre = no.fecha = false;      // o que ficou no meio sem par é texto
      if (fim.n) f--;             // sobrou marca para fechar outro par
      break;
    }
  }
  return nos.map((no) => (no.c ? no.antes + no.c.repeat(no.n) + no.depois : no.html)).join('');
}

/** Converte o texto de uma linha ou de um parágrafo. `opcoes` é a mesma de markdown.mjs. */
export function linha(t, opcoes) {
  const nos = [];
  let i = 0;
  passo: while (i < t.length) {
    for (const [regra, faz] of REGRAS) {
      regra.lastIndex = i;
      const m = regra.exec(t);
      if (m) { nos.push({ html: faz(m, opcoes) }); i = regra.lastIndex; continue passo; }
    }
    const c = t[i];
    if (c === '*' || c === '_') {
      const marca = marcaDeDestaque(t, i);
      nos.push(marca);
      i += marca.n;
      continue;
    }
    const achado = (c === '[' || (c === '!' && t[i + 1] === '[')) && linkOuFoto(t, i, opcoes);
    nos.push({ html: achado ? achado.html : escapaTexto(c) });
    i = achado ? achado.fim : i + 1;
  }
  return casaPares(nos);
}
