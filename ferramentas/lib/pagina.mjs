// Uma página inteira: junta o miolo (de paginas/ ou de um molde) com a moldura de moldes/pagina.html: cabeça, menu, fecho, rodapé e a
// barra do celular. O cabeçalho do arquivo diz o que muda de uma página para outra:
//   titulo, descricao            o que aparece na aba, no Google e no cartão de compartilhar (obrigatórios; a 404 dispensa a descrição)
//   titulo-google, descricao-google   quando o Google e a aba do navegador leem outra frase; o cartão de compartilhar não muda
//   descricao-ao-compartilhar    quando o texto do cartão do WhatsApp é outro
//   imagem                       a foto do cartão de compartilhar, com caminho desde a raiz
//   tipo                         website (padrão) ou article
//   css, js                      nomes em publico/css e publico/js, separados por vírgula, na ordem
//   js-antes                     script que roda antes de a página aparecer (só a abertura da inicial)
//   corpo, principal             classe do <body> e do <main>
//   cor                          cor da barra do navegador no celular (padrão #ffffff)
//   menu                         o item do menu que fica aceso; "so-a-marca" troca o menu pelo logo
//   pagina, nome                 quem é a página, para a medição de visitas: o tipo (inicial, produto, obra... ver lib/medicao.mjs) e, se
//                                tiver, o nome que vai na mensagem do WhatsApp
//   peca                         nas páginas de produto, o id dele
//   inicio                       para onde o logo leva (padrão /)
//   chamada, chamada-texto, onde o botão Mandar o projeto do menu e da barra: a mensagem do WhatsApp, o texto e o nome na medição.
//                                Sem chamada, o botão desce até o fecho
//   fecho, rodape, barra         sim ou não (padrão sim)
//   endereco                     quando não é o nome do arquivo
// O miolo pode começar com um bloco <cabeca>...</cabeca>: vai para dentro do <head> (fotos que baixam antes, dados para o Google).
import { join } from 'node:path';
import { MOLDES, SITE } from './caminhos.mjs';
import { lista, separa, simOuNao } from './cabecalho.mjs';
import { juntaCodigos } from './codigos.mjs';
import { para } from './erros.mjs';
import { h, Html, leTexto, parte, preenche } from './marcas.mjs';
import { montaNavegacao } from './navegacao.mjs';

const CONHECIDOS = new Set(['titulo', 'titulo-google', 'descricao', 'descricao-google', 'descricao-ao-compartilhar', 'imagem', 'tipo', 'css', 'js', 'js-antes',
  'corpo', 'principal', 'cor', 'menu', 'inicio', 'chamada', 'chamada-texto', 'onde', 'peca', 'pagina', 'nome', 'fecho', 'rodape', 'barra', 'endereco']);

/** Sobra de linha em branco e de comentário não vai para o ar: o comentário é para quem edita o molde. */
const enxuga = (texto) => texto.replace(/<!--[\s\S]*?-->/g, '').replace(/[ \t]+$/gm, '').replace(/\n{2,}/g, '\n').trim() + '\n';

/**
 * `texto` é o arquivo inteiro (cabeçalho e miolo); `onde`, o nome dele para as mensagens; `base`, o contexto comum do site;
 * `extra`, as marcas próprias desta página. Devolve { endereco, texto, publicavel }.
 */
export function montaPagina({ texto, onde, endereco, area = '', extra = {}, base }) {
  const { dados: cru, corpo, linhas } = separa(texto, onde);
  const contexto = { ...base.marcas, ...extra };
  const dados = Object.fromEntries(Object.entries(cru).map(([k, v]) => [k, preenche(v, contexto, onde, { escapar: false })]));
  const estranho = Object.keys(dados).find((k) => !CONHECIDOS.has(k));
  if (estranho) para(`${onde}: o cabeçalho tem "${estranho}", que não existe. Os nomes aceitos estão no alto de ferramentas/lib/pagina.mjs.`);
  endereco = dados.endereco || endereco;
  const naoAchou = endereco === '/404.html';
  for (const campo of naoAchou ? ['titulo'] : ['titulo', 'descricao', 'imagem']) if (!dados[campo]) para(`${onde}: falta "${campo}" no cabeçalho.`);

  const liga = (campo) => simOuNao(dados[campo], true, `${onde}, ${campo}`);
  const fecho = liga('fecho');
  const ate = (sufixo) => dados.onde && h` data-onde="${dados.onde}-${sufixo}"${dados.peca && h` data-peca="${dados.peca}"`}`;
  const chamada = (classe, sufixo) => (dados.chamada
    ? h`<a${classe} href="${dados.chamada}" target="_blank" rel="noopener"${ate(sufixo)}>${dados['chamada-texto'] || 'Mandar o projeto'}</a>`
    : h`<a${classe} href="${fecho ? '#contato' : '/#contato'}">Mandar o projeto</a>`);
  const completo = (caminho) => (caminho.startsWith('/') ? SITE + caminho : caminho);

  const daPagina = {
    ...contexto,
    pagina: {
      titulo: dados['titulo-google'] || dados.titulo,
      cor: dados.cor || '#ffffff',
      inicio: dados.inicio || '/',
      corpo: [['class', dados.corpo], ['data-pagina', dados.pagina], ['data-produto', dados.peca], ['data-nome', dados.nome]].map(([nome, valor]) => valor && h` ${nome}="${valor}"`),
      principal: dados.principal ? h` class="${dados.principal}"` : '',
      // max-image-preview:large é o que deixa o Google mostrar a foto da página em tamanho grande
      robos: base.teste || naoAchou ? h`<meta name="robots" content="noindex, nofollow">` : h`<meta name="robots" content="max-image-preview:large">`,
      scriptAntes: lista(dados['js-antes']).map((js) => h`<script src="/js/${js}.js"></script>`),
      estilos: lista(dados.css).map((css) => h`
  <link rel="stylesheet" href="/css/${css}.css">`),
      scripts: lista(dados.js).map((js) => h`
  <script src="/js/${js}.js" defer></script>`),
      apresentacao: naoAchou ? '' : h`<meta name="description" content="${dados['descricao-google'] || dados.descricao}">
  <link rel="canonical" href="${SITE}${endereco}">
  <meta property="og:type" content="${dados.tipo || 'website'}">
  <meta property="og:locale" content="pt_BR">
  <meta property="og:site_name" content="${base.marcas.empresa.nome}">
  <meta property="og:title" content="${dados.titulo}">
  <meta property="og:description" content="${dados['descricao-ao-compartilhar'] || dados.descricao}">
  <meta property="og:url" content="${SITE}${endereco}">
  <meta property="og:image" content="${completo(dados.imagem)}">`,
      chamadaDoMenu: chamada(h` class="menu-chama"`, 'menu'),
      chamadaDaBarra: chamada('', 'baixo')
    },
    navegacao: montaNavegacao(base, { endereco, ativo: dados.menu, area, fecho })
  };

  // o miolo: separa o que vai para o <head>; as linhas do cabeçalho voltam em branco, para o erro apontar a linha certa do arquivo
  const alinhado = '\n'.repeat(linhas) + corpo;
  const [cabeca = ''] = alinhado.match(/<cabeca>[\s\S]*?<\/cabeca>/) || [];
  const miolo = preenche(cabeca ? alinhado.replace(cabeca, cabeca.replace(/[^\n]/g, '')) : alinhado, daPagina, onde);
  daPagina.pagina.cabeca = new Html(preenche(cabeca.replace(/<\/?cabeca>/g, ''), daPagina, onde));
  daPagina.pagina.miolo = new Html(miolo);
  daPagina.pagina.menu = new Html(parte(dados.menu === 'so-a-marca' ? 'so-a-marca' : 'menu', daPagina));
  daPagina.pagina.fecho = new Html(fecho ? parte('fecho', daPagina) : '');
  daPagina.pagina.rodape = new Html(liga('rodape') ? parte('rodape', daPagina) : '');
  daPagina.pagina.barra = new Html(liga('barra') ? parte('barra-do-celular', daPagina) : '');
  const molde = join(MOLDES, 'pagina.html');
  return { endereco, texto: juntaCodigos(enxuga(preenche(leTexto(molde), daPagina, 'moldes/pagina.html'))), publicavel: !naoAchou };
}
