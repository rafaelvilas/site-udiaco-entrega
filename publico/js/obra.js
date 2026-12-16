// "A obra por dentro": o passeio pela obra em fotos.
// Os dados (paradas, pontos e as 13 fichas) saem de conteudo/obra.json; a montagem os publica num arquivo e diz o endereço dele, o das
// fotos e o do WhatsApp nos atributos data- do #palco. A vista de cima é UMA foto: cada parada tem a "regiao" que precisa aparecer, e a
// câmera calcula o zoom que a faz caber na tela. Chegando lá, a vista funde na foto de perto da parada ("perto"), com os pontos dos
// produtos remarcados nela. No celular a foto de perto corre para os lados e os produtos também aparecem em botões.
// Endereço: /obra/#piso abre a parada; /obra/#piso/tela-nervurada abre a parada com a ficha do produto.
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const palco = $('#palco'); if (!palco) return;
const cena = $('#cena'), elPerto = $('#perto'), pertoCena = $('#pertoCena'), pertoFoto = $('#pertoFoto'), elFicha = $('#ficha'), elRegua = $('#regua');
const PROP = 16 / 9, { dados: DADOS, fotos: FOTOS, carimbo: CARIMBO, whatsapp: WA } = palco.dataset;
const fotoDaObra = (nome) => `${FOTOS}${nome}.webp?v=${CARIMBO}`;
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const economia = !!(navigator.connection && navigator.connection.saveData);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const txt = (s) => esc(s).replace(/(\d) (m|cm|mm|kg)\b/g, '$1 $2');          /* o número não se separa da unidade */
/* o palco, e quanto do pé dele é tomado pela régua, pelas setas e (no celular) pelos botões dos produtos */
const tela = () => { const vw = palco.clientWidth, cel = vw < 768; return { vw, vh: palco.clientHeight, cel, pe: cel ? 184 : 76 }; };
/* "Voltar aos produtos": a página inicial guarda em 'udiaco-volta' onde a pessoa estava ao clicar na chamada da obra. Se ela veio de
   dentro do site e o histórico não ganhou entradas aqui (o passeio só troca o endereço, sem empilhar), o voltar do navegador a
   devolve ao ponto exato. Senão, abre a página de onde ela veio. Nos dois casos deixa o aviso 'udiaco-rolar' ({y, t}), que a
   página inicial lê para rolar até a altura guardada em vez de abrir no topo (js/abertura.js e js/inicio.js). Sem nada guardado (chegou
   direto pelo endereço), o link segue normal, para a seção Produtos. */
const sair = $('#sair'), h0 = history.length;
if (sair) sair.addEventListener('click', (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  let v = null; try { v = JSON.parse(sessionStorage.getItem('udiaco-volta')); } catch { /* sem memória da sessão */ }
  let destino = null; try { destino = new URL(v.url, location.href); } catch { /* endereço guardado inválido */ }
  if (!destino || destino.origin !== location.origin) return;       /* só volta para dentro do próprio site */
  e.preventDefault();
  /* o voltar do navegador só serve se a página anterior desta aba é a que foi guardada (numa aba nova não há para onde voltar) */
  let doSite = false; try { const r = new URL(document.referrer); doSite = h0 > 1 && r.origin === location.origin && r.pathname + r.search === v.url; } catch { /* sem página anterior */ }
  try { sessionStorage.setItem('udiaco-rolar', JSON.stringify({ y: +v.y || 0, t: Date.now() })); } catch { /* idem */ }
  if (doSite && history.length === h0) return history.back();
  location.href = destino.href;
});
/* conta para a medição de visitas (js/medicao.js), se ela estiver na página */
const mede = (detail) => document.dispatchEvent(new CustomEvent('udi:medir', { detail }));
let D, paradas, porId, atual = 'geral', relogio = 0, quemAbriu = null, grande = false, fichaDepois = null, largAntes = 0;

/* a câmera: acha a ampliação em que a região da parada cabe na tela e leva o centro dela ao meio */
function camera(p) {
  const geral = p.id === 'geral';
  palco.style.minHeight = '';                                     /* só a vista de cima do celular pede altura a mais (ver abaixo) */
  const { vw, vh, cel, pe } = tela(), r = p.regiao || [0, 0, 100, 100];
  const W = Math.max(vw, vh * PROP), H = W / PROP;               /* tamanho em que a foto cobre o palco inteiro */
  cena.style.width = W + 'px'; cena.style.height = H + 'px';
  const util = vh - pe;
  const prende = (v, tam, t) => tam <= t ? (t - tam) / 2 : Math.min(0, Math.max(t - tam, v));
  let k, tx, ty;
  if (geral) {
    const cabe = vw / W;                                          /* a foto inteira na largura */
    k = cabe >= .8 ? 1 : cabe;                                    /* tela larga: cobre o palco; tela em pé: a foto inteira, como um mapa */
    tx = (vw - W * k) / 2;
    if (k === 1) ty = prende(util / 2 - H / 2, H, vh);
    else {                                                        /* o mapa fica abaixo do título e o índice das paradas abaixo do mapa */
      const indice = $('#indice');
      ty = $('#cab').getBoundingClientRect().bottom - palco.getBoundingClientRect().top + 14;
      indice.style.top = (ty + H * k + 12) + 'px';
      palco.style.minHeight = (ty + H * k + 12 + indice.offsetHeight + elRegua.offsetHeight + 14) + 'px';   /* tela curta: o palco cresce, nada fica sob a régua */
    }
  } else {
    const rw = (r[2] - r[0]) / 100 * W, rh = (r[3] - r[1]) / 100 * H;
    k = Math.max(1, Math.min(vw / rw, util / rh, 3));             /* nas paradas a foto sempre cobre o palco; nunca passa de 3× */
    tx = prende(vw / 2 - (r[0] + r[2]) / 200 * W * k, W * k, vw);
    ty = prende(util / 2 - (r[1] + r[3]) / 200 * H * k, H * k, vh);
  }
  cena.style.transform = `translate(${tx}px, ${ty}px) scale(${k})`; cena.style.setProperty('--inv', 1 / k);
  /* só em tela grande: troca a foto de cima pela de 4K, uma vez (no celular a de cima é o mapa e a passagem de um segundo) */
  if (!grande && !cel && !economia && W * Math.min(devicePixelRatio || 1, 2) > 2200) {
    grande = true; const g = new Image(), foto = $('#foto');
    g.onload = () => { foto.removeAttribute('srcset'); foto.removeAttribute('sizes'); foto.src = g.src; }; g.src = fotoDaObra('obra-geral-3840');
  }
}

/* os pontos: na vista de cima (pos = null) ou na foto de perto (pos = as posições nela) */
function pinos(p, el, pos) {
  el.innerHTML = '';
  p.pontos.forEach((pt, i) => {
    const xy = pos ? pos[pt.produto] : [pt.x, pt.y]; if (!xy) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ob-ponto' + (xy[0] > 68 ? ' esq' : '');
    b.style.left = xy[0] + '%'; b.style.top = xy[1] + '%';
    if (pt.parada) {
      const d = porId[pt.parada]; b.innerHTML = `${d.n}<span class="nome">${esc(d.nome)}</span>`;
      b.setAttribute('aria-label', `Parada ${d.n}: ${d.nome}. ${d.titulo}`); b.onclick = () => ir(pt.parada);
    } else {
      const pr = D.produtos[pt.produto]; b.innerHTML = `${i + 1}<span class="nome">${esc(pr.nome)}</span>`;
      b.setAttribute('aria-label', `${pr.nome}: ${pt.frase}`); b.dataset.prod = pt.produto; b.onclick = () => ficha(pt.produto, b);
    }
    el.appendChild(b);
  });
}

/* depois do zoom, a vista de cima funde na foto de perto da parada; a ficha pedida pelo endereço ou pela lista abre só então */
function perto(p, jaPronto) {
  clearTimeout(relogio); elPerto.classList.remove('visivel'); palco.classList.remove('de-perto');
  const abreFicha = () => { if (fichaDepois && atual === p.id) { const f = fichaDepois; fichaDepois = null; ficha(f); } };
  if (!p.perto) return abreFicha();
  const { vw, vh, cel, pe } = tela();
  const Hc = cel ? vh - pe : vh;                                  /* no celular a foto acaba acima dos botões; no PC cobre o palco */
  const W = Math.max(vw, Hc * PROP), H = W / PROP;
  const largura = cel ? '-1920' : W * Math.min(devicePixelRatio || 1, 2) > 1500 ? '-2560' : '-1280';
  const src = fotoDaObra(p.perto.foto + largura);
  const mostra = () => {
    if (atual !== p.id) return;
    pertoCena.style.width = W + 'px'; pertoCena.style.height = H + 'px';
    pertoCena.style.marginTop = (cel ? 0 : Math.max(vh - H, Math.min(0, (vh - pe - H) / 2))) + 'px';   /* centra na parte que a régua não cobre */
    pertoFoto.src = src; pertoFoto.alt = p.titulo + ', de perto';
    pinos(p, $('#pertoPontos'), p.perto.pontos); elPerto.scrollLeft = p.perto.foco / 100 * W - vw / 2;
    elPerto.classList.toggle('semfade', !!jaPronto || calmo); elPerto.classList.add('visivel'); palco.classList.add('de-perto');
    const prox = paradas[paradas.indexOf(p) + 1];                 /* adianta a foto da parada seguinte */
    if (prox && prox.perto && !economia) new Image().src = fotoDaObra(prox.perto.foto + largura);
    abreFicha();
  };
  const pre = new Image(); pre.onload = () => { relogio = setTimeout(mostra, jaPronto || calmo ? 0 : 1150); }; pre.onerror = abreFicha; pre.src = src;
}

function ficha(id, quem) {
  const pr = D.produtos[id]; if (!pr) return;
  const proj = pr.grupo === 'projeto';
  mede({ evento: 'obra_ficha', produto: id, detalhe: atual });
  const zap = WA + encodeURIComponent(proj ? `Olá, quero mandar o projeto para orçamento de ${pr.nome.toLowerCase()}` : `Olá, quero pedir ${pr.nome.toLowerCase()} do estoque`);
  document.querySelectorAll('.ob-ponto.aberto').forEach((x) => x.classList.remove('aberto'));
  const pino = $(`#pertoPontos .ob-ponto[data-prod="${id}"]`) || $(`#pontos .ob-ponto[data-prod="${id}"]`);
  let lado = '';
  if (pino) {
    pino.classList.add('aberto');
    if (elPerto.classList.contains('visivel') && elPerto.scrollWidth > elPerto.clientWidth)   /* celular: leva a foto até o produto */
      elPerto.scrollTo({ left: pino.offsetLeft - elPerto.clientWidth / 2, behavior: calmo ? 'auto' : 'smooth' });
    else if (parseFloat(pino.style.left) > 60) lado = ' esq';     /* PC: a ficha vai para o lado oposto ao do produto, para não cobri-lo */
  }
  quemAbriu = quem || pino;
  elFicha.className = 'ob-ficha' + lado;
  elFicha.innerHTML = `<button class="fechar" type="button" aria-label="Fechar a ficha">×</button>
    <p class="grupo">${id === 'corte-e-dobra' ? 'Produzido de acordo com o seu projeto' : proj ? 'Estruturas armadas' : 'Produtos standard'}</p>
    <h2 id="fichaNome">${esc(pr.nome)}</h2>
    <img src="${esc(pr.foto)}" width="800" height="600" alt="${esc(pr.nome)}, foto real na fábrica da Udiaço" decoding="async">
    <p class="real">Foto real, na fábrica da Udiaço.</p>
    <dl><div><dt>O que é</dt><dd>${txt(pr.oque)}</dd></div><div><dt>Onde vai</dt><dd>${txt(pr.onde)}</dd></div><div><dt>Para que serve</dt><dd>${txt(pr.serve)}</dd></div></dl>
    <div class="botoes"><a class="btn" href="${zap}" target="_blank" rel="noopener" data-onde="obra-ficha-${esc(id)}">${proj ? 'Mandar o projeto' : 'Pedir do estoque'}</a>${pr.pagina ? `<a class="btn btn-linha" href="${esc(pr.pagina)}">Ver o produto</a>` : ''}</div>`;
  elFicha.hidden = false; elFicha.scrollTop = 0; $('.fechar', elFicha).onclick = () => fechar(true); $('.fechar', elFicha).focus({ preventScroll: true });
  history.replaceState(null, '', '#' + atual + '/' + id);
}
function fechar(devolveFoco) {
  if (elFicha.hidden) return;
  elFicha.hidden = true; elFicha.innerHTML = '';
  document.querySelectorAll('.ob-ponto.aberto').forEach((x) => x.classList.remove('aberto'));
  if (devolveFoco && quemAbriu && quemAbriu.isConnected) quemAbriu.focus({ preventScroll: true });
  quemAbriu = null; endereco();
}
/* o endereço acompanha a parada; uma âncora que não é do passeio (#contato) fica como está */
const hashDoPasseio = () => { try { return !!porId[decodeURIComponent(location.hash.slice(1)).split('/')[0]]; } catch { return false; } };
function endereco() {
  if (atual !== 'geral') history.replaceState(null, '', '#' + atual);
  else if (hashDoPasseio()) history.replaceState(null, '', location.pathname + location.search);
}

function botoesDoCelular(p) {
  const prods = p.pontos.filter((pt) => pt.produto);
  $('#chips').innerHTML = prods.map((pt, i) => `<button type="button" data-prod="${esc(pt.produto)}"><b>${i + 1}</b>${esc(D.produtos[pt.produto].nome)}</button>`).join('');
  $('#indice').innerHTML = p.id === 'geral' ? paradas.filter((x) => x.n).map((x) => `<li><button type="button" data-p="${x.id}"><b>${x.n}</b><div>${esc(x.nome)}<br><span>${esc(x.titulo)}</span></div></button></li>`).join('') : '';
}

function ir(id, jaPronto, produto) {
  const p = porId[id]; if (!p) return;
  const focoNoPalco = palco.contains(document.activeElement);
  elFicha.hidden = true; elFicha.innerHTML = ''; quemAbriu = null;
  fichaDepois = produto && D.produtos[produto] ? produto : null;
  atual = id; palco.classList.toggle('geral', id === 'geral');
  if (!jaPronto && id !== 'geral') mede({ evento: 'obra_parada', detalhe: id });      /* a parada em que a página já abre não conta: ninguém foi até ela */
  $('#rot').textContent = p.n === 0 ? 'Vista de cima' : `Parada ${p.n} de ${paradas.length - 1}`;
  $('#titulo').textContent = p.titulo; $('#legenda').textContent = p.legenda;
  $('#voltar').hidden = id === 'geral';
  const i = paradas.indexOf(p), ant = paradas[i - 1], prox = paradas[i + 1];
  $('#ant').hidden = !ant; $('#prox').hidden = !prox;
  // a seta desenhada e escondida do leitor de tela
  const comSeta = (el, texto, esq) => { const s = document.createElement('span'); s.className = esq ? 'seta esq' : 'seta'; s.setAttribute('aria-hidden', 'true');
    el.textContent = texto; if (esq) el.prepend(s, ' '); else el.append(' ', s); };
  if (ant) comSeta($('#ant'), ant.n === 0 ? 'A obra inteira' : ant.nome, true); if (prox) comSeta($('#prox'), prox.nome, false);
  let daVez = null;
  elRegua.querySelectorAll('button').forEach((b) => { if (b.dataset.p === id) { b.setAttribute('aria-current', 'step'); daVez = b; } else b.removeAttribute('aria-current'); });
  botoesDoCelular(p); camera(p); pinos(p, $('#pontos'), null); perto(p, jaPronto);
  /* o botão que tinha o foco pode ter sumido (um ponto, uma seta): o foco vai para a parada na régua, e as setas do teclado seguem valendo */
  if (focoNoPalco && !palco.contains(document.activeElement) || (document.activeElement && document.activeElement.hidden)) { if (daVez) daVez.focus({ preventScroll: true }); }
  endereco();
}

/* do endereço: #parada ou #parada/produto (só quando a parada existe; #contato e os outros continuam valendo como âncora) */
function doEndereco(jaPronto) {
  let par, prod; try { [par, prod] = decodeURIComponent(location.hash.slice(1)).split('/'); } catch { return false; }
  if (!porId[par]) return false;
  ir(par, jaPronto, prod); return true;
}

fetch(DADOS).then((r) => r.json()).then((d) => {
  D = d; paradas = D.paradas; porId = Object.fromEntries(paradas.map((p) => [p.id, p]));
  elRegua.innerHTML = paradas.map((p) => `<button type="button" data-p="${p.id}"><small>${p.n === 0 ? 'De cima' : p.n}</small>${esc(p.nome)}</button>`).join('');
  elRegua.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) ir(b.dataset.p); });
  $('#indice').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) ir(b.dataset.p); });
  $('#chips').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) ficha(b.dataset.prod, b); });
  $('#ant').onclick = () => ir(paradas[paradas.indexOf(porId[atual]) - 1].id);
  $('#prox').onclick = () => ir(paradas[paradas.indexOf(porId[atual]) + 1].id);
  $('#voltar').onclick = () => ir('geral');
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return fechar(true);
    if (!palco.contains(document.activeElement) || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
    const i = paradas.indexOf(porId[atual]);
    if (e.key === 'ArrowRight' && paradas[i + 1]) ir(paradas[i + 1].id);
    if (e.key === 'ArrowLeft' && paradas[i - 1]) ir(paradas[i - 1].id);
  });
  /* a lista em texto, abaixo do passeio: cada produto leva à parada dele, com a ficha aberta */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-ir]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); palco.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth', block: 'start' });
    ir(a.dataset.ir, false, a.dataset.prod);
  });
  /* mudou a LARGURA (girou o aparelho, redimensionou a janela): refaz a conta. A barra do navegador do celular subindo e descendo
     muda só a altura, e aí não se mexe em nada (a foto não pula e a ficha aberta fica aberta). */
  let espera = 0; largAntes = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === largAntes && innerWidth < 768) return; largAntes = innerWidth;
    clearTimeout(espera); espera = setTimeout(() => { camera(porId[atual]); perto(porId[atual], true); }, 120);
  });
  addEventListener('hashchange', () => doEndereco(false));
  if (!doEndereco(true)) ir('geral', true);
  palco.classList.add('pronto');
}).catch(() => { palco.classList.add('sem-dados'); });
})();
