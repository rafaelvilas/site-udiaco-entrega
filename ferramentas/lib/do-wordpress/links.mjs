// Os links de um texto do WordPress, já com o endereço que valem no site novo.
//   para o próprio site   caminho desde a raiz (/comprar-aco/), com o endereço novo, sem passar por redirecionamento;
//   para fora             o endereço limpo: sem utm_, sem o embrulho do Google e sem o encurtador;
//   sem destino           vira texto comum, e um aviso conta qual foi.
import { SITE } from '../caminhos.mjs';

const DOMINIO = new URL(SITE).hostname.replace(/^www\./, '');
const DO_SITE = new RegExp(`^(?:https?:)?//(?:www\\.)?${DOMINIO.replaceAll('.', '\\.')}(?=[/?#]|$)`, 'i');
const DE_CAMPANHA = /^(?:utm_\w+|fbclid|gclid|mc_[ce]id|_ga)$/i;

// os encurtados que existem nos textos, com o destino que cada um tem de verdade
const ENCURTADOS = {
  '2ClVdnb': '/', '2RnYPdp': '/', '2RcWAsr': '/produtos/', '2RncVeZ': '/produtos/', '2STPvOE': '/produtos/', '2SQFLoe': '/contato/', '2SXj5my': '/orcamento/',
  '2SVXtXn': '/corte-e-dobra/', '2STP9ri': '/cronograma-de-obras/',
  '2X1Z2Jj': 'mapa', '2X3QuBD': 'mapa', '2X4lpO1': 'mapa', '2X6pcKK': 'mapa', '2X9IGOF': 'mapa', '2XaaTVq': 'mapa'      // a unidade, no mapa do Google
};
// as páginas de campanha que só serviam para pedir orçamento ou falar com a empresa
const PEDIDO_ANTIGO = new RegExp(`^https?://materiais\\.${DOMINIO.replaceAll('.', '\\.')}/(?:links|orcamento-direto)/?$`, 'i');
const NO_MAPA = /^https?:\/\/www\.google\.com(?:\.br)?\/(?:search\?.*\btbm=lcl\b|maps\b)/i;

function limpo(cru) {
  let endereco = cru.trim().replace(/^h+t+p+s*:\s*\/\//i, (m) => (/s:/i.test(m) ? 'https://' : 'http://')).replace(/^www\./i, 'https://www.');
  for (let url; /^https?:\/\/(?:www\.)?google\.com(?:\.br)?\/url\?/i.test(endereco); endereco = url.searchParams.get('q') || url.searchParams.get('url') || '') url = new URL(endereco);
  const [antes, ancora] = endereco.split(/#(.*)/s), [caminho, busca] = antes.split(/\?(.*)/s);
  const fica = (busca ?? '').split('&').filter((p) => p && !DE_CAMPANHA.test(p.split('=')[0]));
  return caminho + (fica.length ? `?${fica.join('&')}` : '') + (ancora ? `#${ancora}` : '');
}

/**
 * O `antigo` de um texto, a partir da tabela de endereços antigos. Duas exceções: /historia/ virou o texto "A história da Udiaço", e dentro
 * dele mesmo o link vai para o capítulo da inicial; e o único link para a missão da empresa está na palavra "preservação", que não tem nada a
 * ver com ela: fica sem link.
 */
export const antigoNoTexto = (procura, endereco) => (caminho) => {
  if (caminho === '/missao-visao-e-valores/') return '';
  const novo = procura(caminho)?.para;
  return novo === `/${endereco}/` ? '/#historia' : novo;
};

/**
 * `antigo(caminho)`: o endereço novo de uma página do site antigo (conteudo/enderecos-antigos.csv), ou ''. `existe(caminho)`: a página existe no site novo?
 * `unidades`: os nomes das unidades de hoje. `mortos`: Set de endereços de fora que não respondem mais.
 * Devolve uma função que recebe o endereço e o texto do link e dá o endereço novo, ou '' para virar texto.
 */
export function arrumaLinks({ antigo, existe, unidades = [], mortos = new Set() }, avisa) {
  return (cru, texto) => {
    let endereco = limpo(cru);
    const curto = /^https?:\/\/bit\.ly\/(\w+)/i.exec(endereco)?.[1];
    if (curto && !ENCURTADOS[curto]) { avisa(`o link "${texto}" usa o encurtador (${endereco}). Abra, veja aonde leva e escreva o endereço de verdade.`); return endereco; }
    if (curto) endereco = ENCURTADOS[curto];
    if (endereco === 'mapa' || NO_MAPA.test(endereco)) {
      if (unidades.some((u) => texto.includes(u))) return '/#contato';
      avisa(`o link "${texto}" levava ao mapa de uma unidade que o site novo não tem: ficou só o texto.`);
      return '';
    }
    if (PEDIDO_ANTIGO.test(endereco)) return '/#contato';
    if (mortos.has(endereco)) { avisa(`o link "${texto}" leva a uma página que não existe mais (${endereco}): ficou só o texto.`); return ''; }
    const daqui = endereco.startsWith('/') && !endereco.startsWith('//') ? endereco : DO_SITE.test(endereco) ? endereco.replace(DO_SITE, '') || '/' : '';
    if (!daqui) {
      if (/^(?:https?:\/\/[^/\s]+\.|mailto:|tel:)/i.test(endereco)) return endereco;
      avisa(`o link "${texto}" tem um endereço que não funciona (${cru}): ficou só o texto.`);
      return '';
    }
    const [, pagina, resto] = /^([^?#]*)(.*)$/.exec(daqui), caminho = pagina.replace(/\/*$/, '/');
    const novo = antigo(caminho);
    if (novo) return novo;
    if (existe(caminho)) return caminho + resto;
    avisa(`o link "${texto}" leva a ${caminho}, que não existe no site novo: ficou só o texto. Se a página mudou de endereço, acrescente uma linha em conteudo/enderecos-antigos.csv.`);
    return '';
  };
}
