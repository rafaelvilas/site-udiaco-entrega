// Abre um arquivo .zip sem programa de fora: o Node sabe descomprimir, mas não sabe ler a lista do que há dentro. Só lê; quem grava é quem chama.
import { inflateRawSync } from 'node:zlib';
import { para } from './erros.mjs';

/** [{ nome, conteudo }] de tudo o que é arquivo no zip. `bytes`: o zip inteiro. */
export function abreZip(bytes) {
  const naoServe = () => para('o arquivo .zip está incompleto ou estragado. Baixe de novo, ou peça outro a quem mandou.');
  // a lista do que há dentro fica no fim do arquivo, depois desta marca
  const fim = bytes.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  if (fim < 0 || fim + 22 > bytes.length) naoServe();
  const arquivos = [];
  let p = bytes.readUInt32LE(fim + 16);
  for (let falta = bytes.readUInt16LE(fim + 10); falta > 0; falta--) {
    if (p + 46 > bytes.length || bytes.readUInt32LE(p) !== 0x02014b50) naoServe();
    const marcas = bytes.readUInt16LE(p + 8), jeito = bytes.readUInt16LE(p + 10), tamanho = bytes.readUInt32LE(p + 20), doNome = bytes.readUInt16LE(p + 28), onde = bytes.readUInt32LE(p + 42);
    const nome = bytes.toString(marcas & 0x800 ? 'utf8' : 'latin1', p + 46, p + 46 + doNome).replaceAll('\\', '/');
    p += 46 + doNome + bytes.readUInt16LE(p + 30) + bytes.readUInt16LE(p + 32);
    if (nome.endsWith('/')) continue;
    if (marcas & 1) para('o arquivo .zip tem senha, e este programa não sabe abrir. Abra à mão e faça outro, sem senha.');
    if (onde + 30 > bytes.length || ![0, 8].includes(jeito)) naoServe();
    const comeco = onde + 30 + bytes.readUInt16LE(onde + 26) + bytes.readUInt16LE(onde + 28), dados = bytes.subarray(comeco, comeco + tamanho);
    try { arquivos.push({ nome, conteudo: jeito ? inflateRawSync(dados) : Buffer.from(dados) }); } catch { naoServe(); }
  }
  return arquivos;
}
