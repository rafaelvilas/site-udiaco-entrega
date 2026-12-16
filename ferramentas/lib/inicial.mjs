// Os dois trechos da página inicial que vêm dos dados: a lista de produtos em grupos e os três textos do blog.
import { SITE } from './caminhos.mjs';
import { diaMesAno } from './datas.mjs';
import { enderecoDoProduto, enderecoDoTexto } from './enderecos.mjs';
import { h } from './marcas.mjs';
import { linhaDoIndice } from './produtos.mjs';

/** Os itens de um grupo, na ordem: produtos com página e peças que só existem na página da obra. */
function itensDoGrupo({ produtos, soNaInicial }, titulo) {
  const comPagina = produtos.filter((p) => p.naInicial?.aparece && p.naInicial.grupo === titulo).map((p) => ({
    ordem: p.naInicial.ordem, nome: p.naInicial.nome || p.nome, foto: p.naInicial.foto || p.foto, endereco: enderecoDoProduto(p.id)
  }));
  // data-obra: o "Voltar aos produtos" da página da obra devolve a pessoa a este ponto da lista
  const semPagina = soNaInicial.filter((p) => p.grupo === titulo).map((p) => ({ ...p, endereco: `/obra/#${p.naObra}`, atributos: h` data-obra` }));
  return [...comPagina, ...semPagina].sort((a, b) => a.ordem - b.ordem);
}

/** `doBlog`: os textos escolhidos em blog.json, já com o título e a data de cada um. */
export function montaInicial({ dados: { produtos }, doBlog, fotos, existe }) {
  let n = 0;
  const grupo = (g) => h`
  <div class="ind-grupo">
    <h3 class="ind-gtit">${g.titulo}</h3>${g.descricao && h`
    <p class="ind-gdesc">${g.descricao}</p>`}
    <ul class="ind-lista">${itensDoGrupo(produtos, g.titulo).map((item) => h`
      <li data-foto="/img/${item.foto}-800.webp">${linhaDoIndice(item.endereco, String(n += 1).padStart(2, '0'), item.nome, g.tipo, item.atributos)}</li>`)}
    </ul>
  </div>`;

  const cartaoDoBlog = (c) => {
    const endereco = enderecoDoTexto(c.texto);
    const abre = existe(endereco) ? h`href="${endereco}"` : h`href="${SITE}${endereco}" target="_blank" rel="noopener"`;
    return h`
    <li><a ${abre}>
      ${fotos.foto(c.foto, { recorte: c.recorte })}
      <span class="rot">${c.rotulo} · ${diaMesAno(c.data)}</span>
      <h3 class="h-s">${c.titulo}</h3></a></li>`;
  };
  return { produtos: produtos.gruposDaInicial.map(grupo), blog: doBlog.map(cartaoDoBlog) };
}
