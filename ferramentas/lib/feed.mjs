// O feed do blog (/feed.xml, em RSS): por ele, quem assina o blog num leitor de notícias recebe cada texto novo sozinho.
import { SITE } from './caminhos.mjs';
import { escapa } from './marcas.mjs';

const QUANTOS = 20;
/** 2026-11-17 vira "Tue, 17 Nov 2026 12:00:00 GMT", o jeito de escrever data que o RSS pede. */
const noFormato = (data) => new Date(`${data}T12:00:00Z`).toUTCString();

/** `textos`: do mais novo ao mais velho, com { endereco, titulo, resumo, data, assunto }. */
export const feed = (textos) => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Blog da Udiaço</title>
  <link>${SITE}/blog/</link>
  <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>
  <description>Textos sobre aço, corte e dobra, obra e a Udiaço.</description>
  <language>pt-BR</language>
  <lastBuildDate>${noFormato(textos[0].data)}</lastBuildDate>
${textos.slice(0, QUANTOS).map((t) => `  <item>
    <title>${escapa(t.titulo)}</title>
    <link>${SITE}${t.endereco}</link>
    <guid isPermaLink="true">${SITE}${t.endereco}</guid>
    <pubDate>${noFormato(t.data)}</pubDate>
    <category>${escapa(t.assunto)}</category>
    <description>${escapa(t.resumo)}</description>
  </item>`).join('\n')}
</channel>
</rss>
`;
