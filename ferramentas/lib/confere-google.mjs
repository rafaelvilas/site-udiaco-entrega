// A conferência do que é para o Google. As fichas (JSON-LD), montadas em google.mjs: ficha errada não derruba o site, mas o Google a ignora
// ou tira a página dos resultados com foto e, no caso de dado que o leitor não vê, pode punir o site. Por isso aqui é erro. E a frase e a
// foto dos textos novos do blog, que são aviso.
import { join } from 'node:path';
import { medidas } from './fotos.mjs';

const NAO_VALE = {
  FAQPage: 'o Google deixou de mostrar perguntas na busca em maio de 2026. As perguntas continuam na página, sem a ficha',
  HowTo: 'o Google deixou de mostrar passo a passo na busca. Os passos continuam na página, sem a ficha'
};
const ARTIGO = new Set(['BlogPosting', 'Article', 'NewsArticle']);
const COM_ENDERECO = ['image', 'logo', 'item', 'url', 'contentUrl', 'thumbnailUrl'];
const lista = (x) => (x === undefined || x === null || x === '' ? [] : [x].flat());
const digitos = (t) => String(t).replace(/\D/g, '');
/** Os telefones escritos na página, só com os números e sem o 55 do Brasil. */
const telefonesDe = (texto) => new Set([...texto.matchAll(/(?<!\d)\(?\d{2}\)? ?9?\d{4}-?\d{4}(?!\d)/g)].map((m) => digitos(m[0])));

/** Todas as peças de uma ficha, inclusive as que estão dentro de outras. */
function* pecas(x) {
  if (Array.isArray(x)) for (const dentro of x) yield* pecas(dentro);
  else if (x && typeof x === 'object') { yield x; for (const dentro of Object.values(x)) yield* pecas(dentro); }
}

/** `fichas`: as da página, já lidas. `texto`: o que a pessoa lê nela. `confereEndereco(endereco, onde)`: diz se o endereço existe no site. */
export function confereFichas(fichas, { texto, confereEndereco }, erro) {
  const telefones = telefonesDe(texto);
  const visivel = (valor, oque, esta = texto.includes(valor)) => {
    if (!esta) erro(`a ficha para o Google diz ${oque} ${valor}, que não está escrito nesta página. O Google proíbe marcar o que o leitor não vê: escreva na página ou tire da ficha (ferramentas/lib/google.mjs).`);
  };
  let vagas = 0;
  for (const p of pecas(fichas)) {
    const tipos = lista(p['@type']);
    for (const t of tipos) if (NAO_VALE[t]) erro(`tem uma ficha ${t} para o Google, e ela não serve mais: ${NAO_VALE[t]}.`);
    if (tipos.includes('Product') && !p.offers && !p.review && !p.aggregateRating) erro('tem uma ficha de produto (Product) sem preço, sem avaliação e sem nota. O Google só aceita com um dos três, e o site não mostra nenhum: tire a ficha.');
    if (tipos.includes('JobPosting')) {
      vagas++;
      if (!p.datePosted) erro('tem uma ficha de vaga (JobPosting) sem a data em que a vaga foi publicada (datePosted). Sem ela o Google recusa a ficha: tire, ou ponha a data.');
    }
    if (tipos.includes('BreadcrumbList')) {
      const passos = lista(p.itemListElement);
      if (passos.length < 2 || passos.some((x, i) => x.position !== i + 1 || !x.name || (!x.item && i < passos.length - 1))) erro('o caminho da página para o Google (BreadcrumbList) precisa de dois passos ou mais, numerados em ordem a partir de 1, com nome e, menos no último, endereço.');
    }
    if (tipos.some((t) => ARTIGO.has(t))) {
      const falta = [['headline', 'o título'], ['image', 'a foto'], ['datePublished', 'a data']].filter(([campo]) => !lista(p[campo]).length).map(([, nome]) => nome);
      if (falta.length) erro(`na ficha do texto para o Google falta ${falta.join(' e ')}.`);
    }
    if (tipos.includes('PostalAddress')) {
      if (p.streetAddress) visivel(p.streetAddress, 'o endereço');
      if (p.addressLocality) visivel(p.addressLocality, 'a cidade');
      if (p.postalCode) visivel(p.postalCode, 'o CEP');
    }
    if (p.taxID) visivel(p.taxID, 'o CNPJ');
    for (const t of lista(p.telephone)) visivel(t, 'o telefone', telefones.has(digitos(t).replace(/^55(?=\d{10,11}$)/, '')));
    for (const campo of COM_ENDERECO) for (const e of lista(p[campo])) if (typeof e === 'string') confereEndereco(e, `a ficha para o Google (${campo}) com`);
  }
  if (vagas > 1) erro('tem mais de uma ficha de vaga (JobPosting). O Google só aceita a de uma página que fala de uma vaga só: tire as fichas.');
}

/** O que faz diferença na busca e só se pede dos textos novos: os antigos vieram do site velho como estavam. */
export function confereTextoNovo({ resumo, descricao, capa }, { pasta, arquivos }, aviso) {
  if (!descricao && resumo.length > 160) aviso(`o resumo tem ${resumo.length} letras, e a frase do Google vai sair cortada. Escreva no cabeçalho uma "descricao" de até 160 letras.`);
  const maior = [1600, 1200, 800].map((l) => `img/${capa}-${l}.webp`).find((a) => arquivos.has(a)), largura = maior && medidas(join(pasta, maior))?.w;
  if (largura < 1200) aviso(`a capa tem ${largura} pontos de largura, e o Google só mostra foto grande a partir de 1200. Prepare a foto de novo, do arquivo original: npm run preparar-foto -- "caminho da foto" ${capa}`);
}
