// npm run montar: gera o site inteiro na pasta pronto/, a partir de conteudo/, paginas/, moldes/ e publico/.
//   npm run montar -- --teste    para um endereço de prova: todas as páginas pedem para ficar fora do Google
// O "npm run ver" usa mais duas opções: --rascunhos (inclui os textos do blog com "pronto: não") e --saida <pasta>.
import { isAbsolute, join, relative } from 'node:path';
import { RAIZ } from './lib/caminhos.mjs';
import { para, roda } from './lib/erros.mjs';
import { grava } from './lib/escrever.mjs';
import { comHospedagem } from './lib/hospedagem.mjs';
import { exigeOpcoes } from './lib/opcoes.mjs';
import { montaSite } from './lib/site.mjs';

await roda(() => {
  const [maior] = process.versions.node.split('.').map(Number);
  if (maior < 20) para(`Este projeto precisa do Node 20 ou mais novo, e aqui está o ${process.versions.node}. Instale a versão LTS de https://nodejs.org e rode de novo.`);
  exigeOpcoes([], ['teste']);
  const opcoes = process.argv.slice(2);
  const i = opcoes.indexOf('--saida');
  const [nome = 'pronto'] = i >= 0 ? opcoes.splice(i, 2).slice(1) : [];
  const estranha = opcoes.find((o) => !['--teste', '--rascunhos'].includes(o));
  if (estranha) para(`não conheço a opção ${estranha}. As que existem: --teste.`);
  const pasta = join(RAIZ, nome);
  if (isAbsolute(nome) || relative(RAIZ, pasta).startsWith('..') || !/^(pronto|\.previa)$/.test(nome)) para('a pasta de saída só pode ser pronto ou .previa.');

  const comeco = performance.now();
  const { paginas, textos, avisos, faltas, ...site } = montaSite({ teste: opcoes.includes('--teste'), rascunhos: opcoes.includes('--rascunhos') });
  const { escritos, apagados } = grava(pasta, nome === 'pronto' ? comHospedagem(site) : site.saida);
  avisos.forEach((a) => console.log(`Aviso: ${a}`));
  faltas.forEach((f) => console.log(`Falta para publicar: ${f}`));
  const conta = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;
  const mudou = escritos || apagados ? `${conta(escritos, 'arquivo escrito', 'arquivos escritos')}${apagados ? ` e ${conta(apagados, 'retirado', 'retirados')}` : ''}` : 'nada mudou';
  console.log(`Site montado em ${nome}/ em ${((performance.now() - comeco) / 1000).toFixed(1).replace('.', ',')} s: ${paginas.length} páginas, ${textos.length === 1 ? '1 texto' : `${textos.length} textos`} no blog (${mudou}).`);
  if (opcoes.includes('--teste')) console.log('Montagem de prova: todas as páginas estão marcadas para ficar fora do Google. Para publicar de verdade, rode npm run montar.');
});
