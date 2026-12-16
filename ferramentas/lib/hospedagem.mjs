// Os arquivos que dizem à hospedagem como entregar o site: segurança, o que fica fora do Google, por quanto tempo o navegador guarda cada
// coisa e para onde vão os endereços antigos. Saem todos daqui, na montagem, e nenhum se edita à mão. São de três hospedagens:
//   Cloudflare (hospedagem-cloudflare.mjs): _headers e _redirects, e o wrangler.json, na raiz do projeto, que diz como publicar
//   Apache, o servidor comum (hospedagem-apache.mjs): .htaccess e, com o formulário do currículo ligado, api/curriculo.php
//   Vercel (hospedagem-vercel.mjs): hospedagem/vercel/vercel.json, com tudo
// Os da Cloudflare e os do Apache ficam juntos em pronto/, e nenhum vai ao ar na hospedagem errada: o .assetsignore tira os do Apache do que
// sobe para a Cloudflare; o envio ao servidor (sftp.mjs) pula os da Cloudflare; e, se alguém copiar a pasta inteira à mão, o .htaccess não os
// mostra. O da Vercel fica fora de pronto/ e só se junta ao site na pasta que sobe para ela, sem os das outras duas (pastaDaVercel, aqui).
// O vercel.json da raiz do projeto é outro, escrito à mão: é uma trava, para a Vercel não publicar o projeto em vez do site.
import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONFIGURACAO, RAIZ, SITE } from './caminhos.mjs';
import { regraDeSeguranca } from './csp.mjs';
import { htaccess, receptorEmPhp } from './hospedagem-apache.mjs';
import { configuracao, headers, redirects } from './hospedagem-cloudflare.mjs';
import { configuracaoDaVercel } from './hospedagem-vercel.mjs';

/** Onde o formulário do currículo é recebido, na Cloudflare e no Apache (na Vercel não há quem receba). É o que se escreve em conteudo/contatos.json para ligar o envio. */
export const RECEPTOR = '/api/curriculo';
/** Os que só servem à Cloudflare. No Apache seriam arquivos comuns, à vista de quem soubesse o nome. */
export const SO_DA_CLOUDFLARE = ['_headers', '_redirects', '.assetsignore'];
/** Onde a montagem grava o vercel.json do site. */
const DA_VERCEL = join(RAIZ, 'hospedagem', 'vercel', 'vercel.json');

/**
 * As pastas em que o navegador pode guardar o arquivo por um ano sem perguntar de novo. Só serve porque toda página cita esses arquivos com
 * a impressão digital no fim (?v=...): arquivo trocado é endereço novo. O conferir barra a citação sem ela.
 */
export const GUARDADAS = ['/css/', '/js/', '/img/', '/video/', '/fontes/', '/entrada/', '/dados/'];

/**
 * O que vai em toda resposta. O Strict-Transport-Security é de um dia, e só deste endereço: errar nele tranca o visitante para fora. A Vercel é a
 * exceção: nos desvios, inclusive no do www, ela manda o dela, de dois anos, e nada daqui muda isso. Na raiz, a página seguinte volta a um dia; no
 * www, não há página seguinte (guias/COLOCAR-NO-AR.md, V11).
 */
export const seguranca = ({ medicao, contatos }) => ({
  'Content-Security-Policy': regraDeSeguranca({ medicao, contatos }),
  'Strict-Transport-Security': 'max-age=86400',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
});

/** O receptor do currículo é nosso, e está ligado? (O envio também pode ser para um serviço em outro site, e aí não há o que publicar.) */
const recebeCurriculo = (contatos) => contatos.curriculo.envio === RECEPTOR;

/**
 * O que os dois receptores precisam saber: as regras de hospedagem/curriculo/regras.json, as unidades e as vagas das listas do formulário, o
 * e-mail do RH e o remetente, que é deste domínio.
 */
function doCurriculo(contatos, listas) {
  const { _leia, ...regras } = JSON.parse(readFileSync(join(RAIZ, 'hospedagem', 'curriculo', 'regras.json'), 'utf8'));
  const { usuario, nome } = regras.remetente;
  return { ...regras, ...listas, destino: contatos.curriculo.email, remetente: { nome, email: `${usuario}@${new URL(SITE).hostname}` } };
}

/**
 * `carimba`: põe o ?v= nos arquivos citados. `listas`: as do formulário do currículo (vagas.mjs). Devolve { arquivos, wrangler, vercel, seguranca }: o que entra em
 * pronto/, por nome; o texto do wrangler.json e o do vercel.json; e os cabeçalhos de segurança, para a conferência.
 * O site está no ar ou ainda no endereço provisório? Quem diz é trocadoEm, no package.json, que o npm run hospedagem preenche.
 */
export function montaHospedagem({ antigos, medicao, contatos, listas, carimba }) {
  const cabecalhos = seguranca({ medicao, contatos }), curriculo = recebeCurriculo(contatos) ? doCurriculo(contatos, listas) : null;
  return {
    arquivos: new Map(Object.entries({
      _headers: headers({ seguranca: cabecalhos, guardadas: GUARDADAS }),
      _redirects: carimba(redirects(antigos)),
      '.assetsignore': '# O que é do servidor comum e não sobe para a Cloudflare.\n.htaccess\n/api/\n',
      '.htaccess': htaccess({ seguranca: cabecalhos, antigos, receptor: curriculo && RECEPTOR }),
      ...(curriculo && receptorEmPhp(curriculo, RECEPTOR))
    }).map(([nome, texto]) => [nome, { texto }])),
    wrangler: configuracao({ noAr: Boolean(CONFIGURACAO.trocadoEm), curriculo }),
    vercel: carimba(configuracaoDaVercel({ seguranca: cabecalhos, guardadas: GUARDADAS, antigos })),
    seguranca: cabecalhos
  };
}

/** Junta os arquivos da hospedagem ao site que vai para pronto/ e grava o wrangler.json e o vercel.json. O npm run ver não passa por aqui: não precisa deles. */
export function comHospedagem({ saida, hospedagem }) {
  writeFileSync(join(RAIZ, 'wrangler.json'), hospedagem.wrangler);
  writeFileSync(DA_VERCEL, hospedagem.vercel);
  return new Map([...saida, ...hospedagem.arquivos]);
}

/** Faz em `pasta`, que nasce vazia, o que sobe para a Vercel: o site de `pronto`, sem o que é das outras hospedagens, e o vercel.json. */
export function pastaDaVercel(pronto, pasta) {
  mkdirSync(pasta, { recursive: true });
  for (const nome of readdirSync(pronto)) if (![...SO_DA_CLOUDFLARE, '.htaccess', 'api'].includes(nome)) cpSync(join(pronto, nome), join(pasta, nome), { recursive: true });
  cpSync(DA_VERCEL, join(pasta, 'vercel.json'));
}
