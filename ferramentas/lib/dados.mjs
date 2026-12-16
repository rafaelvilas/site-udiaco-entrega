// Lê os arquivos de conteudo/, confere cada um e completa o que um pega do outro (a ficha da obra usa o nome e a foto do produto; a
// pergunta comum entra em cada produto que a cita). A ideia é pegar o engano aqui, com uma frase que diz onde está e o que fazer, e não
// numa página torta no ar.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CONTEUDO, PAGINAS } from './caminhos.mjs';
import { confereBlog, confereContatos, confereEmpresa, confereMedicao, confereMenu, confereObra, confereProdutos, confereVagas } from './confere-dados.mjs';
import { conferente } from './conferente.mjs';
import { para } from './erros.mjs';
import { erroNoJson } from './json.mjs';
import { leTexto } from './marcas.mjs';

const ARQUIVOS = ['contatos', 'empresa', 'menu', 'produtos', 'obra', 'vagas', 'blog', 'medicao'];

function leJson(nome, problemas) {
  const arquivo = join(CONTEUDO, nome), onde = `conteudo/${nome}`;
  if (!existsSync(arquivo)) { problemas.push(`falta o arquivo ${onde}.`); return null; }
  const texto = leTexto(arquivo), achado = erroNoJson(texto);
  if (achado) { problemas.push(`${onde}, linha ${achado.linha}: ${achado.motivo} O trecho: ${achado.trecho}`); return null; }
  try {
    const dados = JSON.parse(texto);
    if (dados === null || typeof dados !== 'object' || Array.isArray(dados)) problemas.push(`${onde}: o arquivo inteiro precisa ser um bloco, entre { }.`);
    return dados;
  } catch (erro) {
    problemas.push(`${onde}: o arquivo tem um erro de escrita que não consegui localizar. Mostre esta mensagem ao Claude: ${erro.message}`);
    return null;
  }
}

/** Página escrita à mão que cita um produto que não existe mais. Sem isto, o aviso só viria depois de acertar os dados. */
function confereProdutosNasPaginas(idsDosProdutos, problemas) {
  for (const arquivo of readdirSync(PAGINAS).filter((f) => f.endsWith('.html'))) {
    for (const [marca, id] of leTexto(join(PAGINAS, arquivo)).matchAll(/\{\{\s*produtos\.linhas\.([\w-]+)\s*\}\}/g)) {
      if (!idsDosProdutos.has(id)) problemas.push(`paginas/${arquivo}: a marca ${marca} cita "${id}", que não é o id de nenhum produto. Se o produto saiu do site, apague a marca ou troque por outro.`);
    }
  }
}

/**
 * Todos os dados do site: { dados, problemas, avisos }. Para na hora só se um arquivo não puder ser lido; os outros problemas voltam na
 * lista, para aparecerem junto com os dos textos do blog.
 */
export function leDados({ fotos, arquivos }) {
  const problemas = [], avisos = [];
  const dados = Object.fromEntries(ARQUIVOS.map((n) => [n, leJson(`${n}.json`, problemas)]));
  if (problemas.length) para(problemas);

  const c = (nome) => conferente(`${nome}.json`, problemas);
  confereContatos(dados.contatos, c('contatos'));
  confereEmpresa(dados.empresa, c('empresa'));
  const idsDosProdutos = confereProdutos(dados.produtos, c('produtos'), { fotos, arquivos });
  const sabe = { fotos, arquivos, idsDosProdutos, contatos: dados.contatos };
  confereMenu(dados.menu, c('menu'), sabe);
  confereObra(dados.obra, c('obra'), sabe);
  confereVagas(dados.vagas, c('vagas'), sabe);
  confereBlog(dados.blog, c('blog'), sabe);
  confereMedicao(dados.medicao, c('medicao'));
  confereProdutosNasPaginas(idsDosProdutos, problemas);
  if (problemas.length) return { dados, problemas, avisos };

  const matriz = dados.contatos.unidades[0];
  if (!dados.empresa.enderecoLegal.startsWith(matriz.endereco)) avisos.push(`o endereço da empresa no rodapé (empresa.json, enderecoLegal: "${dados.empresa.enderecoLegal}") não é o da matriz em contatos.json ("${matriz.endereco}"). Se a matriz mudou, acerte os dois.`);

  const { produtos, perguntasComuns = {} } = dados.produtos;
  for (const p of produtos) p.perguntas = p.perguntas.map((q) => (typeof q === 'string' ? perguntasComuns[q] : q));
  for (const [id, ficha] of Object.entries(dados.obra.produtos)) {
    const { nome, foto } = produtos.find((p) => p.id === ficha.pagina) ?? ficha;
    dados.obra.produtos[id] = { ...ficha, nome: ficha.nome || nome, foto: ficha.foto || foto };
  }
  return { dados, problemas, avisos };
}
