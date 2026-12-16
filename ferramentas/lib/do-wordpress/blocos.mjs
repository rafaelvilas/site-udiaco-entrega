// Da árvore do WordPress para uma lista de blocos limpos: parágrafo, título, lista, citação, foto, tabela, vídeo e divisória.
// Some a casca (span, div, cor, tamanho de letra) e fica o que tem sentido: o texto, o negrito, o itálico, o link e o sub.
//
// O texto de um bloco é uma lista de pedaços: { v: 'letras', forte, enfase, link, sub, sup } ou { quebra: true }.
import { nos, textoDe } from './arvore.mjs';

const FORTE = new Set(['b', 'strong']), ENFASE = new Set(['i', 'em']);
const LETRA_NORMAL = /font-weight:\s*(?:normal|400)/;             // no texto colado do Google, o negrito embrulha letra normal
const VIDEO = /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{11})/;
const MARCAS = ['link', 'forte', 'enfase', 'sub', 'sup'];
const igual = (a, b) => MARCAS.every((m) => (a[m] || '') === (b[m] || ''));
const TEM_LETRA = /[\p{L}\p{N}]/u;
const soEspaco = (p) => p.v !== undefined && !/\S/.test(p.v);

/** Junta espaços e pedaços iguais, tira o espaço das pontas e o negrito que não cobre letra nenhuma. */
export function arruma(linha) {
  let saida = [];
  for (const p of linha) {
    if (p.quebra) {
      const antes = saida.at(-1);
      if (antes?.v) antes.v = antes.v.trimEnd();
      if (antes?.v === '') saida.pop();
      saida.push(p);
      continue;
    }
    // espaço duro vira espaço comum; letras que não aparecem na tela saem
    let v = p.v.replace(/[\u200b-\u200d\ufeff\u00ad]/g, '').replace(/[\s\u00a0]+/g, ' ');
    const antes = saida.at(-1);
    if (!antes || antes.quebra || / $/.test(antes.v)) v = v.replace(/^ /, '');
    if (v) saida.push({ ...p, v });
  }
  // um espaço entre dois pedaços só fica em negrito ou com link se os dois lados forem iguais; um sinal sozinho acompanha o vizinho
  saida = saida.map((p, i) => {
    const a = saida[i - 1], b = saida[i + 1];
    // uma letra só em negrito no começo de uma palavra comum é sobra de quem escreveu
    if (p.forte && /^ ?\p{Ll}$/u.test(p.v) && b?.v && !b.forte && /^\p{Ll}/u.test(b.v)) return { ...b, v: p.v };
    if (p.quebra || TEM_LETRA.test(p.v)) return p;
    if (soEspaco(p)) return a?.v && b?.v && igual(a, b) ? { ...a, v: ' ' } : { v: ' ' };
    const vizinho = [/\s$/.test(p.v) ? a : b, a, b].find((x) => x?.v && TEM_LETRA.test(x.v));
    return vizinho ? { ...vizinho, v: p.v } : p;
  });
  const junta = [];
  for (const p of saida) {
    const antes = junta.at(-1);
    if (antes?.v !== undefined && p.v !== undefined && igual(antes, p)) antes.v += p.v;
    else junta.push({ ...p });
  }
  while (junta.length && (junta[0].quebra || soEspaco(junta[0]))) junta.shift();
  while (junta.length && (junta.at(-1).quebra || soEspaco(junta.at(-1)))) junta.pop();
  if (junta[0]?.v) junta[0].v = junta[0].v.trimStart();
  if (junta.at(-1)?.v) junta.at(-1).v = junta.at(-1).v.trimEnd();
  return junta;
}

/** A mesma linha sem negrito e sem itálico. */
export const semDestaque = (linha) => arruma(linha.map(({ forte, enfase, ...p }) => p));
export const letras = (linha) => linha.map((p) => (p.quebra ? ' ' : p.v)).join('');
export const palavras = (linha) => letras(linha).split(/\s+/).filter((p) => /[\p{L}\p{N}]/u.test(p)).length;

/** Duas quebras de linha seguidas são dois parágrafos. */
function emParagrafos(linha) {
  const partes = [[]];
  for (let i = 0; i < linha.length; i++) {
    let n = 0, j = i;
    for (; j < linha.length && (linha[j].quebra || soEspaco(linha[j])); j++) if (linha[j].quebra) n++;
    if (n >= 2) { partes.push([]); i = j - 1; } else partes.at(-1).push(linha[i]);
  }
  return partes.map(arruma).filter((l) => l.length);
}

/** `avisa(frase)` recebe o que o conversor não soube tratar. */
export function blocosDe(raiz, avisa) {
  const le = (no, marcas = {}) => {
    const blocos = [];
    let linha = [];
    const fecha = () => { for (const l of emParagrafos(linha)) blocos.push({ t: 'p', linha: l }); linha = []; };
    const poe = (...novos) => { fecha(); blocos.push(...novos); };

    const anda = (pai, m) => {
      for (const filho of pai.filhos) {
        const { nome, atributos: a } = filho;
        if (nome === undefined) linha.push({ v: filho.texto, ...m });
        else if (nome === 'br') linha.push({ quebra: true });
        else if (nome === 'img') poe({ t: 'foto', src: a.src, alt: (a.alt ?? '').trim(), largura: Number(a.width) || 0, link: m.link });
        else if (nome === 'hr') poe({ t: 'divisoria' });
        else if (FORTE.has(nome)) anda(filho, LETRA_NORMAL.test(a.style ?? '') ? m : { ...m, forte: true });
        else if (ENFASE.has(nome)) anda(filho, { ...m, enfase: true });
        else if (nome === 'sub' || nome === 'sup') anda(filho, { ...m, [nome]: true });
        else if (nome === 'a') anda(filho, a.href ? { ...m, link: a.href } : m);
        else if (/^h[1-6]$/.test(nome)) poe(...titulo(filho, m, Number(nome[1])));
        else if (nome === 'ul' || nome === 'ol') poe(...lista(filho, m));
        else if (nome === 'blockquote') poe(...citacao(filho, m));
        else if (nome === 'table') poe(tabela(filho));
        else if (nome === 'figure') poe(...figura(filho, m));
        else if (nome === 'iframe') {
          const video = VIDEO.exec(a.src ?? '')?.[1];
          if (video) poe({ t: 'video', id: video, titulo: (a.title ?? '').trim() });
          else avisa(`um quadro de outro site (${a.src}) ficou de fora.`);
        } else if (['span', 'font', 'small', 'u', 'ins', 's', 'strike', 'del'].includes(nome)) anda(filho, LETRA_NORMAL.test(a.style ?? '') ? { ...m, forte: false } : m);
        else if (['script', 'style', 'noscript', 'button', 'input', 'select', 'textarea', 'video', 'audio', 'object', 'embed'].includes(nome)) avisa(`<${nome}> ficou de fora.`);
        else {                              // p, div, section, form, cite...: a casca sai, o que há dentro fica
          fecha();
          anda(filho, m);
          fecha();
        }
      }
    };
    anda(no, marcas);
    fecha();
    return juntaListas(blocos);
  };

  /** Título sem negrito. Foto ou lista que estava dentro dele sai para fora. */
  function titulo(no, m, nivel) {
    return le(no, m).map((b) => (b.t === 'p' ? { t: 'titulo', nivel, linha: arruma(b.linha.map(({ forte, ...p }) => p)) } : b));
  }

  function lista(no, m) {
    const itens = [];
    for (const filho of no.filhos) {
      if (filho.nome === 'li') itens.push(le(filho, m));
      else if (filho.nome === 'ul' || filho.nome === 'ol') (itens.length ? itens.at(-1) : (itens.push([]), itens[0])).push(...lista(filho, m));
      else if (/\S/.test(textoDe(filho).replaceAll('\u00a0', ' '))) itens.push(le({ filhos: [filho] }, m));
    }
    // bolinha que só tem outra lista dentro é um recuo sem texto: os itens dela sobem de nível
    const cheios = itens.filter((i) => i.length).flatMap((i) => (i.every((b) => b.t === 'lista') ? i.flatMap((b) => b.itens) : [i]));
    if (!cheios.length) return [];
    // pergunta em forma de título dentro de um item (uma bolinha só): é título, não lista
    if (cheios.every((i) => i.length === 1 && i[0].t === 'titulo')) return cheios.flat();
    const deitado = cheios.map((i) => i.map((b) => (b.t === 'titulo' ? { t: 'p', linha: b.linha } : b)));
    return [{ t: 'lista', ordem: no.nome === 'ol', comeco: Number(no.atributos.start) || 1, itens: deitado }];
  }

  /**
   * A fala vai na citação; a foto sai de dentro dela. Citação com título é enfeite de diagramação (o texto inteiro recuado), não fala:
   * fica só o que há dentro.
   */
  function citacao(no, m) {
    const dentro = le(no, m).flatMap((b) => (b.t === 'citacao' ? b.blocos : [b]));
    if (dentro.some((b) => b.t === 'titulo')) return dentro;
    const saida = [];
    for (const b of dentro) {
      if (['foto', 'galeria', 'video'].includes(b.t)) saida.push(b);
      else if (saida.at(-1)?.t === 'citacao') saida.at(-1).blocos.push(b);
      else saida.push({ t: 'citacao', blocos: [b] });
    }
    // fala inteira em itálico: a citação já tem o seu jeito, o itálico sobra
    for (const c of saida) for (const b of c.blocos ?? []) if (b.linha?.every((p) => p.quebra || p.enfase || !TEM_LETRA.test(p.v))) b.linha = semDestaque(b.linha);
    return saida;
  }

  function figura(no, m) {
    const legenda = no.filhos.find((f) => f.nome === 'figcaption');
    const resto = { filhos: no.filhos.filter((f) => f !== legenda) };
    const fotos = le(resto, m);
    const linha = legenda ? semDestaque(le(legenda).flatMap((b, i) => [...(i ? [{ v: ' ' }] : []), ...(b.linha ?? [])])) : [];
    const galeria = /\b(wp-block-)?gallery\b/.test(no.atributos.class ?? '');
    if (galeria) {
      const so = fotos.flatMap((b) => (b.t === 'galeria' ? b.fotos : b.t === 'foto' ? [b] : []));
      return [{ t: 'galeria', fotos: so }, ...fotos.filter((b) => b.t !== 'foto' && b.t !== 'galeria'), ...(linha.length ? [{ t: 'p', linha }] : [])];
    }
    const foto = fotos.findLast((b) => b.t === 'foto' || b.t === 'video');
    if (foto && linha.length) foto.legenda = linha;
    else if (linha.length) fotos.push({ t: 'p', linha });
    return fotos;
  }

  function tabela(no) {
    const linhas = [...nos(no)].filter((n) => n.nome === 'tr').map((tr) => {
      const celulas = tr.filhos.filter((f) => f.nome === 'td' || f.nome === 'th');
      return { celulas: celulas.map((c) => arruma(le(c).flatMap((b, i) => [...(i ? [{ quebra: true }] : []), ...(b.linha ?? [])]))), cabeca: celulas.every((c) => c.nome === 'th') };
    });
    const semNegrito = (l) => l.celulas.map((c) => c.map(({ forte, ...p }) => p));
    const [primeira, ...outras] = linhas;
    return { t: 'tabela', cabeca: semNegrito(primeira), linhas: outras.map((l) => l.celulas) };
  }

  return le(raiz);
}

/** O WordPress guarda cada bolinha numa lista separada quando o autor aperta Enter duas vezes. Aqui viram uma lista só. */
function juntaListas(blocos) {
  const saida = [];
  for (const b of blocos) {
    const antes = saida.at(-1);
    if (b.t === 'lista' && antes?.t === 'lista' && antes.ordem === b.ordem && (!b.ordem || b.comeco === antes.comeco + antes.itens.length)) antes.itens.push(...b.itens);
    else saida.push(b);
  }
  return saida;
}
