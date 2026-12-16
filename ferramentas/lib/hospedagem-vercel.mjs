// O vercel.json, com tudo o que a Vercel precisa saber para entregar o site. Ele não mora em pronto/: entra só na pasta que sobe para ela, na
// hora de publicar (publicar-pelo-github.mjs). O programa da Vercel recusa o arquivo errado, mas não diz que um desvio não casa com endereço
// nenhum. Regras dela que valem aqui:
// - os desvios são lidos de cima para baixo, antes dos arquivos, e o primeiro que casa ganha. Casam letra por letra, com a barra do fim: por
//   isso cada endereço antigo tem duas linhas. O # do destino vale também nos grupos, e o que vem depois do ? segue junto;
// - no endereço de onde se sai, ( ) : + e outros sinais são comandos, e aqui vão com uma \ na frente. No de destino ela não aceita a \: um endereço com
//   esses sinais o conferir barra (confere-hospedagem.mjs);
// - existe um ajuste para a barra do fim (trailingSlash), e ele não serve: roda antes dos desvios, e o endereço antigo sem barra daria dois
//   pulos. No lugar dele, a última linha põe a barra em quem não tem, menos no que é de /api/, no que tem cara de arquivo ou começa
//   com _ (o _headers da Cloudflare, que aqui não existe), e em //outro.site, que levaria a pessoa para fora;
// - nos cabeçalhos, vale tudo o que casar, e o mesmo nome em dois blocos fica com o valor do último.
import { SITE } from './caminhos.mjs';
import { emOrdem } from './enderecos-antigos.mjs';

const semComando = (endereco) => endereco.replace(/[\\():+?*{}]/g, '\\$&');
const linhas = (cabecalhos) => Object.entries(cabecalhos).map(([key, value]) => ({ key, value }));

function desvios({ regras, codigo }) {
  const vistos = new Set();
  return [
    ...emOrdem(regras).flatMap(({ de, para, grupo }) => {
      const semBarra = semComando(de.replace(/\/\*?$/, ''));
      return (grupo ? [`${semBarra}/:resto*`, `${semBarra}/:resto*/`] : [...new Set([semComando(de), semBarra])]).map((source) => ({ source, destination: para, statusCode: codigo }));
    }).filter(({ source }) => !vistos.has(source) && vistos.add(source)),
    { source: String.raw`/:pagina((?!api(?:/|$)|[/\\_])(?:.*/)?[^/.]+)`, destination: '/:pagina/', statusCode: 308 }
  ];
}

/** O texto do vercel.json. `seguranca` e `guardadas`: as mesmas das outras hospedagens. `antigos`: { regras, codigo }. */
export function configuracaoDaVercel({ seguranca, guardadas, antigos }) {
  const { hostname } = new URL(SITE);
  return `${JSON.stringify({
    $schema: 'https://openapi.vercel.sh/vercel.json',
    // o site já vai montado: nada a instalar nem a construir lá. Escrito aqui, vale mais do que estiver no painel do projeto
    framework: null,
    installCommand: null,
    buildCommand: null,
    outputDirectory: null,
    redirects: desvios(antigos),
    headers: [
      { source: '/(.*)', headers: linhas(seguranca) },
      ...guardadas.map((pasta) => ({ source: `${pasta}(.*)`, headers: linhas({ 'Cache-Control': 'public, max-age=31536000, immutable' }) })),
      // os desenhos dos produtos são pedaços de página: abertos sozinhos, não servem a quem vem do Google
      { source: '/anatomia/(.*)', headers: linhas({ 'X-Robots-Tag': 'noindex' }) },
      { source: '/feed.xml', headers: linhas({ 'X-Robots-Tag': 'noindex, follow' }) },
      // tudo o que não é o endereço oficial é cópia do site. A Vercel tira do Google só as provas, e não o provisório
      { source: '/(.*)', missing: [{ type: 'host', value: hostname }], headers: linhas({ 'X-Robots-Tag': 'noindex' }) }
    ]
  }, null, 2)}\n`;
}
