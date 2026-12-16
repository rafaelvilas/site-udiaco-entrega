// npm run conferir-no-ar: abre o site já publicado e vê se ele é este: as páginas, os endereços antigos, a segurança, a página 404.
//   npm run conferir-no-ar                              o endereço oficial
//   npm run conferir-no-ar -- https://outro.endereco    o provisório ou o de prova
// O GitHub usa mais uma opção, --espera 180: tenta de novo por até tantos segundos, porque a hospedagem leva um tempo para mostrar a versão nova.
import { appendFileSync } from 'node:fs';
import { setTimeout as espera } from 'node:timers/promises';
import { CONFIGURACAO, SITE } from './lib/caminhos.mjs';
import { para, roda } from './lib/erros.mjs';
import { provaAsPortas, provaNoAr, quemResponde } from './lib/prova-no-ar.mjs';
import { montaSite } from './lib/site.mjs';

const ENTRE_TENTATIVAS = 10;

await roda(async () => {
  const opcoes = process.argv.slice(2), i = opcoes.indexOf('--espera');
  const segundos = i >= 0 ? Number(opcoes.splice(i, 2)[1]) : 0;
  const [pedido = SITE, ...sobra] = opcoes;
  if (sobra.length || !/^https?:\/\/[\w.:-]+\/?$/.test(pedido) || !(segundos >= 0)) para('use npm run conferir-no-ar, ou npm run conferir-no-ar -- https://endereco-do-site');
  const casa = pedido.replace(/\/$/, ''), site = montaSite();

  let certos, avisos, erros;
  const anota = { certo: (m) => certos.push(m), aviso: (m) => avisos.push(m), erro: (m) => erros.push(m) };
  const tenta = async () => {
    certos = []; avisos = []; erros = [];
    try {
      if (casa === SITE && await quemResponde(casa) === 'outro') return false;
      await provaNoAr({ casa, site }, anota);
    } catch (erro) { erros.push(`${casa} está fora do ar, ou não abre daqui: ${erro.message || erro.code}`); }
    return true;
  };
  let nosso = await tenta();
  for (let falta = segundos; falta > 0 && (!nosso || erros.length); falta -= ENTRE_TENTATIVAS) { await espera(ENTRE_TENTATIVAS * 1000); nosso = await tenta(); }
  // a versão está certa no ar, e leva a etiqueta, mesmo que falte ligar no painel o http ou o www, que são erro do mesmo jeito
  const versaoCerta = nosso && !erros.length;
  if (versaoCerta && casa === SITE) await provaAsPortas(anota).catch((erro) => erros.push(`não consegui conferir o http e o www: ${erro.message || erro.code}`));

  certos.forEach((m) => console.log(`Certo: ${m}.`));
  avisos.forEach((m) => console.log(`Aviso: ${m}`));
  erros.forEach((m) => console.error(`ERRO: ${m}.`));
  const frase = !nosso
    ? `Quem responde em ${casa} ainda é outro site. ${CONFIGURACAO.trocadoEm ? 'A publicação foi feita, e falta ligar o endereço oficial a ela no painel da hospedagem. Depois, npm run publicar -- --sim confere de novo e marca a versão' : 'É o esperado antes da troca.'}`
    : erros.length ? `O site em ${casa} não está como devia.` : `O site em ${casa} é esta versão, e está certo.`;
  console.log(`\n${frase}`);
  // no GitHub: a frase vai para o resumo da execução, e a etiqueta só é posta na versão que foi vista no ar
  const { GITHUB_OUTPUT: saida, GITHUB_STEP_SUMMARY: resumo } = process.env;
  if (saida) appendFileSync(saida, `conferido=${versaoCerta ? 'sim' : 'nao'}\n`);
  if (resumo) appendFileSync(resumo, `${frase}${erros.map((m) => `\n- ${m}`).join('')}\n\n`);
  if (erros.length) process.exitCode = 1;
});
