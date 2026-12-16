// Confere a tabela dos endereços antigos: cada linha leva, de uma vez só, a uma página que existe no site novo, e nenhum endereço que
// existia no site antigo ficou sem ter para onde ir. E lembra de trocar o código provisório pelo definitivo depois da troca dos sites.
import { dataValida, diaMesAno, diasDesde } from './datas.mjs';
import { ARQUIVO, DOCUMENTO, procuraAntigo } from './enderecos-antigos.mjs';

/** Por quantos dias, depois da troca dos sites, faz sentido responder 302. O porquê está no package.json, em site. */
const DIAS_DE_PROVA = 14;

const pagina = (regra) => regra.para.split(/[?#]/)[0];

const NAO_ACHA = 'Quem chega por ali, pelo Google ou por um link, vê "página não encontrada".';

/**
 * `regras`: de leEnderecosAntigos(). `existem`: lista do que o site novo entrega (páginas e arquivos). `ids(pagina)`: os trechos dela.
 * `guardados`: os endereços que a tabela tinha na última versão guardada. `textosAntigos`: os textos do blog que o site antigo tinha.
 */
export function confereEnderecosAntigos(regras, { existem, ids, guardados, textosAntigos }, { erro, aviso }) {
  const conjunto = new Set(existem), procura = procuraAntigo(regras), vistas = new Map();
  for (const r of regras) {
    const diz = (m) => erro(`${ARQUIVO}, linha ${r.linha}: ${m}`);
    if (vistas.has(r.de)) diz(`o endereço antigo ${r.de} já está na linha ${vistas.get(r.de)}. Fique com uma das duas.`);
    else vistas.set(r.de, r.linha);

    if (new RegExp(DOCUMENTO, 'i').test(r.de) || r.de.startsWith('/wp-')) diz(`${r.de} é endereço de documento ou do programa do site antigo (/wp-...). O site novo não tem nenhum dos dois e responde 404. Tire a linha.`);

    const tapada = r.grupo ? existem.find((e) => e.startsWith(r.de.slice(0, -1))) : conjunto.has(r.de) && r.de;
    if (tapada) diz(`${r.de} é endereço antigo, mas ${tapada} existe no site novo, e ninguém mais conseguiria abrir essa página. Tire a linha.`);

    const caminho = pagina(r), trecho = r.para.split('#')[1];
    if (conjunto.has(caminho)) {
      if (trecho && !ids(caminho).has(trecho)) diz(`leva ao trecho #${trecho} de ${caminho}, que não existe nessa página.`);
      continue;
    }
    const seguinte = procura(caminho), passou = new Set([r]);
    if (!seguinte) { diz(`leva a ${r.para}, que não existe no site novo.`); continue; }
    let fim = seguinte;
    while (fim && !passou.has(fim)) { passou.add(fim); fim = conjunto.has(pagina(fim)) ? null : procura(pagina(fim)); }
    if (fim) diz(`anda em círculo: ${[...passou].map((p) => p.de).join(' leva a ')}, que volta para ${fim.de}. Ponha uma página do site novo como destino.`);
    else diz(`leva a ${caminho}, que também é endereço antigo (linha ${seguinte.linha}). Ponha logo o destino final: ${[...passou].at(-1).para}`);
  }

  const temDestino = (de) => vistas.has(de) || (!de.endsWith('*') && (conjunto.has(de) || procura(de)));
  const sairam = guardados.filter((de) => !temDestino(de));
  if (sairam.length) aviso(`${ARQUIVO}: ${sairam.length === 1 ? 'um endereço antigo saiu' : `${sairam.length} endereços antigos saíram`} da tabela desde a última versão guardada no Git: ${sairam.slice(0, 8).join(', ')}${sairam.length > 8 ? ` e mais ${sairam.length - 8}` : ''}. ${NAO_ACHA} Se não foi de propósito, traga a tabela de volta: git checkout -- ${ARQUIVO}`);
  for (const nome of textosAntigos) {
    if (!temDestino(`/${nome}/`)) aviso(`o texto /${nome}/ existia no site antigo e está fora do ar. ${NAO_ACHA} Enquanto ele não voltar, ponha esta linha em ${ARQUIVO}: /${nome}/;/blog/;texto retirado`);
  }
}

/** `trocadoEm`: o dia em que o site novo entrou no lugar do antigo (package.json). Vazio: ainda não entrou. */
export function confereCodigo({ codigo, trocadoEm }, { erro, aviso }) {
  if (!trocadoEm) return;
  if (!dataValida(trocadoEm)) { erro(`package.json: em "site", "trocadoEm" é o dia em que o site novo entrou no ar, como "2026-12-31" (está ${JSON.stringify(trocadoEm)}).`); return; }
  if (codigo === 302 && diasDesde(trocadoEm) > DIAS_DE_PROVA) aviso(`o site novo está no ar desde ${diaMesAno(trocadoEm)}, e os endereços antigos ainda respondem 302 (provisório). Já pode virar 301, que é com ele que o Google passa para o endereço novo o que o antigo tinha de bom. No package.json, em site, troque codigoDosEnderecosAntigos para 301, confira e publique.`);
}
