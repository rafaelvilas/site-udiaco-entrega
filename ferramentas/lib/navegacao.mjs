// O menu do alto e as colunas O site e Produtos do rodapé, a partir de conteudo/menu.json e produtos.json.
import { h } from './marcas.mjs';
import { enderecoDoProduto } from './enderecos.mjs';

/**
 * Para uma página: quais itens, para onde levam e qual fica marcado.
 * `ativo` é o id do item do menu aceso nesta página; `fecho` diz se a página tem o bloco verde "Manda o projeto" (#contato).
 */
export function montaNavegacao({ menu, produtos, existe }, { endereco, ativo, area, fecho }) {
  const naInicial = endereco === '/';
  const destino = (item) => {
    const para = item.area && item.area === area ? item.area : item.endereco;
    if (para === '#contato') return fecho ? para : '/#contato';
    return naInicial ? para.replace(/^\/#/, '#') : para;      // na própria inicial, /#marca é só #marca
  };
  const itensDoMenu = menu.menu.map((item) => {
    const aceso = item.id === ativo && h` class="ativo"`;
    const capitulo = naInicial && h` data-cap="${item.id}"`;   // na inicial, o inicio.js acende o capítulo que está na tela
    return h`
    <a href="${destino(item)}"${capitulo}${aceso}${item.area && item.area === area && h` aria-current="page"`}>${item.texto}</a>`;
  });

  const ligacao = (para, texto, marcada) => h`
        <li><a href="${para}"${marcada && h` aria-current="page"`}>${texto}</a></li>`;
  const doSite = menu.rodape
    .filter((item) => (!item.soNaPropriaPagina || item.endereco === endereco) && (!item.seExistir || existe(item.endereco)))
    .map((item) => ligacao(destino(item), item.texto, item.endereco === endereco));
  const ordem = [...menu.produtosNoRodape, ...produtos.map((p) => p.id).filter((id) => !menu.produtosNoRodape.includes(id))];
  const dosProdutos = ordem.map((id) => ligacao(enderecoDoProduto(id), produtos.find((p) => p.id === id).nome, enderecoDoProduto(id) === endereco));
  return { itensDoMenu, doSite, dosProdutos };
}
