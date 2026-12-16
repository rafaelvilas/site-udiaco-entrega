// As páginas de produto: uma por item de conteudo/produtos.json, todas com moldes/produto.html.
// E os dois trechos de lista que outras páginas usam: a linha de índice (número, nome, tipo) e a lista da página inicial.
import { enderecoDoProduto } from './enderecos.mjs';
import { caminho } from './google.mjs';
import { h } from './marcas.mjs';

const numero = (i) => String(i + 1).padStart(2, '0');

/** A linha do índice: número, nome e tipo. */
export const linhaDoIndice = (endereco, n, nome, tipo, atributos = '') => h`<a href="${endereco}"${atributos}><span class="ind-n">${n}</span><span class="ind-nome">${nome}</span><span class="ind-tipo">${tipo}</span></a>`;

/** Uma pergunta que abre e fecha: nas páginas de produto e, com {{perguntas.nome}}, nas escritas à mão. */
export const pergunta = (q) => h`<details class="pergunta"><summary>${q.pergunta}</summary><p>${q.resposta}</p></details>`;

export function montaProdutos({ dados: { produtos: { produtos, como } }, fotos, contatos, arquivos }) {
  const numeros = new Map(produtos.map((p, i) => [p.id, numero(i)]));
  const porId = new Map(produtos.map((p) => [p.id, p]));
  const linha = (id) => h`
      <li>${linhaDoIndice(enderecoDoProduto(id), numeros.get(id), porId.get(id).nome, porId.get(id).grupo)}</li>`;
  const vizinho = (p) => ({ endereco: enderecoDoProduto(p.id), numero: numeros.get(p.id), nome: p.nome });

  /** As marcas {{produto...}} da página de um produto. */
  function marcas(p, i) {
    const jeito = como[p.como];
    // o ponto final fica preso à última palavra: em nome comprido ele caía sozinho numa linha
    const palavras = p.nome.split(' '), ultima = palavras.pop();
    const laco = `/video/lacos/${p.id}`;
    return {
      ...p,
      numero: numeros.get(p.id),
      titulo: h`${palavras.length ? `${palavras.join(' ')} ` : ''}<span class="sem-quebra">${ultima}<span class="ponto">.</span></span>`,
      imagem: fotos.doCartao(p.foto),
      foto: fotos.foto(p.foto, { alt: p.fotoAlt, sizes: '(min-width:1000px) 55vw, 100vw', primeira: true, recorte: p.fotoRecorte }),
      pedir: contatos.whatsapp('produto', p.nome),
      perguntar: contatos.whatsapp('duvida-produto', p.nome),
      medidas: p.medidas || 'Sob consulta: pergunte ao vendedor.',
      tituloGoogle: p.tituloGoogle || '',
      descricaoGoogle: p.descricaoGoogle || '',
      paraOGoogle: caminho([['Produtos', '/#produtos'], [p.nome]]),
      emTresDimensoes: arquivos.has(`${laco}.mp4`) && h`
    <figure class="prod-laco">
      <button type="button" class="laco-toca" data-video="${laco}.mp4" aria-label="Ver ${p.nome.toLowerCase()} no recorte da obra, em 3D (vídeo curto, sem som)">
        <img src="${laco}.jpg" width="240" height="240" alt="" loading="lazy" decoding="async">
        <span class="laco-rotulo">Ver em 3D</span>
      </button>
      <figcaption>O recorte da obra com a peça em destaque. Modelo didático em 3D.</figcaption>
    </figure>`,
      cssDoDesenho: p.desenho ? 'anatomia' : '',
      // o desenho técnico que se mexe: os dois arquivos só baixam quando a seção chega perto da tela (publico/js/produto.js)
      desenho: !p.desenho ? '' : h`

<section class="prod-anat" aria-labelledby="t-anat">
  <div class="prod-anat-cab">
    <p class="rot">Por dentro</p>
    <h2 class="h-l" id="t-anat">${p.desenho.titulo}<span class="ponto">.</span></h2>
    <p>${p.desenho.texto}</p>
  </div>
  <div class="prod-anat-fig" data-anat="${p.id}" data-quadro="/anatomia/${p.id}.html" data-movimento="/anatomia/${p.id}.js" style="aspect-ratio:${p.desenho.proporcao}"><p class="prod-anat-carrega">Carregando o desenho…</p></div>
</section>`,
      comoTitulo: jeito.titulo,
      passos: (p.passos || jeito.passos).map((passo, k) => h`
        <li><span class="passo-n">${numero(k)}</span><h3 class="h-s">${passo.titulo}</h3><p>${passo.texto}</p></li>`),
      video: p.video || jeito.video,
      videoLegenda: p.videoLegenda || jeito.videoLegenda,
      etiqueta: !p.etiqueta ? '' : h`
    <aside class="prod-etiqueta" aria-label="Exemplo de etiqueta">
      <div class="etiqueta">
        <p class="etiqueta-faixa"><span>Cada feixe</span><span>tem nome</span></p>
        <dl>${p.etiqueta.map((c) => h`<div><dt>${c.campo}</dt><dd>${c.valor}</dd></div>`)}</dl>
        <p class="etiqueta-nota">Exemplo de etiqueta. O armador sabe onde vai cada peça sem abrir o projeto.</p>
        <i class="etiqueta-cod" aria-hidden="true"></i>
      </div>
    </aside>`,
      galeria: p.galeria.map((g) => h`
      <figure>${fotos.foto(g.foto, { alt: g.legenda, sizes: '(min-width:760px) 33vw, 100vw' })}<figcaption>${g.legenda}</figcaption></figure>`),
      perguntas: p.perguntas.map((q) => h`
      ${pergunta(q)}`),
      relacionados: p.relacionados.map(linha),
      anterior: vizinho(produtos.at(i - 1)),
      proximo: vizinho(produtos[(i + 1) % produtos.length])
    };
  }

  return {
    paginas: produtos.map((p, i) => ({ endereco: enderecoDoProduto(p.id), extra: { produto: marcas(p, i) } })),
    /** {{produtos.total}} e {{produtos.linhas.colunas}}, para qualquer página */
    marcas: { total: produtos.length, linhas: Object.fromEntries(produtos.map((p) => [p.id, linha(p.id)])) }
  };
}
