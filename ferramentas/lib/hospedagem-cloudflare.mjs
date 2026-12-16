// Os arquivos da Cloudflare: _headers, _redirects e wrangler.json. O programa dela só avisa quando uma linha não serve, e publica sem a linha;
// por isso o confere-hospedagem.mjs lê o resultado e barra. Regras dela que valem aqui:
// - _headers: uma linha de endereço, e embaixo, recuado, o que a resposta leva. Vale tudo o que casar, do geral para o específico, e o mesmo
//   nome em dois blocos se soma, com vírgula. O endereço só tem o caminho: o ?v= não aparece.
// - _redirects: "de para código". Casa letra por letra, com ou sem a barra do fim; por isso cada endereço antigo tem duas linhas. Os que
//   terminam em * vêm por último. Numa linha com *, ela corta o # do destino (visto no ar em 16/12/2026); numa linha fixa, não. Por isso
//   /categoria/nome/ também tem a sua linha fixa, e só os endereços de dentro dela chegam ao blog sem o assunto escolhido.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ, SITE } from './caminhos.mjs';
import { emOrdem } from './enderecos-antigos.mjs';

const AVISO = '# Gerado pela montagem (npm run montar). Não se edita: a próxima montagem escreve por cima. De onde sai: ferramentas/lib/hospedagem.mjs\n';

export function headers({ seguranca, guardadas }) {
  const blocos = [
    ['/*', seguranca],
    ...guardadas.map((pasta) => [`${pasta}*`, { 'Cache-Control': 'public, max-age=31536000, immutable' }]),
    // os desenhos dos produtos são pedaços de página: abertos sozinhos, não servem a quem vem do Google
    ['/anatomia/*', { 'X-Robots-Tag': 'noindex' }],
    ['/feed.xml', { 'X-Robots-Tag': 'noindex, follow' }],
    // o endereço provisório e os de prova, que são cópias do site
    ['https://:versao.:conta.workers.dev/*', { 'X-Robots-Tag': 'noindex' }]
  ];
  return AVISO + blocos.map(([onde, linhas]) => `\n${onde}\n${Object.entries(linhas).map(([nome, valor]) => `  ${nome}: ${valor}\n`).join('')}`).join('');
}

export function redirects({ regras, codigo }) {
  const semBarra = (endereco) => endereco.replace(/\/\*?$/, ''), ordem = emOrdem(regras);
  const linhas = [
    ...ordem.flatMap((r) => [...new Set([r.grupo ? `${semBarra(r.de)}/` : r.de, semBarra(r.de)])].map((de) => [de, r.para])),
    ...ordem.filter((r) => r.grupo).map((r) => [r.de, r.para])
  ];
  // /tag/ e /tag/* podem ter cada um a sua linha na tabela, e os dois valem para /tag: fica a do endereço exato, que é como a Cloudflare faria
  const vistas = new Set();
  return `${AVISO}\n${linhas.filter(([de]) => !vistas.has(de) && vistas.add(de)).map(([de, para]) => `${de} ${para} ${codigo}\n`).join('')}`;
}

/**
 * O wrangler.json. Antes da troca (`noAr` falso), o site abre só num endereço provisório da Cloudflare; depois, no oficial, por uma rota. O
 * provisório continua aberto, fora do Google: é onde se vê a versão até o domínio ser ligado a ela, e depois é onde se vê o
 * site quando o problema está no domínio. Com `curriculo`, entra o programa que recebe o formulário, e só os pedidos a /api/ passam por ele.
 */
export function configuracao({ noAr, curriculo }) {
  const { hostname } = new URL(SITE), { name } = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8'));
  const contador = (name, namespace_id, { envios: limit, segundos: period }) => ({ name, namespace_id, simple: { limit, period } });
  return `${JSON.stringify({
    $schema: './node_modules/wrangler/config-schema.json',
    name,
    compatibility_date: '2026-12-01',
    ...(curriculo && { main: 'hospedagem/curriculo/worker.js' }),
    assets: {
      directory: 'pronto',
      html_handling: 'force-trailing-slash',
      not_found_handling: '404-page',
      ...(curriculo && { binding: 'ASSETS', run_worker_first: ['/api/*'] })
    },
    ...(curriculo && {
      vars: { DESTINO: curriculo.destino, REMETENTE: curriculo.remetente.email, UNIDADES: curriculo.unidades, VAGAS: curriculo.vagas },
      send_email: [{ name: 'CORREIO', destination_address: curriculo.destino }],
      ratelimits: [contador('LIMITE', '1', curriculo.porPessoa.cloudflare), contador('LIMITE_DO_SITE', '2', curriculo.doSite.cloudflare)]
    }),
    // o registro de pedidos guardaria o endereço de internet de quem visita
    observability: { enabled: false },
    // o endereço de prova do ramo rascunho. Vazio: nele o formulário não manda nada ao RH
    previews: {},
    preview_urls: true,
    workers_dev: true,
    ...(noAr && { routes: [{ pattern: `${hostname}/*`, zone_name: hostname }] })
  }, null, 2)}\n`;
}
