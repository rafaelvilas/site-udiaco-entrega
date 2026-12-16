// Os arquivos do servidor comum (Apache 2.4): .htaccess e o receptor do currículo em PHP.
// O .htaccess só usa o que a permissão "AllowOverride FileInfo" libera, a mesma de que o WordPress precisa. Por isso não há nele Options nem
// DirectoryIndex: num servidor que não os deixasse, uma linha dessas tiraria o site inteiro do ar com o erro 500.
// Os endereços antigos vão por RewriteRule, e não por RedirectMatch, que emenda a busca depois do #: /#contato?gclid=1 não leva ao contato e
// perde de que anúncio a pessoa veio.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ, SITE } from './caminhos.mjs';
import { DOCUMENTO, emOrdem } from './enderecos-antigos.mjs';

const naExpressao = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Um texto do lado direito do RewriteRule, onde `$` e `%` são sinais. */
const noDestino = (texto) => encodeURI(decodeURI(texto)).replace(/[\\$%]/g, '\\$&');

/**
 * As linhas de um endereço antigo. O que veio depois do ? (o gclid do anúncio, o utm da campanha) tem de seguir junto. Sem # no destino, o
 * Apache cuida disso. Com #, ele emendaria a busca depois do trecho, e /#contato?gclid=1 não leva ao contato: ela entra à mão, antes do #.
 * O ? tem de estar escrito na linha, e a busca com %3F fica de fora: as versões novas do Apache respondem "proibido" a esses dois casos.
 */
function salto({ de, para, grupo }, codigo) {
  const caminho = decodeURI(de).slice(1), fim = grupo ? '(/|$)' : caminho.endsWith('/') ? '/?$' : '$';
  const origem = `"^${naExpressao(caminho.replace(/\/\*?$/, ''))}${fim}"`, [antes, trecho] = noDestino(para).split('#');
  const inteiro = `"%{ENV:SITE}${antes}${trecho ? `#${trecho}` : ''}"`;
  if (!trecho || antes.includes('?')) return [`RewriteRule ${origem} ${inteiro} [R=${codigo},NE,L]`];
  return [
    'RewriteCond %{QUERY_STRING} "^(?!.*%3f)." [NC]',
    `RewriteRule ${origem} "%{ENV:SITE}${antes}?%{QUERY_STRING}#${trecho}" [R=${codigo},NE,L]`,
    `RewriteRule ${origem} ${inteiro} [R=${codigo},NE,QSD,L]`
  ];
}

export function htaccess({ seguranca, antigos: { regras, codigo }, receptor }) {
  const { hostname } = new URL(SITE), dominio = naExpressao(hostname);
  const oficial = `^(www\\.)?${dominio}(:[0-9]+)?$`;
  return `# Gerado pela montagem (npm run montar). Não se edita: a próxima montagem escreve por cima. De onde sai: ferramentas/lib/hospedagem.mjs
# Vai na pasta do servidor onde o site abre. Precisa de Apache 2.4 com "AllowOverride FileInfo", sem MultiViews, e com os módulos rewrite,
# headers, setenvif, filter e deflate.

ErrorDocument 404 /404.html

# O site é feito de páginas, fotos e vídeos: endereço de documento responde 404. Também os arquivos que começam com ponto (menos os que
# renovam o certificado) e os que são da outra hospedagem.
RedirectMatch 404 "(?i)${DOCUMENTO}"
RedirectMatch 404 "/\\.(?!well-known/)"
RedirectMatch 404 "^/_(headers|redirects)$"

<IfModule mod_rewrite.c>
  RewriteEngine On

  # Os arquivos que renovam o certificado se respondem como estão, também em http e em www.
  RewriteRule "^\\.well-known/" - [L]
  RewriteRule "${DOCUMENTO}" - [NC,R=404,L]

  # SITE fica vazio num endereço de ensaio, e então os saltos abaixo não saem dele.
  RewriteCond %{HTTP_HOST} "${oficial}" [NC]
  RewriteRule "^" - [E=SITE:${SITE}]

  # Os endereços do site antigo (conteudo/enderecos-antigos.csv), num salto só, já com https e sem www.
${emOrdem(regras).flatMap((r) => salto(r, codigo)).map((linha) => `  ${linha}`).join('\n')}

  # www e http vão para o endereço oficial. O X-Forwarded-Proto é de quando há outro servidor na frente deste: sem ele, daria volta sem fim.
  RewriteCond %{HTTP_HOST} "^www\\.${dominio}(:[0-9]+)?$" [NC]
  RewriteRule "^" "${SITE}%{REQUEST_URI}" [R=301,L]
  RewriteCond %{HTTP_HOST} "${oficial}" [NC]
  RewriteCond %{HTTPS} !=on
  RewriteCond %{HTTP:X-Forwarded-Proto} !=https
  RewriteRule "^" "${SITE}%{REQUEST_URI}" [R=301,L]
${receptor ? `
  # O formulário do currículo.
  RewriteRule "^${receptor.slice(1)}$" "${receptor.slice(1)}.php" [L]
` : ''}
  # A inicial é a nossa, mesmo que tenha sobrado outra na pasta. E pasta sem página própria não mostra a lista do que há dentro.
  RewriteRule "^$" "index.html" [L]
  RewriteCond %{REQUEST_FILENAME} -d
  RewriteCond %{REQUEST_FILENAME}/index.html !-f
  RewriteRule "^" - [R=404,L]
  # Programa que não existe mostra a página 404 do site, e não a mensagem do PHP. É o que mais os robôs pedem.
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteRule "\\.php$" - [NC,R=404,L]
</IfModule>

AddDefaultCharset utf-8
AddCharset utf-8 .css .js .json .svg .xml
AddType text/javascript .js
AddType application/json .json
AddType image/webp .webp
AddType image/svg+xml .svg
AddType video/mp4 .mp4
AddType font/woff2 .woff2

<IfModule mod_headers.c>
${Object.entries(seguranca).map(([nome, valor]) => `  Header always set ${nome} "${valor}"`).join('\n')}

  # Fora do Google: os desenhos dos produtos, que são pedaços de página, o aviso de texto novo e qualquer endereço que não seja o oficial.
  <IfModule mod_setenvif.c>
    SetEnvIf Request_URI "^/(anatomia/|feed\\.xml$)" FORA_DA_BUSCA
    SetEnvIfNoCase Host "^(?!(www\\.)?${dominio}(:[0-9]+)?$)" FORA_DA_BUSCA
    Header always set X-Robots-Tag "noindex" env=FORA_DA_BUSCA
  </IfModule>

  # A página é perguntada a cada visita. O arquivo citado com ?v= fica guardado um ano: quando ele muda, o endereço muda junto.
  Header setifempty Cache-Control "public, max-age=0, must-revalidate"
  <FilesMatch "\\.(css|js|json|webp|jpe?g|png|svg|mp4|woff2)$">
    Header set Cache-Control "public, max-age=31536000, immutable" "expr=%{QUERY_STRING} =~ /(^|&)v=/"
  </FilesMatch>
</IfModule>

<IfModule mod_filter.c>
  <IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE text/html text/css text/javascript text/plain application/json application/xml image/svg+xml
  </IfModule>
</IfModule>
`;
}

/**
 * O receptor com as regras e o e-mail do RH dentro, e o arquivo em que o PHP lê o tamanho que aceita: de fábrica ele recusa acima de 2 MB.
 * (Onde o PHP roda como módulo do Apache, esse segundo arquivo não vale, e quem muda é quem cuida do servidor.)
 */
export function receptorEmPhp({ porPessoa, doSite, ...curriculo }, receptor) {
  const modelo = readFileSync(join(RAIZ, 'hospedagem', 'curriculo', 'curriculo.php'), 'utf8').replace(/\r\n?/g, '\n');
  const configuracao = JSON.stringify({ ...curriculo, porPessoa: porPessoa.apache, doSite: doSite.apache }, null, 2);
  return {
    [`${receptor.slice(1)}.php`]: modelo.replace('{{CONFIGURACAO}}', () => configuracao),
    'api/.user.ini': `upload_max_filesize = ${curriculo.limiteEmMB + 1}M\npost_max_size = ${curriculo.limiteEmMB + 2}M\n`
  };
}
