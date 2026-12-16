// Escreve os blocos em Markdown, do jeito que o montador lê (lib/markdown.mjs).
// Cada destaque é aberto e fechado sem espaço por dentro: "** assim **" não vira negrito.
const igual = (a, b, marca) => (a[marca] || '') === (b[marca] || '');
const ORDEM = ['link', 'forte', 'enfase', 'sub', 'sup'];
const PONTUACAO = /[^\p{L}\p{N}\s]/u, LETRA = /[\p{L}\p{N}]/u;

/** Os sinais que o Markdown entenderia como marca ganham uma barra na frente. */
const protege = (t) => t.replace(/\\(?=[!-/:-@[-`{-~]|$)/g, '\\\\').replace(/[*`]/g, '\\$&').replace(/_(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])_/gu, '\\_')
  .replace(/\](?=\()/g, '\\]').replace(/<(?=[a-z/!])/gi, '\\<').replace(/&(?=#?\w+;)/g, '\\&').replace(/\{\{/g, '\\{\\{');
/** No começo da linha, "1." e "-" virariam lista, "#" viraria título. */
const protegeComeco = (t) => t.replace(/^(\d{1,9})([.)])(?=\s|$)/, '$1\\$2').replace(/^([-+>#|])/, '\\$1').replace(/^(={3,}|~{3,})/, '\\$1');

/** `destinoDe(href)` devolve o endereço pronto, ou vazio para o link virar texto. */
function pedacos(linha, nivel = 0) {
  if (nivel === ORDEM.length) return linha.map((p) => (p.quebra ? '\\\n' : protege(p.v))).join('');
  const marca = ORDEM[nivel], grupos = [];
  for (const p of linha) {
    const antes = grupos.at(-1);
    // a quebra de linha acompanha o grupo em que está
    if (antes && (p.quebra || igual(antes[0], p, marca))) antes.push(p); else grupos.push([p]);
  }
  let saida = '';
  grupos.forEach((grupo, i) => {
    const valor = grupo[0][marca], dentro = pedacos(grupo, nivel + 1);
    if (!valor) { saida += dentro; return; }
    const [, antes, miolo, depois] = /^((?:\s|\\\n)*)([\s\S]*?)((?:\s|\\\n)*)$/.exec(dentro);
    if (!miolo) { saida += dentro; return; }
    const vizinho = grupos[i + 1] ? pedacos(grupos[i + 1].slice(0, 1), nivel + 1)[0] ?? ' ' : ' ', anterior = saida.at(-1) ?? ' ';
    const cola = (fora, borda) => LETRA.test(fora) && PONTUACAO.test(borda);      // **assim:**grudado não fecha no Markdown
    const grudado = cola(depois ? ' ' : vizinho, miolo.at(-1)) || cola(antes ? ' ' : anterior, miolo[0]);
    const faz = {
      link: () => `[${miolo}](${/[\s()<>]/.test(valor) ? `<${valor}>` : valor})`,
      forte: () => (grudado ? `<strong>${miolo}</strong>` : `**${miolo}**`),
      enfase: () => (grudado || miolo.includes('*') ? `<em>${miolo}</em>` : `*${miolo}*`),
      sub: () => `<sub>${miolo}</sub>`,
      sup: () => `<sup>${miolo}</sup>`
    }[marca];
    saida += antes + faz() + depois;
  });
  return saida;
}

export const linhaEmMarkdown = (linha) => protegeComeco(pedacos(linha).replace(/\\\n\s*/g, '\\\n').replace(/ +(?=\\\n)/g, '').replace(/(?<=\\\n)(\d{1,9})([.)])(?=\s)/g, '$1\\$2').replace(/(?<=\\\n)([-+>#|])/g, '\\$1'));

const recua = (texto, n) => texto.split('\n').map((l, i) => (i && l ? ' '.repeat(n) + l : l)).join('\n');
const aspas = (t) => t.replace(/"/g, '\\"');

function foto(b) {
  const alt = b.enfeite ? 'enfeite' : b.alt.replace(/[[\]]/g, ''), legenda = b.legenda?.length ? ` "${aspas(linhaEmMarkdown(b.legenda))}"` : '';
  const figura = `![${alt}](${b.src}${legenda})`;
  return b.link ? `[${figura}](${b.link})` : figura;
}

function bloco(b) {
  switch (b.t) {
    case 'titulo': return `${'#'.repeat(b.nivel)} ${pedacos(b.linha).replace(/\\\n/g, ' ')}`;
    case 'p': return linhaEmMarkdown(b.linha);
    case 'divisoria': return '---';
    case 'foto': return foto(b);
    case 'galeria': return b.fotos.map(foto).join('\n');
    case 'citacao': return b.blocos.map(bloco).join('\n\n').split('\n').map((l) => `> ${l}`.trimEnd()).join('\n');
    case 'lista': {
      const solta = b.itens.some((i) => i.filter((x) => x.t !== 'lista').length > 1);
      return b.itens.map((item, i) => {
        const marca = b.ordem ? `${b.comeco + i}. ` : '- ';
        return marca + recua(item.map(bloco).join(solta ? '\n\n' : '\n'), marca.length);
      }).join(solta ? '\n\n' : '\n');
    }
    case 'tabela': {
      const largura = Math.max(b.cabeca.length, ...b.linhas.map((l) => l.length));
      const celula = (c) => (c ? pedacos(c).replace(/\\\n/g, '<br>').replace(/\|/g, '\\|') : '');
      const fila = (l) => `| ${Array.from({ length: largura }, (_, i) => celula(l[i])).join(' | ')} |`;
      return [fila(b.cabeca), `|${' --- |'.repeat(largura)}`, ...b.linhas.map(fila)].join('\n');
    }
    default: throw new TypeError(`bloco desconhecido: ${b.t}`);
  }
}

export const emMarkdown = (blocos) => `${blocos.map(bloco).join('\n\n')}\n`;
