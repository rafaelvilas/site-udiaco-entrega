// O que o Google lê e a pessoa não vê (dados estruturados, em JSON-LD). Tudo sai de conteudo/: aqui não se escreve telefone nem endereço.
// Duas regras: só entra o que a documentação do Google aceita para o nosso caso, e só o que também está escrito na página.
// Por isso não há preço, nota nem avaliação, e o único CEP é o da matriz, que está no rodapé. Quem confere é confere-google.mjs.
import { SITE } from './caminhos.mjs';
import { ligar } from './contatos.mjs';
import { jsonLd } from './marcas.mjs';

const EMPRESA = `${SITE}/#empresa`;
const LOGO = `${SITE}/img/logo-300.png`;
/** (11) 4189-9144 vira +551141899144. */
const telefone = (t) => ligar(t).replace('tel:', '');
const endereco = (u, cep) => ({
  '@type': 'PostalAddress', streetAddress: u.endereco.split(' · ')[0], addressLocality: u.nome, addressRegion: u.estado,
  ...(cep && { postalCode: cep }), addressCountry: 'BR'
});

/** Na inicial: a empresa, o nome do site e as unidades. A primeira unidade de contatos.json é a matriz. */
export const daEmpresa = ({ empresa, contatos }) => jsonLd({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization', '@id': EMPRESA, name: empresa.nome, legalName: empresa.razaoSocial, url: `${SITE}/`, logo: LOGO,
      foundingDate: String(empresa.desde), taxID: empresa.cnpj, telephone: telefone(contatos.telefone),
      address: endereco(contatos.unidades[0], empresa.cep), sameAs: contatos.redes.map((r) => r.endereco)
    },
    { '@type': 'WebSite', '@id': `${SITE}/#site`, name: empresa.nome, alternateName: new URL(SITE).hostname, url: `${SITE}/`, publisher: { '@id': EMPRESA } },
    ...contatos.unidades.map((u, i) => ({
      '@type': 'LocalBusiness', name: empresa.nome, address: endereco(u, i === 0 && empresa.cep), telephone: telefone(u.telefone),
      parentOrganization: { '@id': EMPRESA }
    }))
  ]
});

/** O caminho até a página: [['Blog', '/blog/'], ['Título do texto']]. O último é a própria página e não leva endereço. */
export const caminho = (passos) => jsonLd({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: passos.map(([name, ate], i) => ({ '@type': 'ListItem', position: i + 1, name, ...(ate && { item: SITE + ate }) }))
});

/** Um texto do blog. `empresa`: o nome, de empresa.json. */
export const doTexto = (t, { descricao, imagem, empresa }) => jsonLd({
  '@context': 'https://schema.org', '@type': 'BlogPosting', headline: t.titulo, description: descricao, image: [SITE + imagem],
  datePublished: t.data, dateModified: t.alterado || t.data,
  author: /udiaço/i.test(t.autor) ? { '@type': 'Organization', name: t.autor, url: `${SITE}/` } : { '@type': 'Person', name: t.autor },
  publisher: { '@type': 'Organization', name: empresa, url: `${SITE}/`, logo: LOGO },
  mainEntityOfPage: SITE + t.endereco, inLanguage: 'pt-BR'
});
