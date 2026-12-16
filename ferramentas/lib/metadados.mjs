// O que vem escondido dentro de uma foto ou de um vídeo: lugar onde foi feito, aparelho, nome de quem tirou. Nada disso vai para o ar.
// Olha só a estrutura do arquivo, sem abrir a imagem.

/** Pedaços de um .webp: [['VP8 ', inicio], ['EXIF', inicio]...] */
function* pedacosDoWebp(b) {
  for (let i = 12; i + 8 <= b.length;) { yield b.toString('latin1', i, i + 4); i += 8 + b.readUInt32LE(i + 4) + (b.readUInt32LE(i + 4) % 2); }
}
function* pedacosDoPng(b) {
  for (let i = 8; i + 8 <= b.length;) { yield b.toString('latin1', i + 4, i + 8); i += 12 + b.readUInt32BE(i); }
}
/** Os blocos do .jpg até a imagem começar: o número do bloco e o começo do texto dele, como "E1 Exif". */
function* pedacosDoJpg(b) {
  for (let i = 2; i + 4 <= b.length && b[i] === 0xff && b[i + 1] !== 0xda; i += 2 + b.readUInt16BE(i + 2)) yield `${b[i + 1].toString(16).toUpperCase()} ${b.toString('latin1', i + 4, i + 32)}`;
}

/** Devolve o nome do que achou ("EXIF", "lugar da gravação"...) ou null. */
export function escondido(nome, b) {
  if (/\.webp$/.test(nome)) return [...pedacosDoWebp(b)].find((p) => /^(EXIF|XMP )$/.test(p))?.trim() ?? null;
  if (/\.png$/.test(nome)) return [...pedacosDoPng(b)].find((p) => /^(eXIf|tEXt|iTXt|zTXt)$/.test(p)) ?? null;
  if (/\.jpe?g$/.test(nome)) return [...pedacosDoJpg(b)].some((p) => /^(E1 (Exif|http:\/\/ns\.adobe)|ED Photoshop)/.test(p)) ? 'EXIF' : null;
  if (/\.mp4$/.test(nome)) return ['\u00a9xyz', 'com.apple.quicktime.location', 'loci'].some((m) => b.includes(Buffer.from(m, 'latin1'))) ? 'lugar da gravação' : null;
  return null;
}
