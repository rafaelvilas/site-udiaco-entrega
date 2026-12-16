// npm run desfazer: desfaz o que mudou na pasta e ainda não foi guardado. Sem nada assim, desfaz o último trabalho guardado que ainda não foi
// publicado; rodando de novo, o anterior a ele. Sempre fica uma cópia.
// npm run desfazer -- --recuperar: mostra as cópias. Com o nome de uma, traz de volta o que está nela, para guardar de novo.
// O que já foi publicado não se desfaz aqui: é o npm run voltar.
import { para, roda } from './lib/erros.mjs';
import { contem, fazGit, git, tentaGit, versao } from './lib/git.mjs';
import { buscaNovidades, explicaConflitos, paraEDecide } from './lib/juntar.mjs';
import { emLinhas, emResumo, mudancas } from './lib/mudancas.mjs';
import { exigeOpcoes } from './lib/opcoes.mjs';
import { COPIAS, NO_AR, arquivosEmConflito, assina, copias, criaCopia, esqueceOutroRamo, exigeRepositorio, exigeSemConflito, fotografia, haMudanca, juntando, limpaAPasta, nomeDeCopia, quando, registra, vaiParaORascunho, versaoCom } from './lib/repositorio.mjs';

const DESFAZ = 'Desfaz: ';                       // no fim da mensagem: diz que trabalho aquela versão desfez
const comoRecuperar = (nome) => `A cópia ficou em ${nome}. Para trazer de volta: npm run desfazer -- --recuperar ${nome}`;

function desfazOQueNaoFoiGuardado() {
  const pelaMetade = juntando() || arquivosEmConflito().length > 0, pasta = fotografia(), lista = mudancas('HEAD', pasta), nome = nomeDeCopia();
  criaCopia(nome, versaoCom(pasta, ['HEAD'], pelaMetade ? 'Cópia de uma junção que estava pela metade' : 'Cópia do que não tinha sido guardado'));
  if (juntando()) { fazGit(['merge', '--quit']); esqueceOutroRamo(); }
  limpaAPasta();
  console.log(pelaMetade ? 'Deixei de lado a junção que estava pela metade. A pasta voltou a ser a última versão guardada aqui, e o seu trabalho guardado continua nela.' : 'Desfeito. A pasta voltou a ser a última versão guardada. As mudanças desfeitas:');
  if (!pelaMetade) emLinhas(lista).forEach((l) => console.log(l));
  console.log(`\n${comoRecuperar(nome)}\nPor enquanto, ela está só neste computador: o próximo npm run guardar a leva ao GitHub.`);
}

/** O último trabalho guardado que não foi publicado nem desfeito, ou undefined. */
function ultimoTrabalho() {
  const publicado = versao(`refs/remotes/origin/${NO_AR}`), campos = ['%H', '%P', '%s', '%an', '%ad', '%b'].join('%x1f');
  const guardados = git('log', '--first-parent', `--format=${campos}%x1e`, '--date=format:%d/%m/%Y às %H:%M', 'HEAD', ...(publicado ? ['--not', publicado] : []))
    .split('\x1e').map((l) => l.trim().split('\x1f')).filter(([qual]) => qual)
    .map(([qual, pais, frase, quem, dia, corpo = '']) => ({ qual, juncao: pais.includes(' '), frase, quem, dia, desfez: corpo.split(DESFAZ)[1]?.trim() }));
  const desfeitos = guardados.map((g) => g.desfez);
  return guardados.find((g) => !g.juncao && !g.desfez && !desfeitos.includes(g.qual));
}

function desfazOUltimoGuardado() {
  const ultimo = ultimoTrabalho();
  if (!ultimo) para('não há nada para desfazer: a pasta está como a última versão guardada, e tudo o que foi guardado já foi publicado ou desfeito. Para pôr de volta no ar uma versão anterior: npm run voltar');
  if (tentaGit(['revert', '--no-commit', ultimo.qual]).codigo !== 0) {
    tentaGit(['revert', '--quit']);
    limpaAPasta();
    para(`não dá para desfazer sozinho "${ultimo.frase}": o que foi guardado depois mexeu nos mesmos trechos. Nada mudou. Claude: veja com git show ${ultimo.qual.slice(0, 10)} o que ele mudou, acerte os arquivos com a pessoa e rode npm run guardar.`);
  }
  const nome = nomeDeCopia();
  criaCopia(nome, ultimo.qual);
  registra(`Desfazer: ${ultimo.frase}\n\n${DESFAZ}${ultimo.qual}`);
  tentaGit(['revert', '--quit']);
  console.log(`Desfeito o último trabalho guardado: "${ultimo.frase}", de ${ultimo.quem}, em ${ultimo.dia}. As mudanças desfeitas:`);
  emLinhas(mudancas(`${ultimo.qual}^`, ultimo.qual)).forEach((l) => console.log(l));
  console.log(`\n${comoRecuperar(nome)}\nPor enquanto, o que foi desfeito e a cópia estão só neste computador: npm run guardar leva ao GitHub. Para desfazer também o anterior: npm run desfazer`);
}

function mostraCopias() {
  const todas = copias();
  if (!todas.length) { console.log('Não há nenhuma cópia guardada.'); return; }
  console.log('As cópias guardadas, da mais nova para a mais velha:');
  todas.slice(0, 15).forEach((nome) => console.log(`\n${quando(nome)}   ${nome}\n    ${git('log', '-1', '--format=%s, de %an', nome).trim()}\n    Tem: ${emResumo(mudancas(`${nome}^`, nome))}`));
  if (todas.length > 15) console.log(`\nHá mais ${todas.length - 15}, mais antigas: git branch --list "${COPIAS}*"`);
  console.log(`\nPara trazer uma de volta: npm run desfazer -- --recuperar ${todas[0]}`);
}

function recupera(pedido) {
  const nome = copias().find((c) => [c, c.replace(COPIAS, '')].includes(pedido));
  if (!nome) para(`não há cópia chamada "${pedido}". Veja a lista com npm run desfazer -- --recuperar`);
  exigeSemConflito();
  if (haMudanca()) para('há mudanças na pasta que ainda não foram guardadas, e elas se misturariam com as da cópia. Antes, rode npm run guardar -- "o que mudou", ou npm run desfazer.');
  const { codigo, erro } = tentaGit(['cherry-pick', '--no-commit', nome]);
  if (arquivosEmConflito().length) { explicaConflitos(null); paraEDecide(null); }
  if (codigo !== 0) para(`não consegui trazer a cópia. O Git disse: ${erro.split('\n')[0]}. Nada mudou, e ela continua em ${nome}.`);
  if (!haMudanca()) { console.log(`O que está em ${nome} já está todo aqui. Não há o que trazer.`); return; }
  console.log(`Trouxe de volta o que estava em ${nome}:`);
  emLinhas(mudancas('HEAD', fotografia())).forEach((l) => console.log(l));
  console.log('\nEstá na pasta, e ainda não foi guardado. Para ver: npm run ver. Para guardar: npm run guardar -- "o que mudou"');
}

await roda(() => {
  exigeOpcoes(['recuperar']);
  const [opcao, nome, ...sobra] = process.argv.slice(2);
  if ((opcao && opcao !== '--recuperar') || sobra.length) para(`não entendi "${process.argv.slice(2).join(' ')}". Use npm run desfazer, ou npm run desfazer -- --recuperar, para ver e trazer de volta as cópias.`);
  exigeRepositorio();
  buscaNovidades({ obrigatorio: false });        // para saber o que já foi publicado de outro computador. Sem internet, vale o que se sabia
  if (opcao && !nome) { mostraCopias(); return; }
  assina();
  if (!opcao && (juntando() || arquivosEmConflito().length)) { desfazOQueNaoFoiGuardado(); return; }
  const deOutroRamo = vaiParaORascunho();
  if (deOutroRamo && !contem('HEAD', deOutroRamo)) para('há trabalho guardado em outro ramo, que o rascunho não tem. Rode npm run guardar, que junta os dois, e depois este comando de novo.');
  if (opcao) recupera(nome);
  else if (haMudanca()) desfazOQueNaoFoiGuardado();
  else desfazOUltimoGuardado();
});
