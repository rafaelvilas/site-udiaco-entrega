// Acha o erro de escrita de um arquivo .json e diz em português o que é e em que linha está. O Node também acusa o erro, mas em inglês,
// às vezes sem dizer onde, e deixa passar campo repetido (vale o último, e o primeiro some sem aviso).
const VALOR = /true|false|null|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/y;

class Achado extends Error { constructor(motivo, posicao) { super(motivo); this.posicao = posicao; } }

/** Devolve null se está tudo certo, ou { linha, motivo, trecho }. */
export function erroNoJson(t) {
  let i = 0;
  const linhaDe = (posicao) => t.slice(0, posicao).split('\n').length;
  const falha = (motivo, posicao = i) => { throw new Achado(motivo, Math.min(posicao, t.length)); };
  const pula = () => { while (i < t.length && ' \t\r\n'.includes(t[i])) i++; };

  function texto(oque) {
    const abre = i;
    if ('“”‘’'.includes(t[i] || '?')) falha('as aspas são curvas (“ ”), como as que o Word e o WhatsApp põem sozinhos. Troque por aspas retas (").');
    if (t[i] === "'") falha("o texto está entre aspas simples ('). Troque por aspas duplas retas (\").");
    if (t[i] !== '"') falha(oque);
    for (i++; t[i] !== '"'; i++) {
      if (i >= t.length || t[i] === '\n') falha('um texto abre aspas e a linha acaba sem fechar.', abre);
      if (t[i] < ' ') falha('há um Tab dentro de um texto. Troque por um espaço.');
      if (t[i] === '\\' && !/^(?:["\\/bfnrt]|u[\da-fA-F]{4})/.test(t.slice(++i, i + 5))) falha('há uma barra \\ sozinha dentro de um texto. Num endereço, use / no lugar dela.', i - 1);
    }
    return t.slice(abre + 1, i++);
  }

  /** Depois de um item: vírgula e mais um item, ou o fim do bloco. Devolve true se há mais um. */
  function continua(fecha, abriu, fimDoItem) {
    pula();
    if (t[i] === fecha) { i++; return false; }
    if (i >= t.length) falha(`falta fechar com ${fecha} o que abriu nesta linha.`, abriu);
    if (t[i] === ':' && fecha === ']') falha('falta o ] que fecha a lista antes deste campo.', fimDoItem - 1);
    if (t[i] !== ',') {
      if (t[fimDoItem - 1] === '"' && !t.slice(fimDoItem, i).includes('\n') && !'"{['.includes(t[i])) falha('um texto fechou as aspas antes da hora, ou falta uma vírgula. Aspas dentro de um texto se escrevem “assim”.');
      falha(`falta uma vírgula no fim deste item, ou o fecho ${fecha} está trocado.`, fimDoItem - 1);
    }
    const virgula = i++;
    pula();
    if (t[i] === ']' || t[i] === '}') falha(`há uma vírgula sobrando antes do ${t[i]}. Depois do último item não vai vírgula.`, virgula);
    if (t[i] === ',') falha('há duas vírgulas seguidas.');
    return true;
  }

  function bloco() {
    const abriu = i++, vistos = new Set();
    pula();
    if (t[i] === '}') { i++; return; }
    let fim;
    do {
      const aqui = i, nome = texto('o nome de um campo precisa estar entre aspas retas.');
      if (vistos.has(nome)) falha(`o campo "${nome}" aparece duas vezes no mesmo bloco. Fique com um só.`, aqui);
      vistos.add(nome);
      pula();
      if (t[i] !== ':') falha(`faltam os dois-pontos depois de "${nome}".`, aqui);
      i++;
      valor();
      fim = i;
    } while (continua('}', abriu, fim));
  }

  function lista() {
    const abriu = i++;
    pula();
    if (t[i] === ']') { i++; return; }
    let fim;
    do { valor(); fim = i; } while (continua(']', abriu, fim));
  }

  function valor() {
    pula();
    if (t[i] === '{') return bloco();
    if (t[i] === '[') return lista();
    if (/^-?0\d/.test(t.slice(i, i + 3))) falha('um número não começa com zero. Se é um código ou um telefone, ponha entre aspas.');
    VALOR.lastIndex = i;
    if (VALOR.test(t)) { i = VALOR.lastIndex; return undefined; }
    texto(/[,}\]]/.test(t[i] ?? '}') ? 'falta o valor de um campo.' : 'há um texto sem aspas. Só número, true e false ficam sem aspas.');
    return undefined;
  }

  try {
    if (!t.trim()) falha('o arquivo está vazio.');
    valor();
    pula();
    if (i < t.length) falha('há algo escrito depois do fim do arquivo, ou uma chave } fechada a mais.');
    return null;
  } catch (erro) {
    if (!(erro instanceof Achado)) throw erro;
    const linha = linhaDe(erro.posicao);
    return { linha, motivo: erro.message, trecho: (t.split('\n')[linha - 1] ?? '').trim().slice(0, 90) };
  }
}
