// Lê um arquivo de texto escrito por qualquer programa e devolve as letras certas. O normal é UTF-8; o Bloco de Notas e o Excel às vezes
// gravam no alfabeto antigo do Windows (ANSI) ou em UTF-16 ("Unicode"), e sem isto os acentos viravam sinais estranhos no site.
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { RAIZ } from './caminhos.mjs';
import { para } from './erros.mjs';

const le = (bytes, alfabeto, opcoes) => new TextDecoder(alfabeto, opcoes).decode(bytes);       // a marca invisível do começo (BOM) já sai aqui

function letrasDe(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return le(bytes, 'utf-16le');
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return le(bytes, 'utf-16be');
  try { return le(bytes, 'utf-8', { fatal: true }); } catch { return le(bytes, 'windows-1252'); }
}

/** O texto do arquivo, com a quebra de linha sempre igual. Para, com uma frase só, se for do Word ou do Excel com o final do nome trocado. */
export function leArquivo(arquivo) {
  const bytes = readFileSync(arquivo), comeco = bytes.toString('latin1', 0, 4);
  if (comeco === 'PK\x03\x04' || comeco === '\xd0\xcf\x11\xe0') {
    para(`${relative(RAIZ, arquivo).replaceAll('\\', '/')} é um arquivo do Excel ou do Word com o final do nome trocado. ${arquivo.endsWith('.csv') ? 'Abra no Excel e use Salvar como, no tipo "CSV UTF-8 (delimitado por vírgulas)".' : 'Copie o texto para um arquivo de texto simples, com o mesmo nome.'}`);
  }
  return letrasDe(bytes).replace(/\r\n?/g, '\n');
}
