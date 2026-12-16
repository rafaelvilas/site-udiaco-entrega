// Os campos que cada bloco dos arquivos de conteudo/ pode ter. Campo com nome errado (video-legenda no lugar de videoLegenda) não dava
// erro nenhum: era ignorado, e a mudança não aparecia no site. Aqui ele é apontado, com o nome certo.
//   sim      campos que não podem faltar
//   talvez   campos que podem faltar ou ficar em branco
//   outros   listas, blocos e campos de true/false: quem confere o que há dentro é confere-dados.mjs
// Todo campo de sim e de talvez é um texto, entre aspas; os de NUMEROS, aqui embaixo, são números, sem aspas.
// Campo começado por _ (como _leia) é anotação. Para criar um campo novo, ponha o nome aqui e use-o no molde ou no programa da página.
const campos = (sim, talvez = '', outros = '') => ({ sim: sim.split(' ').filter(Boolean), talvez: talvez.split(' ').filter(Boolean), outros: outros.split(' ').filter(Boolean) });
const FRASES_DAS_VAGAS = 'descricao lead botao semVagas banco descricaoSemVagas leadSemVagas';

export const NUMEROS = ['n', 'x', 'y', 'ordem', 'foco', 'versao', 'validadeEmMeses', 'porcentagem', 'segundos'];

export const FORMATOS = {
  // contatos.json
  contatos: campos('whatsapp telefone', '', 'unidades redes emails curriculo mensagensDoWhatsapp'),
  unidade: campos('nome emFrase estado endereco telefone', 'funcao horario'),
  rede: campos('nome endereco'),
  email: campos('nome endereco'),
  curriculo: campos('', 'envio email'),
  mensagens: campos('orcamento corte-e-dobra duvida-corte-e-dobra produto duvida-produto blog site'),
  // menu.json
  menu: campos('', '', 'menu rodape produtosNoRodape'),
  itemDoMenu: campos('id texto endereco', 'area'),
  itemDoRodape: campos('texto endereco', 'area', 'soNaPropriaPagina seExistir'),
  // produtos.json
  produtos: campos('', '', 'como perguntasComuns gruposDaInicial soNaInicial produtos'),
  como: campos('titulo video videoLegenda', '', 'passos'),
  passo: campos('titulo texto'),
  grupoDaInicial: campos('titulo tipo', 'descricao'),
  pecaSoNaInicial: campos('nome foto naObra grupo ordem'),
  produto: campos('id nome grupo foto fotoAlt resumo oque onde acao como', 'tituloGoogle descricaoGoogle medidas fotoRecorte video videoLegenda', 'passos etiqueta desenho galeria perguntas relacionados naInicial'),
  naInicial: campos('', 'grupo ordem nome foto', 'aparece'),
  linhaDaEtiqueta: campos('campo valor'),
  desenho: campos('titulo texto proporcao'),
  fotoDaGaleria: campos('foto legenda'),
  pergunta: campos('pergunta resposta'),
  // obra.json
  obra: campos('', '', 'paradas produtos'),
  parada: campos('id n nome titulo legenda', '', 'pontos regiao perto'),
  ponto: campos('x y', 'parada produto frase'),
  perto: campos('foto foco', '', 'pontos'),
  ficha: campos('grupo oque onde serve', 'nome foto pagina'),
  // vagas.json
  vagas: campos('', '', 'textos vagas'),
  textosDasVagas: campos('aoCompartilhar aoCompartilharSemVagas', '', 'comFormulario porEmail porTelefone'),
  frasesDasVagas: campos(FRASES_DAS_VAGAS),
  vaga: campos('id titulo unidade setor', 'chamada fecho', 'linhas blocos'),
  blocoDaVaga: campos('titulo', 'texto', 'itens'),
  // blog.json
  blog: campos('', '', 'assuntos naInicial etiqueta'),
  assunto: campos('id nome'),
  textoNaInicial: campos('texto', 'titulo data rotulo foto'),
  etiquetaDoBlog: campos('comoVem', '', 'pecas'),
  // medicao.json
  medicao: campos('', 'gerenciadorDeTags', 'ligada enderecosOficiais aviso whatsapp textoLido liberar'),
  avisoDeCookies: campos('versao validadeEmMeses titulo texto aceitar recusar escolher salvar politica rodape', '', 'estatistica anuncios'),
  opcaoDoAviso: campos('nome texto'),
  whatsappDaMedicao: campos('rotulo semTexto semTextoComPagina', '', 'referenciaNaMensagem'),
  textoLido: campos('porcentagem segundos'),
  liberar: campos('', '', 'googleAds meta linkedin microsoft etiquetaHtml modoDeVisualizacao')
};

const simples = (nome) => nome.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase();

/** Quantas letras é preciso trocar, pôr ou tirar para ir de uma palavra à outra. */
function distancia(a, b) {
  let linha = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    linha = linha.reduce((nova, _, j) => [...nova, j === 0 ? i : Math.min(linha[j] + 1, nova[j - 1] + 1, linha[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))], []);
  }
  return linha[b.length];
}

/** O nome mais parecido da lista, ou undefined se nenhum é parecido. */
export function parecido(nome, lista) {
  const [melhor] = lista.map((n) => ({ n, d: distancia(simples(nome), simples(n)) })).sort((a, b) => a.d - b.d);
  return melhor && melhor.d <= Math.max(1, Math.floor(nome.length / 4)) ? melhor.n : undefined;
}
