// As páginas do blog: a lista (/blog/) e uma página por texto (/<endereço>/), a partir de conteudo/blog/.
import { SITE } from './caminhos.mjs';
import { lista } from './cabecalho.mjs';
import { enderecoDoProduto, enderecoDoTexto } from './enderecos.mjs';
import { para } from './erros.mjs';
import { caminho, doTexto } from './google.mjs';
import { h, Html, preenche } from './marcas.mjs';
import { markdown } from './markdown.mjs';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const RECENTES = 11;
const PALAVRAS_POR_MINUTO = 200;
/** No lugar da descrição, diz que a foto é só enfeite: ![enfeite](/img/blog/x.webp), ou "capa-alt: enfeite" no cabeçalho. */
const ENFEITE = 'enfeite';
const VIDEO = /^https:\/\/(?:www\.)?(?:youtube\.com|youtu\.be|vimeo\.com)\//i;

const partes = (data) => { const [a, m, d] = data.split('-').map(Number); return { a, mes: MESES[m - 1], d }; };
const dataLonga = (data) => { const { a, mes, d } = partes(data); return `${d} de ${mes} de ${a}`; };
const diaEMes = (data) => { const { mes, d } = partes(data); return `${d} ${mes.slice(0, 3)}`; };
const dataCurta = (data) => `${diaEMes(data)} ${partes(data).a}`;
const quantos = (n) => (n === 1 ? '1 texto' : `${n} textos`);

/** Corta uma frase comprida no fim de uma palavra, com reticências. */
const corta = (texto, letras) => (texto.length <= letras ? texto : `${texto.slice(0, letras).replace(/\s\S*$/, '').replace(/[,;:]+$/, '')}…`);
/** "Corte e dobra, aço armado e vergalhões" */
const emFrase = (itens) => itens.map((item, i) => (i === 0 ? item : h`${i === itens.length - 1 ? ' e ' : ', '}${item}`));

const dominio = new URL(SITE).hostname.replace(/^www\./, '').replace(/\./g, '\\.');
const DO_SITE = new RegExp(`^https?://(?:www\\.)?${dominio}(/[^?#]*)?([?#].*)?$`, 'i');

/** `marcas`: o que um texto pode citar, como {{contatos.telefone}}. Devolve também `faltas`: o que o conferir não deixa publicar. */
export function montaBlog({ dados: { blog, produtos, empresa }, textos, fotos, existe, marcas: doSite }) {
  const nomes = new Map(blog.assuntos.map((a) => [a.id, a.nome]));
  const faltas = [];

  // Link para o próprio site vira caminho desde a raiz quando a página existe; para fora, abre em outra aba.
  const link = (endereco) => {
    const daqui = DO_SITE.exec(endereco);
    if (daqui) {
      const caminho = `${daqui[1] || '/'}`.replace(/([^/.])$/, '$1/');
      return { href: (existe(caminho) ? caminho : SITE + caminho) + (daqui[2] || ''), fora: false };
    }
    return { href: endereco, fora: /^https?:/i.test(endereco) };
  };

  /** A descrição que vai para a página. Sem ela, quem usa leitor de tela (e o Google) não sabe o que a foto mostra. */
  const descricaoDa = (alt, foto, comoMarcar) => {
    if (!alt) faltas.push(`${foto} está sem descrição. Escreva o que ela mostra ou, se for só enfeite, marque assim: ${comoMarcar}.`);
    return !alt || alt === ENFEITE ? '' : alt;
  };

  const prontos = textos.map((t) => {
    const figura = (src, alt, legenda, { link: destino, naLinha } = {}) => {
      let img;
      try { img = String(fotos.avulsa(src, descricaoDa(alt, `${t.onde}: a foto ${src}`, `![${ENFEITE}](${src})`))); } catch (erro) { para(`${t.onde}: ${erro.message}`); }
      if (naLinha) return img;
      if (destino) img = h`<a href="${destino.href}"${new Html(destino.fora ? ' target="_blank" rel="noopener"' : '')}>${new Html(img)}${VIDEO.test(destino.href) && h`<span class="ver-video">Assistir ao vídeo</span>`}</a>`;
      return `<figure>${img}${legenda ? `<figcaption>${legenda}</figcaption>` : ''}</figure>`;
    };
    const corpo = markdown(preenche(t.corpo, doSite, `${t.onde}, depois do cabeçalho`, { escapar: false }), { link, figura });
    const palavras = corpo.replace(/<[^>]+>/g, ' ').split(/\s+/).filter((p) => /[\p{L}\p{N}]/u.test(p)).length;
    return {
      ...t,
      corpo: new Html(corpo),
      autor: t.autor || 'Udiaço',
      descricaoDaCapa: descricaoDa(t['capa-alt'], `${t.onde}: a capa`, `capa-alt: ${ENFEITE}`),
      endereco: enderecoDoTexto(t.slug),
      assunto: nomes.get(t.categoria),
      minutos: Math.max(1, Math.round(palavras / PALAVRAS_POR_MINUTO)),
      dataLonga: dataLonga(t.data),
      dataCurta: dataCurta(t.data)
    };
  });
  const porSlug = new Map(prontos.map((t) => [t.slug, t]));
  const total = prontos.length;
  const todos = total === 1 ? 'Todos os textos' : `Todos os ${quantos(total)}`;

  // ---------- a lista ----------
  const contagem = (id) => prontos.filter((t) => t.categoria === id).length;
  const botao = (id, nome, n, aceso) => h`<button type="button" id="assunto-${id}" data-assunto="${id}" aria-pressed="${aceso ? 'true' : 'false'}">${nome}<small>${n}</small></button>`;
  const recente = (t) => h`
    <li><a href="${t.endereco}"><p class="b-meta"><time datetime="${t.data}">${t.dataCurta}</time><span class="b-assunto">${t.assunto}</span><span class="b-min">${t.minutos} min</span></p><h3>${t.titulo}</h3><p class="j-linha">${corta(t.resumo, 150)}</p>${fotos.foto(t.capa, { recorte: t['capa-recorte'] })}</a></li>`;
  const recentes = prontos.slice(1, 1 + RECENTES);
  const anos = [...new Set(prontos.map((t) => partes(t.data).a))];
  const ano = (a, i) => {
    const dele = prontos.filter((t) => partes(t.data).a === a);
    return h`
    <details class="ano"${i === 0 && h` open`}><summary><b>${a}</b><small>${quantos(dele.length)}</small></summary>
      <ol>${dele.map((t) => h`
        <li data-assunto="${t.categoria}"><a href="${t.endereco}"><time datetime="${t.data}">${diaEMes(t.data)}</time><span>${t.titulo}</span><em>${t.assunto}</em></a></li>`)}
      </ol>
    </details>`;
  };
  const maisNovo = prontos[0];
  const marcas = {
    quantos: quantos(total),
    todos,
    imagem: fotos.doCartao(maisNovo.capa),
    filtros: [botao('tudo', 'Tudo', total, true), ...blog.assuntos.filter((a) => contagem(a.id)).map((a) => botao(a.id, a.nome, contagem(a.id), false))],
    maisNovo: {
      ...maisNovo,
      chamadaLonga: corta(maisNovo.resumo, 260),
      fotoDoDestaque: fotos.foto(maisNovo.capa, { recorte: maisNovo['capa-recorte'], sizes: '(min-width:900px) 58vw, 100vw', primeira: true, grande: true })
    },
    recentes: recentes.length > 0 && h`

<section class="recentes" data-some-no-filtro aria-labelledby="t-recentes">
  <div class="lista-cab"><h2 class="rot" id="t-recentes">Mais recentes</h2><small>${recentes.length} de ${total}</small></div>
  <ol class="jornal">${recentes.map(recente)}
  </ol>
</section>`,
    porAno: anos.map(ano)
  };

  // ---------- cada texto ----------
  const cartao = (t) => h`
    <li><a href="${t.endereco}">${fotos.foto(t.capa, { recorte: t['capa-recorte'] })}<p class="b-meta"><span class="b-assunto">${t.assunto}</span><time datetime="${t.data}">${t.dataCurta}</time></p><h3 class="h-s">${t.titulo}</h3></a></li>`;
  // Leia também: os escolhidos no cabeçalho do texto ou, sem escolha, os de data mais próxima no mesmo assunto (e, se faltar, nos outros).
  // Assim cada texto leva a vizinhos diferentes, e não todos aos mesmos três. Não entra cartão com a foto da capa desta página nem com a
  // de outro cartão: pareceria o mesmo texto. Só quando não há saída a foto se repete.
  const longe = (t, o) => Math.abs(Date.parse(o.data) - Date.parse(t.data));
  function vizinhosDe(t) {
    const outros = prontos.filter((o) => o !== t).sort((a, b) => (b.categoria === t.categoria) - (a.categoria === t.categoria) || longe(t, a) - longe(t, b));
    const escolhidos = [], fotosVistas = new Set([t.capa]);
    for (const o of outros) if (escolhidos.length < 3 && !fotosVistas.has(o.capa)) { escolhidos.push(o); fotosVistas.add(o.capa); }
    return [...escolhidos, ...outros.filter((o) => !escolhidos.includes(o))].slice(0, 3);
  }
  const leiaTambem = (t) => {
    const pedidos = lista(t['leia-tambem']);
    const faltam = pedidos.filter((s) => !porSlug.has(s));
    if (faltam.length) faltas.push(`${t.onde}: "leia-tambem" cita ${faltam.length === 1 ? 'um texto que não está' : `${faltam.length} textos que não estão`} no site (${faltam.join(', ')}), e o cartão não aparece. Confira o nome do arquivo em conteudo/blog, sem o .md.`);
    const escolhidos = pedidos.length ? pedidos.map((s) => porSlug.get(s)).filter(Boolean) : vizinhosDe(t);
    return escolhidos.length > 0 && h`

<section class="leia" aria-labelledby="t-leia">
  <div class="lista-cab"><h2 class="rot" id="t-leia">Leia também</h2><small>sobre aço e obra</small></div>
  <ul class="cartoes-blog">${escolhidos.map(cartao)}
  </ul>
</section>`;
  };
  const pecas = (t) => {
    const ids = lista(t.pecas).length ? lista(t.pecas) : blog.etiqueta.pecas;
    return emFrase(ids.map((id, i) => {
      const { nome } = produtos.produtos.find((p) => p.id === id);
      return h`<a href="${enderecoDoProduto(id)}">${i === 0 ? nome : nome[0].toLowerCase() + nome.slice(1)}</a>`;
    }));
  };

  const paginas = prontos.map((t, i) => {
    const imagem = fotos.doCartao(t.capa), descricao = t.descricao || corta(t.resumo, 160), anterior = prontos[i + 1];
    return {
      endereco: t.endereco,
      quando: t.alterado || t.data,
      extra: {
        texto: {
          ...t,
          tituloNaAba: t['titulo-google'] || (/udiaço/i.test(t.titulo) ? t.titulo : `${t.titulo} · Udiaço`),
          descricao,
          imagem,
          fotoDaCapa: fotos.foto(t.capa, { alt: t.descricaoDaCapa, recorte: t['capa-recorte'], sizes: '100vw', primeira: true, grande: true }),
          legendaDaCapa: t['capa-legenda'] ? h`<figcaption>${t['capa-legenda']}</figcaption>` : '',
          pecas: pecas(t),
          comoVem: t['como-vem'] || blog.etiqueta.comoVem,
          leiaTambem: leiaTambem(t),
          anterior: anterior ? h`
  <a href="${anterior.endereco}"><small>Texto anterior</small><b>${anterior.titulo}</b></a>` : '',
          paraOGoogle: [doTexto(t, { descricao, imagem, empresa: empresa.nome }), caminho([['Blog', '/blog/'], [t.titulo]])]
        }
      }
    };
  });
  return { marcas, paginas, prontos, faltas };
}
