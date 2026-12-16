// A pasta publico/: o que existe nela e a impressão digital de cada arquivo.
// A impressão (8 letras tiradas do conteúdo) vai no fim do endereço: /css/padrao.css?v=1a2b3c4d. Arquivo que muda ganha endereço novo, e
// o navegador de quem já visitou o site baixa a versão nova na hora; arquivo que não muda continua guardado.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { PUBLICO } from './caminhos.mjs';
import { para } from './erros.mjs';
import { nomeCerto, nomeErrado } from './nomes.mjs';

export const impressao = (conteudo) => createHash('sha256').update(conteudo).digest('hex').slice(0, 8);

// Tudo o que está em publico/ vai para a internet. Só estes tipos entram; planilha, PDF, Word e compactado podem ser documento interno ou
// currículo que alguém largou aqui por engano.
const TIPOS = new Set(['.html', '.css', '.js', '.json', '.webp', '.jpg', '.jpeg', '.png', '.svg', '.ico', '.mp4', '.woff2', '.xml', '.txt']);
const FOTO_CRUA = /\.(jpe?g|png|heic|tiff?|bmp|gif|avif)$/i;

function problemaDo(item, endereco) {
  const aqui = `publico${endereco}${item.name}`;
  if (!item.isDirectory() && !TIPOS.has(extname(item.name).toLowerCase())) {
    return `${aqui}: esse tipo de arquivo não vai para o site. ${FOTO_CRUA.test(item.name) ? 'Foto se prepara com npm run preparar-foto.' : `Tire-o de publico/. Os tipos aceitos: ${[...TIPOS].join(' ')}.`}`;
  }
  return nomeCerto(item.name) ? null : nomeErrado(aqui, item.name) + (!item.isDirectory() && FOTO_CRUA.test(item.name) ? ' Se é foto para o site, npm run preparar-foto já grava com o nome e o tamanho certos.' : '');
}

/** Map de '/img/x.webp' para { origem, tamanho, quando, v }. Para se houver nome ou tipo que não serve para o site. */
export function lePublico() {
  const arquivos = new Map(), problemas = [];
  const anda = (pasta, endereco) => {
    for (const item of readdirSync(pasta, { withFileTypes: true })) {
      if (item.name.startsWith('.') || /^(thumbs\.db|desktop\.ini)$/i.test(item.name)) continue;
      const problema = problemaDo(item, endereco), origem = join(pasta, item.name);
      if (problema) { problemas.push(problema); continue; }
      if (item.isDirectory()) { anda(origem, `${endereco}${item.name}/`); continue; }
      const { size, mtimeMs } = statSync(origem);
      arquivos.set(endereco + item.name, { origem, tamanho: size, quando: mtimeMs, v: impressao(readFileSync(origem)) });
    }
  };
  anda(PUBLICO, '/');
  if (problemas.length) para(problemas);
  return arquivos;
}

// Nestas pastas o JavaScript monta o endereço das fotos sozinho (quadro 1, quadro 2...). Por isso a pasta inteira tem um carimbo só, que
// chega ao JavaScript por data-carimbo; as mesmas fotos citadas no HTML e no CSS usam esse carimbo, para nenhuma baixar duas vezes.
export const PASTAS_INTEIRAS = ['/entrada/', '/img/obra/'];

/** O carimbo de cada pasta inteira: muda quando qualquer arquivo dela muda. */
export function carimbosDePasta(arquivos) {
  return Object.fromEntries(PASTAS_INTEIRAS.map((pasta) => {
    const dentro = [...arquivos].filter(([endereco]) => endereco.startsWith(pasta)).map(([endereco, a]) => endereco + a.v).sort();
    return [pasta, impressao(dentro.join('\n'))];
  }));
}
