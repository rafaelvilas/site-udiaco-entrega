// Espera o GitHub publicar uma versão e conta o que aconteceu. Publicar leva alguns minutos, e o programa pode ser interrompido no meio sem
// estrago: a publicação continua lá, e rodar o comando de novo volta a olhar para ela.
import { setTimeout as espera } from 'node:timers/promises';
import { CONFIGURACAO, SITE } from './caminhos.mjs';
import { contem, git, versao } from './git.mjs';
import { enderecoDe, passoQueFalhou, publicaDeNovo, publicacoes, ultimaCerta } from './github.mjs';
import { buscaNovidades } from './juntar.mjs';
import { quemResponde } from './prova-no-ar.mjs';
import { NO_AR, RASCUNHO, versoesNoAr } from './repositorio.mjs';

const LIMITE = 9 * 60;                           // segundos. Abaixo dos 10 minutos que o Claude dá, no máximo, a um comando
/** Dito logo depois do envio: o que falhar daí em diante não impede mais a publicação. */
export const JA_FOI = 'A versão foi enviada, e o GitHub vai publicá-la, mesmo que este programa pare aqui.';

/**
 * Põe no ar a versão `qual` do ramo, que já está no GitHub, e espera terminar. `acabouDeIr`: ela foi enviada agora, e o GitHub já vai publicar
 * sozinho; senão, aproveita a publicação que houver, ou pede outra se a última falhou. Com `deNovo`, pede outra mesmo que tenha dado certo. Com
 * `soOlhar`, não pede nada. Devolve { fim, execucao, endereco }, com `fim` 'certo', 'erro', 'andando' (passou do tempo), 'nao-comecou' ou 'nenhuma'.
 */
export async function publica(repositorio, ramo, qual, { acabouDeIr = false, soOlhar = false, deNovo = false } = {}) {
  const antes = publicacoes(repositorio, ramo, qual);
  let [vez] = antes, velhas = [];
  if (deNovo || (!acabouDeIr && !vez?.andando && !vez?.certa)) {
    // a execução pulada ('skipped') é a de quando a hospedagem ainda não estava ligada: não publicou nada
    if (soOlhar) return { fim: vez && vez.fim !== 'skipped' ? 'erro' : 'nenhuma', execucao: vez };
    velhas = antes.map((p) => p.id);
    publicaDeNovo(repositorio, ramo);
    vez = undefined;
  }
  if (!vez || vez.andando) console.log(`O GitHub está ${ramo === NO_AR ? 'publicando o site' : 'preparando o endereço de prova'}. Leva alguns minutos...`);
  for (let pausa = 2, gasto = 0; !vez || vez.andando; gasto += pausa, pausa = Math.min(pausa + 1, 10)) {
    if (gasto > LIMITE || (!vez && gasto > 90)) return { fim: vez ? 'andando' : 'nao-comecou', execucao: vez };
    await espera(pausa * 1000);
    vez = publicacoes(repositorio, ramo, qual).find((p) => !velhas.includes(p.id));
  }
  return { fim: vez.certa ? 'certo' : 'erro', execucao: vez, endereco: enderecoDe(repositorio, qual, ramo) };
}

/** Mostra o endereço de prova, que a Cloudflare e a Vercel dão a cada versão do rascunho. `como`: as opções de publica(). Devolve se ele está pronto. */
export async function mostraAProva(repositorio, como) {
  const { fim, execucao, endereco } = await publica(repositorio, RASCUNHO, versao('HEAD'), como);
  console.log({
    certo: `\nEndereço de prova, para ver no celular antes de publicar: ${endereco || `está no resumo de ${execucao?.endereco}`}\nQuem tiver o endereço consegue abrir; o Google não mostra.`,
    erro: `\nO trabalho está guardado, mas o endereço de prova não ficou pronto. O motivo: ${execucao?.endereco} (ou gh run view ${execucao?.id} --log-failed). Para tentar de novo: npm run guardar`,
    nenhuma: '\nEsta versão ainda não tem endereço de prova. Para ter um: npm run guardar',
    andando: '\nO trabalho está guardado, e o endereço de prova ainda está sendo preparado. Daqui a uns minutos, rode npm run guardar para ver qual é.',
    'nao-comecou': `\nO trabalho está guardado, mas o GitHub não começou a preparar o endereço de prova. Veja se as execuções estão ligadas em https://github.com/${repositorio}/actions`
  }[fim]);
  return fim === 'certo';
}

/**
 * A última versão que foi publicada com certeza: { qual, quando }, ou null antes da primeira. É a da última publicação que deu certo ou a da
 * última etiqueta, a mais nova das duas: o GitHub esquece as publicações antigas, e a etiqueta fica; e a versão que foi vista no ar com um
 * ajuste faltando no painel da hospedagem tem etiqueta, mas a publicação dela termina em erro.
 */
export function ultimaPublicada(repositorio) {
  const marcadas = versoesNoAr().map((v) => ({ ...v, qual: versao(v.etiqueta) })), certa = versao(ultimaCerta(repositorio) ?? 'nenhuma');
  if (!certa || (marcadas.length && contem(marcadas[0].qual, certa))) return marcadas[0] ?? null;
  return { qual: certa, quando: marcadas.find((v) => v.qual === certa)?.quando ?? '' };
}

/** A etiqueta no-ar/... de uma versão, ou vazio: só tem quem o GitHub conferiu no ar. */
export const marcaDe = (qual) => git('tag', '--points-at', qual, '--list', 'no-ar/*')?.trim().split('\n').pop() ?? '';

/** Por que uma versão publicada está sem a etiqueta. Olha o endereço oficial na hora: ele pode ter sido ligado depois da publicação. */
async function porQueSemMarca() {
  const deNovo = 'peça ao GitHub para conferir de novo e marcar a versão: npm run publicar -- --sim';
  if (!CONFIGURACAO.trocadoEm) return `A versão foi publicada, mas não foi conferida no ar, porque a hospedagem não disse em que endereço ela abre. A habilidade /hospedagem mostra como resolver. Depois, ${deNovo}`;
  const quem = await quemResponde(SITE).catch((erro) => erro.message || erro.code);
  if (quem === 'este') return `A versão foi publicada, e ${SITE} já abre o site novo, mas ela ainda não foi conferida ali, e por isso não aparece no npm run voltar. Agora ${deNovo}`;
  if (quem === 'outro') return `A versão foi publicada, mas em ${SITE} ainda responde outro site: falta ligar o endereço oficial a ela no painel da hospedagem. Quem conduz é a habilidade /hospedagem. Depois de ligar, ${deNovo}`;
  return `A versão foi publicada, mas ${SITE} não está abrindo (${quem}). Se o endereço oficial já foi ligado a ela, o site está FORA DO AR: quem conduz é a habilidade /hospedagem. Quando abrir, ${deNovo}`;
}

/** O que dizer depois de publicar o site. */
export async function contaOFim(repositorio, qual, { fim, execucao, endereco }) {
  const ver = execucao ? ` Os detalhes: ${execucao.endereco} (ou gh run view ${execucao.id} --log-failed)` : '';
  if (fim === 'certo') {
    buscaNovidades({ obrigatorio: false });
    const marca = marcaDe(qual);
    console.log(marca ? `\nEstá no ar, e o GitHub conferiu: páginas, endereços antigos e segurança.${endereco ? ` Abra: ${endereco}` : ''}\nEsta versão ficou marcada como ${marca}. Para voltar a uma anterior: npm run voltar` : `\n${await porQueSemMarca()}`);
    return;
  }
  if (fim === 'andando') console.log('\nA publicação ainda está andando no GitHub, e não depende deste computador. Daqui a uns minutos, rode npm run publicar para ver como terminou.');
  else if (fim === 'nao-comecou') console.log(`\nO GitHub recebeu a versão, mas não começou a publicar. Veja se as execuções estão ligadas em https://github.com/${repositorio}/actions e rode npm run publicar para tentar de novo.`);
  else if (execucao.fim === 'cancelled') console.log(`\nEsta publicação foi cancelada no GitHub, ou trocada por outra mais nova. Rode npm run publicar para ver o que está valendo.${ver}`);
  else {
    const passo = passoQueFalhou(repositorio, execucao.id);
    console.log({
      Publicar: `\nA publicação parou no passo em que a versão vai para a hospedagem. O motivo, e como ficou o que estava no ar, estão escritos no fim dos detalhes: leia antes de dizer à pessoa. Corrija e rode npm run publicar de novo.${ver}`,
      'Conferir no ar': `\nA versão FOI para o ar, mas a conferência achou problema no site publicado. Veja qual é e conserte. Se for um ajuste no painel da hospedagem, confira depois com npm run conferir-no-ar; se for grave e vier da versão, volte à anterior com npm run voltar.${ver}`,
      'Marcar a versão que está no ar': `\nA versão está no ar e conferida, mas o GitHub não conseguiu marcá-la com a etiqueta, e ela não vai aparecer no npm run voltar.${ver}`
    }[passo] ?? `\nA publicação falhou${passo ? ` no passo "${passo}"` : ''}, e o que estava no ar continua como estava. Corrija o motivo e rode npm run publicar de novo.${ver}`);
  }
}
