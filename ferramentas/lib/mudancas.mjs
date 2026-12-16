// Conta em português o que muda de uma versão do projeto para outra: que páginas, que textos do blog, que fotos, que telefone. É o que a pessoa
// lê antes de dizer sim, e por isso fala do que aparece no site, e não de nomes de arquivo.
import { basename } from 'node:path';
import { separa } from './cabecalho.mjs';
import { dataValida, diaMesAno } from './datas.mjs';
import { git } from './git.mjs';

const CABEM = 12;                                // linhas por grupo; o resto vira "e mais 40"
const DADOS = {
  contatos: 'Contatos', empresa: 'Dados da empresa', menu: 'Menu e rodapé', produtos: 'Produtos', vagas: 'Vagas', obra: 'A obra por dentro', blog: 'Lista do blog', medicao: 'Medição de visitas e aviso de cookies'
};
/** Os dados do alto de um texto ou de uma página, como a pessoa os chama. */
const CABECALHO = {
  titulo: 'título', 'titulo-google': 'título para o Google', descricao: 'descrição para o Google', 'descricao-google': 'descrição para o Google', 'descricao-ao-compartilhar': 'descrição ao compartilhar',
  alterado: 'data da atualização', categoria: 'assunto', capa: 'foto da capa', 'capa-alt': 'descrição da foto da capa', 'capa-legenda': 'legenda da foto da capa', 'capa-recorte': 'recorte da foto da capa',
  imagem: 'foto ao compartilhar', 'leia-tambem': 'textos indicados no fim', pecas: 'peças ligadas ao texto', 'como-vem': 'quadro de como o aço vem'
};
/** Os grupos, na ordem em que aparecem. Os de FORA não mudam nada no site. */
const FORA = 'Guias e regras do Claude (não aparecem no site)';
const ORDEM = ['Páginas', 'Textos do blog', ...Object.values(DADOS), 'Fotos e vídeos', 'Aparência e funcionamento', 'Endereços do site antigo', 'Programas do projeto', FORA];

/** É um guia ou uma regra do Claude, que não muda nada no site? */
export const ehGuia = (arquivo) => /^(?:guias|\.claude)\/|^[^/]+\.md$/.test(arquivo);

const le = (versao, arquivo) => git('show', `${versao}:${arquivo}`)?.replace(/^\uFEFF/, '') ?? '';
const campo = (texto, nome) => new RegExp(`^${nome}: *(.+)$`, 'm').exec(texto.split('\n---')[0])?.[1].trim() ?? '';
const titulo = (texto) => campo(texto, 'titulo').replace(/ · Udiaço$/, '');
const semCabecalho = (texto) => texto.replace(/^---\n[\s\S]*?\n---/, '');
/** O texto sem as etiquetas do HTML. A marca, como {{empresa.desde}}, vira reticências: na página, quem está ali é o dado. */
const emFrase = (html) => html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>|<[^>]+>/g, ' ').replace(/\{\{[^{}]*\}\}(?:\s*\{\{[^{}]*\}\})*/g, '(...)').replace(/\s+/g, ' ').trim();
const corta = (texto, n = 80) => (texto.length > n ? `${texto.slice(0, n).trimEnd()}...` : texto);

/** Onde dois textos são diferentes: 'de "cinco passos" para "quatro passos"'. Se a diferença é grande ou espalhada, devolve vazio. */
export function trecho(antes, depois) {
  const a = antes.split(' '), b = depois.split(' ');
  let i = 0, j = 0;
  while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++;
  while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  // duas palavras de cada lado, para se saber de que pedaço se fala
  const pedaco = (p) => p.slice(Math.max(0, i - 2), p.length - Math.max(0, j - 2)).join(' '), [x, y] = [pedaco(a), pedaco(b)];
  return Math.max(x.length, y.length) <= 160 ? `de "${x}" para "${y}"` : '';
}

// ---------- os arquivos de dados ----------
const ehBloco = (v) => v !== null && typeof v === 'object' && !Array.isArray(v), vazio = (v) => v === undefined || v === null || v === '';
const nomeDoItem = (v, i) => String(v.nome ?? v.titulo ?? v.pergunta ?? v.texto ?? v.campo ?? v.id ?? i + 1);
const nomeDoCampo = (c) => c.replace(/([A-Z])/g, ' $1').toLowerCase();
const mostra = (v) => (typeof v === 'object' ? Object.values(v).flat(Infinity).filter((x) => typeof x !== 'object').join(', ') : String(v));

/** Cada diferença entre dois arquivos de dados, com o caminho até ela: 'Unidades, Resende, telefone: de "..." para "..."'. */
function comparaDados(a, b, onde, anota) {
  if (JSON.stringify(a) === JSON.stringify(b)) return;
  const aqui = (frase) => anota(`${onde.map((o) => corta(o, 60)).join(', ')}: ${frase}`);
  const deBlocos = (v) => Array.isArray(v) && v.length > 0 && v.every(ehBloco);
  if (ehBloco(a) && ehBloco(b)) {
    for (const c of new Set([...Object.keys(a), ...Object.keys(b)])) if (!c.startsWith('_')) comparaDados(a[c], b[c], [...onde, nomeDoCampo(c)], anota);
  } else if (deBlocos(a) && deBlocos(b)) {
    const [velhos, novos] = [a, b].map((l) => new Map(l.map((v, i) => [v.id ?? nomeDoItem(v, i), v])));
    for (const [k, v] of velhos) if (!novos.has(k)) aqui(`saiu "${corta(nomeDoItem(v))}"`);
    for (const [k, v] of novos) if (velhos.has(k)) comparaDados(velhos.get(k), v, [...onde, nomeDoItem(v)], anota); else aqui(`entrou "${corta(nomeDoItem(v))}"`);
    const ordem = (x, y) => [...x.keys()].filter((k) => y.has(k)).join('\n');
    if (ordem(velhos, novos) !== ordem(novos, velhos)) aqui('mudou a ordem');
  } else if (vazio(a)) aqui(`entrou "${corta(mostra(b))}"`);
  else if (vazio(b)) aqui(`saiu "${corta(mostra(a))}"`);
  else aqui(trecho(mostra(a), mostra(b)) || 'mudou em mais de um lugar');
}

function doJson(velho, novo) {
  const linhas = [];
  try { comparaDados(JSON.parse(velho), JSON.parse(novo), [], (l) => linhas.push(l.replace(/^: /, ''))); } catch { return ['mudou']; }
  return linhas.map((l) => l[0].toUpperCase() + l.slice(1));
}

// ---------- o resto ----------
function doTexto(arquivo, velho, novo) {
  const noAr = (t) => Boolean(t) && !/^n/i.test(campo(t, 'pronto')), nome = `"${titulo(novo || velho) || basename(arquivo, '.md')}"`;
  if (!noAr(velho)) return noAr(novo) ? `entra ${nome}` : `rascunho ${nome}: ${velho ? 'mudou' : 'começou'}, e continua fora do site`;
  if (!noAr(novo)) return `sai ${nome}${novo ? ', que virou rascunho' : ''}`;
  return `muda ${nome}${oQueMuda(velho, novo)}`;
}

/** O que muda num texto ou numa página: cada dado do cabeçalho, pelo nome, e o miolo. ': título: de "..." para "..."; data: de "..." para "..."'. */
function oQueMuda(velho, novo) {
  const dados = (t) => { try { return Object.entries(separa(t, '').dados).map(([c, v]) => [c, dataValida(v) ? diaMesAno(v) : emFrase(v)]); } catch { return []; } };
  const [a, b] = [velho, novo].map((t) => Object.fromEntries(dados(t))), linhas = [], [antes, depois] = [velho, novo].map((t) => emFrase(semCabecalho(t)));
  for (const c of new Set([...Object.keys(a), ...Object.keys(b)])) comparaDados(a[c], b[c], [CABECALHO[c] ?? c], (l) => linhas.push(l));
  const miolo = antes === depois ? '' : trecho(antes, depois);
  if (linhas.length && semCabecalho(velho) !== semCabecalho(novo)) linhas.push(`no texto: ${miolo || 'mudou'}`); else if (miolo) linhas.push(miolo);
  return linhas.length ? `: ${linhas.join('; ')}` : '';
}

/** A foto e onde ela aparece. Os tamanhos da mesma foto (-800, -1600) contam como uma só. */
function daFoto(nome, como, versao) {
  const curto = nome.replace(/^publico\/(?:img\/)?/, ''), procura = basename(nome);
  const arquivos = (git('grep', '--name-only', '--fixed-strings', '-e', procura, versao, '--', 'conteudo', 'paginas') ?? '').split('\n').filter(Boolean).map((l) => l.slice(l.indexOf(':') + 1));
  const doBlog = (a) => a.startsWith('conteudo/blog/'), usos = [...new Set(arquivos.sort((a, b) => doBlog(a) - doBlog(b)).map((a) => nomeDoArquivo(a, versao)))];
  return `${como} ${/\.(mp4|webm)$/.test(nome) ? 'o vídeo' : 'a foto'} ${curto}${usos.length ? `, usada em: ${usos.slice(0, 3).join('; ')}${usos.length > 3 ? `; e em mais ${usos.length - 3}` : ''}` : ''}`;
}

/** Como se chama, para quem não programa, o que está num arquivo. */
export function nomeDoArquivo(arquivo, versao = 'HEAD') {
  const [pasta, ...resto] = arquivo.split('/'), nome = basename(arquivo), dado = DADOS[nome.replace(/\.json$/, '')];
  if (pasta === 'conteudo' && resto[0] === 'blog' && resto.length > 1) return `o texto "${titulo(le(versao, arquivo)) || basename(arquivo, '.md')}"`;
  if (pasta === 'conteudo' && dado) return dado;
  if (pasta === 'paginas') return `a página "${nome === 'inicial.html' ? 'Inicial' : titulo(le(versao, arquivo)) || nome}"`;
  return arquivo;
}

/**
 * [{ grupo, linhas, total, noSite }]: o que muda da versão `de` para a versão `para`. Valem código de versão, etiqueta e fotografia da pasta.
 */
export function mudancas(de, para) {
  const grupos = new Map(ORDEM.map((g) => [g, []])), fotos = new Map(), anota = (grupo, linha) => grupos.get(grupo).push(linha);
  const partes = (git('diff', '--name-status', '--no-renames', '-z', de, para) ?? '').split('\0').filter(Boolean);
  const conta = { estilo: 0, programa: 0, guia: 0 };
  for (let i = 0; i < partes.length; i += 2) {
    const [que, arquivo] = [partes[i], partes[i + 1]], [pasta, dentro] = arquivo.split('/'), nome = basename(arquivo);
    const antes = () => (que === 'A' ? '' : le(de, arquivo)), depois = () => (que === 'D' ? '' : le(para, arquivo));
    if (arquivo.startsWith('conteudo/blog/')) {
      // com muitos textos de uma vez, só os primeiros aparecem pelo título: cada um é uma pergunta ao Git
      anota('Textos do blog', grupos.get('Textos do blog').length < CABEM ? doTexto(arquivo, antes(), depois()) : arquivo);
    } else if (pasta === 'conteudo' && DADOS[nome.replace(/\.json$/, '')]) doJson(antes(), depois()).forEach((l) => anota(DADOS[nome.replace(/\.json$/, '')], l));
    else if (arquivo === 'conteudo/enderecos-antigos.csv') anota('Endereços do site antigo', 'mudou a tabela que leva cada endereço antigo à página nova');
    else if (pasta === 'paginas') {
      const [a, d] = [antes(), depois()], qual = nomeDoArquivo(arquivo, d ? para : de);
      anota('Páginas', !a ? `entra ${qual}` : !d ? `sai ${qual}` : `muda ${qual}${oQueMuda(a, d)}`);
    } else if (pasta === 'moldes') anota('Páginas', `muda o molde ${basename(arquivo, '.html')}, que vale para todas as páginas que o usam`);
    else if (pasta === 'publico' && ['img', 'video', 'entrada'].includes(dentro)) {
      const foto = dentro === 'entrada' ? 'publico/entrada' : arquivo.replace(/-\d{3,4}\.webp$/, '').replace(/\.(webp|jpe?g|png)$/, '');
      fotos.set(foto, fotos.has(foto) && fotos.get(foto) !== que ? 'M' : que);
    } else if (pasta === 'publico') conta.estilo++;
    else if (arquivo === 'package.json') doJson(antes(), depois()).forEach((l) => anota('Programas do projeto', `configuração: ${l}`));
    else if (ehGuia(arquivo)) conta.guia++;
    else conta.programa++;
  }
  for (const [foto, que] of [...fotos].slice(0, CABEM)) {
    const como = { A: 'entra', D: 'sai', M: 'troca' }[que];
    anota('Fotos e vídeos', foto === 'publico/entrada' ? 'muda a animação da abertura da página inicial' : daFoto(foto, como, que === 'D' ? de : para));
  }
  for (const [foto] of [...fotos].slice(CABEM)) anota('Fotos e vídeos', foto);
  const arquivos = (n) => `${n === 1 ? 'mudou 1 arquivo' : `mudaram ${n} arquivos`}`;
  if (conta.estilo) anota('Aparência e funcionamento', `${arquivos(conta.estilo)} de cores, letras, desenhos ou programas das páginas`);
  if (conta.programa) anota('Programas do projeto', `${arquivos(conta.programa)} dos programas que montam e publicam o site`);
  if (conta.guia) anota(FORA, arquivos(conta.guia));
  return [...grupos].filter(([, linhas]) => linhas.length).map(([grupo, linhas]) => ({
    grupo, noSite: grupo !== FORA, total: linhas.length, linhas: linhas.length > CABEM ? [...linhas.slice(0, CABEM), `e mais ${linhas.length - CABEM}`] : linhas
  }));
}

/** As mudanças em linhas, para a tela. */
export const emLinhas = (lista) => lista.flatMap(({ grupo, linhas }) => [`  ${grupo}`, ...linhas.map((l) => `    - ${l}`)]);
/** Quantas são. Vem depois da lista, e quem cortou a saída do programa percebe que não viu tudo. */
export function quantas(lista) {
  const total = lista.reduce((soma, g) => soma + g.total, 0), conta = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;
  return `A lista acima tem ${conta(total, 'mudança', 'mudanças')} em ${conta(lista.length, 'grupo', 'grupos')}. Se você viu menos, a saída foi cortada: rode de novo, inteira.`;
}
/** As mudanças numa frase só: "Contatos (2), Textos do blog (1)". */
export const emResumo = (lista) => lista.map(({ grupo, total }) => `${grupo} (${total})`).join(', ') || 'nada mudou no site';
