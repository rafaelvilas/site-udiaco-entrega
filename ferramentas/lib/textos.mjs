// Lê os textos do blog em conteudo/blog/*.md: o cabeçalho (conferido) e o corpo. O nome do arquivo é o endereço do texto no site.
// E completa os textos escolhidos para a página inicial (naInicial, em blog.json) com o título e a data de cada um.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CONTEUDO } from './caminhos.mjs';
import { lista, separa, simOuNao } from './cabecalho.mjs';
import { dataValida, diaMesAno, hoje } from './datas.mjs';
import { leTexto } from './marcas.mjs';
import { sugereNome } from './nomes.mjs';

const CAMPOS = new Set(['titulo', 'titulo-google', 'data', 'alterado', 'resumo', 'descricao', 'categoria', 'autor', 'capa', 'capa-alt', 'capa-legenda',
  'capa-recorte', 'leia-tambem', 'pecas', 'como-vem', 'pronto']);

/** O que o computador põe sozinho na pasta, ou o Word deixa enquanto está aberto. */
const DO_COMPUTADOR = /^(?:\.|~\$)|^(?:thumbs\.db|desktop\.ini)$/i;
const ids = (lista) => new Set((Array.isArray(lista) ? lista : []).map((item) => item?.id));

/**
 * { textos, rascunhos, naInicial, problemas, avisos }. Os textos vêm do mais novo ao mais velho; o de "pronto: não" é rascunho e só entra
 * quando `comRascunhos`. Rascunho pela metade não para nada: vira aviso do que falta. Os problemas dos outros também não param aqui: quem
 * chama junta com os dos outros arquivos e mostra tudo de uma vez.
 */
export function leTextos({ blog, produtos }, fotos, comRascunhos) {
  const problemas = [], avisos = [];
  const assuntos = ids(blog.assuntos), pecas = ids(produtos.produtos);
  const naPasta = readdirSync(join(CONTEUDO, 'blog')).filter((f) => !DO_COMPUTADOR.test(f));
  for (const f of naPasta.filter((n) => !n.endsWith('.md'))) avisos.push(`conteudo/blog/${f} ficou fora do site: aqui só entra texto em arquivo terminado em .md, com letra minúscula. Passe o texto para conteudo/blog/${sugereNome(f.replace(/\.\w+$/, ''))}.md.`);
  const textos = naPasta.filter((f) => f.endsWith('.md')).map((arquivo) => {
    const onde = `conteudo/blog/${arquivo}`, defeitos = [];
    const erro = (mensagem) => defeitos.push(mensagem);
    const { dados, corpo } = separa(leTexto(join(CONTEUDO, 'blog', arquivo)), onde);
    const slug = arquivo.slice(0, -3);
    if (!/^[a-z0-9_-]+$/.test(slug)) erro('o nome do arquivo vira o endereço do texto: use só letras minúsculas sem acento, números e hífen.');
    for (const campo of Object.keys(dados)) if (!CAMPOS.has(campo)) erro(`o cabeçalho tem "${campo}", que não existe. Os aceitos são: ${[...CAMPOS].join(', ')}.`);
    for (const campo of ['titulo', 'data', 'resumo', 'categoria', 'capa']) if (!dados[campo]) erro(`falta "${campo}" no cabeçalho.`);
    for (const campo of ['data', 'alterado']) if (dados[campo] && !dataValida(dados[campo])) erro(`"${campo}" precisa ser ano-mês-dia, como 2026-11-17 (está "${dados[campo]}").`);
    if (dados.categoria && !assuntos.has(dados.categoria)) erro(`a categoria "${dados.categoria}" não existe. As que existem: ${[...assuntos].join(', ')}.`);
    if (dados.capa && !fotos.tem(dados.capa)) erro(`a capa é "${dados.capa}", mas ${fotos.falta(dados.capa)}`);
    if (dados['capa-recorte'] && !/^\d{1,3}% \d{1,3}%$/.test(dados['capa-recorte'])) erro(`"capa-recorte" precisa ser como "50% 20%": que parte da capa aparece, da esquerda e do alto (está "${dados['capa-recorte']}").`);
    for (const id of lista(dados.pecas)) if (!pecas.has(id)) erro(`"pecas" cita "${id}", que não é o id de nenhum produto.`);
    if (!corpo.trim()) erro('o texto está vazio.');
    const pronto = simOuNao(dados.pronto, true, `${onde}, pronto`);
    if (pronto) problemas.push(...defeitos.map((d) => `${onde}: ${d}`));
    else if (defeitos.length) avisos.push(`${onde} é um rascunho pela metade, e por isso não aparece nem no npm run ver. Para publicar: ${defeitos.join(' ')}`);
    return { ...dados, slug, onde, corpo, pronto, inteiro: !defeitos.length };
  });
  for (const t of textos) if (t.pronto && dataValida(t.data) && t.data > hoje()) avisos.push(`${t.onde}: a data ${diaMesAno(t.data)} ainda não chegou, e o texto já entra no site. Se for para esperar, escreva "pronto: não".`);
  const rascunhos = textos.filter((t) => !t.pronto);
  if (rascunhos.length && !comRascunhos) avisos.push(`Rascunho fora do site (pronto: não): ${rascunhos.map((t) => t.slug).join(', ')}.`);
  const entra = (t) => t.pronto || (comRascunhos && t.inteiro);
  const valem = textos.filter(entra).sort((a, b) => (b.data ?? '').localeCompare(a.data ?? '') || a.slug.localeCompare(b.slug));
  if (!textos.some((t) => t.pronto)) problemas.push('conteudo/blog/ não tem nenhum texto pronto: a lista do blog ficaria vazia.');

  const naInicial = (Array.isArray(blog.naInicial) ? blog.naInicial : []).map((c) => {
    const texto = textos.find((t) => t.slug === c?.texto), quem = `conteudo/blog.json: o texto "${c?.texto}" da página inicial`;
    if (!texto && !(c?.titulo && c.data && c.rotulo && c.foto)) problemas.push(`${quem} não está em conteudo/blog/. Confira o nome do arquivo, sem o .md. Se ele ainda só existe no site antigo, escreva "titulo", "data", "rotulo" e "foto".`);
    if (texto && !entra(texto)) problemas.push(`${quem} está fora do ar ("pronto: não"), e o cartão levaria a uma página que não existe. Em conteudo/blog.json, em naInicial, ponha outro texto no lugar dele, ou volte este para "pronto: sim".`);
    if (c?.data && !dataValida(c.data)) problemas.push(`${quem}: "data" precisa ser ano-mês-dia, como 2026-11-17 (está "${c.data}").`);
    if (texto && c.data && c.data !== texto.data) avisos.push(`${quem} tem a data ${c.data}, e no arquivo dele está ${texto.data}. Apague a de blog.json: ela vem do arquivo.`);
    return {
      ...c, titulo: c?.titulo || texto?.titulo, data: c?.data || texto?.data, rotulo: c?.rotulo || blog.assuntos?.find((a) => a.id === texto?.categoria)?.nome,
      foto: c?.foto || texto?.capa, recorte: c?.foto ? '' : texto?.['capa-recorte']
    };
  });
  return { textos: valem, rascunhos, naInicial, problemas, avisos };
}
