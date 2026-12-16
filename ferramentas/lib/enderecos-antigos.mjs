// A tabela conteudo/enderecos-antigos.csv: para onde vai quem chega por um endereço do site antigo (pelo Google, por um favorito, por um
// link de outro site). Três colunas, uma linha por endereço:
//   de;para;motivo
//   /corte-e-dobra/;/produtos/corte-e-dobra/;a página do produto
//   /tag/*;/blog/;as etiquetas do blog antigo                           o * no fim vale para tudo o que começa com /tag/
// Dá para abrir e salvar no Excel: vale ponto e vírgula, vírgula ou tabulação entre as colunas, com ou sem aspas.
// O arquivo começa com uma marca invisível (BOM), que faz o Excel mostrar os acentos certos. Sem ela, o site monta do mesmo jeito.
// A tabela não pode faltar nem ficar vazia: sem ela, quem chega pelo Google num endereço antigo só vê "página não encontrada".
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { CONFIGURACAO, CONTEUDO, SITE } from './caminhos.mjs';
import { para as interrompe } from './erros.mjs';
import { git } from './git.mjs';
import { leArquivo } from './leitura.mjs';

export const ARQUIVO = 'conteudo/enderecos-antigos.csv';
const DO_SITE = new RegExp(`^https?://(?:www\\.)?${new URL(SITE).hostname.replace(/^www\./, '').replaceAll('.', '\\.')}(?=[/?#]|$)`, 'i');

/** As extensões de documento. O site é feito de páginas, fotos e vídeos: endereço de documento responde 404 e não leva a outro lugar. */
export const DOCUMENTO = '\\.(pdf|docx?|odt|rtf|xlsx?|zip|rar|dwg)$';

/** As linhas de uma tabela: lista de { linha, campos }. Entre aspas, o separador e a quebra de linha fazem parte do campo. */
function emLinhas(texto) {
  const separador = [';', '\t', ','].find((s) => texto.split('\n', 1)[0].includes(s)) ?? ';';
  const campo = new RegExp(`(?: *"((?:[^"]|"")*)" *|([^${separador}\\n]*))(${separador}|\\n|$)`, 'y');
  const lidas = [];
  let linha = 1, atual = { linha, campos: [] };
  for (let fim = separador; fim;) {
    const [tudo, entreAspas, solto, depois] = campo.exec(texto);
    atual.campos.push((entreAspas?.replaceAll('""', '"') ?? solto).replace(/\s+/g, ' ').trim());
    linha += tudo.split('\n').length - 1;
    if (depois !== separador) { lidas.push(atual); atual = { linha, campos: [] }; }
    fim = depois;
  }
  const cheias = lidas.filter((l) => l.campos.some(Boolean));
  return /^de$/i.test(cheias[0]?.campos[0]) ? cheias.slice(1) : cheias;          // a primeira linha é o nome das colunas
}

/** /contato -> /contato/ ; /blog#assunto-aco -> /blog/#assunto-aco ; /feed.xml fica como está */
function comBarra(endereco) {
  const [, caminho, resto] = /^([^?#]*)(.*)$/.exec(endereco);
  return (/\/[^/]*\.\w+$|\/$|\*$/.test(caminho) ? caminho : `${caminho}/`) + resto;
}

/** Lista de { de, para, motivo, linha, grupo }. `grupo`: a linha vale para tudo o que começa com aquele endereço. */
export function leEnderecosAntigos() {
  const arquivo = join(CONTEUDO, 'enderecos-antigos.csv'), problemas = [];
  const volta = `Sem a tabela, quem chega por um endereço do site antigo vê "página não encontrada". O Git guarda a última versão: git checkout -- ${ARQUIVO}`;
  if (!existsSync(arquivo)) interrompe(`falta ${ARQUIVO}, a tabela dos endereços do site antigo. ${volta}`);
  const tabela = emLinhas(leArquivo(arquivo));
  if (!tabela.length) interrompe(`${ARQUIVO} não tem nenhum endereço. ${volta}`);
  const regras = tabela.map(({ linha, campos }) => {
    const [cruDe, cruPara = '', motivo = ''] = campos;
    // o endereço inteiro, colado do navegador, também serve: https://udiaco.com.br/contato/
    const [de, para] = [cruDe, cruPara].map((e) => (DO_SITE.test(e) ? e.replace(DO_SITE, '').replace(/^(?!\/)/, '/') : e));
    const erro = (m) => problemas.push(`${ARQUIVO}, linha ${linha}: ${m}`);
    if (![de, para].every((e) => /^\/(?!\/)/.test(e))) erro(`cada linha é "endereço antigo;endereço novo;motivo", e os dois endereços são deste site e começam com / (está "${campos.join(';').slice(0, 80)}").`);
    else if (/[?#\s]/.test(de)) erro(`no endereço antigo não pode haver ?, # nem espaço: a hospedagem só enxerga o caminho (está "${de}").`);
    else if (/\*(?!$)|[^/]\*$/.test(de)) erro(`o * só vale no fim, depois de uma barra, como em /tag/* (está "${de}").`);
    else if (/[*\s]/.test(para)) erro(`o endereço novo é um só, sem * e sem espaço (está "${para}").`);
    return { de: comBarra(de), para: comBarra(para), motivo, linha, grupo: de.endsWith('*') };
  });
  if (problemas.length) interrompe(problemas);
  return regras;
}

/** Os endereços antigos que estavam na tabela na última versão guardada no Git. */
export const antigosGuardados = () => emLinhas((git('show', `HEAD:${ARQUIVO}`) ?? '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')).map((l) => comBarra(l.campos[0]));

/** Na ordem em que valem: primeiro o endereço exato, depois o grupo, do mais específico para o mais geral. */
export const emOrdem = (regras) => [...regras.filter((r) => !r.grupo), ...regras.filter((r) => r.grupo).sort((a, b) => b.de.length - a.de.length)];

/** Função que recebe um caminho (com ou sem a barra do fim) e devolve a regra dele, ou undefined. */
export function procuraAntigo(regras) {
  const ordem = emOrdem(regras);
  return (caminho) => {
    const este = comBarra(caminho);
    return ordem.find((r) => (r.grupo ? este.startsWith(r.de.slice(0, -1)) : este === r.de));
  };
}

/** O código da resposta: 302 ou 301. Um lugar só, no package.json, em site; o porquê de cada um está ao lado dele. */
export function codigoDosAntigos() {
  const codigo = CONFIGURACAO.codigoDosEnderecosAntigos;
  if (![301, 302].includes(codigo)) interrompe(`package.json: em "site", "codigoDosEnderecosAntigos" precisa ser 302 ou 301, sem aspas (está ${JSON.stringify(codigo)}).`);
  return codigo;
}
