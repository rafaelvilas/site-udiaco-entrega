// npm run hospedagem: mostra em que fase o site está. Com uma palavra a mais, muda a fase:
//   npm run hospedagem -- no-ar         no passo C16, V12 ou S8 do guia: o site novo passa a ser publicado no endereço oficial
//   npm run hospedagem -- provisoria    volta atrás: o site novo torna a ser publicado no endereço provisório
// Só escreve a data em package.json (site, trocadoEm), de onde a montagem tira o resto. Nada muda na internet até alguém guardar e publicar.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONFIGURACAO, RAIZ, SITE } from './lib/caminhos.mjs';
import { dataValida, diaMesAno, hoje } from './lib/datas.mjs';
import { para, roda } from './lib/erros.mjs';
import { hospedagemLigada } from './lib/github.mjs';
import { nomeDoRepositorio } from './lib/repositorio.mjs';

const ARQUIVO = join(RAIZ, 'package.json');
const FASES = {
  'no-ar': { data: hoje(), frase: `No ar: o site novo vai para ${SITE}.` },
  provisoria: { data: '', frase: 'Provisória: o site novo é publicado no endereço provisório da hospedagem, que fica fora do Google.' }
};

/** Nada foi ligado ainda? Sem internet não dá para saber, e vale o que está no package.json. */
function semHospedagem() {
  const nome = nomeDoRepositorio();
  try { return !nome || !hospedagemLigada(nome); } catch { return false; }
}

await roda(() => {
  const [pedido, ...sobra] = process.argv.slice(2), { trocadoEm } = CONFIGURACAO;
  if (sobra.length || (pedido && !Object.hasOwn(FASES, pedido))) para(`não conheço "${process.argv.slice(2).join(' ')}". Use npm run hospedagem, para ver a fase, ou npm run hospedagem -- no-ar, ou npm run hospedagem -- provisoria.`);
  if (trocadoEm && !dataValida(trocadoEm)) para(`package.json: em "site", "trocadoEm" é o dia em que o site novo entrou no ar, como "2026-12-31" (está ${JSON.stringify(trocadoEm)}).`);
  const atual = trocadoEm ? 'no-ar' : 'provisoria';
  if (!pedido && !trocadoEm && semHospedagem()) { console.log(`Ainda sem hospedagem: o site novo não está na internet, e quem abre ${SITE} vê o antigo. Quem conduz essa parte é a habilidade /hospedagem.`); return; }
  if (!pedido || pedido === atual) {
    console.log(`${FASES[atual].frase}${trocadoEm ? ` Está assim desde ${diaMesAno(trocadoEm)}.` : ''}`);
    console.log(atual === 'no-ar' ? 'Para voltar atrás: npm run hospedagem -- provisoria' : 'Quando chegar o passo C16, V12 ou S8 do guias/COLOCAR-NO-AR.md: npm run hospedagem -- no-ar');
    return;
  }
  const antes = readFileSync(ARQUIVO, 'utf8'), depois = antes.replace(/("trocadoEm": *)"[^"]*"/, `$1"${FASES[pedido].data}"`);
  if (depois === antes) para('não achei "trocadoEm" no package.json, dentro de "site". Ponha lá: "trocadoEm": ""');
  writeFileSync(ARQUIVO, depois);
  console.log(`${FASES[pedido].frase}\nIsso ainda não foi publicado. Falta guardar (npm run guardar) e publicar (npm run publicar).`);
  if (pedido === 'provisoria') console.log(`Atenção: isso não tira o site novo de ${SITE} nem traz o antigo de volta. Isso se faz no painel da hospedagem, e vem primeiro: na Cloudflare, enquanto a nuvem laranja estiver ligada, tudo o que for publicado, mesmo na fase provisória, aparece em ${SITE}. Na Vercel é igual enquanto o DNS apontar para ela. Desligue a nuvem, ou devolva o DNS ao que era, veja o site antigo de volta, e só então publique.`);
});
