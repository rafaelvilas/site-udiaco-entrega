// Os códigos de aço e de norma (CA-50, NR-18, NBR-6118) não quebram no hífen: sem isto, "CA-" fica no fim de uma linha e "50" começa a
// outra. Na página pronta, cada código do miolo vai dentro de <span class="junto"> (css/padrao.css). Quem escreve só escreve CA-50.
const CODIGO = /(?<![\p{L}\p{N}-])(?:CA|NR|NBR|ISO|BWG|AISI|SAE|ASTM)-\d+(?![\p{L}\p{N}-])/gu;
/** Ou um pedaço em que não se mexe inteiro (programa, desenho, campo de formulário), ou uma etiqueta, ou texto. */
const PEDACO = /<(script|style|svg|textarea|select|title)\b[\s\S]*?<\/\1>|<[^>]+>|[^<]+/gi;

export function juntaCodigos(pagina) {
  const miolo = pagina.indexOf('<body');
  if (miolo < 0) return pagina;
  return pagina.slice(0, miolo) + pagina.slice(miolo).replace(PEDACO, (p) => (p[0] === '<' ? p : p.replace(CODIGO, '<span class="junto">$&</span>')));
}
