// Medição do site: a origem da visita, a referência na mensagem do WhatsApp, o aviso de cookies e os eventos.
//
// Três regras que não mudam:
// 1) nenhum programa de fora carrega antes do aceite, nem fora do endereço oficial (conteudo/medicao.json → enderecosOficiais);
// 2) cada clique vira um evento só, com o nome que o Gerenciador de Tags espera. Evento novo entra na lista EVENTOS daqui
//    e no gatilho de lá, com o mesmo nome;
// 3) na página com formulário de dados pessoais marcado com data-medicao="depois", os programas de fora só entram depois de o
//    formulário ser enviado e esvaziado: o pixel da Meta e o Google leem campos de formulário sozinhos.
//
// A configuração chega no atributo data-config deste <script>. A página diz quem é no <body>: data-pagina (inicial, produto, obra,
// como-funciona, vagas, blog, blog-texto, privacidade, 404), data-produto e data-nome (o nome que aparece na mensagem). São os campos
// pagina, peca e nome do cabeçalho de cada página.
// Outros programas do site avisam assim:  document.dispatchEvent(new CustomEvent('udi:medir', { detail: { evento: 'obra_ficha', produto: 'pregos' } }))
// Para ver o aviso e os eventos no computador, sem mandar nada: abrir a página com ?medicao=ver e olhar o console.
(() => {
'use strict';
const eu = document.currentScript;
let C; try { C = JSON.parse(eu.dataset.config); } catch { return; }
const corpo = document.body.dataset;
const endereco = new URLSearchParams(location.search);
const le = (onde, chave) => { try { return JSON.parse(window[onde].getItem(chave)); } catch { return null; } };
const guarda = (onde, chave, v) => { try { if (v === null) window[onde].removeItem(chave); else window[onde].setItem(chave, JSON.stringify(v)); } catch { /* navegador sem memória */ } };

const oficial = C.enderecosOficiais.includes(location.hostname);
if (!oficial && endereco.get('medicao') === 'ver') guarda('sessionStorage', 'udi-ensaio', 1);
const ensaio = !oficial && !!le('sessionStorage', 'udi-ensaio');
const mede = !!(C.ligada && C.gerenciadorDeTags) && (oficial || ensaio);

/* ---------- 1. A ESCOLHA da pessoa, guardada no aparelho dela ---------- */
const escolhaGuardada = () => { const e = le('localStorage', 'udi-cookies'); return e && e.versao === C.aviso.versao && Date.now() < e.ate ? e : null; };
let escolha = escolhaGuardada();
const aceitou = () => !!escolha && (escolha.estatistica || escolha.anuncios);
const recusou = () => !!escolha && !escolha.estatistica && !escolha.anuncios;

/* ---------- 2. A ORIGEM da visita: vale enquanto a aba estiver aberta. Guarda só o nome do canal e o da campanha; os códigos
   individuais dos anúncios (gclid, fbclid) não são guardados nem vão para a mensagem. O texto do endereço é limpo e curto porque
   qualquer um pode montar um link com utm_campaign=qualquer-coisa. ---------- */
const limpa = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
let anterior = null; try { anterior = new URL(document.referrer); } catch { /* sem página anterior */ }
const de = anterior ? anterior.hostname.replace(/^www\./, '') : '', deCasa = de === location.hostname;
const origemPor = (marcas) => {
  const tem = (...n) => n.some((x) => marcas.has(x));
  const fonte = limpa(marcas.get('utm_source')), meio = limpa(marcas.get('utm_medium')), campanha = limpa(marcas.get('utm_campaign'));
  if (fonte) return { origem: limpa(meio && meio !== fonte ? fonte + '-' + meio : fonte), campanha };
  if (tem('gclid', 'gbraid', 'wbraid')) return { origem: 'google-ads', campanha };
  if (tem('msclkid')) return { origem: 'microsoft-ads', campanha };
  if (tem('li_fat_id')) return { origem: 'linkedin-ads', campanha };
  if (de && !deCasa) {
    /* o Google da busca é google.com, google.com.br, google.pt... e o aplicativo dele no Android; mail.google.com e outros vão com o próprio nome */
    const conhecidos = [[/^google(\.com?)?\.[a-z]{2,3}$|^com\.google\.android\.googlequicksearchbox$/, 'google-busca'], [/(^|\.)bing\.com$/, 'bing-busca'], [/instagram\.com$/, 'instagram'], [/facebook\.com$/, 'facebook'], [/(linkedin\.com|lnkd\.in)$/, 'linkedin'], [/whatsapp\.com$/, 'whatsapp']];
    const achou = conhecidos.find(([r]) => r.test(de));
    return { origem: achou ? achou[1] : limpa(de), campanha: '' };
  }
  return tem('fbclid') ? { origem: 'facebook-ou-instagram', campanha } : null;
};
/* "direto" é só quem chegou sem página anterior, e fica anotado como as outras origens. Vir de uma página do próprio site sem nada anotado é
   link aberto em outra aba, que nasce sem a memória da primeira: a campanha ainda pode estar no endereço daquela página. Se não estiver, a
   origem é desconhecida e vai vazia, nesta página e nas seguintes */
const nova = recusou() ? null : origemPor(endereco) || (le('sessionStorage', 'udi-origem') ? null : deCasa ? origemPor(anterior.searchParams) : { origem: 'direto' });
if (nova) guarda('sessionStorage', 'udi-origem', nova);
const origem = () => (recusou() ? {} : nova || le('sessionStorage', 'udi-origem') || {});

/* ---------- 3. DE ONDE é o clique: o produto e a parte da página ---------- */
const parteDe = (el) => {
  const marcado = el.closest('[data-onde]');
  if (marcado) return marcado.dataset.onde;
  if (el.closest('.baixo')) return 'barra-do-celular';
  if (el.closest('.unidades')) return 'unidades';
  if (el.closest('footer')) return 'rodape';
  if (el.closest('header.menu')) return 'menu';
  const secao = el.closest('section[id]');
  return secao ? secao.id : '';
};
const produtoDe = (el) => el.dataset.peca || (/^obra-ficha-(.+)/.exec(el.dataset.onde || '') || [])[1] || corpo.produto || '';

/* ---------- 4. O WHATSAPP: a frase aprovada fica inteira; a referência vai numa linha à parte, no fim, e só quando se sabe de onde
   a pessoa veio. Link sem frase ganha a frase curta. ---------- */
const ehWhats = (a) => /^(wa\.me|api\.whatsapp\.com)$/.test(a.hostname);
const fraseDe = (a) => {
  if (a.dataset.frase === undefined) a.dataset.frase = new URL(a.href).searchParams.get('text') || '';
  if (a.dataset.frase) return a.dataset.frase;
  return corpo.nome ? C.whatsapp.semTextoComPagina.replace('{pagina}', corpo.nome) : C.whatsapp.semTexto;
};
const preparaWhats = (a) => {
  const frase = fraseDe(a), o = origem();
  const ref = C.whatsapp.referenciaNaMensagem && o.origem && o.origem !== 'direto'
    ? `\n\n${C.whatsapp.rotulo}: ${[produtoDe(a) || corpo.pagina, o.origem, o.campanha].filter(Boolean).join(' / ')}` : '';
  a.href = a.origin + a.pathname + '?text=' + encodeURIComponent(frase + ref);
};
const intencaoDe = (a) => a.dataset.intencao || (/dúvida/i.test(a.dataset.frase) ? 'duvida' : /projeto|pedir|orçamento/i.test(a.dataset.frase) ? 'orcamento' : 'contato');

/* ---------- 5. OS EVENTOS. Todas as chaves vão sempre, vazias quando não valem: o Gerenciador de Tags lembra o valor do evento
   anterior, e sem isso o produto de um clique apareceria no clique seguinte. ---------- */
const EVENTOS = ['wpp_click', 'click_telefone', 'cta_click', 'generate_lead', 'candidatura_vaga', 'candidatura_enviada', 'obra_parada', 'obra_ficha', 'video_tocar', 'texto_lido', 'pagina_404'];
const fila = []; let carregado = false;
const medir = (evento, d = {}) => {
  if (!mede || !EVENTOS.includes(evento)) return;
  const o = origem(), v = (x) => (x ? String(x).slice(0, 100) : undefined);
  const e = { event: evento, pagina_tipo: v(corpo.pagina), produto: v(d.produto || corpo.produto), parte: v(d.parte), intencao: v(d.intencao), unidade: v(d.unidade), detalhe: v(d.detalhe), origem_visita: v(o.origem), campanha_visita: v(o.campanha) };
  if (ensaio) console.info('[medição]', JSON.stringify(e));
  if (!oficial || !aceitou()) return;      /* sem aceite, o evento não é guardado em lugar nenhum */
  if (carregado) window.dataLayer.push(e); else fila.push(e);
};

const aoClicar = (ev) => {
  const el = ev.target.closest && ev.target.closest('a[href],button');
  if (!el) return;
  const parte = parteDe(el), produto = produtoDe(el);
  if (el.tagName === 'A') {
    if (ehWhats(el)) { preparaWhats(el); return medir('wpp_click', { parte, produto, intencao: intencaoDe(el) }); }
    if (el.protocol === 'tel:') return medir('click_telefone', { parte, produto, unidade: el.dataset.unidade });
    if (el.dataset.vaga) return medir('candidatura_vaga', { parte, detalhe: el.dataset.vaga, unidade: el.dataset.unidade });
    if (el.dataset.onde || el.hash === '#contato') return medir('cta_click', { parte, produto });
  } else if (el.matches('.laco-toca')) medir('video_tocar', { parte, produto, detalhe: 'peca-em-3d' });
  else if (el.matches('.vid-botao') && el.dataset.estado === 'parado') medir('video_tocar', { parte, produto, detalhe: 'video' });
};
document.addEventListener('click', aoClicar, true);
document.addEventListener('auxclick', (ev) => { if (ev.button === 1) aoClicar(ev); }, true);
document.addEventListener('udi:medir', (ev) => {
  const d = ev.detail || {};
  medir(d.evento, d);
  if (d.evento === 'candidatura_enviada') { segura = false; carrega(); }
});

/* texto do blog lido de verdade: chegou a 3/4 do texto e ficou 30 segundos com a página à vista */
const texto = corpo.pagina === 'blog-texto' && document.querySelector('[data-texto],article');
if (texto) {
  let seg = 0, fundo = 0;
  const relogio = setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    const r = texto.getBoundingClientRect();
    seg++; fundo = Math.max(fundo, (innerHeight - r.top) / r.height * 100);
    if (seg < C.textoLido.segundos || fundo < C.textoLido.porcentagem) return;
    clearInterval(relogio); medir('texto_lido', { detalhe: location.pathname });
  }, 1000);
}

/* ---------- 6. O GERENCIADOR DE TAGS ---------- */
let segura = !!document.querySelector('form[data-medicao="depois"]');
function carrega() {
  if (carregado || segura || !mede || !oficial || !aceitou()) return;
  carregado = true;
  const camada = window.dataLayer = window.dataLayer || [];
  function gtag() { camada.push(arguments); }
  const sim = (x) => (x ? 'granted' : 'denied');
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
  gtag('consent', 'update', { ad_storage: sim(escolha.anuncios), ad_user_data: sim(escolha.anuncios), ad_personalization: sim(escolha.anuncios), analytics_storage: sim(escolha.estatistica) });
  /* quem aceitou só a estatística: Meta, LinkedIn, Microsoft e as conversões do Google Ads nem rodam. O modo de consentimento do
     Google não segura as etiquetas das outras empresas; esta lista segura. */
  const fora = [];
  if (!escolha.anuncios) fora.push('customScripts', 'html', 'nonGoogleScripts', 'nonGooglePixels', 'customPixels', 'sandboxedScripts', 'bzi', 'awct', 'sp', 'gclidw');
  if (!escolha.estatistica) fora.push('gaawe');
  if (fora.length) camada.push({ 'gtm.blocklist': fora });
  camada.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  fila.splice(0).forEach((e) => camada.push(e));
  const s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(C.gerenciadorDeTags);
  document.head.appendChild(s);
}
/* quem já tinha aceitado: só depois de a página estar pronta, para a medição não disputar a internet do celular com as fotos */
const semPressa = () => ('requestIdleCallback' in window ? requestIdleCallback(carrega, { timeout: 4000 }) : setTimeout(carrega, 1500));
if (mede && aceitou()) { if (document.readyState === 'complete') semPressa(); else addEventListener('load', semPressa, { once: true }); }
if (corpo.pagina === '404') medir('pagina_404', { detalhe: location.pathname });

/* apaga os cookies que as ferramentas deixaram (os do próprio domínio; os de outros sites, só a pessoa apaga no navegador) */
const apagaCookies = () => {
  const casa = location.hostname;
  document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^(_ga|_gid|_gat|_gcl|_fbp|_fbc|_uet|_li|li_|ln_or)/.test(n))
    .forEach((n) => ['', `;domain=${casa}`, `;domain=.${casa}`].forEach((d) => { document.cookie = `${n}=;max-age=0;path=/${d}`; }));
};
/* põe a escolha em prática nesta página; `antes` é a que valia até agora */
const aplica = (antes) => {
  const { estatistica, anuncios } = escolha;
  fecha();
  if (recusou()) guarda('sessionStorage', 'udi-origem', null);
  const tirou = (!estatistica && (!antes || antes.estatistica)) || (!anuncios && (!antes || antes.anuncios));
  if (tirou) apagaCookies();
  /* o que já está na página não sai: só recarregando */
  if (carregado && (antes.estatistica !== estatistica || antes.anuncios !== anuncios)) return location.reload();
  carrega();
};
const decide = (estatistica, anuncios) => {
  const antes = escolha, ate = new Date(); ate.setMonth(ate.getMonth() + C.aviso.validadeEmMeses);
  escolha = { versao: C.aviso.versao, ate: ate.getTime(), estatistica, anuncios };
  guarda('localStorage', 'udi-cookies', escolha);
  aplica(antes);
};
/* a pessoa pode responder em outra aba, ou em outra página e voltar pelo botão do navegador, que devolve esta como estava */
const rele = () => {
  const antes = escolha, agora = escolhaGuardada();
  if (!agora || (antes && antes.ate === agora.ate && antes.estatistica === agora.estatistica && antes.anuncios === agora.anuncios)) return;
  escolha = agora; aplica(antes);
};
if (mede) {
  addEventListener('storage', (ev) => { if (ev.key === 'udi-cookies') rele(); });
  addEventListener('pageshow', (ev) => { if (ev.persisted) rele(); });
}

/* ---------- 7. O AVISO: um cartão no canto, sem cobrir a página e sem pegar o foco. Aceitar e Recusar com o mesmo botão. Entra no começo
   da página, para quem usa o teclado chegar nele logo, e não depois do rodapé. ---------- */
let cartao = null, quemAbriu = null;
const el = (nome, classe, textoDele) => { const x = document.createElement(nome); if (classe) x.className = classe; if (textoDele) x.textContent = textoDele; return x; };
const botao = (classe, t, acao) => { const b = el('button', classe, t); b.type = 'button'; b.addEventListener('click', acao); return b; };
function fecha() {
  if (cartao) { cartao.remove(); cartao = null; }
  if (quemAbriu) { quemAbriu.focus({ preventScroll: true }); quemAbriu = null; }      /* quem usa o teclado continua de onde estava */
}
/** `pelo`: o botão do rodapé, quando foi por ele que a pessoa abriu o aviso de novo. Aí as opções já vêm à mostra. */
function abre(pelo) {
  fecha();
  const A = C.aviso;
  cartao = el('section', 'cookies'); cartao.setAttribute('aria-label', 'Aviso de cookies');
  const titulo = el('h2', 'cookies-tit', A.titulo); titulo.tabIndex = -1;
  const opcoes = el('div', 'cookies-opcoes'); opcoes.hidden = true;
  const caixa = (id) => {
    const l = el('label', 'cookies-op'), c = el('input'), t = el('span');
    c.type = 'checkbox'; c.checked = !!(escolha && escolha[id]);      /* desmarcada, até a pessoa marcar */
    t.append(el('b', '', A[id].nome), document.createTextNode(' ' + A[id].texto)); l.append(c, t); opcoes.append(l); return c;
  };
  const est = caixa('estatistica'), anu = caixa('anuncios');
  opcoes.append(botao('cookies-btn', A.salvar, () => decide(est.checked, anu.checked)));
  const botoes = el('div', 'cookies-botoes');
  botoes.append(botao('cookies-btn', A.aceitar, () => decide(true, true)), botao('cookies-btn', A.recusar, () => decide(false, false)));
  const pe = el('p', 'cookies-pe'), politica = el('a', '', A.politica); politica.href = '/politica-de-privacidade/';
  const escolher = botao('cookies-link', A.escolher, () => { opcoes.hidden = !opcoes.hidden; escolher.setAttribute('aria-expanded', String(!opcoes.hidden)); });
  escolher.setAttribute('aria-expanded', 'false');
  pe.append(escolher, politica);
  cartao.append(titulo, el('p', 'cookies-txt', A.texto), botoes, pe, opcoes);
  document.body.prepend(cartao);
  if (pelo) { quemAbriu = pelo; escolher.click(); titulo.focus({ preventScroll: true }); }
}
if (mede) {
  document.querySelectorAll('[data-cookies]').forEach((b) => { b.hidden = false; b.addEventListener('click', () => abre(b)); });
  if (!escolha) {
    /* na inicial, a abertura aparece limpa, e no celular o aviso cobriria os botões do alto dos produtos e das vagas: ele vem quando a
       pessoa começa a rolar, ou em 8 segundos */
    const espera = corpo.pagina === 'inicial' || (/^(produto|vagas)$/.test(corpo.pagina) && matchMedia('(max-width:999px)').matches);
    if (espera && scrollY < innerHeight * .3) {
      let feito = false;
      const vez = () => { if (feito || scrollY < innerHeight * .3) return; mostra(); };
      const mostra = () => { if (feito) return; feito = true; removeEventListener('scroll', vez); if (!escolha) abre(); };
      addEventListener('scroll', vez, { passive: true }); setTimeout(mostra, 8000);
    } else abre();
  }
}
})();
