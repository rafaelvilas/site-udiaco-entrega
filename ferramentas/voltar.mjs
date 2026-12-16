// npm run voltar: mostra as últimas versões que estiveram no ar, com a data e o que mudou em cada uma.
// npm run voltar -- --para no-ar/2026-12-31-0915: mostra o que muda no site se ela voltar. Não publica nada.
// npm run voltar -- --para no-ar/2026-12-31-0915 --sim: põe aquela versão de volta no ar, numa versão nova. O sim vale só para a lista que a pessoa
// viu. A história continua inteira, e o que saiu do ar, como o que ainda não tinha sido publicado, vai para cópias, de onde o
// npm run desfazer -- --recuperar traz de volta.
// O que não é do site fica como está hoje: os guias, as regras do Claude e os dois campos do package.json que dizem onde o projeto mora.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { exigeConferido } from './lib/conferencia.mjs';
import { ErroDeConteudo, para, roda } from './lib/erros.mjs';
import { contem, fazGit, git, iguais, tentaGit, versao } from './lib/git.mjs';
import { SEM_INTERNET, hospedagemLigada } from './lib/github.mjs';
import { buscaNovidades, envia } from './lib/juntar.mjs';
import { ehGuia, emLinhas, emResumo, mudancas, quantas } from './lib/mudancas.mjs';
import { opcoes } from './lib/opcoes.mjs';
import { JA_FOI, contaOFim, publica, ultimaPublicada } from './lib/publicacao.mjs';
import { NO_AR, RASCUNHO, assina, conjunto, copias, criaCopia, exigeRepositorio, exigeSemConflito, fotografia, interno, nomeDeCopia, passaPara, vaiParaORascunho, versaoCom, versoesNoAr } from './lib/repositorio.mjs';

const CABEM = 10, MAIN = `refs/remotes/origin/${NO_AR}`, DO_GITHUB = `refs/remotes/origin/${RASCUNHO}`;
const NAO_PUBLICADO = 'O que ainda não tinha sido publicado está a salvo em', SAIU = 'O que saiu do ar está em', DA_PASTA = 'Cópia do que não tinha sido publicado';
const trazer = (nome) => `npm run desfazer -- --recuperar ${nome}`;
const noSite = (de, ate) => mudancas(de, ate).filter((g) => g.noSite);

function mostraVersoes(repositorio) {
  const todas = versoesNoAr(), atual = ultimaPublicada(repositorio)?.qual;
  if (!todas.length) para('ainda não há versão para a qual voltar: o GitHub marca cada uma depois de publicar e conferir no ar. Para desfazer o que ainda não foi publicado: npm run desfazer');
  // a que o GitHub não confirmou no ar não tem etiqueta, e é quase sempre por causa dela que alguém quer voltar
  const atualNaLista = versao(todas[0].etiqueta) === atual && !noSite(atual, MAIN).length;
  console.log('As versões que estiveram no ar, da mais nova para a mais velha:');
  todas.slice(0, CABEM).forEach(({ etiqueta, quando }, i) => {
    const anterior = todas[i + 1]?.etiqueta;
    console.log(`\n${quando}   ${etiqueta}${!i && atualNaLista ? '   (é a que está no ar)' : ''}`);
    if (!anterior) { console.log('    a primeira versão publicada'); return; }
    // as frases do npm run guardar são da própria pessoa, e é por elas que reconhece a versão
    const frases = git('log', '--no-merges', '--format=%s', `${anterior}..${etiqueta}`).split('\n').filter(Boolean);
    frases.slice(0, 6).forEach((f) => console.log(`    - ${f}`));
    if (frases.length > 6) console.log(`    - e mais ${frases.length - 6}`);
    console.log(`    Mudou: ${emResumo(noSite(anterior, etiqueta))}`);
  });
  if (todas.length > CABEM) console.log(`\nHá mais ${todas.length - CABEM}, mais antigas: git tag --list "no-ar/*"`);
  if (!atualNaLista) console.log('\nA versão enviada por último não está na lista, porque o GitHub não a confirmou no ar. Pode ser ela que o público está vendo.');
  console.log(`\nPara ver o que muda se uma delas voltar: npm run voltar -- --para ${(atualNaLista && todas[1] ? todas[1] : todas[0]).etiqueta}`);
}

/** Os arquivos daquela versão, com o que não é do site como está hoje. */
function arquivosDe(etiqueta, hoje) {
  const lista = (qual, serve) => git('ls-tree', '-r', '-z', qual).split('\0').filter((l) => l && serve(l.split('\t')[1]));
  const pacote = (qual) => git('show', `${qual}:package.json`), { site } = JSON.parse(pacote(MAIN));
  // sem a data da troca, o site seria publicado no endereço provisório; sem o repositório, o projeto voltaria a não ter dono
  const mantido = ['trocadoEm', 'repositorio'].reduce((t, nome) => t.replace(new RegExp(`"${nome}": *"[^"]*"`), `"${nome}": ${JSON.stringify(site[nome])}`), pacote(etiqueta));
  return conjunto((faz) => {
    const codigo = fazGit(['hash-object', '-w', '--stdin'], { entrada: mantido });
    const entradas = [...lista(etiqueta, (a) => !ehGuia(a) && a !== 'package.json'), ...lista(hoje, ehGuia), `100644 blob ${codigo}\tpackage.json`];
    faz(['update-index', '-z', '--index-info'], { entrada: entradas.map((l) => `${l}\0`).join('') });
  });
}

/**
 * O que ainda não foi publicado, em versões prontas para virar cópia: o que está nesta pasta e, se for outra coisa, o que está no GitHub. Cada
 * cópia é continuação da versão publicada de que o trabalho partiu, para poder ser aplicada de novo sobre qualquer outra.
 */
function naoPublicado(pasta) {
  const prontas = [];
  const guarda = (arquivos, daVersao, oque) => {
    const base = fazGit(['merge-base', daVersao, MAIN]);
    if (!iguais(base, arquivos)) prontas.push({ lista: mudancas(base, arquivos), qual: versaoCom(arquivos, [base], oque), frase: NAO_PUBLICADO });
  };
  guarda(pasta, 'HEAD', DA_PASTA);
  if (versao(DO_GITHUB) && !contem('HEAD', DO_GITHUB)) guarda(`${DO_GITHUB}^{tree}`, DO_GITHUB, 'Cópia do que estava guardado no GitHub e não tinha sido publicado');
  return prontas;
}

/** Deixa a pasta igual à versão que voltou. O site já está voltando, e a falha daqui não pode parecer dele: quase sempre é um arquivo aberto em outro programa. */
function mudaAPasta(qual) {
  try { passaPara(qual); } catch (erro) {
    if (!(erro instanceof ErroDeConteudo)) throw erro;
    const [, preso] = /unable to unlink old '([^']+)'/.exec(erro.message) ?? [];
    para(`o site está voltando. Só esta pasta não mudou inteira: feche o programa que está com ${preso ? `o arquivo ${preso}` : 'algum arquivo do projeto'} aberto e rode o mesmo comando. ${preso ? '' : erro.message}`.trim());
  }
}

/** Monta e confere a versão numa pasta à parte, antes de mexer em qualquer coisa. */
function confereAParte(qual) {
  const temporaria = mkdtempSync(join(tmpdir(), 'voltar-')), pasta = join(temporaria, 'site');
  try {
    fazGit(['worktree', 'add', '--quiet', '--detach', pasta, qual]);
    exigeConferido('Nada mudou no site nem no seu trabalho.', pasta);
  } finally {
    tentaGit(['worktree', 'remove', '--force', pasta]);
    rmSync(temporaria, { recursive: true, force: true });
  }
}

/** Olha como a publicação terminou e conta. */
async function termina(repositorio, qual, acabouDeIr) {
  const resultado = await publica(repositorio, NO_AR, qual, { acabouDeIr });
  await contaOFim(repositorio, qual, resultado);
  if (['erro', 'nao-comecou'].includes(resultado.fim)) process.exitCode = 1;
}

await roda(async () => {
  const pedido = opcoes({ para: { type: 'string' }, sim: { type: 'boolean' } }, 'Use npm run voltar, para ver as versões, e npm run voltar -- --para no-ar/2026-12-31-0915, com a etiqueta de uma delas.');
  const repositorio = exigeRepositorio();
  buscaNovidades();
  if (!pedido.para) { mostraVersoes(repositorio); return; }
  const escolhida = versoesNoAr().find(({ etiqueta }) => [etiqueta, etiqueta.replace('no-ar/', '')].includes(pedido.para));
  if (!escolhida) para(`não há versão chamada "${pedido.para}". Rode npm run voltar e copie a etiqueta da lista.`);
  if (!hospedagemLigada(repositorio)) para('o site está sem hospedagem ligada, e por isso não há onde publicar. Quem conduz essa parte é a habilidade /hospedagem.');
  exigeSemConflito();
  assina();
  const deOutroRamo = vaiParaORascunho();
  if (deOutroRamo && !contem('HEAD', deOutroRamo)) para('há trabalho guardado em outro ramo, que o rascunho não tem. Rode npm run guardar, que junta os dois, e depois npm run voltar de novo.');

  const { etiqueta, quando } = escolhida, pasta = fotografia(), arquivos = arquivosDe(etiqueta, pasta), muda = noSite(MAIN, arquivos);
  if (!muda.length) {
    // o pedido foi repetido, ou a vez anterior parou depois de enviar: falta só ver se a publicação terminou e deixar a pasta igual
    console.log(`O site que foi publicado por último já é o da versão de ${quando}.`);
    const qual = versao(MAIN);
    if (pedido.sim && versao('HEAD') !== qual && contem(qual, 'HEAD')) {
      if (!['HEAD', qual, ...copias()].some((v) => iguais(v, pasta))) {
        const nome = nomeDeCopia();
        criaCopia(nome, versaoCom(pasta, ['HEAD'], DA_PASTA));
        console.log(`${NAO_PUBLICADO} ${nome}. Para trazer de volta: ${trazer(nome)}`);
      }
      mudaAPasta(qual);
    }
    if (pedido.sim && copias().length) console.log('O que saiu da frente está nas cópias: npm run desfazer -- --recuperar');
    if (pedido.sim) await termina(repositorio, qual, false);
    return;
  }
  const guardar = naoPublicado(pasta);
  console.log(`Para o site voltar à versão de ${quando}, muda no que está no ar:`);
  emLinhas(muda).forEach((l) => console.log(l));
  if (guardar.length) {
    console.log('\nAinda não foi publicado, e sai da frente, para uma cópia guardada:');
    guardar.forEach(({ lista }) => emLinhas(lista).forEach((l) => console.log(l)));
  }
  const mostrada = interno('volta-mostrada'), lista = `${etiqueta} ${versao(MAIN)}`, viu = existsSync(mostrada) && readFileSync(mostrada, 'utf8') === lista;
  if (!pedido.sim || !viu) {
    writeFileSync(mostrada, lista);
    console.log(`\n${quantas([muda, ...guardar.map((g) => g.lista)].flat())}`);
    console.log(`\nNada mudou ainda.${pedido.sim ? ' O sim vale só para a lista que a pessoa viu, e esta é nova.' : ''} Mostre a lista à pessoa; se ela disser sim: npm run voltar -- --para ${etiqueta} --sim`);
    if (pedido.sim) process.exitCode = 1;
    return;
  }

  const antes = [MAIN, DO_GITHUB, 'HEAD'].map(versao).filter((v, i, todas) => v && todas.indexOf(v) === i);
  const nova = versaoCom(arquivos, antes, `Voltar para a versão de ${quando} (${etiqueta})`);
  confereAParte(nova);
  // o que sai do ar já tinha sido publicado, e quase sempre só uma parte dele estava errada: vira cópia, para ser consertado e publicado de novo
  guardar.unshift({ qual: versaoCom(arquivosDe(MAIN, pasta), [nova], 'Cópia do que saiu do ar'), frase: SAIU });
  // primeiro o GitHub, e tudo de uma vez: se a internet cair aqui, nem o site nem esta pasta mudaram
  const nomes = {};
  for (const { qual } of guardar) nomes[nomeDeCopia(Object.keys(nomes))] = qual;
  const ida = envia(repositorio, { [NO_AR]: nova, [RASCUNHO]: nova, ...nomes });
  if (ida === 'sem-internet') para(SEM_INTERNET);
  if (ida === 'atrasado') para('alguém guardou ou publicou agora mesmo, e nada mudou daqui. Rode o comando de novo.');
  console.log(`\n${JA_FOI}`);
  Object.entries(nomes).forEach(([nome, qual], i) => {
    criaCopia(nome, qual);
    console.log(`${guardar[i].frase} ${nome}. Para trazer de volta ao rascunho, sem publicar${guardar[i].frase === SAIU ? ', e consertar' : ''}: ${trazer(nome)}`);
  });
  mudaAPasta(nova);
  console.log('Esta pasta já está como ela.');
  await termina(repositorio, nova, true);
});
