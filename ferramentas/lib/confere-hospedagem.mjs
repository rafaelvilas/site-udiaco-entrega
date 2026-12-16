// A conferência do que vai para a hospedagem. A Cloudflare não recusa uma linha que não lhe serve: pula a linha, dá um aviso que ninguém vê e
// publica assim mesmo. O site ficaria sem a regra de segurança, ou um endereço antigo pararia de funcionar, sem nada na tela. Aqui é erro. A
// Vercel recusa a publicação inteira, e é melhor saber antes.
import { SITE } from './caminhos.mjs';
import { ARQUIVO } from './enderecos-antigos.mjs';
import { GUARDADAS } from './hospedagem.mjs';

const HEADERS = { letras: 2000, blocos: 100 }, REDIRECTS = { letras: 1000, fixas: 2000, gerais: 100 }, HTACCESS = { letras: 8190 }, VERCEL = { regras: 2048, letras: 4096 };
const AO_CLAUDE = 'Mostre esta mensagem ao Claude.';

/** As linhas que valem: [número, texto], sem as vazias e sem os comentários. */
const linhas = (texto) => texto.split('\n').map((l, i) => [i + 1, l.trim()]).filter(([, l]) => l && !l.startsWith('#'));
const compridas = (texto, limite) => linhas(texto).filter(([, l]) => l.length > limite);

/** O _headers, como a Cloudflare o lê. */
export function confereHeaders(texto, erro) {
  for (const [n, l] of compridas(texto, HEADERS.letras)) erro(`_headers, linha ${n}: tem ${l.length} letras, e a Cloudflare ignora a que passa de ${HEADERS.letras}. ${/^content-security/i.test(l) ? 'É a regra de segurança, e o site iria ao ar sem ela. Ponha false, em conteudo/medicao.json ("liberar"), na ferramenta de anúncio que saiu de uso, ou tire de scriptsDeFora, no package.json, o serviço que não se usa mais.' : AO_CLAUDE}`);
  const blocos = linhas(texto).filter(([, l]) => /^(\/|https:\/\/)/.test(l));
  if (blocos.length > HEADERS.blocos) erro(`_headers tem ${blocos.length} blocos, e a Cloudflare só lê os ${HEADERS.blocos} primeiros. ${AO_CLAUDE}`);
  for (const [n, l] of blocos) if (l.split('*').length > 2) erro(`_headers, linha ${n}: "${l}" tem mais de um *, e a Cloudflare ignora o bloco. ${AO_CLAUDE}`);
  for (const [n, l] of linhas(texto)) if (!/^(\/|https:\/\/|! )/.test(l) && !/^[\w-]+: \S/.test(l)) erro(`_headers, linha ${n}: "${l.slice(0, 60)}" não é "Nome: valor", e a Cloudflare ignora a linha. ${AO_CLAUDE}`);
}

/** O _redirects, como a Cloudflare o lê. `existem`: o conjunto do que o site entrega, porque o redirecionamento ganha da página. */
export function confereRedirects(texto, existem, erro) {
  const regras = linhas(texto).map(([n, l]) => ({ n, l, de: l.split(/\s+/)[0] })), vistas = new Map(), fixas = regras.filter((r) => !r.de.includes('*')), gerais = regras.filter((r) => r.de.includes('*'));
  for (const [n, l] of compridas(texto, REDIRECTS.letras)) erro(`_redirects, linha ${n}: tem ${l.length} letras, e a Cloudflare ignora a que passa de ${REDIRECTS.letras}. É o endereço ${l.slice(0, 60)}..., em ${ARQUIVO}.`);
  if (fixas.length > REDIRECTS.fixas) erro(`${ARQUIVO}: a tabela virou ${fixas.length} linhas na hospedagem (cada endereço ocupa duas), e a Cloudflare só lê ${REDIRECTS.fixas}. Junte os parecidos numa linha só, com * no fim.`);
  if (gerais.length > REDIRECTS.gerais) erro(`${ARQUIVO}: a tabela tem ${gerais.length} linhas com * no fim, e a Cloudflare só lê ${REDIRECTS.gerais}. Junte as que levam ao mesmo lugar.`);
  const primeiraGeral = gerais[0]?.n ?? Infinity, atrasada = fixas.find((r) => r.n > primeiraGeral);
  if (atrasada) erro(`_redirects, linha ${atrasada.n}: "${atrasada.de}" vem depois de uma linha com *, e passa a contar no limite das ${REDIRECTS.gerais}. ${AO_CLAUDE}`);
  for (const { n, l, de } of regras) {
    if (vistas.has(de)) erro(`_redirects, linha ${n}: ${de} já está na linha ${vistas.get(de)}, e a Cloudflare ignora a segunda. ${AO_CLAUDE}`);
    else vistas.set(de, n);
    if (/:[a-z]/i.test(de)) erro(`_redirects, linha ${n}: em ${de}, os dois-pontos seguidos de letra valem, na Cloudflare, por qualquer palavra, e a linha levaria embora endereços que não são dela. Tire essa linha de ${ARQUIVO}.`);
    if (existem.has(de)) erro(`_redirects, linha ${n}: ${de} existe no site novo, e ninguém conseguiria abrir essa página. Tire a linha dela de ${ARQUIVO}.`);
    if (!/^\S+ \S+ 30[12]$/.test(l)) erro(`_redirects, linha ${n}: "${l.slice(0, 60)}" não é "de para código", e a Cloudflare ignora a linha. ${AO_CLAUDE}`);
  }
}

/** O vercel.json: os limites da Vercel, a segurança, letra por letra, e o que fica fora do Google. Os desvios são os do _redirects. */
export function confereVercel(texto, seguranca, erro) {
  const { redirects, headers } = JSON.parse(texto), total = redirects.length + headers.length, { hostname } = new URL(SITE);
  if (total > VERCEL.regras) erro(`${ARQUIVO}: a tabela virou ${total} regras na Vercel (cada endereço ocupa duas), e ela só aceita ${VERCEL.regras}. Junte os parecidos numa linha só, com * no fim.`);
  for (const { source, destination } of redirects) for (const l of [source, destination]) if (l.length > VERCEL.letras) erro(`vercel.json: um endereço tem ${l.length} letras, e a Vercel só aceita ${VERCEL.letras}. É o ${l.slice(0, 60)}..., em ${ARQUIVO}.`);
  // sinal que a Vercel lê como comando: na origem, faltou a \ na frente; no destino, ela recusa o arquivo inteiro, ou engole um pedaço do endereço
  for (const { source, destination } of redirects) {
    if (/[():+?*{}]/.test(source.replace(/\\./g, '').replace(/\/:resto\*\/?$|^\/:pagina\(.+\)$/, ''))) erro(`vercel.json: a Vercel leria como comando um sinal do endereço antigo ${source}, em ${ARQUIVO}. ${AO_CLAUDE}`);
    if (/\$\d/.test(destination) || /[:(]/.test(destination.replace(/#.*|^\/:pagina\/$/, ''))) erro(`${ARQUIVO}: o endereço novo ${destination} tem dois-pontos, parêntese ou cifrão, e a Vercel não aceita. Leve à página sem essa parte.`);
  }
  const valor = (onde, nome, deFora = false) => headers.find((h) => h.source === onde && Boolean(h.missing) === deFora)?.headers.find((h) => h.key === nome)?.value;
  for (const [nome, certo] of Object.entries(seguranca)) if (valor('/(.*)', nome) !== certo) erro(`vercel.json está sem a linha ${nome} certa. ${AO_CLAUDE}`);
  const copias = headers.find((h) => h.missing);
  if (valor('/(.*)', 'X-Robots-Tag')) erro(`vercel.json deixa o site inteiro fora do Google. ${AO_CLAUDE}`);
  if (valor('/anatomia/(.*)', 'X-Robots-Tag') !== 'noindex' || !valor('/feed.xml', 'X-Robots-Tag')?.startsWith('noindex') || valor('/(.*)', 'X-Robots-Tag', true) !== 'noindex' || copias.missing[0].value !== hostname) erro(`vercel.json está sem uma das linhas que deixam fora do Google os desenhos soltos, o feed.xml e os endereços de prova. ${AO_CLAUDE}`);
}

/** As regras que os dois arquivos têm de levar: a segurança, letra por letra, e o que fica fora do Google. */
function confereRegras({ _headers, htaccess }, seguranca, erro) {
  for (const [nome, valor] of Object.entries(seguranca)) {
    if (!_headers.includes(`\n/*\n`) || !_headers.includes(`\n  ${nome}: ${valor}\n`)) erro(`_headers está sem a linha ${nome} certa. ${AO_CLAUDE}`);
    if (!htaccess.includes(`\n  Header always set ${nome} "${valor}"\n`)) erro(`.htaccess está sem a linha ${nome} certa. ${AO_CLAUDE}`);
  }
  const foraDoGoogle = [
    ['_headers', _headers, /\n\/anatomia\/\*\n {2}X-Robots-Tag: noindex\n/], ['_headers', _headers, /\n\/feed\.xml\n {2}X-Robots-Tag: noindex/],
    ['_headers', _headers, /\nhttps:\/\/:\w+\.:\w+\.workers\.dev\/\*\n {2}X-Robots-Tag: noindex\n/],
    ['.htaccess', htaccess, /SetEnvIf Request_URI "\^\/\(anatomia\/\|feed\\\.xml\$\)" FORA_DA_BUSCA/], ['.htaccess', htaccess, /SetEnvIfNoCase Host "\^\(\?!.+" FORA_DA_BUSCA/],
    ['.htaccess', htaccess, /Header always set X-Robots-Tag "noindex" env=FORA_DA_BUSCA/]
  ];
  for (const [nome, texto, regra] of foraDoGoogle) if (!regra.test(texto)) erro(`${nome} está sem uma das linhas que deixam fora do Google os desenhos soltos, o feed.xml e os endereços de prova. ${AO_CLAUDE}`);
  if (/\n\/\*\n(?: {2}.*\n)*? {2}X-Robots-Tag/.test(_headers)) erro(`_headers deixa o site inteiro fora do Google. ${AO_CLAUDE}`);
}

/** Arquivo de pasta guardada por um ano, citado sem ?v=: quando ele mudasse, quem já visitou o site continuaria com o velho. */
function confereCarimbos(textos, erro) {
  const semCarimbo = new RegExp(`["'(=,\\s](?:https://[\\w.-]+)?((?:${GUARDADAS.join('|')})[\\w./-]+\\.\\w+)(?![\\w?])`);
  for (const [arquivo, texto] of Object.entries(textos)) {
    const achado = semCarimbo.exec(texto)?.[1];
    if (achado) erro(`${arquivo} cita ${achado} sem o ?v= no fim. O navegador guarda esse arquivo por um ano: se ele mudar, quem já visitou o site continua vendo o antigo. ${/\.js$/.test(arquivo) ? 'Em programa, o endereço vem da página, num data-..., que a montagem carimba.' : AO_CLAUDE}`);
  }
}

/**
 * `arquivos`, `vercel` e `seguranca`: de montaHospedagem(). `existem`: lista do que o site entrega. `textos`: o conteúdo do que é texto em pronto/, por
 * nome.
 */
export function confereHospedagem({ arquivos, vercel, seguranca, existem, textos }, erro) {
  const [_headers, _redirects, htaccess] = ['_headers', '_redirects', '.htaccess'].map((nome) => arquivos.get(nome).texto);
  confereHeaders(_headers, erro);
  confereRedirects(_redirects, new Set(existem), erro);
  for (const [n, l] of compridas(htaccess, HTACCESS.letras)) erro(`.htaccess, linha ${n}: tem ${l.length} letras, e o Apache só aceita ${HTACCESS.letras}. ${AO_CLAUDE}`);
  confereRegras({ _headers, htaccess }, seguranca, erro);
  confereVercel(vercel, seguranca, erro);
  confereCarimbos(textos, erro);
  // o único programa que o servidor roda é o receptor do currículo, e ele só existe com o envio ligado
  for (const a of existem) if (/\.(ph(p\d?|tml|ar)|cgi|pl|aspx?|jsp|sh)$/i.test(a) && !arquivos.has(a.slice(1))) erro(`${a.slice(1)} é um programa que o servidor rodaria, e o site não tem nenhum assim. Apague.`);
}
