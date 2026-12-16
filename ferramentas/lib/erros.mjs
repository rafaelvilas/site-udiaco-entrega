// Erro de conteúdo: algo que quem edita o site consegue corrigir. Aparece como uma frase, sem o rastro técnico do Node.
export class ErroDeConteudo extends Error {}

/** Para a montagem com uma ou mais mensagens. */
export function para(...mensagens) {
  throw new ErroDeConteudo(mensagens.flat().join('\n'));
}

/** Roda um programa de linha de comando: erro de conteúdo sai em português, com código 1; erro de programação mostra o rastro. */
export async function roda(programa) {
  try {
    await programa();
  } catch (erro) {
    if (erro instanceof ErroDeConteudo) {
      const linhas = erro.message.split('\n');
      console.error(`\nParei. ${linhas.length === 1 ? 'Há 1 coisa' : `Há ${linhas.length} coisas`} para corrigir:\n`);
      linhas.forEach((l) => console.error(`  - ${l}`));
      console.error('\nCorrija e rode de novo.\n');
    } else {
      console.error('\nO programa falhou por um motivo que ele não esperava. Mostre esta mensagem ao Claude:\n');
      console.error(erro);
    }
    process.exitCode = 1;
  }
}
