// As ferramentas de quem confere um arquivo de conteudo/: cada uma anota o problema, em vez de parar no primeiro, para aparecerem todos de
// uma vez. Nenhuma quebra com dado torto: lista que não é lista vira lista vazia, bloco que não é bloco fica de fora.
import { FORMATOS, NUMEROS, parecido } from './formatos.mjs';

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const vazio = (v) => v === undefined || v === null || String(v).trim() === '';
const ehBloco = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function conferente(arquivo, problemas) {
  // os nomes chegam com artigo ("a parada piso"): "de a parada" vira "da parada"
  const erro = (mensagem) => problemas.push(`conteudo/${arquivo}: ${mensagem.replace(/\bde ([oa]) (?=\p{L}+ ")/gu, 'd$1 ')}`);

  const texto = (valor, nome, quem) => { if (!vazio(valor) && typeof valor !== 'string') erro(`"${nome}" de ${quem} precisa ser um texto, entre aspas.`); };
  const numero = (valor, nome, quem) => { if (!vazio(valor) && typeof valor !== 'number') erro(`"${nome}" de ${quem} precisa ser um número, sem aspas.`); };

  /** Confere os campos de um bloco pelo formato. Devolve false se nem bloco é. */
  function bloco(objeto, formato, quem) {
    const { sim, talvez, outros } = FORMATOS[formato];
    if (!ehBloco(objeto)) { erro(`${quem} precisa ser um bloco, entre { }.`); return false; }
    for (const n of sim) if (vazio(objeto[n])) erro(`${quem} está sem "${n}".`);
    for (const n of [...sim, ...talvez]) (NUMEROS.includes(n) ? numero : texto)(objeto[n], n, quem);
    const aceitos = [...sim, ...talvez, ...outros];
    for (const n of Object.keys(objeto).filter((k) => !k.startsWith('_') && !aceitos.includes(k))) {
      const certo = parecido(n, aceitos);
      erro(`${quem} tem "${n}", que o site não usa.${certo ? ` Você quis dizer "${certo}"?` : ` Os campos que existem: ${aceitos.join(', ')}.`}`);
    }
    return true;
  }

  function lista(objeto, nome, quem, { vazia = true } = {}) {
    const l = objeto?.[nome];
    if (!Array.isArray(l)) { erro(`"${nome}" ${quem} precisa ser uma lista, entre [ ].`); return []; }
    if (!vazia && !l.length) erro(`"${nome}" ${quem} está vazia.`);
    return l;
  }

  return {
    erro,
    texto,
    numero,
    bloco,
    /** Lista de textos soltos. */
    textos: (objeto, nome, quem) => lista(objeto, nome, quem).filter((t) => {
      const certo = typeof t === 'string' && !vazio(t);
      if (!certo) erro(`"${nome}" ${quem} só pode ter textos, entre aspas e sem nenhum vazio.`);
      return certo;
    }),
    /** Lista de blocos do mesmo formato. `quemE(item)` dá o nome de cada um nas mensagens. Devolve só os que são blocos. */
    blocos: (objeto, nome, quem, formato, quemE, opcoes) => lista(objeto, nome, quem, opcoes).filter((item) => bloco(item, formato, quemE(ehBloco(item) ? item : {}))),
    ids: (itens, quem) => {
      const vistos = new Set();
      for (const { id } of itens) {
        if (!ID.test(id ?? '')) erro(`o id "${id ?? ''}" (lista ${quem}) só pode ter letras minúsculas sem acento, números e hífen.`);
        if (vistos.has(id)) erro(`o id "${id}" aparece duas vezes na lista ${quem}.`);
        vistos.add(id);
      }
      return vistos;
    }
  };
}
