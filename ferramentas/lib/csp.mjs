// A regra de segurança do site (o cabeçalho Content-Security-Policy): diz ao navegador de que endereços a página pode carregar coisas. Sai
// daqui para os arquivos da hospedagem. O que entra de fora é o que conteudo/medicao.json libera (com a medição desligada, nada), o que está
// em scriptsDeFora, no package.json, e o endereço que recebe o currículo, se for em outro site. Ferramenta nova no Gerenciador de Tags só
// funciona depois de ganhar uma linha aqui.
import { CONFIGURACAO, SITE } from './caminhos.mjs';

const TABELA = {
  base: { // Gerenciador de Tags e Google Analytics
    script: ['https://www.googletagmanager.com'],
    img: ['https://www.googletagmanager.com', 'https://*.google-analytics.com', 'https://*.google.com', 'https://*.google.com.br', 'https://*.g.doubleclick.net'],
    connect: ['https://www.googletagmanager.com', 'https://*.google-analytics.com', 'https://*.google.com', 'https://*.google.com.br', 'https://*.g.doubleclick.net', 'https://pagead2.googlesyndication.com'],
    frame: ['https://www.googletagmanager.com']
  },
  googleAds: {
    script: ['https://www.googleadservices.com', 'https://www.google.com', 'https://googleads.g.doubleclick.net'],
    img: ['https://www.googleadservices.com', 'https://pagead2.googlesyndication.com'],
    connect: ['https://www.googleadservices.com', 'https://ad.doubleclick.net']
  },
  meta: {
    script: ['https://connect.facebook.net'], img: ['https://www.facebook.com'], connect: ['https://www.facebook.com', 'https://connect.facebook.net'],
    frame: ['https://www.facebook.com'], form: ['https://www.facebook.com']    // o pixel manda os eventos grandes por um formulário escondido
  },
  linkedin: {
    script: ['https://snap.licdn.com'],
    img: ['https://px.ads.linkedin.com', 'https://px4.ads.linkedin.com', 'https://www.linkedin.com'],
    connect: ['https://px.ads.linkedin.com', 'https://px4.ads.linkedin.com', 'https://www.linkedin.com']
  },
  microsoft: { script: ['https://bat.bing.com'], img: ['https://bat.bing.com', 'https://bat.bing.net'], connect: ['https://bat.bing.com', 'https://bat.bing.net'] },
  etiquetaHtml: { script: ["'unsafe-inline'"] },
  modoDeVisualizacao: { // a janela de teste do Gerenciador de Tags
    script: ['https://tagmanager.google.com'], style: ['https://www.googletagmanager.com', 'https://tagmanager.google.com', 'https://fonts.googleapis.com'],
    img: ['https://ssl.gstatic.com', 'https://www.gstatic.com'], font: ['data:', 'https://fonts.gstatic.com']
  }
};

/** A origem de um endereço em outro site (https://exemplo.com), ou nada. */
const origemDeFora = (endereco) => [new URL(endereco, SITE).origin].filter((o) => o !== new URL(SITE).origin);

export function regraDeSeguranca({ medicao, contatos }) {
  const liberados = Object.entries(TABELA).filter(([nome]) => nome === 'base' || medicao.liberar[nome]).map(([, grupo]) => grupo);
  const servicos = CONFIGURACAO.scriptsDeFora.flatMap(origemDeFora), rh = origemDeFora(contatos.curriculo.envio);
  const grupos = [
    ...(medicao.ligada ? liberados : []),
    { script: servicos, style: servicos, img: servicos, connect: servicos, frame: servicos },
    { connect: rh, form: rh }
  ];
  const linha = (nome, tipo, ...nossos) => [nome, ...new Set([...nossos, ...grupos.flatMap((g) => g[tipo] ?? [])])].join(' ');
  const quadros = linha('frame-src', 'frame');
  return [
    "default-src 'self'",
    linha('script-src', 'script', "'self'"), "script-src-attr 'none'",
    linha('style-src', 'style', "'self'", "'unsafe-inline'"),
    linha('font-src', 'font', "'self'"),
    linha('img-src', 'img', "'self'", 'data:', 'blob:'),
    linha('connect-src', 'connect', "'self'"),
    quadros === 'frame-src' ? "frame-src 'none'" : quadros,
    "media-src 'self' blob:", "object-src 'none'", "base-uri 'self'", "frame-ancestors 'none'",
    linha('form-action', 'form', "'self'"), 'upgrade-insecure-requests'
  ].join('; ');
}
