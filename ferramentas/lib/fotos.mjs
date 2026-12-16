// As fotos do site. Cada foto mora em publico/img com o tamanho no nome: prod-malha-800.webp (obrigatória), prod-malha-1200.webp (celular
// de tela fina, só na capa dos textos do blog) e prod-malha-1600.webp (tela grande, quando existe). Nos dados se escreve só 'prod-malha'.
import { closeSync, openSync, readSync, statSync } from 'node:fs';
import { h, Html } from './marcas.mjs';
import { para } from './erros.mjs';

/** Os tamanhos de uma foto, do menor ao maior. O do meio só existe para foto mais larga que ele. */
export const TAMANHOS = [800, 1200, 1600];
/** Com mais que isso, em bytes, o WhatsApp mostra o link sem a foto do cartão de compartilhar. */
export const CARTAO_PESADO = 600 * 1024;
/** Quanto da tela ocupa uma foto no meio de um texto do blog: a coluna de leitura tem 692 pontos. */
const NA_LEITURA = '(min-width:760px) 692px, 94vw';

/** Largura e altura escritas dentro do próprio arquivo .webp: sem elas no HTML, a página pula enquanto a foto baixa. */
export function medidas(arquivo) {
  const b = Buffer.alloc(30);
  const f = openSync(arquivo, 'r');
  readSync(f, b, 0, 30, 0);
  closeSync(f);
  const tipo = b.toString('latin1', 12, 16);
  if (b.toString('latin1', 8, 12) !== 'WEBP') return null;
  if (tipo === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (tipo === 'VP8L') { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
  if (tipo === 'VP8X') return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
  return null;
}

/** 'blog/laje-1600.webp' vira 'blog/laje' */
const semTamanho = (nome) => String(nome).replace(/(-(?:800|1200|1400|1600|2400))?(\.\w+)?$/, '');

export function fotografo(arquivos) {
  const endereco = (nome, largura) => `/img/${nome}-${largura}.webp`;
  const tem = (nome, largura = 800) => arquivos.has(endereco(nome, largura));
  /** O fim da frase de erro de uma foto que falta: "falta publico/img/x-800.webp. ..." e como resolver. */
  function falta(nome) {
    const limpo = semTamanho(nome);
    if (limpo !== nome && tem(limpo)) return `o nome se escreve sem o tamanho e sem o final: "${limpo}".`;
    const crua = [...arquivos.keys()].find((a) => /\.(jpe?g|png|webp)$/.test(a) && a.slice(a.lastIndexOf('/') + 1).replace(/\.\w+$/, '') === limpo);
    return `falta publico${endereco(nome, 800)}. ${crua ? `Existe publico${crua}; para pôr no tamanho e no formato do site, rode` : 'Com a foto no computador, rode'} npm run preparar-foto -- ${crua ? `publico${crua}` : '"caminho da foto"'} ${limpo}`;
  }
  const maior = (nome) => endereco(nome, tem(nome, 1600) ? 1600 : 800);
  /** A foto do cartão de compartilhar: a maior que o WhatsApp aceita. */
  const doCartao = (nome) => [1600, 1200].filter((l) => tem(nome, l)).map((l) => endereco(nome, l)).find((f) => statSync(arquivos.get(f).origem).size <= CARTAO_PESADO) ?? endereco(nome, 800);

  function medida(src) {
    const m = medidas(arquivos.get(src).origem);
    if (!m) para(`publico${src} não é uma foto .webp de verdade. Converta a foto de novo.`);
    return m;
  }

  /** As opções de tamanho da foto, para o navegador escolher. A largura vem do arquivo: numa foto em pé, o 800 do nome pode ser a altura. */
  const opcoes = (nome, sizes, larguras = TAMANHOS) => h` srcset="${larguras.filter((l) => tem(nome, l)).map((l) => `${endereco(nome, l)} ${medida(endereco(nome, l)).w}w`).join(', ')}" sizes="${sizes}"`;

  /**
   * O <img> completo. `sizes` diz quanto da tela a foto ocupa; sem ele, só a de 800 é usada (cartão, miniatura).
   * `primeira`: a foto do alto da página, que baixa antes de tudo; as outras esperam chegar perto da tela.
   * `grande`: a capa de um texto do blog. Usa as medidas da de 1600 e oferece a do meio, para o celular não baixar a maior.
   * `recorte`: que parte aparece quando o lugar corta a foto, como "50% 90%" (da esquerda, do alto); sem ele, o meio.
   */
  function foto(nome, { alt = '', sizes = '', primeira = false, grande = false, recorte = '' } = {}) {
    if (!tem(nome)) para(falta(nome));
    const base = grande ? maior(nome) : endereco(nome, 800);
    const m = medida(base);
    const srcset = sizes && opcoes(nome, sizes, TAMANHOS.filter((l) => grande || l !== 1200));
    return h`<img src="${base}"${srcset} width="${m.w}" height="${m.h}" alt="${alt}"${recorte && h` style="object-position:${recorte}"`} ${new Html(primeira ? 'fetchpriority="high"' : 'loading="lazy"')} decoding="async">`;
  }

  /**
   * Foto no meio de um texto do blog. Vale o nome curto, como na capa (blog/laje-da-escola), ou o caminho do arquivo
   * (/img/blog/laje-da-escola-1600.webp, /img/blog/x.webp). Quando a foto tem mais de um tamanho, o navegador escolhe.
   */
  function avulsa(src, alt) {
    if (/^https?:/i.test(src)) para(`a foto ${src} está em outro site. Baixe a foto e rode npm run preparar-foto -- "caminho da foto" blog/nome-da-foto`);
    const escrito = src.replace(/^\/?(?:publico\/)?(?:img\/)?/, ''), nome = semTamanho(escrito);
    const sozinha = [`/img/${escrito}`, `/img/${escrito}.webp`].find((a) => arquivos.has(a));
    if (!tem(nome) && !sozinha) para(`a foto ${src} não existe: ${falta(nome)}`);
    const base = tem(nome) ? maior(nome) : sozinha, m = medidas(arquivos.get(base).origem);
    return h`<img src="${base}"${tem(nome) && opcoes(nome, NA_LEITURA)}${m && h` width="${m.w}" height="${m.h}"`} alt="${alt}" loading="lazy" decoding="async">`;
  }
  return { foto, avulsa, tem, falta, doCartao };
}
