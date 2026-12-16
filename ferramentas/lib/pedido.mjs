// Pede uma página a um servidor e devolve a resposta como ela veio, sem seguir redirecionamento. Diz quem é: a Cloudflare barra, no endereço
// provisório, o programa que não se apresenta. E pede a página como ela é: nas provas, a Vercel põe nela uma barra de comentários, menos para
// quem manda x-vercel-skip-toolbar.
import http from 'node:http';
import https from 'node:https';

const NOME = 'conferencia-do-site/1.0';

/**
 * Devolve { codigo, cabecalhos, corpo }. `em` ("127.0.0.1:8443", ou { http, https }, um para cada): manda o pedido a esse servidor, como se
 * fosse o do endereço, e aceita o certificado dele. É como se prova o site num servidor que ainda não é o oficial. `de`: o endereço de
 * internet de quem pede, nas provas com um servidor neste mesmo computador.
 */
export function pede(endereco, { metodo = 'GET', cabecalhos = {}, corpo, em, de } = {}) {
  const url = new URL(endereco), seguro = url.protocol === 'https:', outro = em?.[seguro ? 'https' : 'http'] ?? em;
  const [host, port] = outro ? outro.split(':') : [url.hostname, url.port || (seguro ? 443 : 80)];
  return new Promise((ok, falha) => {
    const pedido = (seguro ? https : http).request({
      host, port, method: metodo, path: url.pathname + url.search, timeout: 30000, localAddress: de,
      headers: { Host: url.host, 'User-Agent': NOME, 'x-vercel-skip-toolbar': '1', ...cabecalhos },
      ...(seguro && { servername: url.hostname, rejectUnauthorized: !em })
    }, (r) => {
      const partes = [];
      r.on('data', (d) => partes.push(d)).on('error', falha).on('end', () => ok({ codigo: r.statusCode, cabecalhos: r.headers, corpo: Buffer.concat(partes) }));
    });
    pedido.on('timeout', () => pedido.destroy(new Error('não respondeu em 30 segundos'))).on('error', falha).end(corpo);
  });
}
