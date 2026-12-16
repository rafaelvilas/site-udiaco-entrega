// O que o Claude lê para trabalhar no projeto: os guias (.md da raiz e de guias/) e as habilidades (.claude/skills). Barra duas coisas, porque
// nenhuma das duas dá sinal quando quebra: a habilidade com o cabeçalho que não abre ou sem descrição, que o Claude deixa de usar sozinho; e a
// citação a um arquivo, a um comando npm ou a uma habilidade que não existe, que o faz procurar em vão ou inventar.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { RAIZ } from './caminhos.mjs';
import { INTERNOS } from './documentos-internos.mjs';
import { leArquivo } from './leitura.mjs';

const HABILIDADES = '.claude/skills', PASTAS = ['conteudo', 'paginas', 'moldes', 'publico', 'ferramentas', 'hospedagem', 'guias', '.claude', '.github'];
// podem ser citados e não estar aqui: os documentos internos vêm à parte, e os outros nascem no computador de cada um. Dos dois últimos, quem dá
// falta é o confere-projeto.mjs, que diz como trazê-los de volta
const PODE_FALTAR = [`${INTERNOS}/`, 'wrangler.json', 'settings.local.json', 'CLAUDE.local.md', '.claude/settings.json', '.claude/launch.json'];
/** Comandos do próprio Claude, que se escrevem como as habilidades. */
const DO_CLAUDE = ['agents', 'clear', 'compact', 'config', 'context', 'doctor', 'help', 'hooks', 'init', 'login', 'logout', 'mcp', 'memory', 'model', 'permissions', 'plugin', 'resume', 'review', 'skills', 'status', 'usage'];

/**
 * O cabeçalho de uma habilidade, na parte do formato YAML que se usa nele: "campo: valor", com ou sem aspas, texto que continua nas linhas de
 * baixo e listas. Devolve { campos } ou { falha, linha }.
 */
export function leCabecalho(texto) {
  const linhas = texto.split('\n'), fim = linhas.findIndex((l, i) => i > 0 && /^---\s*$/.test(l)), campos = {};
  if (!/^---\s*$/.test(linhas[0])) return { linha: 1, falha: 'A primeira linha do arquivo tem de ser ---, e depois vem o cabeçalho.' };
  if (fim < 0) return { linha: 1, falha: 'Falta a linha --- que fecha o cabeçalho.' };
  let campo = '';
  for (let i = 1; i < fim; i++) {
    const linha = linhas[i], par = /^([A-Za-z][\w-]*):(?:\s+(.*?))?\s*$/.exec(linha);
    if (!linha.trim() || /^\s*#/.test(linha)) continue;
    if (/^\s*\t/.test(linha)) return { linha: i + 1, falha: 'A linha começa com Tab. Troque por espaços.' };
    if (par) {
      [, campo] = par;
      if (campo in campos) return { linha: i + 1, falha: `"${campo}" aparece duas vezes.` };
      campos[campo] = { linha: i + 1, partes: [par[2] ?? ''] };
    } else if (campo && /^(?:\s+|- )\S/.test(linha)) campos[campo].partes.push(linha.trim());
    else return { linha: i + 1, falha: `Não entendi "${linha.trim().slice(0, 60)}". Cada linha é "campo: valor".` };
  }
  for (const [nome, { linha, partes: [comeco, ...resto] }] of Object.entries(campos)) {
    const bloco = /^[|>][+-]?\d?[+-]?$/.test(comeco), valor = (bloco ? resto : [comeco, ...resto]).join(' ').trim();
    const deFora = (motivo) => ({ linha, falha: `${motivo} Ponha o valor de "${nome}" inteiro entre aspas duplas, ou tire o sinal.` });
    if (bloco || /^- /.test(valor) && !comeco || /^\[[^[\]]*\]$|^\{[^{}]*\}$/.test(valor)) campos[nome] = valor;
    else if (/^["']/.test(valor)) {
      const dentro = /^"((?:[^"\\]|\\.)*)"(?:\s+#.*)?$|^'((?:[^']|'')*)'(?:\s+#.*)?$/.exec(valor);
      if (!dentro) return deFora('Há aspas que não fecham, ou texto depois delas.');
      campos[nome] = dentro[1] ?? dentro[2];
    } else if (/^[[\]{},&*!|>%@`]|^[-?:](?:\s|$)/.test(valor)) return deFora(`"${valor[0]}" não pode ser o primeiro sinal.`);
    else {
      campos[nome] = valor.replace(/(?:^|\s+)#.*$/, '');
      if (/:(?:\s|$)/.test(campos[nome])) return deFora('Há dois-pontos no meio do texto.');
    }
  }
  return { campos };
}

const arquivosDe = (pasta) => (existsSync(join(RAIZ, pasta)) ? readdirSync(join(RAIZ, pasta), { recursive: true }).map((f) => `${pasta}/${String(f).replaceAll('\\', '/')}`) : []);

/** O que um guia cita e não existe: { linha, falta, dica }. Nome com < >, [ ], * ou reticências é modelo a preencher, e não citação. */
function* citacoes(texto, { existe, temNome, comandos, habilidades }) {
  const acha = function* (regra, falta, dica = 'Corrija o nome, ou tire a citação.') {
    for (const achado of texto.matchAll(regra)) {
      const nome = falta(achado[1]);
      if (nome) yield { linha: texto.slice(0, achado.index).split('\n').length, falta: nome, dica };
    }
  };
  yield* acha(new RegExp(`(?<![\\w/.:-])((?:${PASTAS.map((p) => p.replace('.', '\\.')).join('|')})/[^\\s\`"'()|,;]*)`, 'g'), (dito) => {
    const caminho = dito.replace(/[.:!?*]+$/, '');
    return /[<>[\]*{}…]|\.\.\./.test(dito.replace(/\*+$/, '')) || existe(caminho) ? '' : `o arquivo ou a pasta ${caminho}`;
  });
  // nome solto: os de dados e de programa, e os guias, que se escrevem em maiúsculas. Um .md em minúsculas é exemplo de texto do blog
  yield* acha(/(?<![\w/.*<>[\]-])([\w][\w.-]*\.(?:json|mjs|csv|html|css|yml)|[A-Z][A-Z-]+\.md)(?![\w/-])/g, (nome) => (temNome(nome) ? '' : `o arquivo ${nome}`));
  yield* acha(/\bnpm(?:\.cmd)? run ([a-z][\w-]*)/g, (nome) => (comandos.includes(nome) ? '' : `o comando npm run ${nome}`), `Os que existem: ${comandos.join(', ')}.`);
  yield* acha(/(?<![\w/.:<>)}%~-])\/([a-z][a-z-]+)(?![\w/-]|\.\w)/g, (nome) => (habilidades.includes(nome) || DO_CLAUDE.includes(nome) ? '' : `a habilidade /${nome}`), `As que existem: ${habilidades.join(', ')}.`);
}

export function confereGuias({ erro, aviso }) {
  // Só barra na pasta de quem escreveu o guia. O npm run voltar põe no ar um site antigo com os guias de hoje, que podem citar o que ele ainda
  // não tinha: na cópia em que ele confere (lá, .git é um arquivo) e no GitHub, isto não pode impedir a volta.
  const git = join(RAIZ, '.git'), anota = process.env.GITHUB_ACTIONS || (existsSync(git) && statSync(git).isFile()) ? aviso : erro;
  const arquivos = [...readdirSync(RAIZ), ...PASTAS.flatMap(arquivosDe)], todos = new Set([...PASTAS, ...arquivos]), nomes = new Set(arquivos.map((f) => basename(f)));
  const podeFaltar = (nome) => PODE_FALTAR.some((p) => `${nome}/`.startsWith(p) || nome.endsWith(p));
  const ha = {
    existe: (caminho) => podeFaltar(caminho) || todos.has(caminho.replace(/\/$/, '')),
    temNome: (nome) => podeFaltar(nome) || nomes.has(nome),
    comandos: Object.keys(JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8')).scripts),
    habilidades: arquivos.filter((f) => /^\.claude\/skills\/[^/]+\/SKILL\.md$/.test(f)).map((f) => f.split('/')[2])
  };

  for (const guia of arquivos.filter((f) => /^[^/]+\.md$|^guias\/.*\.md$|^\.claude\/skills\/.*\.md$/.test(f) && !podeFaltar(f))) {
    const texto = leArquivo(join(RAIZ, guia));
    if (guia.startsWith(`${HABILIDADES}/`) && guia.endsWith('/SKILL.md')) {
      const { campos, falha, linha } = leCabecalho(texto);
      if (falha) anota(`${guia}, linha ${linha}: o cabeçalho não abre, e sem ele o Claude não sabe quando usar a habilidade. ${falha}`);
      else if (!campos.description?.trim()) anota(`${guia}: falta a descrição. Escreva no cabeçalho "description: " e o que a habilidade faz, com as palavras que a pessoa usa ao pedir. É por ela que o Claude sabe quando abri-la.`);
    }
    for (const { linha, falta, dica } of citacoes(texto, ha)) anota(`${guia}, linha ${linha}: cita ${falta}, que não existe. ${dica}`);
  }
}
