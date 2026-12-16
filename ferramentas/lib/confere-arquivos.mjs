// A conferência dos arquivos que vão para o ar: tamanho, dados escondidos, os quadros da abertura, os pares de fotos e o que sobrou.
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { rastros } from './confere-escritos.mjs';
import { medidas } from './fotos.mjs';
import { git } from './git.mjs';
import { etiquetas } from './html.mjs';
import { escondido } from './metadados.mjs';
import { PASTAS_INTEIRAS } from './publico.mjs';

const MB = 1024 * 1024;
const LIMITE_DO_ARQUIVO = 25 * MB, LIMITE_DE_ARQUIVOS = 20000;       // os limites da hospedagem
const FOTO = /^(img\/.+)-(\d{3,4})\.webp$/;

/** Cada arquivo, um por um. Devolve o texto dos que são texto: { 'css/padrao.css': '...' }. */
function umPorUm(pasta, arquivos, erro) {
  const textos = {};
  for (const arquivo of arquivos) {
    const conteudo = readFileSync(join(pasta, arquivo));
    if (conteudo.length > LIMITE_DO_ARQUIVO) erro(`${arquivo} tem ${Math.round(conteudo.length / MB)} MB; o limite da hospedagem é 25 MB por arquivo.`);
    if (!conteudo.length) erro(`${arquivo} está vazio.`);
    const achado = escondido(arquivo, conteudo);
    if (achado) erro(`${arquivo} leva dados escondidos (${achado}): podem dizer onde e com que aparelho foi feito. Prepare a foto de novo, do original, com npm run preparar-foto; vídeo, peça ao Claude para regravar sem eles.`);
    if (!/\.(html|css|js|json|svg|txt|xml)$/.test(arquivo)) continue;
    textos[arquivo] = conteudo.toString('utf8');
    if (!arquivo.endsWith('.html')) rastros(textos[arquivo]).forEach((r) => erro(`${arquivo} ${r}`));
    if (extname(arquivo) === '.json') try { JSON.parse(textos[arquivo]); } catch { erro(`${arquivo} está com erro de escrita.`); }
  }
  return textos;
}

/** A abertura da inicial pede os quadros por número: faltando um, o filme pula ou congela, e nada na tela avisa. */
function quadrosDaAbertura(inicial, arquivos, erro) {
  const a = etiquetas(inicial).lista.find((e) => e.atributos['data-quadros'])?.atributos;
  if (!a) return;
  const base = a['data-quadros'].slice(1), total = Number(a['data-total']), maquina = Number(a['data-total-maquina']);
  if (!(total > 30) || !(maquina > 0)) { erro('a abertura da página inicial precisa dizer quantos quadros tem, em data-total e data-total-maquina (paginas/inicial.html).'); return; }
  const faltam = [];
  for (const [jogo, quantos] of [['q2', total], ['q2m', total], ['q3', maquina], ['q3m', maquina]]) {
    for (let i = 1; i <= quantos; i++) faltam.push(`${base}${jogo}/${String(i).padStart(4, '0')}.webp`);
  }
  faltam.push(`${base}repouso-q2.webp`);
  const sem = faltam.filter((f) => !arquivos.has(f));
  if (sem.length) erro(`a abertura da página inicial precisa de ${sem.length === 1 ? 'um quadro que não existe' : `${sem.length} quadros que não existem`}: ${sem.slice(0, 5).join(', ')}${sem.length > 5 ? '...' : ''}. Traga de volta de publico/entrada (o git guarda), ou acerte data-total em paginas/inicial.html.`);
}

/**
 * As trocas de foto, da mais nova à mais velha: o que ainda não foi guardado no git e, depois, o que cada versão guardada mexeu. Cada uma é
 * um Map de 'img/x-800.webp' para 'trocada' ou, se o arquivo só chegou ou só saiu, 'nova'.
 */
function trocasDeFoto() {
  const agora = git('diff', '--name-status', '--no-renames', 'HEAD', '--', 'publico/img');
  const soltas = git('ls-files', '--others', '--exclude-standard', '--', 'publico/img');
  const antes = git('log', '-n', '300', '--name-status', '--no-renames', '--format=%x00', '--', 'publico/img');
  if (agora === null || antes === null) return [];      // sem git, ou antes da primeira versão guardada: fica só a conferência das proporções
  const lista = (texto) => new Map(texto.split('\n').filter(Boolean).map((l) => { const [que, f] = l.split('\t'); return [f.replace(/^publico\//, ''), que === 'M' ? 'trocada' : 'nova']; }));
  return [agora + soltas.replace(/^(?=.)/gm, 'A\t'), ...antes.split('\0')].map(lista);
}

/** Os tamanhos que ficaram com a foto antiga: os que mudaram menos vezes que os outros desde a última vez em que todos mudaram juntos. */
function ficaramParaTras(tamanhos, trocas) {
  const vezes = new Map(tamanhos.map((t) => [t, 0]));
  for (const troca of trocas) {
    const destes = tamanhos.filter((t) => troca.has(t));
    if (destes.length === tamanhos.length) break;
    if (destes.every((t) => troca.get(t) === 'nova')) continue;       // chegou um tamanho que faltava: a foto é a mesma
    destes.forEach((t) => vezes.set(t, vezes.get(t) + 1));
  }
  const mais = Math.max(...vezes.values());
  return tamanhos.filter((t) => vezes.get(t) < mais);
}

/** Os tamanhos de uma foto (-800, -1600...) têm de ser a mesma foto. Trocar só um mostra a nova no celular e a velha no computador. */
function paresDeFotos(pasta, arquivos, { erro, aviso }) {
  const fotos = new Map();
  for (const a of arquivos) { const m = FOTO.exec(a); if (m) fotos.set(m[1], [...(fotos.get(m[1]) ?? []), a]); }
  const trocas = trocasDeFoto();
  for (const [nome, tamanhos] of fotos) {
    if (tamanhos.length < 2) continue;
    const proporcoes = tamanhos.map((t) => { const m = medidas(join(pasta, t)); return m ? m.w / m.h : 0; });
    const conserto = `Grave todos os tamanhos da mesma foto: npm run preparar-foto -- "caminho da foto" ${nome.replace(/^img\//, '')}`;
    if (Math.max(...proporcoes) / Math.min(...proporcoes) > 1.01) { erro(`${tamanhos.join(', ')} não são a mesma foto: um é mais largo que o outro. ${conserto}`); continue; }
    const velhos = ficaramParaTras(tamanhos, trocas);
    if (velhos.length) aviso(`${tamanhos.filter((t) => !velhos.includes(t)).join(' e ')} mudou, e ${velhos.join(' e ')} não. Se a foto foi trocada, falta trocar o resto: uma parte das pessoas continua vendo a antiga. ${conserto}`);
  }
}

/** As fotos e os vídeos que nenhuma página, css, programa, dado ou rascunho cita. Os tamanhos de uma foto contam como um só. */
function semUso(arquivos, textos, rascunhos) {
  const doRascunho = (t) => [t.capa, ...[...t.corpo.matchAll(/!\[[^\]]*\]\(([^\s)]+)/g)].map(([, f]) => f)].map((f) => `/img/${String(f).replace(/^\/?(?:img\/)?/, '')}`).flatMap((f) => [f, `${f}-`]);
  const tudo = [...Object.values(textos), ...rascunhos.flatMap(doRascunho)].join('\n');
  const midia = [...arquivos].filter((a) => /^(img|video)\//.test(a) && !PASTAS_INTEIRAS.some((p) => `/${a}`.startsWith(p)));
  return [...new Set(midia.filter((a) => !tudo.includes(`/${a.replace(FOTO, '$1-')}`)).map((a) => a.replace(FOTO, '$1')))];
}

/** `arquivos`: o conjunto do que existe na pasta pronta. `rascunhos`: os textos do blog que ainda não entraram no site. */
export function confereArquivos(pasta, arquivos, rascunhos, { erro, aviso }) {
  if (arquivos.size > LIMITE_DE_ARQUIVOS) erro(`o site tem ${arquivos.size} arquivos; o limite da hospedagem é ${LIMITE_DE_ARQUIVOS}.`);
  const textos = umPorUm(pasta, arquivos, erro);
  quadrosDaAbertura(textos['index.html'] ?? '', arquivos, erro);
  paresDeFotos(pasta, arquivos, { erro, aviso });
  const sobras = semUso(arquivos, textos, rascunhos);
  if (sobras.length) aviso(`${sobras.length === 1 ? '1 foto ou vídeo de publico/ não é usado' : `${sobras.length} fotos ou vídeos de publico/ não são usados`} em nenhuma página: ${sobras.slice(0, 8).join(', ')}${sobras.length > 8 ? ` e mais ${sobras.length - 8}` : ''}. Não atrapalha; se não vai usar, pode apagar.`);
  return textos;
}
