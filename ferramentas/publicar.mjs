// npm run publicar: confere o site e mostra o que vai ao ar desde a última publicação, com o endereço de prova. Não publica nada.
// npm run publicar -- --sim: publica o que foi mostrado, espera o GitHub publicar e conferir no ar, e diz como terminou.
// O sim vale só para a lista que a pessoa viu: se algo mudou depois, o programa mostra a lista nova e pede o sim de novo. Interrompido no meio,
// basta rodar outra vez: ele acha a publicação que já estava andando.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { CONFIGURACAO, SITE } from './lib/caminhos.mjs';
import { exigeConferido } from './lib/conferencia.mjs';
import { para, roda } from './lib/erros.mjs';
import { versao } from './lib/git.mjs';
import { SEM_INTERNET, daProva, hospedagemLigada, passoQueFalhou } from './lib/github.mjs';
import { buscaNovidades, envia, junta } from './lib/juntar.mjs';
import { emLinhas, mudancas, quantas } from './lib/mudancas.mjs';
import { JA_FOI, contaOFim, marcaDe, mostraAProva, publica, ultimaPublicada } from './lib/publicacao.mjs';
import { NO_AR, RASCUNHO, assina, exigeRepositorio, exigeSemConflito, fotografia, haMudanca, interno, vaiParaORascunho } from './lib/repositorio.mjs';
import { opcoes } from './lib/opcoes.mjs';

const termina = async (repositorio, qual, resultado) => { await contaOFim(repositorio, qual, resultado); if (['erro', 'nao-comecou'].includes(resultado.fim)) process.exitCode = 1; };

/**
 * Não há lista para mostrar, porque o site daqui já foi publicado, mas a publicação mais recente dele parou no meio. O que falta é o GitHub publicar
 * a mesma versão de novo: até lá ela pode estar sem a etiqueta, ou o site fora do ar.
 */
async function repeteAQueParou(repositorio, qual, resultado, { sim, quando }) {
  const { fim, execucao } = resultado;
  if (marcaDe(qual) && (fim === 'nenhuma' || passoQueFalhou(repositorio, execucao.id) === 'Conferir no ar')) {
    console.log(`Não há nada novo para publicar: o site guardado é igual ao que está no ar desde ${quando}.${fim === 'nenhuma' ? '' : ' A última conferência achou um problema. Para ver se ele continua: npm run conferir-no-ar'}`);
    return;
  }
  console.log(`Não há mudança nova no site, mas a última publicação não terminou.${sim ? ' Pedi ao GitHub para publicar a mesma versão de novo.' : ''}`);
  if (sim) { await termina(repositorio, qual, await publica(repositorio, NO_AR, qual)); return; }
  if (fim === 'nenhuma') console.log('\nO GitHub recebeu a versão, mas ainda não a publicou.'); else await contaOFim(repositorio, qual, resultado);
  console.log('\nPara o GitHub publicar a mesma versão de novo: npm run publicar -- --sim');
}

await roda(async () => {
  const { sim } = opcoes({ sim: { type: 'boolean' } }, 'Use npm run publicar, para ver o que vai ao ar, ou npm run publicar -- --sim, para publicar.');
  const repositorio = exigeRepositorio();
  exigeSemConflito();
  assina();
  buscaNovidades();
  const hospedagem = hospedagemLigada(repositorio);
  if (!hospedagem) para('o site ainda não tem hospedagem ligada, e por isso não há onde publicar. Quem conduz essa parte é a habilidade /hospedagem. Até lá, npm run guardar guarda o trabalho, e npm run ver mostra o site neste computador.');
  const deOutroRamo = vaiParaORascunho();
  if (haMudanca()) {
    console.log('Ainda não foi guardado:');
    emLinhas(mudancas('HEAD', fotografia())).forEach((l) => console.log(l));
    para('só se publica o que está guardado. Rode npm run guardar -- "o que mudou" e depois npm run publicar. Se for para publicar sem isto, tire antes da frente com npm run desfazer, que deixa uma cópia.');
  }
  if (junta(deOutroRamo)) console.log('Veio do GitHub o que foi guardado em outro computador, e está na lista de baixo.');

  const qual = versao('HEAD'), enviada = versao(`refs/remotes/origin/${NO_AR}`), noSite = (de) => mudancas(de, qual).filter((g) => g.noSite);
  // a enviada por último pode ser outra versão com o mesmo site: depois dela, só se guardou uma anotação ou uma regra do Claude
  const mesmoSite = enviada === qual || (enviada && !noSite(enviada).length);
  let parada;
  if (mesmoSite) {
    const resultado = await publica(repositorio, NO_AR, enviada, { soOlhar: true });
    if (resultado.execucao && ['certo', 'andando'].includes(resultado.fim)) {
      // sem a etiqueta, ela foi publicada antes de alguém ligar o endereço: a mesma versão vai de novo, agora para ser conferida e marcada. Antes,
      // busca a etiqueta outra vez: a publicação pode ter terminado enquanto este programa esperava por ela
      if (resultado.fim === 'certo') buscaNovidades({ obrigatorio: false });
      const conferir = sim && resultado.fim === 'certo' && !marcaDe(enviada);
      console.log(`Não há nada novo para publicar: o site guardado é igual ao da última publicação.${conferir ? ' Pedi ao GitHub para conferi-la de novo no ar.' : ''}`);
      await termina(repositorio, enviada, conferir ? await publica(repositorio, NO_AR, enviada, { deNovo: true }) : resultado);
      return;
    }
    parada = resultado;
  }
  const ultima = ultimaPublicada(repositorio);
  let lista = ultima && noSite(ultima.qual), desde = `a publicação ${ultima?.quando ? `de ${ultima.quando}` : 'anterior'}`;
  if (lista && !lista.length) {
    if (mesmoSite) { await repeteAQueParou(repositorio, enviada, parada, { sim, quando: ultima.quando }); return; }
    // o site daqui voltou a ser o de antes, mas a versão enviada depois daquela pode ter chegado ao ar: o GitHub só não a confirmou
    lista = noSite(enviada); desde = 'a última versão enviada, que não foi confirmada no ar';
  }
  exigeConferido('Nada foi publicado.');

  const mostrada = interno('lista-mostrada'), viu = existsSync(mostrada) && readFileSync(mostrada, 'utf8') === qual;
  if (!sim || !viu) {
    console.log(lista ? `\nO que vai ao ar, desde ${desde}:` : '\nÉ a primeira publicação: vai o site inteiro.');
    if (lista) emLinhas(lista).forEach((l) => console.log(l));
    console.log(`Onde: ${CONFIGURACAO.trocadoEm ? SITE : 'no endereço provisório da hospedagem. O site oficial não muda'}.`);
    if (parada?.fim === 'erro') console.log('É o mesmo site da última publicação, que não terminou bem. Com o sim, o GitHub o manda de novo.');
    writeFileSync(mostrada, qual);
    if (lista) console.log(quantas(lista));
    const prova = lista && daProva(hospedagem) && await mostraAProva(repositorio, { soOlhar: true });
    console.log(`\nNada foi publicado ainda.${sim ? ' O sim vale só para a lista que a pessoa viu, e esta é nova.' : ''} Mostre a lista à pessoa${prova ? ' e passe o endereço de prova, para ela ver antes no celular' : ''}; se ela disser sim: npm run publicar -- --sim`);
    if (sim) process.exitCode = 1;
    return;
  }
  const ida = envia(repositorio, { [RASCUNHO]: qual, [NO_AR]: qual });
  if (ida === 'sem-internet') para(SEM_INTERNET);
  if (ida === 'atrasado') para('alguém guardou ou publicou agora mesmo, e nada foi publicado daqui. Rode npm run publicar para ver a lista nova.');
  if (ida === 'foi') console.log(JA_FOI);
  await termina(repositorio, qual, await publica(repositorio, NO_AR, qual, { acabouDeIr: enviada !== qual }));
});
