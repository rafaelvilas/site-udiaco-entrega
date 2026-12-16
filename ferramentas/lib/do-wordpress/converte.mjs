// De um texto do WordPress, no formato da porta pública (wp-json/wp/v2/posts, com _embed), para o arquivo de conteudo/blog/.
import { markdown } from '../markdown.mjs';
import { acertaNiveis, AJUSTES, ajusta, corrige } from './ajustes.mjs';
import { arvore, semCodigo, textoDe } from './arvore.mjs';
import { assunto, pecas } from './assuntos.mjs';
import { blocosDe, letras, palavras } from './blocos.mjs';
import { emMarkdown } from './escreve.mjs';
import { enderecoDaFoto, nomeCurto, semTamanho } from './fotos.mjs';
import { arrumaLinks } from './links.mjs';
import { resumo } from './resumo.mjs';
import { arrumaTitulos, listasAMao } from './titulos.mjs';

// Até aqui, a data de alteração que vem do site antigo não conta.
const MUTIRAO = '2023-12-31';
const umaLinha = (html) => semCodigo(html.replace(/<[^>]+>/g, ' ')).replace(/[\s\u00a0]+/g, ' ').trim();
const soLetras = (t) => t.replace(/[\s\u00a0]+/g, '');

/** Todos os blocos, inclusive os de dentro de lista e de citação. */
function* todos(blocos) {
  for (const b of blocos) { yield b; yield* todos([...(b.blocos ?? []), ...(b.itens ?? []).flat(), ...(b.fotos ?? [])]); }
}
/** Toda linha de texto, uma função por cima: a linha nova entra no lugar. */
function mudaLinhas(blocos, faz) {
  for (const b of todos(blocos)) {
    if (b.linha) b.linha = faz(b.linha);
    if (b.legenda) b.legenda = faz(b.legenda);
    if (b.t === 'tabela') { b.cabeca = b.cabeca.map(faz); b.linhas = b.linhas.map((l) => l.map(faz)); }
  }
}
/** A barrinha que separa dois links ("Instagram | Facebook") não faz parte de nenhum deles. */
const barraFora = (linha) => linha.flatMap((p) => {
  const [, antes, meio, depois] = p.link ? /^([\s|]*\|\s*)?(.*?)(\s*\|[\s|]*)?$/s.exec(p.v) : [];
  return antes || depois ? [...(antes ? [{ v: antes }] : []), ...(meio ? [{ ...p, v: meio }] : []), ...(depois ? [{ v: depois }] : [])] : [p];
});
/** "https://" escrito logo antes do link faz parte do endereço que se lê. */
const comComeco = (linha) => linha.map((p, i) => {
  const solto = (q, link) => (link?.link && !q?.link && /^www\./.test(link.v) ? /https?:\/\/$/.exec(q?.v ?? '')?.[0] ?? '' : '');
  const meu = solto(linha[i - 1], p), dele = solto(p, linha[i + 1]);
  return meu ? { ...p, v: meu + p.v } : dele ? { ...p, v: p.v.slice(0, -dele.length) } : p;
});
/** Pedaços vizinhos com o mesmo link são um link só. O texto inteiro dele serve para o aviso. */
function trocaLinks(vinda, novo) {
  const linha = comComeco(barraFora(vinda)), saida = [];
  for (let i = 0; i < linha.length;) {
    let f = i + 1;
    if (!linha[i].link) { saida.push(linha[i++]); continue; }
    while (f < linha.length && linha[f].link === linha[i].link) f++;
    const link = novo(linha[i].link, letras(linha.slice(i, f)).trim());
    saida.push(...linha.slice(i, f).map(({ link: _, ...p }) => (link ? { ...p, link } : p)));
    i = f;
  }
  return saida;
}

/** Foto que não entra no site novo (não abre, repete a capa, fica de fora de propósito) sai do texto. `porque(src)` dá o motivo. */
function semAsDeFora(blocos, porque, avisa) {
  return blocos.filter((b) => {
    const motivo = b.t === 'foto' && porque(b.src);
    if (motivo) avisa(`a foto ${b.src} saiu do texto: ${motivo}.`);
    return !motivo;
  });
}

/** "Foto: Fulano" num parágrafo logo abaixo da foto é a legenda dela. */
const legendasSoltas = (blocos) => blocos.reduce((saida, b) => {
  const foto = saida.at(-1);
  if (b.t === 'p' && foto?.t === 'foto' && !foto.legenda && /^fotos?: /i.test(letras(b.linha)) && palavras(b.linha) <= 10) foto.legenda = b.linha.map(({ enfase, ...p }) => p);
  else saida.push(b);
  return saida;
}, []);

/** O texto corrido dos blocos, sem espaço nenhum: para conferir que o Markdown diz a mesma coisa. */
const corrido = (blocos) => soLetras(blocos.map(function diz(b) {
  return [b.linha && letras(b.linha), ...(b.blocos ?? []).map(diz), ...(b.itens ?? []).flat().map(diz), ...(b.fotos ?? []).map(diz), b.legenda && letras(b.legenda),
    ...[b.cabeca ?? [], ...(b.linhas ?? [])].flat().map(letras)].filter(Boolean).join(' ');
}).join(' '));

/**
 * `post`: o texto, como a porta pública entrega. `mundo`: { antigo, existe, unidades, mortos, produtos, telefones, capas, fotos }.
 *   capas: Map do endereço do texto para { capa, alt, recorte }; sem ele, a capa fica vazia e quem chama decide.
 *   telefones: Map do telefone, como se lê, para a marca que o põe no texto.
 *   fotos: Map de foto (semTamanho do endereço dela) para { nome, alt, enfeite, fora, fica }: a repetida em outro texto, a que teve
 *   a descrição revista, a que não entra (`fora` é o motivo) e a capa antiga que continua no meio do
 *   texto em qualquer lugar dele (`fica`).
 * Devolve { endereco, texto, capa, imagens, avisos }: `texto` é o arquivo .md inteiro; `capa`, o endereço da capa no WordPress; `imagens`,
 * [{ src, nome, video }], as fotos do corpo que precisam existir em publico/img/blog/<nome>.webp.
 */
export function converte(post, mundo) {
  const avisos = [], avisa = (frase) => avisos.push(frase);
  const endereco = new URL(post.link).pathname.split('/').filter(Boolean).at(-1), titulo = corrige(endereco, umaLinha(post.title.rendered));
  const data = post.date.slice(0, 10), mudou = post.modified.slice(0, 10);
  const termos = (post._embedded?.['wp:term'] ?? []).flat(), categorias = termos.filter((t) => t.taxonomy === 'category').map((t) => semCodigo(t.name));
  const capaAntiga = post._embedded?.['wp:featuredmedia']?.[0]?.source_url ?? '';

  let blocos = blocosDe(arvore(post.content.rendered), avisa);
  blocos = semAsDeFora(blocos, (src) => mundo.fotos?.get(semTamanho(src))?.fora, avisa);
  // a capa repetida sai: a página já mostra uma no alto. Com outra capa no site novo, a antiga só sai se abria o texto, no papel de capa;
  // no meio dele, era foto do texto e continua
  const primeira = blocos.findIndex((b) => b.t === 'foto' || b.t === 'galeria'), { t, src } = blocos[primeira] ?? {}, capa = mundo.capas?.get(endereco);
  const eraCapa = t === 'foto' && capaAntiga && semTamanho(src) === semTamanho(capaAntiga) && !mundo.fotos?.get(semTamanho(src))?.fica;
  if (eraCapa && (primeira === 0 || capa?.capa === `blog/${nomeCurto(endereco)}`)) blocos.splice(primeira, 1);
  blocos = ajusta(endereco, legendasSoltas(blocos), avisa);
  blocos = acertaNiveis(endereco, arrumaTitulos(listasAMao(blocos), titulo), avisa);

  const novoLink = arrumaLinks(mundo, avisa);
  mudaLinhas(blocos, (linha) => trocaLinks(linha, novoLink));
  const imagens = [];
  for (const b of todos(blocos)) {
    if (b.t === 'video') Object.assign(b, { t: 'foto', src: `https://i.ytimg.com/vi/${b.id}/hqdefault.jpg`, alt: `Vídeo: ${b.titulo || titulo}`, link: `https://www.youtube.com/watch?v=${b.id}`, video: b.id });
    if (b.t !== 'foto') continue;
    if (b.link && !b.video) b.link = novoLink(b.link, 'da foto');
    const sabida = mundo.fotos?.get(semTamanho(b.src)), nome = sabida?.nome ?? `${nomeCurto(endereco)}-${imagens.length + 1}`;
    imagens.push({ src: b.src, nome, ...(b.video && { video: b.video }) });
    if (sabida?.alt !== undefined) b.alt = sabida.alt;
    b.enfeite = Boolean(sabida?.enfeite);
    b.src = enderecoDaFoto(nome);
    if (!b.alt && !b.enfeite) avisa(`a foto ${b.src} está sem descrição. Escreva entre os colchetes o que ela mostra.`);
  }

  let corpo = emMarkdown(blocos);
  const volta = markdown(corpo, { link: (href) => ({ href, fora: false }), figura: (src, alt, legenda) => `<figure>${legenda || ''}</figure>` });
  const lido = soLetras(textoDe(arvore(volta)));
  if (lido !== corrido(blocos)) avisa(`o texto escrito não ficou igual ao do WordPress, perto de "${diferenca(corrido(blocos), lido)}". Compare os dois antes de publicar.`);

  // o telefone de uma unidade entra pela marca: quando ele mudar em contatos.json, o texto muda junto
  for (const [telefone, marca] of mundo.telefones ?? []) corpo = corpo.replaceAll(telefone, marca);

  const escrita = post.aioseo_meta_data?.description;
  const descricao = escrita ? corrige(endereco, umaLinha(escrita)) : '', autor = semCodigo(post._embedded?.author?.[0]?.name ?? '');
  const ids = AJUSTES[endereco]?.pecas ?? pecas(titulo), tituloGoogle = post.aioseo_meta_data?.title ?? '';
  const campos = {
    titulo, 'titulo-google': tituloGoogle.includes('#') ? '' : corrige(endereco, umaLinha(tituloGoogle)),
    data, alterado: mudou > data && mudou > MUTIRAO ? mudou : '', categoria: AJUSTES[endereco]?.assunto ?? assunto(categorias),
    resumo: resumo(corrige(endereco, umaLinha(post.excerpt.rendered).replace(/(\p{Ll}[.!?])(?=\p{Lu}\p{Ll})/gu, '$1 ')), descricao, blocos), descricao,
    autor: !autor || /^udia[cç]o$/i.test(autor) || autor.includes('@') ? 'Udiaço' : autor,
    capa: capa?.capa ?? '', 'capa-alt': capa?.alt ?? '', 'capa-recorte': capa?.recorte ?? '', pecas: ids.join(', '), 'como-vem': ids.length ? comoVem(ids, mundo.produtos) : '', pronto: 'sim'
  };
  if (!campos.resumo) avisa('ficou sem resumo. Escreva uma ou duas frases em "resumo".');
  const cabecalho = Object.entries(campos).filter(([, v]) => v).map(([nome, v]) => `${nome}: ${v}`).join('\n');
  return { endereco, texto: `---\n${cabecalho}\n---\n\n${corpo}`, capa: capaAntiga, imagens, avisos };
}

const diferenca = (a, b) => { let i = 0; while (a[i] === b[i]) i++; return a.slice(Math.max(0, i - 20), i + 40); };

/** Como o produto chega, com o que a página dele já diz: as medidas, quando é um só, e de onde sai. */
function comoVem(ids, produtos) {
  const citados = produtos.filter((p) => ids.includes(p.id)), doEstoque = citados.every((p) => p.como === 'pronta-entrega');
  return [citados.length === 1 && citados[0].medidas, doEstoque ? 'Sai do estoque: entrega com frota própria ou retirada na unidade.' : 'Entrega na obra com frota própria.'].filter(Boolean).join(' ');
}

