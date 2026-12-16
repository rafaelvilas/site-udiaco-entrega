// npm run preparar-foto -- "C:/Fotos/Foto nova.jpg" prod-malha
// Põe uma foto no tamanho e no formato do site: grava publico/img/prod-malha-800.webp (cartões, celular comum), prod-malha-1200.webp
// (celular de tela fina) e prod-malha-1600.webp (tela grande). Se a foto já existia, troca todos de uma vez. O original fica como está.
// Tira da foto os dados escondidos (lugar, aparelho, data) e acerta o lado de foto de celular deitada.
//   --preto-e-branco   no fim do comando. É assim que está quase toda foto de produto do site.
// Precisa do sharp, que se instala uma vez, com npm install.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { PUBLICO, RAIZ } from './lib/caminhos.mjs';
import { para, roda } from './lib/erros.mjs';
import { TAMANHOS } from './lib/fotos.mjs';
import { sugereNome } from './lib/nomes.mjs';
import { exigeOpcoes } from './lib/opcoes.mjs';
import { chamaSharp } from './lib/sharp.mjs';

const USO = 'Use assim: npm run preparar-foto -- "caminho da foto" nome-da-foto';
const QUALIDADE = 80, SEM_COR = 'preto-e-branco';

/** O nome da foto no site: sem tamanho, sem final, sem espaço nem acento. Aceita uma pasta na frente (blog/obra-nova). */
function nomeDaFoto(pedido, arquivo) {
  const cru = (pedido || basename(arquivo, extname(arquivo))).replaceAll('\\', '/').replace(/^(?:publico\/)?img\//, '');
  return cru.split('/').map((p) => sugereNome(p.replace(/\.(webp|jpe?g|png)$/i, '').replace(/-(?:800|1200|1600)$/, ''))).join('/');
}

/** A foto tem cor? Mede a distância média entre o vermelho, o verde e o azul: um cinza levemente quente não conta. */
async function emCores(sharp, entrada) {
  const { data, info } = await sharp(entrada).resize({ width: 200 }).toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.channels < 3) return false;
  let soma = 0;
  for (let i = 0; i < data.length; i += info.channels) soma += Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);
  return soma / (data.length / info.channels) > 4;
}

await roda(async () => {
  exigeOpcoes([], [SEM_COR]);
  const pedidos = process.argv.slice(2), semCor = pedidos.includes(`--${SEM_COR}`), [arquivo, pedido, ...sobra] = pedidos.filter((p) => p !== `--${SEM_COR}`);
  if (!arquivo) para(`falta dizer qual é a foto. ${USO}`);
  if (sobra.length) para(`veio coisa a mais no comando (${sobra.join(' ')}). Caminho com espaço vai entre aspas. ${USO}`);
  const origem = resolve(process.env.INIT_CWD || process.cwd(), arquivo);
  if (!existsSync(origem)) para(`não achei a foto ${origem}. Confira o caminho; com espaço no nome, ele vai entre aspas. ${USO}`);
  if (!/\.(jpe?g|png|webp|tiff?)$/i.test(origem)) para(`${basename(origem)} não é uma foto que eu saiba abrir. Uso JPG, PNG, TIFF ou WebP. Foto de iPhone em HEIC: abra e exporte como JPG.`);
  const nome = nomeDaFoto(pedido, origem);
  if (nome.startsWith('obra/')) para('a pasta img/obra é da página A obra por dentro e tem outros tamanhos. Escolha um nome sem obra/ na frente.');

  const sharp = await chamaSharp();
  const entrada = readFileSync(origem);          // lida antes: a própria foto do site pode ser a origem
  let medida;
  try { medida = (await sharp(entrada).metadata()).autoOrient; } catch { para(`${basename(origem)} está com defeito ou não é uma foto de verdade. Abra e salve de novo como JPG.`); }

  const destino = (largura) => join(PUBLICO, 'img', `${nome}-${largura}.webp`), deAntes = TAMANHOS.map(destino).find((f) => existsSync(f));
  const deProduto = /(?:^|\/)prod-/.test(nome), eraEmCores = deProduto && deAntes && await emCores(sharp, readFileSync(deAntes));
  const prontas = [];
  for (const largura of TAMANHOS) if (largura !== 1200 || medida.width > 1200) prontas.push([largura, await sharp(entrada).autoOrient().resize({ width: largura, withoutEnlargement: true }).grayscale(semCor).webp({ quality: QUALIDADE, effort: 5 }).toBuffer({ resolveWithObject: true })]);
  mkdirSync(dirname(destino(800)), { recursive: true });
  for (const [largura, { data }] of prontas) {    // grava ao lado e só então põe no lugar: se faltar luz no meio, a foto antiga continua inteira
    const meio = join(dirname(destino(largura)), `.${basename(destino(largura))}`);
    writeFileSync(meio, data);
    renameSync(meio, destino(largura));
  }
  for (const largura of TAMANHOS) if (!prontas.some(([l]) => l === largura)) rmSync(destino(largura), { force: true });      // o tamanho do meio da foto antiga

  console.log(`\n${deAntes ? 'Foto trocada' : 'Foto pronta'}: "${nome}"${pedido && nome !== pedido ? ` (o nome que você deu, "${pedido}", foi acertado para endereço de site)` : ''}.`);
  for (const [largura, { data, info }] of prontas) console.log(`  ${relative(RAIZ, destino(largura)).replaceAll('\\', '/')}: ${info.width} × ${info.height}, ${Math.round(data.length / 1024)} KB`);
  console.log(`Na capa de um texto e nos outros arquivos de conteudo/, escreva só o nome: ${nome}\nNo meio de um texto do blog: ![o que a foto mostra](${nome})`);
  if (deProduto && !semCor && !eraEmCores && await emCores(sharp, entrada)) console.log(`Aviso: ${deAntes ? 'a foto que estava aqui era em preto e branco, como quase todas as de produto' : 'quase todas as fotos de produto do site são em preto e branco'}, e esta está em cores. Para ficar como elas, rode o mesmo comando com --${SEM_COR} no fim.`);
  if (medida.width < 1600) console.log(`Aviso: a foto original tem ${medida.width} de largura. Em tela grande ela pode aparecer embaçada; se houver uma maior (1600 ou mais), use a maior.`);
  if (origem.startsWith(PUBLICO) && !TAMANHOS.some((l) => origem === destino(l))) console.log(`Aviso: o original está em ${relative(RAIZ, origem).replaceAll('\\', '/')} e iria para o ar junto. Tire-o de publico/.`);
  console.log('Olhe a foto antes de usar: placa de caminhão, crachá, tela e quadro com nome de pessoa não podem aparecer legíveis.');
  console.log('Depois rode npm run ver, para ver a foto na página.\n');
});
