// Lê as etiquetas de uma página pronta, para a conferência. Não é um navegador: serve para o HTML que este projeto gera.
const ETIQUETA = /<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/gi;
const ATRIBUTO = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const SEM_FIM = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
const semEntidade = (t) => t.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ENTIDADES[e]);

/** Lista de { nome, atributos, dentro }. `dentro` só existe em script, style e title: é o texto deles. */
export function etiquetas(html) {
  const lista = [], abertas = [], tortas = [];
  ETIQUETA.lastIndex = 0;
  for (let m; (m = ETIQUETA.exec(html));) {
    if (!m[2]) continue;                     // comentário
    const nome = m[2].toLowerCase();
    if (m[1]) {
      if (abertas.at(-1) === nome) abertas.pop();
      else {
        tortas.push(`</${nome}> ${abertas.length ? `apareceu com <${abertas.at(-1)}> ainda aberta` : 'sem nada aberto'}`);
        if (abertas.includes(nome)) abertas.length = abertas.lastIndexOf(nome);
      }
      continue;
    }
    const atributos = {};
    for (const a of m[3].matchAll(ATRIBUTO)) atributos[a[1].toLowerCase()] = semEntidade(a[2] ?? a[3] ?? a[4] ?? '');
    const item = { nome, atributos };
    if (/^(script|style|title)$/.test(nome)) {
      const fim = html.indexOf(`</${nome}`, ETIQUETA.lastIndex);
      item.dentro = html.slice(ETIQUETA.lastIndex, fim);
      ETIQUETA.lastIndex = html.indexOf('>', fim) + 1;
    } else if (!SEM_FIM.has(nome) && !m[0].endsWith('/>')) abertas.push(nome);
    lista.push(item);
  }
  if (abertas.length) tortas.push(`<${abertas.at(-1)}> ficou sem fechar`);
  return { lista, tortas };
}

/** O texto que a pessoa lê, sem as etiquetas. */
export const textoVisivel = (html) => semEntidade(html.replace(/<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/&nbsp;|\s/g, ' ').replace(/ {2,}/g, ' ');
