// O servidor do "npm run ver": entrega a pasta montada como a hospedagem entrega. Endereço sem a barra final é levado ao certo, endereço
// errado mostra a 404 do site (também quando só a maiúscula está trocada), endereço do site antigo leva ao novo, como manda a tabela
// conteudo/enderecos-antigos.csv, e vídeo vai em pedaços, como o iPhone pede.
import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { setTimeout as espera } from 'node:timers/promises';
import { codigoDosAntigos, leEnderecosAntigos, procuraAntigo } from './enderecos-antigos.mjs';

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.mp4': 'video/mp4', '.woff2': 'font/woff2'
};
const MONTAGEM = '/__montagem';

// Só no computador de quem edita: a página pergunta a cada segundo se o site foi montado de novo e, se foi, se atualiza. É uma pergunta
// curta, e não uma ligação aberta: o navegador só mantém seis ligações por endereço, e com seis abas abertas nada mais carregava.
const recarrega = (montagem) => `<script>(() => {
  const ve = async () => {
    if (document.hidden) return;
    try { if (await (await fetch('${MONTAGEM}')).text() !== '${montagem}') location.reload(); } catch { /* o npm run ver foi encerrado */ }
  };
  setInterval(ve, 1000);
  document.addEventListener('visibilitychange', ve);
})();</script>`;

/** Lê um arquivo da pasta. No meio de uma montagem ele pode estar sendo trocado: tenta de novo por meio segundo. */
async function le(arquivo) {
  for (let vez = 1; ; vez++) {
    try { return await readFile(arquivo); } catch (erro) { if (vez === 6) throw erro; await espera(100); }
  }
}

/** O endereço novo, com o que vinha depois do ? no antigo: é o que diz de que anúncio a pessoa veio. */
function destino(para, pedido) {
  const [antes, trecho] = para.split('#'), busca = /\?.*$/.exec(pedido)?.[0] ?? '';
  return encodeURI(antes) + (antes.includes('?') ? '' : busca) + (trecho ? `#${trecho}` : '');
}

export function servidor(pasta) {
  let arquivos = new Set(), montagem = '', antigo = () => undefined;
  /** Relê o que existe na pasta. Com a lista, maiúscula trocada dá 404 aqui também, e não só na hospedagem. */
  const atualiza = () => {
    arquivos = new Set(readdirSync(pasta, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
      .map((f) => join(f.parentPath ?? f.path, f.name).slice(pasta.length).replaceAll('\\', '/')));
    // a tabela pode ter sido salva de novo, com erro, depois desta montagem: vale a anterior, e a montagem seguinte mostra o erro
    try { antigo = procuraAntigo(leEnderecosAntigos()); } catch { /* fica a que estava */ }
    montagem = String(Date.now());
  };

  const pagina = async (res, codigo, arquivo) => {
    const desta = montagem, html = (await le(join(pasta, arquivo))).toString('utf8').replace('</body>', `${recarrega(desta)}\n</body>`);
    res.writeHead(codigo, { 'content-type': TIPOS['.html'], 'cache-control': 'no-store' }).end(html);
  };

  async function responde(req, res) {
    let caminho;
    try { caminho = decodeURIComponent(req.url.split('?')[0]); } catch { caminho = '/endereço malformado'; }
    if (caminho === MONTAGEM) { res.writeHead(200, { 'content-type': TIPOS['.txt'], 'cache-control': 'no-store' }).end(montagem); return; }
    const regra = antigo(caminho);
    if (regra) { res.writeHead(codigoDosAntigos(), { location: destino(regra.para, req.url), 'cache-control': 'no-store' }).end(); return; }
    const arquivo = caminho.endsWith('/') ? `${caminho}index.html` : caminho;
    if (!arquivos.has(arquivo)) {                    // a lista só tem o que está dentro da pasta: pedido com ../ não passa daqui
      if (arquivos.has(`${caminho}/index.html`)) res.writeHead(301, { location: destino(`${caminho}/`, req.url), 'cache-control': 'no-store' }).end();
      else if (arquivos.has('/404.html')) await pagina(res, 404, '/404.html');
      else res.writeHead(404).end();
      return;
    }
    if (arquivo.endsWith('.html') && !arquivo.startsWith('/anatomia/')) { await pagina(res, 200, arquivo); return; }

    const corpo = await le(join(pasta, arquivo));
    const cabecalho = { 'content-type': TIPOS[extname(arquivo)] ?? 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': 'no-store' };
    const pedaco = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
    if (!pedaco || (!pedaco[1] && !pedaco[2])) { res.writeHead(200, { ...cabecalho, 'content-length': corpo.length }).end(corpo); return; }
    const inicio = pedaco[1] ? Number(pedaco[1]) : Math.max(0, corpo.length - Number(pedaco[2]));
    const fim = pedaco[1] && pedaco[2] ? Math.min(Number(pedaco[2]), corpo.length - 1) : corpo.length - 1;
    if (inicio > fim) { res.writeHead(416, { 'content-range': `bytes */${corpo.length}` }).end(); return; }
    res.writeHead(206, { ...cabecalho, 'content-range': `bytes ${inicio}-${fim}/${corpo.length}`, 'content-length': fim - inicio + 1 }).end(corpo.subarray(inicio, fim + 1));
  }

  // um arquivo que não se deixa ler dá erro só naquele pedido; o "npm run ver" continua de pé
  const http = createServer((req, res) => responde(req, res).catch(() => {
    if (!res.headersSent) res.writeHead(503, { 'content-type': TIPOS['.txt'], 'cache-control': 'no-store' });
    res.end('O site está sendo montado. Atualize a página daqui a um instante.');
  }));

  return {
    http,
    /** Chamada depois de cada montagem que deu certo. */
    montou: atualiza,
    /** Abre na porta pedida; se estiver ocupada e `procura`, tenta as 20 seguintes. Devolve a porta. */
    abre: (porta, procura) => new Promise((ok, falhou) => {
      const tenta = (p) => http.listen(p, '127.0.0.1');
      http.on('listening', () => ok(http.address().port));
      http.on('error', (erro) => (erro.code === 'EADDRINUSE' && procura && erro.port < porta + 20 ? tenta(erro.port + 1) : falhou(erro)));
      tenta(porta);
    })
  };
}
