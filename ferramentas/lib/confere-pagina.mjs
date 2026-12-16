// A conferência de uma página pronta: cabeça, links, arquivos citados, descrição das fotos e o texto que a pessoa lê.
import { CONFIGURACAO, SITE } from './caminhos.mjs';
import { rastros } from './confere-escritos.mjs';
import { confereFichas } from './confere-google.mjs';
import { confereMedicao, medidorEm, MEDIDOR_FORA_DO_LUGAR } from './confere-medicao.mjs';
import { arquivoDoEndereco } from './enderecos.mjs';
import { CARTAO_PESADO } from './fotos.mjs';
import { RECEPTOR } from './hospedagem.mjs';
import { etiquetas, textoVisivel } from './html.mjs';

// palavras que a Udiaço não usa sobre si mesma
const EXAGERO = /(?<!\p{L})(l[ií]der(?:es)?|[ao] maior(?! parte)|[ao] melhor(?:es)?)(?!\p{L})/giu;
const COM_ENDERECO = ['href', 'src', 'poster', 'action', 'data-src', 'data-video', 'data-foto', 'data-quadro', 'data-movimento', 'data-dados'];
const COM_LISTA = ['srcset', 'imagesrcset', 'data-srcset'];
// o que a página carrega sozinha, sem a pessoa tocar em nada. (Link comum para outro site é livre.)
const CARREGA = { script: ['src'], img: ['src', 'srcset', 'data-src', 'data-srcset'], iframe: ['src', 'data-src'], video: ['src', 'poster', 'data-src'], audio: ['src'], source: ['src', 'srcset'], embed: ['src'], object: ['data'], link: ['href', 'imagesrcset'] };
const LINK_QUE_CARREGA = /\b(stylesheet|preload|modulepreload|preconnect|dns-prefetch|icon|apple-touch-icon|manifest)\b/i;
// sinais de Markdown que sobraram no texto: a pessoa veria os asteriscos e as barras
const MARKDOWN_SOLTO = [/!\[[^\]]{0,60}/, /\]\([^)\s]{0,60}/, /\|\s*:?-{2,}.{0,20}/, /\*\*.{0,40}/, /(?<![\w&])#{2,6} .{0,40}/];
const MARCA_SIMPLES = /\{\s*[\w-]+(?:\.[\w-]+)+\s*\}/;
// letra estragada: o arquivo foi salvo num alfabeto e aberto em outro
const LETRA_ESTRAGADA = /.{0,20}(?:\ufffd|Ã[\u0080-\u00bf]|â€).{0,20}/;

const deFora = (endereco) => /^(?:https?:)?\/\//i.test(endereco) && !endereco.startsWith(`${SITE}/`);
const permitido = (endereco) => CONFIGURACAO.scriptsDeFora.some((s) => endereco.replace(/^\/\//, 'https://').startsWith(s));

/**
 * `arquivos` é o conjunto do que existe na pasta pronta, e `peso(arquivo)`, quantos bytes tem um deles; `ids(endereco)` devolve os id de outra página; `textoDoBlog` diz se é um texto do
 * blog, e `textoAntigo`, se é um dos que vieram do site velho; `medicao`, se a medição de visitas está
 * ligada. Devolve { titulo, descricao }.
 */
export function conferePagina({ endereco, html, arquivos, peso, ids, textoAntigo, textoDoBlog, medicao }, { erro, aviso }) {
  const { lista, tortas } = etiquetas(html);
  const primeiro = (nome, filtro = () => true) => lista.find((e) => e.nome === nome && filtro(e.atributos));
  const meta = (nome) => primeiro('meta', (a) => a.name === nome || a.property === nome)?.atributos.content?.trim();
  const naoAchou = endereco === '/404.html';

  if (tortas.length) erro(`etiqueta HTML fora do lugar: ${tortas[0]}. Confira se cada uma abre e fecha.`);
  const titulo = primeiro('title')?.dentro.trim();
  if (!titulo) erro('está sem título.');
  if (!naoAchou) {
    if (!meta('description')) erro('está sem descrição.');
    if (primeiro('link', (a) => a.rel === 'canonical')?.atributos.href !== SITE + endereco) erro(`o endereço oficial (canonical) devia ser ${SITE}${endereco}.`);
    const some = lista.find(({ nome, atributos: a }) => nome === 'meta' && /^(robots|googlebot(-news)?|bingbot|slurp)$/i.test(a.name ?? '') && /noindex|none/i.test(a.content ?? ''));
    if (some) erro(`está marcada para ficar fora do Google (${some.atributos.name}: ${some.atributos.content}; noindex e none tiram a página da busca).`);
    const imagem = meta('og:image');
    if (!imagem) erro('está sem a imagem de compartilhar (og:image).');
    else if (!imagem.startsWith('https://')) erro(`a imagem de compartilhar precisa do endereço completo, com https:// (está "${imagem}").`);
    else {
      const arquivo = imagem.slice(SITE.length + 1).split('?')[0], tamanho = arquivos.has(arquivo) ? peso(arquivo) : 0;
      if (tamanho > CARTAO_PESADO) erro(`a imagem de compartilhar (${arquivo}) tem ${Math.round(tamanho / 1024)} KB. Acima de ${CARTAO_PESADO / 1024} KB o WhatsApp mostra o link sem foto: use um tamanho menor dela.`);
    }
  }

  /** Um endereço citado na página: existe? Com a maiúscula certa? A âncora existe? */
  const confereEndereco = (cru, onde) => {
    let alvo = cru.trim();
    const oficial = alvo === SITE || alvo.startsWith(`${SITE}/`);
    if (oficial) alvo = alvo.slice(SITE.length) || '/';
    if (/^(https?:|\/\/|mailto:|tel:|data:|blob:)/i.test(alvo)) return;
    if (alvo === RECEPTOR && arquivos.has(`${RECEPTOR.slice(1)}.php`)) return;       // não é página: é o programa que recebe o currículo
    const [caminho, ancora] = alvo.split('#');
    let limpo;
    try { limpo = decodeURI(caminho.split('?')[0]); } catch { erro(`${onde} "${cru}" tem um sinal de % fora do lugar.`); return; }
    if (limpo && !limpo.startsWith('/')) { erro(`${onde} "${cru}" precisa começar com / (caminho desde a raiz do site).`); return; }
    const destino = limpo || endereco, arquivo = arquivoDoEndereco(destino);
    if (!arquivos.has(arquivo)) {
      const parecido = [...arquivos].find((a) => a.toLowerCase() === arquivo.toLowerCase());
      if (parecido) erro(`${onde} "${cru}" tem maiúscula ou minúscula trocada: o arquivo é ${parecido}.`);
      else if (arquivos.has(`${arquivo}/index.html`)) erro(`${onde} "${cru}" precisa terminar com barra: ${destino}/.`);
      else if (oficial) erro(`${onde} "${cru}" leva a uma página que não existe neste site. Se ela mudou de endereço, use o novo; se não existe mais, deixe só o texto, sem o link.`);
      else erro(`${onde} "${cru}" leva a um endereço que não existe.`);
    } else if (ancora && arquivo.endsWith('.html') && !ids(destino).has(ancora)) erro(`${onde} "${cru}" aponta para #${ancora}, que não existe na página ${destino}.`);
  };

  const fichas = [];
  for (const { nome, atributos: a, dentro } of lista) {
    for (const campo of COM_ENDERECO) if (a[campo]) confereEndereco(a[campo], nome === 'a' ? 'o link' : `<${nome}> com`);
    for (const campo of COM_LISTA) if (a[campo]) a[campo].split(',').forEach((p) => confereEndereco(p.trim().split(/\s+/)[0], `<${nome}> com`));
    if (nome === 'meta' && a.property === 'og:image' && a.content) confereEndereco(a.content, 'a imagem de compartilhar');
    // alt="" diz ao leitor de tela que a foto é só enfeite. Num texto do blog, isso precisa estar marcado de propósito: quem confere é blog.mjs
    if (nome === 'img' && !('alt' in a)) erro(`a imagem ${a.src || a['data-src'] || ''} está sem descrição (alt).`);

    for (const campo of nome === 'link' && !LINK_QUE_CARREGA.test(a.rel ?? '') ? [] : CARREGA[nome] ?? []) {
      const deOutroSite = (a[campo] ?? '').split(',').map((p) => p.trim().split(/\s+/)[0]).filter(deFora), fora = deOutroSite.find((p) => !permitido(p));
      const medidor = deOutroSite.find(medidorEm);
      if (medidor) erro(`<${nome}> carrega um programa de medição (${medidor}). ${MEDIDOR_FORA_DO_LUGAR}`);
      else if (fora) erro(`<${nome}> carrega algo de outro site (${fora}) que não está na lista scriptsDeFora do package.json. Guarde o arquivo em publico/ ou, se for um serviço que precisa ser de fora, ponha o endereço na lista.`);
    }
    if (nome === 'script' && a.type === 'application/ld+json') {
      try { fichas.push(JSON.parse(dentro)); } catch { erro('os dados para o Google (JSON-LD) estão com erro de escrita.'); }
    } else if (nome === 'script' && dentro) {
      const fora = [...dentro.matchAll(/["'`]((?:https?:)?\/\/[\w.-]+\.[a-z]{2,}[^"'`\s]*)/gi)].map((m) => m[1]).find((e) => deFora(e) && !permitido(e) && !/www\.w3\.org/.test(e));
      const medidor = medidorEm(dentro);
      if (medidor) erro(`tem um programa de medição escrito na própria página (${medidor}). ${MEDIDOR_FORA_DO_LUGAR}`);
      else if (fora) aviso(`tem um programa escrito na própria página que fala com outro site (${fora}). Se é um serviço conhecido, ponha o endereço na lista scriptsDeFora do package.json.`);
    }
  }

  confereMedicao(lista, { medicao }, erro);
  rastros(html).forEach(erro);
  const texto = textoVisivel(html), lido = `${texto} ${lista.map((e) => e.atributos.alt ?? '').join(' ')}`;
  confereFichas(fichas, { texto, confereEndereco }, erro);
  if (/(foto|imagem|ilustra[çc][ãa]o|texto|vers[ãa]o|p[áa]gina) provis[óo]ri[ao]/i.test(lido)) erro('fala em foto, imagem ou texto "provisória", que é rastro da construção do site.');
  // sozinha, a palavra pode ser assunto de obra (instalação provisória)
  else if (!textoDoBlog && /provis[óo]ri[ao]/i.test(lido)) aviso('usa a palavra "provisória". Se for uma sobra da construção do site, tire.');
  const estragada = LETRA_ESTRAGADA.exec(lido)?.[0];
  if (estragada) erro(`tem letra trocada por sinal estranho, em "${estragada.trim()}". O arquivo foi salvo com os acentos estragados: ache o trecho, escreva as letras certas e salve em UTF-8.`);
  const simples = MARCA_SIMPLES.exec(texto);
  if (simples) erro(`mostra "${simples[0]}" para quem lê: a marca se escreve com duas chaves, {{ }}.`);
  if (textoDoBlog) {
    const solto = MARKDOWN_SOLTO.map((r) => r.exec(texto)?.[0]).find(Boolean);
    if (solto) erro(`mostra sinais de escrita para quem lê, perto de "${solto.trim()}". Confira ali o link, a foto, a tabela ou o negrito: algum sinal ficou sem par ou fora da linha.`);
  }
  // a lista do blog e os cartões "Leia também" repetem títulos de outros textos: cada um é conferido na própria página
  if (!textoAntigo && endereco !== '/blog/') {
    const proprio = textoDoBlog ? textoVisivel(/<article>[\s\S]*<\/article>/.exec(html)?.[0] ?? html) : texto;
    const achados = new Set([...proprio.matchAll(EXAGERO)].map((m) => m[0].toLowerCase()));
    if (achados.size) aviso(`usa ${[...achados].map((p) => `"${p}"`).join(', ')}. A Udiaço não se apresenta assim; troque por um fato.`);
  }
  return { titulo, descricao: meta('description') };
}
