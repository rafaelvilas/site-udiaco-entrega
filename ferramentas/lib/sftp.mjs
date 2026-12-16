// A publicação num servidor comum, por SFTP, com o programa sftp que já vem no Linux, no Mac e no Git para Windows.
// Só mexe no que é do site. O que já foi enviado fica anotado na própria pasta do servidor, em .publicado.json (o nome e a impressão digital
// de cada arquivo): é por ele que se sabe o que mudou, e o que está na pasta e não foi posto por este programa.
// Há dois jeitos, e ele escolhe:
// - troca de pasta: a versão nova é enviada inteira para uma pasta vizinha (<pasta>-outra) e, no fim, as duas trocam de nome, passando por um
//   terceiro (<pasta>-trocando), na mesma ligação. Ninguém vê o site pela metade, e a versão de antes fica na vizinha. Só dá quando a pasta é
//   toda do site e o servidor deixa mudar o nome dela;
// - envio direto: cada arquivo que mudou sobe com outro nome e toma o lugar do antigo, as páginas por último.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { para } from './erros.mjs';
import { SO_DA_CLOUDFLARE } from './hospedagem.mjs';

const ANOTACAO = '.publicado.json', CHEGANDO = `${ANOTACAO}.chegando`;
const aspas = (caminho) => `"${caminho.replace(/(["\\])/g, '\\$1')}"`;
/** A queixa do servidor numa linha só e sem endereços de internet: o registro do GitHub pode estar à vista de todos. */
const semEndereco = (texto) => texto.trim().replace(/\s*\n\s*/g, '; ').replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, '(servidor)');

/** Os arquivos de uma pasta, por nome, com a impressão digital: Map de 'css/padrao.css' para 'a1b2...'. */
function arquivosDe(pasta) {
  const lista = readdirSync(pasta, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath ?? f.path, f.name).slice(pasta.length + 1).replaceAll('\\', '/'));
  return new Map(lista.filter((f) => !SO_DA_CLOUDFLARE.includes(f)).sort().map((f) => [f, createHash('sha256').update(readFileSync(join(pasta, f))).digest('hex')]));
}

/** O que o sftp precisa para ligar ao servidor. A chave e a impressão digital vão para arquivos que só este usuário lê. */
export function ligacao({ servidor, usuario, porta, chave, impressao }, temporaria) {
  const guarda = (nome, texto) => { const f = join(temporaria, nome); writeFileSync(f, `${texto.replace(/\r\n?/g, '\n').trim()}\n`, { mode: 0o600 }); return f; };
  const opcoes = {
    IdentityFile: guarda('chave', chave), UserKnownHostsFile: guarda('servidores', impressao),
    IdentitiesOnly: 'yes', StrictHostKeyChecking: 'yes', GlobalKnownHostsFile: '/dev/null', ConnectTimeout: '20', ServerAliveInterval: '15'
  };
  return ['-P', porta, ...Object.entries(opcoes).flatMap(([nome, valor]) => ['-o', `${nome}=${valor.includes(' ') ? `"${valor}"` : valor}`]), `${usuario}@${servidor}`];
}

/**
 * `alvo`: os argumentos do sftp, de ligacao(). Devolve uma função que roda uma lista de comandos, um atrás do outro, parando no que falhar. O que
 * ela conta: se deu `certo`, se a ligação `caiu` (em vez de o servidor recusar um comando), as linhas da resposta e a queixa.
 */
const conversa = (alvo, programa) => (comandos) => new Promise((ok, falha) => {
  const p = spawn(programa, ['-b', '-', ...alvo], { stdio: ['pipe', 'pipe', 'pipe'] });
  let saida = '', queixa = '';
  p.stdout.on('data', (d) => { saida += d; });
  p.stderr.on('data', (d) => { queixa += d; });
  p.on('error', falha).on('close', (codigo) => ok({ certo: codigo === 0, caiu: codigo !== 0 && codigo !== 1, linhas: saida.split(/\r?\n/).filter((l) => l && !l.startsWith('sftp> ')), queixa: semEndereco(queixa) }));
  p.stdin.on('error', () => {}).end(`${comandos.join('\n')}\n`);
});

function porQueNaoLigou(queixa) {
  if (/host key verification failed|no .*host key is known|identification has changed/i.test(queixa)) return 'o servidor que respondeu não é o da impressão digital guardada (SFTP_IMPRESSAO). Se a hospedagem trocou de servidor, peça à TI a nova; se não trocou, não insista: pode ser outra máquina no lugar dele.';
  if (/permission denied/i.test(queixa)) return 'o servidor recusou a chave ou o usuário (SFTP_CHAVE e SFTP_USUARIO). Confira com a TI se a chave está cadastrada nesse usuário.';
  return `não consegui ligar ao servidor (SFTP_SERVIDOR e SFTP_PORTA). Confira com a TI se ele aceita SFTP vindo de fora. O que ele disse: ${queixa || 'nada'}`;
}

/** `pronto`: a pasta do site montado. `destino`: a pasta do servidor onde o site abre. Devolve uma frase com o que foi feito. */
export async function publicaPorSftp({ pronto, destino, alvo, programa = 'sftp' }) {
  if (!/^[\w./~ -]+$/.test(destino)) para('SFTP_PASTA é o caminho da pasta do servidor onde o site abre, como /var/www/site, só com letras sem acento, números, ponto, traço, espaço e barra.');
  const sftp = conversa(alvo, programa), temporaria = mkdtempSync(join(tmpdir(), 'site-'));
  const pasta = destino.replace(/(.)\/+$/, '$1'), vizinha = `${pasta}-outra`, passagem = `${pasta}-trocando`, agora = arquivosDe(pronto);
  const raizes = (arquivos) => new Set([...arquivos.keys()].map((f) => f.split('/')[0]));

  /**
   * O que há numa pasta do servidor: { existe, anotado (Map, ou null se nunca publicamos ali), estragada (a anotação existe e não abre), deFora (o
   * que não fomos nós que pusemos) }. Com a anotação estragada, é nosso o que tem nome de arquivo do site, e vai tudo de novo.
   */
  const olha = async (onde) => {
    const nomes = [ANOTACAO, CHEGANDO], copia = (nome) => join(temporaria, `lida${nome}`);
    nomes.forEach((nome) => rmSync(copia(nome), { force: true }));
    const r = await sftp([`cd ${aspas(onde)}`, ...nomes.map((nome) => `-get ${nome} ${aspas(copia(nome).replaceAll('\\', '/'))}`), 'ls -1a']);
    if (r.caiu) para('a ligação com o servidor caiu, e nada mudou no que o público vê. Publique de novo.');
    const ha = r.linhas.map((l) => l.trim()).filter((n) => !['.', '..'].includes(n)), estao = nomes.filter((nome) => ha.includes(nome));
    const abre = (nome) => { try { return new Map(Object.entries(JSON.parse(readFileSync(copia(nome), 'utf8')))); } catch { return null; } };
    const inteira = estao.map(abre).find(Boolean), estragada = Boolean(estao.length && !inteira), anotado = inteira ?? (estragada ? new Map([...agora.keys()].map((f) => [f, ''])) : null);
    if (inteira && !ha.includes(ANOTACAO)) await sftp([`cd ${aspas(onde)}`, `rename ${CHEGANDO} ${ANOTACAO}`]);       // a ligação caiu bem na troca do nome dela
    const nossos = raizes(anotado ?? new Map());
    return { existe: r.certo, anotado, estragada, deFora: ha.filter((n) => !n.startsWith(ANOTACAO) && !nossos.has(n)) };
  };

  /** Os comandos que trocam a anotação da pasta. Ela chega com outro nome: se a ligação cair no meio, sobra a antiga inteira ou a nova inteira. */
  const anota = (arquivos) => { const f = join(temporaria, 'nova.json'); writeFileSync(f, `${JSON.stringify(Object.fromEntries(arquivos), null, 1)}\n`); return [`put ${aspas(f.replaceAll('\\', '/'))} ${CHEGANDO}`, `-rm ${ANOTACAO}`, `rename ${CHEGANDO} ${ANOTACAO}`]; };
  const manda = async (comandos, oQue) => { const r = await sftp(comandos); if (!r.certo) para(`o servidor parou no meio ${oQue}. Publique de novo: o programa continua de onde parou. O que ele disse: ${r.queixa || 'nada'}`); };

  /** Deixa uma pasta do servidor igual a pronto/, mexendo só no que é do site. `noAr`: a pasta está aberta ao público. Devolve quantos mudaram. */
  const iguala = async (onde, anotado, noAr) => {
    const antes = anotado ?? new Map(), ordem = (f) => (f === '.htaccess' ? 2 : f.endsWith('.html') ? 1 : 0);
    const mudou = [...agora.keys()].filter((f) => antes.get(f) !== agora.get(f)).sort((a, b) => ordem(a) - ordem(b)), saiu = [...antes.keys()].filter((f) => !agora.has(f));
    if (!mudou.length && !saiu.length) return 0;
    const pastas = (arquivos) => [...new Set(arquivos.flatMap((f) => { const p = dirname(f).split('/'); return p[0] === '.' ? [] : p.map((_, i) => p.slice(0, i + 1).join('/')); }))].sort();
    const ficam = pastas([...agora.keys()]), entra = `cd ${aspas(onde)}`, chega = (f) => aspas(noAr ? `${f}.chegando` : f);
    // a anotação vai primeiro, com o que está para chegar ainda sem impressão digital: se o envio parar no meio, a vez seguinte sabe que é nosso
    await manda([entra, ...anota(new Map([...antes, ...mudou.map((f) => [f, ''])])), ...pastas(mudou).map((p) => `-mkdir ${aspas(p)}`)], 'da preparação');
    await manda([entra, ...mudou.map((f) => `put ${aspas(join(pronto, f).replaceAll('\\', '/'))} ${chega(f)}`)], 'do envio');
    let toma = [];
    if (noAr) {
      // nem todo servidor deixa um arquivo tomar o lugar de outro: num que não deixa, o antigo sai um instante antes
      const a = `${ANOTACAO}.a`, b = `${ANOTACAO}.b`, fonte = aspas(join(pronto, 'robots.txt').replaceAll('\\', '/'));
      const deixa = (await sftp([entra, `put ${fonte} ${a}`, `put ${fonte} ${b}`, `rename ${a} ${b}`])).certo;
      toma = [`-rm ${a}`, `-rm ${b}`, ...mudou.flatMap((f) => [...(deixa ? [] : [`-rm ${aspas(f)}`]), `rename ${chega(f)} ${aspas(f)}`])];
    }
    await manda([entra, ...toma, ...saiu.map((f) => `-rm ${aspas(f)}`), ...pastas(saiu).filter((p) => !ficam.includes(p)).reverse().map((p) => `-rmdir ${aspas(p)}`), ...anota(agora)], 'da troca dos arquivos');
    return mudou.length + saiu.length;
  };

  const nome = (caminho) => caminho.split('/').at(-1), devolve = [`rename ${aspas(passagem)} ${aspas(pasta)}`];
  /** Troca o nome das duas pastas. Devolve false, com o site como estava, se o servidor não deixa. */
  const troca = async () => {
    // numa ligação só: entre a primeira linha e a segunda não há pasta nenhuma no endereço do site
    const r = await sftp([`rename ${aspas(pasta)} ${aspas(passagem)}`, `rename ${aspas(vizinha)} ${aspas(pasta)}`, `-rename ${aspas(passagem)} ${aspas(vizinha)}`]);
    if (r.certo) return true;
    await sftp(devolve);           // só faz efeito se a pasta do site saiu do lugar e a nova não entrou
    const como = await sftp([`cd ${aspas(pasta)}`]);
    if (como.caiu) para('a ligação com o servidor caiu no meio da troca e não voltou: O SITE PODE ESTAR FORA DO AR. Publique de novo já: o programa começa por pôr a pasta do site no lugar.');
    if (!como.certo) para(`o servidor deixou tirar a pasta do site do lugar e não deixou pôr a nova. O SITE ESTÁ FORA DO AR. Publique de novo já, que o programa tenta pôr a pasta no lugar; se não resolver, peça à TI que mude o nome da pasta ${nome(passagem)} para ${nome(pasta)}. O que o servidor disse: ${r.queixa || 'nada'}`);
    if (r.caiu) para('a ligação com o servidor caiu no meio da troca, e o site está no ar. Publique de novo, para a troca terminar.');
    return false;
  };

  try {
    const ligou = await sftp(['pwd']);
    if (!ligou.certo) para(porQueNaoLigou(ligou.queixa));
    let atual = await olha(pasta);
    // a pasta do site não está lá, mas a da troca está: a vez anterior parou entre os dois nomes, e o site está fora do ar desde então
    if (!atual.existe && (await sftp(devolve)).certo) atual = await olha(pasta);
    if (!atual.existe) para('a pasta do servidor (SFTP_PASTA) não existe, ou este usuário não entra nela. Confira o caminho com a TI.');
    const tapados = atual.anotado ? [] : atual.deFora.filter((n) => raizes(agora).has(n));
    if (tapados.length) para(`a pasta do servidor já tem arquivos que não são deste site e que ele escreveria por cima: ${tapados.slice(0, 6).join(', ')}. Não mexi em nada. Peça à TI uma pasta vazia para o site novo, ou que guarde o antigo em outro lugar.`);

    const vaiTrocar = !atual.deFora.length && /[^/]\/[^/]+$/.test(pasta);
    if (vaiTrocar) await sftp([`-rename ${aspas(passagem)} ${aspas(vizinha)}`, `-mkdir ${aspas(vizinha)}`]);       // o primeiro só serve se a última troca parou no último passo
    const mesma = atual.anotado?.size === agora.size && [...agora].every(([f, v]) => atual.anotado.get(f) === v);
    if (mesma) return 'O servidor já estava com esta versão: nada foi enviado.';
    const refeita = atual.estragada ? ` A lista do que já estava no servidor (${ANOTACAO}) não abria: mandei o site inteiro de novo e refiz a lista.` : '';
    if (vaiTrocar) {
      const outra = await olha(vizinha);
      if (outra.existe && !outra.deFora.length) {
        const quantos = await iguala(vizinha, outra.anotado, false);
        if (await troca()) return `Versão nova enviada para uma pasta ao lado (${quantos} arquivos) e trocada de uma vez só. A versão de antes ficou em ${nome(vizinha)}.${refeita}`;
      }
    }
    return `Envio direto: ${await iguala(pasta, atual.anotado, true)} arquivos mudaram.${atual.deFora.length ? ` O que não é do site ficou como estava: ${atual.deFora.slice(0, 6).join(', ')}.` : ''}${refeita}`;
  } finally { rmSync(temporaria, { recursive: true, force: true }); }
}
