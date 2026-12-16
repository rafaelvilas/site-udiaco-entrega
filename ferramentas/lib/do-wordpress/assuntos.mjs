// De que assunto é o texto e de que produto ele fala, a partir das categorias e do título que ele tinha no WordPress.

// as categorias do site antigo, na ordem em que valem; o id é o de "assuntos", em conteudo/blog.json
const ASSUNTOS = [
  ['aco', /aço|arame|pregos|treliças|corte e dobra|armados|curiosidades/],
  ['udiaco', /institucional|eventos|patrocínio|entretenimento|logística|mulheres/],
  ['seguranca', /saúde|meio ambiente|sustentabilidade|esg/],
  ['mercado', /mercado|tecnologia/],
  ['obra', /construção|arquitetura|planilhamento/]
];
export function assunto(categorias) {
  const nomes = categorias.map((c) => c.toLowerCase());
  return ASSUNTOS.find(([, regra]) => nomes.some((n) => regra.test(n)))?.[0] ?? 'udiaco';
}

// O quadro "Nesta obra" só muda quando o título fala de um produto do site. Sem isso, vale o padrão de conteudo/blog.json.
const PECAS = [
  [/além do vergalhão/i, ['arame-recozido', 'pregos', 'malha-soldada', 'trelicas', 'barras-de-transferencia']],
  [/arame recozido e arame galvanizado/i, ['arame-recozido', 'arame-galvanizado']],
  [/arame recozido/i, ['arame-recozido']],
  [/\bpregos?\b/i, ['pregos']],
  [/barras de transferência/i, ['barras-de-transferencia']],
  [/telas? soldadas?/i, ['malha-soldada']],
  [/treliça/i, ['trelicas']],
  [/\bCA-?\d\d\b|vergalh/i, ['vergalhoes']]
];
export const pecas = (titulo) => PECAS.find(([regra]) => regra.test(titulo))?.[1] ?? [];
