// O que se acertou à mão em alguns textos do WordPress, um por um. Fica escrito aqui para o resultado ser o mesmo toda vez que o texto é
// trazido de novo. O texto do autor não muda: só entram erro de digitação evidente e o papel de cada linha (título, parágrafo, lista).
//   trocas      [como está, como fica]: erro de digitação
//   titulos     linhas que fazem papel de título e estavam como parágrafo
//   paragrafos  linhas que estavam como título e são parágrafo (basta o começo)
//   negritos    o começo do parágrafo que fica em negrito
//   semDestaque trechos que perdem o negrito, o itálico ou a letra pequena postos pela metade
//   juntas      um parágrafo partido em vários no meio da frase (o começo do primeiro pedaço e o do último)
//   legendas    parágrafo que é a legenda da foto logo acima, ou das fotos seguidas logo acima
//   niveis      o tamanho certo de um título (2, 3 ou 4) quando o WordPress tinha escolhido pela aparência
//   repetido    o texto estava colado duas vezes: cada parágrafo fica uma vez só
//   pecas       os produtos do site de que o texto fala, quando o título não diz
//   assunto     o assunto do texto, quando ele não tinha categoria no WordPress
//   fotoDepois  títulos cuja foto estava logo antes deles, no fim da parte anterior: ela passa para logo depois
//   links       endereço de internet escrito por extenso que vira link, sem mudar as letras
import { arruma, letras } from './blocos.mjs';

export const AJUSTES = {
  '35-anos-de-udiaco-e-o-que-esperar-dos-proximos-35': { trocas: [['para a Udiaco', 'para a Udiaço'], ['que a Udiaco', 'que a Udiaço']] },
  'a-evolucao-do-prego': { trocas: [['I a. , mais', 'I a.C., mais'], ['adquirí-los', 'adquiri-los']] },
  'a-seguranca-do-trabalho-na-construcao-civil-um-assunto-importante': { niveis: { 'Normas de Segurança': 2, 'A Udiaço e a Segurança': 2 } },
  'acessibilidade-imoveis': { trocas: [['um um círculo', 'um círculo']] },
  'aco-para-obras-udiaco': { trocas: [['vergalhões,barras', 'vergalhões, barras']] },
  'armaduras-complexas-simples': { repetido: true },
  'armazenar-o-aco-com-seguranca': {
    negritos: ['Barras e fios de aço:', 'Telas de aço:', 'Chapas de aço:', 'Tubos de aço:', 'Aço inoxidável:'],
    trocas: [['os fio de aço', 'os fios de aço']]
  },
  'as-vantagens-do-uso-de-telas-soldadas-nas-armaduras-de-concreto': { trocas: [['Obs.:Com', 'Obs.: Com'], ['Obs.:Os', 'Obs.: Os']] },
  'beneficios-da-atividade-fisica-no-trabalho': { trocas: [['faltar por seja por', 'faltar seja por'], ['fazem de parte de', 'fazem parte de']] },
  'cantoneira-de-aco': { trocas: [['I”, ”U”', '“I”, “U”']] },
  'calendario-abril': { trocas: [['processado na coqueira', 'processado na coqueria']] },
  'calendario-janeiro': { trocas: [['tem mais mais pela', 'tem mais pela']] },
  'calendario-setembro': { trocas: [['filtragem , capaz', 'filtragem, capaz']] },
  'certificado-de-qualidade': { trocas: [['(Cortes e & Dobras)', '(Cortes & Dobras)']] },
  'como-prevenir-acidentes': { niveis: { 'GESTÃO DE AÇO': 2 }, trocas: [['segurança :', 'segurança:']] },
  'comprar-aco': { trocas: [['todas etapas', 'todas as etapas']] },
  'construcao-civil-o-guia-pratico-que-voce-precisava': { trocas: [['a stabileza da edifício', 'a estabilidade do edifício']] },
  'corte-e-dobra-de-aco-a-solucao-para-otimizar-os-processos-de-sua-obra': { trocas: [['aquirir', 'adquirir']] },
  'cronograma-de-obras': { trocas: [['importante lembra-se', 'importante lembrar-se'], ['aço aos pises mais altos', 'aço aos pisos mais altos']] },
  'da-barra-ao-armado-a-estrategia-que-transformou-a-udiaco': { trocas: [['Foi ai que', 'Foi aí que']] },
  'descubra-quais-sao-os-documentos-obrigatorios-para-ter-em-maos-antes-de-iniciar-uma-obra': { trocas: [['planta , ART', 'planta, ART']] },
  'diferenca-entre-ferro-e-aco-na-construcao-civil': { niveis: { 'Unidades:': 3 } },
  'drones-na-construcao': { trocas: [['Global Mckinsey', 'Global McKinsey']] },
  'empresas-de-aco': { trocas: [['caraterísticas', 'características']] },
  'equipamentos-obra-comprar-alugar': { trocas: [['vida útil .', 'vida útil.']] },
  'estruturas-versateis-e-essenciais-na-construcao-civil': { pecas: ['trelicas'] },
  faseinicialdaobra: { niveis: { 'Utilize corretamente as colunas': 2 } },
  'fundacoes-profundas': { niveis: { 'Tubulões': 2 } },
  'gestao-de-residuos': { trocas: [['baias.Tais', 'baias. Tais']] },
  'gp-abcpcc-g1': { trocas: [['corridaGrande', 'corrida Grande']] },
  'grande-premio-sao-paulo-csn-2019': { trocas: [['atendimento.Uma', 'atendimento. Uma']] },
  'historia-real-abigail-trevizan': { trocas: [['Sra.Trevizan', 'Sra. Trevizan'], ['Dia da Internacional', 'Dia Internacional'], ['dos moradores bairros', 'dos moradores dos bairros']] },
  'hugo-telhadoverde': { trocas: [['Adalbeto', 'Adalberto']] },
  infiltracao: { titulos: ['Como identificar?'], links: ['https://www.instagram.com/udiaco_oficial/', 'https://www.facebook.com/Udiaco'] },
  'jardim-vertical-aco': { trocas: [['hhtps://', 'https://'], ['Jibóia', 'Jiboia']] },
  lajes: { trocas: [['laje pretendida comum', 'laje protendida comum']], fotoDepois: ['Laje pré-moldada', 'Laje protendida', 'Laje nervurada', 'Laje maciça', 'Laje protendida mista'] },
  'layout-canteiro-de-obras': { trocas: [['hhtps://', 'https://']] },
  'mulheres-engenharia': { trocas: [['vitória dos dos', 'vitória dos'], ['progamas', 'programas'], ['hhtps://', 'https://']] },
  'nem-tudo-o-que-reluz-e-ouro-mas-tudo-o-que-reluz-e-aco': { trocas: [['Industria Automotiva', 'Indústria Automotiva'], ['maleabilidade se se moldar', 'maleabilidade de se moldar']] },
  'o-aco-no-brasil': {
    juntas: [['O parque produtor de aço', 'de Aços Longos'], ['Você sabia que entre 60', 'para redução do impacto']],
    trocas: [['Brasil e CSN..', 'Brasil e CSN.'], ['das industrias', 'das indústrias']]
  },
  'o-boxe-de-osasco-se-destaca-no-campeonato-paulista': { trocas: [['(26,27,28) , e', '(26, 27, 28), e']] },
  'o-que-e-vergalhao-entenda-tudo-sobre-ca-25-ca-50-ca-60': { semDestaque: ['(kg/m)'], trocas: [[' . No caso', '. No caso']] },
  'patologia-canteiro-obras': { trocas: [['por conta evaporação', 'por conta da evaporação']] },
  'planejamento-de-uma-reforma': {
    titulos: ['1. Defina', '2. Estabeleça', '3. Faça', '4. Contrate', '5. Planeje', '6. Considere', '7. Priorize', 'Erros comuns e como', 'Pensou em reforma?'],
    negritos: ['Falta de planejamento de um cronograma:', 'Não definir um orçamento inicial:', 'Ignorar permissões e licenças:', 'Não supervisionar a obra de perto:', 'Não se comunicar efetivamente com a sua equipe:']
  },
  'podcasts-engenharia': { trocas: [['produtividade..', 'produtividade.']] },
  'pre-obra': { trocas: [['a serem compridas', 'a serem cumpridas']] },
  'problemas-e-imprevistos-na-obra': { niveis: { 'Mudanças climáticas': 2, 'Atualização dos preços': 2, 'Atraso na realização': 2, 'Questões com os': 2 } },
  'qualidade-do-aco-e-servicos': { niveis: { 'Você sempre encontrará': 3, 'Unidades:': 3 } },
  'tendencias-construcaocivil': { titulos: ['Realidade aumentada'], niveis: { 'Realidade aumentada': 2 }, trocas: [['diminuindo os cursos na', 'diminuindo os custos na']] },
  'tipos-de-paredes': { trocas: [['futuros.Confira', 'futuros. Confira'], ['reboco.Por', 'reboco. Por'], ['seguintes.O', 'seguintes. O']] },
  'udiaco-gptw-2022': { trocas: [['‘’Esse selo', '“Esse selo']] },
  'udiaco-informa-tudo-o-que-voce-precisa-saber-sobre-o-coronavirus': { trocas: [['tratamento especifico', 'tratamento específico'], ['o contagio?', 'o contágio?']] },
  'udiaco-na-seguranca-do-trabalho': {
    trocas: [
      ['M A N U A L D E N O R M A S T É C N I C A S N O S E T O R D E P R O D U Ç Ã O UDIAÇO', 'MANUAL DE NORMAS TÉCNICAS NO SETOR DE PRODUÇÃO UDIAÇO'],
      ['Í T E N S D E EPIs. USADOS', 'ITENS DE EPIs USADOS']
    ],
    legendas: ['MANUAL DE NORMAS']
  },
  'udiaco-uma-historia-de-sucesso': { trocas: [['homanegam', 'homenagem']] },
  'um-campeao-e-sua-trajetoria': { trocas: [['logo depois ter', 'logo depois de ter'], ['a Forje dos', 'a Forja dos']] },
  'vantagens-do-material-cortado-e-dobrado-corte-dobra': { assunto: 'aco', trocas: [['Corte & Dobre e', 'Corte & Dobra e']] },
  'voce-sabe-o-que-e-uma-trelica': { paragrafos: ['Hoje a Udiaço vai falar'], trocas: [['compromisso !', 'compromisso!']] },
  'voce-sabia-que-existe-o-dia-nacional-do-aco': { paragrafos: ['Para a construção dos seus sonhos'], niveis: { 'Unidades:': 3 } }
};

const comeca = (b, texto) => (b.t === 'p' || b.t === 'titulo') && letras(b.linha).startsWith(texto);

/** Troca um trecho que pode estar partido entre pedaços com destaque diferente: o trecho novo entra onde o velho começava. */
function trocaNaLinha(linha, de, para) {
  const inicio = letras(linha).indexOf(de);
  if (inicio < 0) return null;
  let passou = 0;
  const fim = inicio + de.length, nova = [];
  for (const p of linha) {
    const n = p.quebra ? 1 : p.v.length, a = Math.max(inicio - passou, 0), z = Math.min(fim - passou, n);
    if (p.quebra || z <= 0 || a >= n) { if (!(p.quebra && passou >= inicio && passou < fim)) nova.push(p); } else nova.push({ ...p, v: p.v.slice(0, a) + (inicio >= passou ? para : '') + p.v.slice(z) });
    passou += n;
  }
  return nova;
}
/** Passa por todas as linhas de texto dos blocos, inclusive as de dentro de lista, citação, legenda e tabela. */
function* linhas(blocos) {
  for (const b of blocos) {
    if (b.linha) yield [b, 'linha'];
    if (b.legenda) yield [b, 'legenda'];
    if (b.blocos) yield* linhas(b.blocos);
    for (const item of b.itens ?? []) yield* linhas(item);
    for (const fila of [b.cabeca, ...(b.linhas ?? [])]) for (const i in fila ?? []) yield [fila, i];
  }
}
export function trocaTexto(blocos, de, para) {
  let achou = false;
  for (const [dono, campo] of linhas(blocos)) {
    for (let nova; (nova = trocaNaLinha(dono[campo], de, para));) { dono[campo] = nova; achou = true; if (para.includes(de)) break; }
  }
  return achou;
}

/** Aplica o que foi combinado para um texto. O que não for achado vira aviso: o texto mudou no WordPress e alguém precisa olhar. */
export function ajusta(endereco, blocos, avisa) {
  const a = AJUSTES[endereco];
  if (!a) return blocos;
  if (a.repetido) {
    const vistos = new Set();
    blocos = blocos.filter((b) => { const t = b.linha && letras(b.linha); if (!t || !vistos.has(t)) { vistos.add(t); return true; } return false; });
  }
  const falta = (que, texto) => avisa(`o acerto combinado para ${que} "${texto.slice(0, 60)}" não achou o trecho: o texto mudou no WordPress. Confira.`);
  const acha = (que, texto, faz) => {
    const i = blocos.findIndex((b) => comeca(b, texto));
    if (i < 0) falta(que, texto); else faz(blocos[i], i);
  };
  for (const [de, para] of a.trocas ?? []) if (!trocaTexto(blocos, de, para)) falta('a troca', de);
  for (const texto of a.titulos ?? []) acha('o título', texto, (b, i) => {
    // quando o título e o parágrafo dele estavam juntos, separados só por uma quebra de linha, cada um vai para o seu lugar
    const quebra = b.linha.findIndex((p) => p.quebra);
    if (quebra > 0) blocos.splice(i + 1, 0, { t: 'p', linha: arruma(b.linha.splice(quebra).slice(1)) });
    Object.assign(b, { t: 'titulo', nivel: b.nivel ?? 7, fixo: true });
  });
  for (const texto of a.paragrafos ?? []) acha('o parágrafo', texto, (b) => { b.t = 'p'; b.fixo = true; });
  for (const texto of a.negritos ?? []) acha('o negrito', texto, (b) => {
    let falta2 = texto.length;
    b.linha = arruma(b.linha.flatMap((p) => {
      const n = p.quebra ? 0 : Math.min(falta2, p.v.length);
      falta2 -= n;
      return n ? [{ ...p, v: p.v.slice(0, n), forte: true }, { ...p, v: p.v.slice(n) }] : [p];
    }));
  });
  for (const texto of a.semDestaque ?? []) {
    const dono = [...linhas(blocos)].find(([b, campo]) => letras(b[campo]).includes(texto));
    if (!dono) { falta('tirar o destaque', texto); continue; }
    const [b, campo] = dono, inicio = letras(b[campo]).indexOf(texto);
    let passou = 0;
    b[campo] = arruma(b[campo].flatMap((p) => {
      const n = p.quebra ? 1 : p.v.length, x = Math.max(inicio - passou, 0), z = Math.min(inicio + texto.length - passou, n);
      passou += n;
      return p.quebra || z <= 0 || x >= n ? [p] : [{ ...p, v: p.v.slice(0, x) }, { v: p.v.slice(x, z), ...(p.link && { link: p.link }) }, { ...p, v: p.v.slice(z) }];
    }));
  }
  for (const [primeiro, ultimo] of a.juntas ?? []) acha('juntar', primeiro, (b, i) => {
    const fim = blocos.findIndex((x, n) => n > i && comeca(x, ultimo));
    if (fim < 0) { falta('juntar', ultimo); return; }
    b.linha = arruma(blocos.splice(i + 1, fim - i).reduce((l, x) => [...l, { v: ' ' }, ...x.linha], b.linha));
  });
  for (const texto of a.legendas ?? []) acha('a legenda', texto, (b, i) => {
    let primeira = i;
    while (blocos[primeira - 1]?.t === 'foto') primeira--;
    if (primeira === i) { falta('a legenda', texto); return; }
    blocos[i - 1].legenda = b.linha;
    const fotos = blocos.slice(primeira, i);
    blocos.splice(primeira, fotos.length + 1, fotos.length > 1 ? { t: 'galeria', fotos } : fotos[0]);
  });
  for (const texto of a.fotoDepois ?? []) acha('a foto de', texto, (b, i) => {
    if (blocos[i - 1]?.t === 'foto') blocos.splice(i - 1, 2, b, blocos[i - 1]); else falta('a foto de', texto);
  });
  for (const link of a.links ?? []) {
    const dono = blocos.find((b) => b.linha?.some((p) => p.v?.includes(link)));
    if (!dono) { falta('o link', link); continue; }
    dono.linha = arruma(dono.linha.flatMap((p) => {
      const i = p.v?.indexOf(link) ?? -1;
      return i < 0 ? [p] : [{ ...p, v: p.v.slice(0, i) }, { v: link, link }, { ...p, v: p.v.slice(i + link.length) }];
    }));
  }
  return blocos;
}

/** O tamanho dos títulos, depois de o conversor ter posto os dele. */
export function acertaNiveis(endereco, blocos, avisa) {
  for (const [texto, nivel] of Object.entries(AJUSTES[endereco]?.niveis ?? {})) {
    const b = blocos.find((x) => x.t === 'titulo' && comeca(x, texto));
    if (b) b.nivel = nivel; else avisa(`o acerto combinado para o nível do título "${texto}" não achou o trecho: o texto mudou no WordPress. Confira.`);
  }
  return blocos;
}

/** As mesmas trocas de digitação no título, no resumo e na descrição. */
export const corrige = (endereco, texto) => (AJUSTES[endereco]?.trocas ?? []).reduce((t, [de, para]) => t.replaceAll(de, para), texto);
