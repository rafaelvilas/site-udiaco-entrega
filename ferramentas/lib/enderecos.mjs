// Como os endereços das páginas se formam. Toda página mora numa pasta própria (/obra/index.html) e o endereço termina em barra.
export const enderecoDaPagina = (arquivo) => (arquivo === 'inicial' ? '/' : arquivo === '404' ? '/404.html' : `/${arquivo}/`);
export const enderecoDoProduto = (id) => `/produtos/${id}/`;
export const enderecoDoTexto = (slug) => `/${slug}/`;
/** O arquivo que responde por um endereço: /obra/ -> obra/index.html */
export const arquivoDoEndereco = (endereco) => (endereco.endsWith('/') ? `${endereco}index.html` : endereco).slice(1);
