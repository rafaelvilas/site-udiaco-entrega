// O mapa do site (sitemap.xml), que diz ao Google quais páginas existem, e o robots.txt, que diz onde está o mapa.
import { SITE } from './caminhos.mjs';

/** `paginas`: lista de { endereco, quando }. A data só existe nos textos do blog. */
export const mapaDoSite = (paginas) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paginas.map((p) => `  <url><loc>${SITE}${p.endereco}</loc>${p.quando ? `<lastmod>${p.quando}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;

/** No endereço de prova não há mapa: lá todas as páginas pedem para não entrar no Google. */
export const robots = (teste) => `User-agent: *\nAllow: /\n${teste ? '' : `\nSitemap: ${SITE}/sitemap.xml\n`}`;
