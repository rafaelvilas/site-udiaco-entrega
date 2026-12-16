// As marcas dos moldes e das páginas:
//   {{contatos.whatsapp}}   um valor do contexto (os dados de conteudo/ e o que o gerador calculou);
//   {{> menu}}              um pedaço guardado em moldes/partes/menu.html.
// Molde não tem laço nem condição: quem repete ou escolhe é o JavaScript do gerador, que entrega o trecho pronto com h`...`.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { MOLDES } from './caminhos.mjs';
import { para } from './erros.mjs';
import { leArquivo } from './leitura.mjs';

/** Trecho de HTML já pronto: entra na página como está. Todo o resto (texto, número) é escapado. */
export class Html {
  constructor(texto) { this.texto = texto; }
  toString() { return this.texto; }
}

const TROCA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escapa = (texto) => String(texto).replace(/[&<>"]/g, (c) => TROCA[c]);

const emHtml = (valor) => {
  if (valor === null || valor === undefined || valor === false) return '';
  if (Array.isArray(valor)) return valor.map(emHtml).join('');
  if (valor instanceof Html) return valor.texto;
  if (typeof valor === 'object') throw new TypeError(`um bloco de dados entrou no lugar de um texto: ${JSON.stringify(valor).slice(0, 120)}`);
  return escapa(valor);
};

/** HTML escrito no JavaScript: h`<li>${nome}</li>`. Texto é escapado; lista e outro h`` entram como estão; null e false somem. */
export const h = (textos, ...valores) => new Html(textos.reduce((tudo, t, i) => tudo + emHtml(valores[i - 1]) + t));

/** Dados para o Google (JSON-LD). O "<" vai codificado para nenhum texto conseguir fechar o script. */
export const jsonLd = (dados) => new Html(`<script type="application/ld+json">${JSON.stringify(dados).replace(/</g, '\\u003c')}</script>`);

const MARCA = /\{\{\s*(>?)\s*([\w.-]+)\s*\}\}/g;
const linhaDe = (texto, posicao) => texto.slice(0, posicao).split('\n').length;

/** Troca as marcas de um texto. `onde` é o nome do arquivo, para o erro dizer onde está a marca que não existe. */
export function preenche(texto, contexto, onde, { escapar = true } = {}) {
  const solta = texto.replace(MARCA, (m) => ' '.repeat(m.length)).search(/\{\{/);
  if (solta >= 0) para(`${onde}, linha ${linhaDe(texto, solta)}: há uma marca {{ }} mal escrita. O certo é {{nome.do.dado}} ou {{> pedaco}}.`);
  return texto.replace(MARCA, (marca, pedaco, nome, posicao) => {
    if (pedaco) return parte(nome, contexto, `${onde}, linha ${linhaDe(texto, posicao)}`);
    const valor = nome.split('.').reduce((v, chave) => (v === undefined || v === null ? undefined : v[chave]), contexto);
    if (valor === undefined) para(`${onde}, linha ${linhaDe(texto, posicao)}: a marca ${marca} não existe. Confira o nome ou apague a marca.`);
    if (valor && typeof valor === 'object' && !Array.isArray(valor) && !(valor instanceof Html)) {
      para(`${onde}, linha ${linhaDe(texto, posicao)}: a marca ${marca} é um grupo, e não um dado. Dentro dele há: ${Object.keys(valor).map((k) => `{{${nome}.${k}}}`).join(', ')}.`);
    }
    return escapar ? emHtml(valor) : String(valor ?? '');
  });
}

const guardados = new Map();
/** Lê um arquivo de texto uma vez por montagem. */
export function leTexto(arquivo) {
  if (!guardados.has(arquivo)) guardados.set(arquivo, leArquivo(arquivo));
  return guardados.get(arquivo);
}

/** Um pedaço de moldes/partes, já com as marcas trocadas. */
export function parte(nome, contexto, quemPediu = 'o gerador') {
  const arquivo = join(MOLDES, 'partes', `${nome}.html`);
  if (!existsSync(arquivo)) para(`${quemPediu}: o pedaço {{> ${nome}}} não existe. Os que existem estão em moldes/partes/.`);
  return preenche(leTexto(arquivo).trimEnd(), contexto, `moldes/partes/${nome}.html`);
}
