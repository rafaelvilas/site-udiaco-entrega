// O sharp, que converte fotos, é o único pacote de fora do projeto, e só o preparar-foto e o trazer-do-wordpress precisam dele. Se instala uma
// vez, com npm install; montar, ver e conferir funcionam sem ele.
import { para } from './erros.mjs';

export async function chamaSharp() {
  try { return (await import('sharp')).default; } catch {
    return para('falta o programa que converte fotos (sharp). Ele se instala uma vez só, com internet: rode npm install e repita o comando.');
  }
}
