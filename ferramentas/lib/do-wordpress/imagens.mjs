// As fotos que vêm do WordPress, no formato do site: WebP, sem os dados escondidos (lugar, aparelho, data) e com o peso contido.
// Quem chama passa o sharp, que é o conversor de fotos (npm install), e grava o que volta em publico/img/blog/.

const QUALIDADE = 78;
const LADO_NO_CORPO = 1200;          // a coluna de leitura tem menos de 800 pontos: 1200 já atende tela fina

/** A foto do meio do texto, num tamanho só. */
export const fotoDoCorpo = (sharp, dados) => sharp(dados).autoOrient()
  .resize({ width: LADO_NO_CORPO, height: LADO_NO_CORPO, fit: 'inside', withoutEnlargement: true })
  .webp({ quality: QUALIDADE, effort: 6, smartSubsample: true }).toBuffer();
