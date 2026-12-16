// O que não pode estar escrito à mão: contato fora de contatos.json, rastro da construção do site e dado pessoal.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONTEUDO, MOLDES, PAGINAS, PUBLICO } from './caminhos.mjs';

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/i;
// de propósito pega muitos jeitos de escrever: (11) 4189-9144, 11 4189.9144, 4189-9144, 11947011976, 0800 123 4567
const TELEFONES = [
  /(?:wa\.me\/|whatsapp\.com\/send\?phone=|mailto:|tel:)[\w+]+/i,
  /\(\s?\d{2}\s?\)\s?9?\s?\d{4}[\s.-]?\d{4}(?!\d)/,
  /(?<![\d.,-])\d{2}[\s.-]9?\d{4}[.-]\d{4}(?![\d-])/,
  /(?<![\d.,-])\d{2}[\s.-]9\d{4}\s\d{4}(?![\d-])/,
  /(?<![\d.,-]|NBR:? )(?!(?:1\d|20)\d\d-(?:1\d|20)\d\d)\d{4,5}-\d{4}(?![\d-])/,      // menos anos (1843-1903) e norma (NBR 7480-2007)
  /(?<![\d.,-])(?:55)?[1-9]\d9\d{8}(?!\d)/,
  /(?<![\d.,-])0[38]00[\s.-]?\d{3}[\s.-]?\d{3,4}(?!\d)/
];
/** O primeiro contato escrito num texto, ou undefined. */
const contatoEm = (texto) => [...TELEFONES, EMAIL].map((r) => r.exec(texto)?.[0]).find(Boolean);

// o que não é texto nem endereço e tem muito número: o traçado dos desenhos, as listas de tamanhos de foto
const semDesenho = (html) => html.replace(/\s(?:d|viewBox|points|transform|srcset|sizes|style|width|height)="[^"]*"/g, '');
const lidos = (pasta, tipo) => readdirSync(pasta, { recursive: true }).map(String).filter((f) => tipo.test(f)).map((f) => [f.replaceAll('\\', '/'), readFileSync(join(pasta, f), 'utf8')]);

/**
 * Telefone, WhatsApp e e-mail moram em conteudo/contatos.json. Em página, molde, programa ou outro arquivo de conteúdo, é engano.
 * O do-wordpress.json fica de fora: nada dele aparece no site, e há nome de foto que parece telefone.
 */
export function confereContatosEscritos({ erro, aviso }) {
  const onde = [
    ...lidos(PAGINAS, /\.html$/).map(([f, t]) => [`paginas/${f}`, semDesenho(t)]),
    ...lidos(MOLDES, /\.html$/).map(([f, t]) => [`moldes/${f}`, semDesenho(t)]),
    ...lidos(join(PUBLICO, 'js'), /\.js$/).map(([f, t]) => [`publico/js/${f}`, t]),
    ...lidos(CONTEUDO, /^[\w-]+\.json$/).filter(([f]) => !['contatos.json', 'do-wordpress.json'].includes(f)).map(([f, t]) => [`conteudo/${f}`, t])
  ];
  for (const [arquivo, texto] of onde) {
    const achado = contatoEm(texto.replaceAll('(11) 90000-0000', ''));          // o exemplo dentro do campo Celular do formulário
    const conserto = arquivo.startsWith('conteudo/') ? 'Aqui, escreva a frase sem ele: os botões da página já levam ao contato' : 'Aqui ele entra por marca, como {{contatos.telefone}}';
    if (achado) erro(`${arquivo} tem "${achado}" escrito direto. Contato se escreve só em conteudo/contatos.json. ${conserto}.`);
  }
  // num texto do blog pode ser de propósito (o contato de um evento); mas o da Udiaço, quando mudar, vai ficar velho ali
  for (const [f, texto] of lidos(CONTEUDO, /\.md$/)) {
    const achado = contatoEm(semDesenho(texto));
    if (achado) aviso(`conteudo/${f} tem "${achado}" escrito no texto. Se o número mudar, este não muda junto.`);
  }
}

// rastros da fase de construção que não podem ir para o ar
const RASTROS = ['{{', '[object Object]', 'Versão de teste', '/v3/', '../comum', 'ainda não foi feita', 'ainda está sendo ligado', 'lorem ipsum', '//localhost', '//127.0.0.1'];
// de um computador, de uma pessoa ou de uma hospedagem de teste
const PESSOAIS = [
  [/[a-z]:[\\/]+users[\\/]+[\w.-]+|file:\/\/\/|onedrive[\\/ -]/i, 'um caminho de pasta do computador de alguém'],
  [/(?<![\w.])\/Users\/[\w.-]+/, 'um caminho de pasta do computador de alguém'],
  [/\/\/[\w-]+\.(?:[a-z]+\.app|(?:pages|workers)\.dev|github\.io)\b/i, 'um endereço de teste, e não o do site'],
  [/[\w.+-]+@(?:gmail|hotmail|outlook|live|yahoo|icloud|uol|bol|terra|ig)\.com(?:\.br)?/i, 'um e-mail pessoal']
];

/** Vale para o texto inteiro de um arquivo que vai para o ar. Devolve as frases de erro. */
export function rastros(texto) {
  const baixo = texto.toLowerCase();
  return [
    ...RASTROS.filter((r) => baixo.includes(r.toLowerCase())).map((r) => `tem "${r}", que é rastro da construção do site.`),
    ...PESSOAIS.flatMap(([regra, oque]) => { const m = regra.exec(texto); return m ? [`tem "${m[0]}", que é ${oque}.`] : []; })
  ];
}
