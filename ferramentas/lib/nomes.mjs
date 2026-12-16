// O nome de um arquivo em publico/ e em paginas/ vira endereço do site. Espaço, acento e maiúscula funcionam no computador e dão "página
// não encontrada" na hospedagem, ou chegam quebrados no WhatsApp. Por isso a regra é uma só, e a montagem para quando um nome foge dela.
import { extname } from 'node:path';

const CERTO = /^[a-z0-9_-][a-z0-9._-]*$/;
export const nomeCerto = (nome) => CERTO.test(nome);

/** "Foto do Pátio (2).WEBP" vira "foto-do-patio-2.webp". */
export function sugereNome(nome) {
  const tipo = extname(nome), limpo = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
  return (limpo(nome.slice(0, nome.length - tipo.length)).replace(/-{2,}/g, '-').replace(/^[-.]+|[-.]+$/g, '') || 'arquivo') + limpo(tipo);
}

export const REGRA_DO_NOME = 'use só letras minúsculas sem acento, números, hífen, sublinhado e ponto';
/** A frase do erro, com o nome que serve. */
export const nomeErrado = (caminho, nome) => `o nome ${caminho} não serve para endereço de site: ${REGRA_DO_NOME}. Sugestão: ${sugereNome(nome)}.`;
