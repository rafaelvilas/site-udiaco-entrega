// A página "A obra por dentro": a lista em texto (para o Google e para quem está sem JavaScript) e o /dados/obra.json, que o passeio lê.
import { enderecoDoProduto } from './enderecos.mjs';
import { escapa, h, Html } from './marcas.mjs';

// o número não se separa da unidade no fim da linha (2 × 3 m)
const comUnidade = (texto) => new Html(escapa(texto).replace(/(\d) (m|cm|mm|kg)\b/g, '$1\u00a0$2'));

export function montaObra({ dados: { obra } }) {
  const { paradas, produtos } = obra;
  const item = (parada, { produto: id }) => h`
          <li><a href="#${parada.id}/${id}" data-ir="${parada.id}" data-prod="${id}">${produtos[id].nome}</a><p>${comUnidade(produtos[id].oque)} ${comUnidade(produtos[id].serve)}</p></li>`;
  return {
    marcas: {
      total: Object.keys(produtos).length,
      // a primeira parada é a vista de cima: não entra na lista
      paradas: paradas.slice(1).map((p) => h`
      <li id="t-${p.id}">
        <div><h3><span>${p.n}</span>${p.titulo}</h3><p>${p.legenda}</p></div>
        <ul>${p.pontos.map((ponto) => item(p, ponto))}
        </ul>
      </li>`)
    },
    /** O que o publico/js/obra.js lê: os mesmos dados, com o endereço completo da foto e da página de cada produto. Anotação (_) não vai. */
    dadosDoPasseio: () => JSON.stringify({
      paradas,
      produtos: Object.fromEntries(Object.entries(produtos).map(([id, p]) => [id, {
        ...p, foto: `/img/${p.foto}-800.webp`, pagina: p.pagina && enderecoDoProduto(p.pagina)
      }]))
    }, (campo, valor) => (campo.startsWith('_') ? undefined : valor))
  };
}
