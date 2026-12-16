// O comportamento comum a todas as páginas. Carregado antes do script próprio da página.
// 1) menu do celular abre e fecha; 2) botão Voltar com a regra do padrão; 3) menos movimento: vídeos que tocam sozinhos param;
// 4) chegada por link com âncora: pula direto para o trecho, sem a rolagem suave desde o topo;
// 5) link para um trecho longe da mesma página: pula de uma vez e leva o foco.
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* 1. MENU (igual em todas as páginas). Fecha ao tocar em qualquer link dele (o logo e o "Mandar o projeto" também), ao tocar
   fora, ao sair dele pelo Tab, com Esc e quando a tela passa de 1000 px (ali os itens ficam na barra). Ao abrir, o foco vai ao
   primeiro item: antes o próximo Tab pulava a lista. */
const menu = $('#menu'), abre = $('#menuAbre');
if (menu && abre) {
  const aberto = () => menu.classList.contains('aberto');
  const fecha = () => { if (!aberto()) return; menu.classList.remove('aberto'); abre.setAttribute('aria-expanded', 'false'); abre.textContent = 'Menu'; };
  abre.addEventListener('click', e => {
    const ab = menu.classList.toggle('aberto');
    abre.setAttribute('aria-expanded', String(ab));
    abre.textContent = ab ? 'Fechar' : 'Menu';
    const primeiro = ab && $('.menu-itens a', menu);
    // aberto pelo toque ou pelo mouse (detail > 0), o foco vai sem o contorno; pelo teclado, com ele
    if (primeiro) primeiro.focus(e.detail ? { focusVisible: false } : undefined);
  });
  menu.addEventListener('click', e => { if (e.target.closest('a')) fecha(); });
  // "pointerdown" e não "click": no iPhone, tocar numa área que não é link nem botão não gera clique no documento
  // o toque que fecha o menu não aciona o que está embaixo do dedo; se virar rolagem e não clique, a trava sai sozinha
  const engole = ev => { ev.preventDefault(); ev.stopPropagation(); };
  document.addEventListener('pointerdown', e => {
    if (!aberto() || menu.contains(e.target)) return;
    fecha();
    document.addEventListener('click', engole, { capture: true, once: true });
    setTimeout(() => document.removeEventListener('click', engole, true), 700);
  });
  menu.addEventListener('focusout', e => { if (aberto() && e.relatedTarget && !menu.contains(e.relatedTarget)) fecha(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && aberto()) { fecha(); abre.focus(); } });
  const largo = matchMedia('(min-width:1000px)'), passou = e => { if (e.matches) fecha(); };
  if (largo.addEventListener) largo.addEventListener('change', passou); else if (largo.addListener) largo.addListener(passou);
}

/* 2. VOLTAR. O link já leva ao capítulo certo da página inicial (o href), e é isso que acontece sem JavaScript ou quando a
   pessoa chegou direto, pelo Google ou por um link no WhatsApp. Se ela veio de outra página do próprio site, o voltar do
   navegador é melhor: devolve ao mesmo ponto da rolagem de onde ela saiu. Mas só quando a página de onde veio é a mesma do link
   e ela não andou pelo histórico desta página (um # no meio, por exemplo): senão, "Produtos" podia levar ao produto visto antes,
   ou não sair do lugar. O endereço com ou sem a barra do fim conta como o mesmo. */
const h0 = history.length;
let andou = false;   // o Chrome para de contar o histórico em 50: o # e o voltar dentro da página também marcam
addEventListener('hashchange', () => { andou = true; });
addEventListener('popstate', () => { andou = true; });
const caminho = u => u.pathname.replace(/\.html$/, '').replace(/\/index$/, '').replace(/\/$/, '');
const voltaAoLink = a => {
  try {
    const r = new URL(document.referrer), d = new URL(a.href, location.href);
    return r.origin === location.origin && r.href !== location.href && history.length > 1 && history.length === h0 && !andou && caminho(r) === caminho(d);
  } catch { return false; }
};
$$('[data-voltar]').forEach(a => a.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !voltaAoLink(a)) return;
  e.preventDefault();
  history.back();
}));

/* 3. MENOS MOVIMENTO: quem pediu no aparelho vê a imagem parada (o poster) no lugar dos vídeos que tocam sozinhos. */
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  $$('video[autoplay]').forEach(v => { v.removeAttribute('autoplay'); v.pause(); });
}

/* 4. CHEGADA POR ÂNCORA (/como-funciona/#etiqueta, /produtos/colunas/#como, /#ganhos): com a rolagem suave do site, o Chrome
   animava do topo até o trecho e, numa aba de fundo ou sem janela, nem chegava. Aqui pula de uma vez, assim que a página está montada,
   e de novo quando tudo carregou, se a pessoa ainda não rolou. */
let alvo = null;
try { if (location.hash.length > 1) alvo = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { alvo = null; }
if (alvo) {
  const pula = () => {
    const h = document.documentElement;
    h.style.scrollBehavior = 'auto'; alvo.scrollIntoView(); h.style.scrollBehavior = '';
    return window.scrollY;
  };
  let onde = pula();
  addEventListener('load', () => { if (Math.abs(window.scrollY - onde) < 2) onde = pula(); }, { once: true });
}

/* 5. LINK PARA UM TRECHO DA MESMA PÁGINA. Perto (até 2 telas), fica a rolagem suave do site. Longe, pula de uma vez: o
   "Mandar o projeto" no topo da página inicial atravessava uns 14.000 px rolando devagar, abertura inclusive. Depois do pulo, o
   foco vai para o trecho, e o próximo Tab (ou o leitor de tela) segue dali. O navegador é quem segue o
   link (o endereço ganha o #, o :target e o hashchange continuam valendo); aqui só se desliga a rolagem suave por um instante. */
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest && e.target.closest('a[href*="#"]');
  if (!a || (a.target && a.target !== '_self')) return;
  let url, destino;
  try { url = new URL(a.href, location.href); } catch { return; }
  if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search || url.hash.length < 2) return;
  try { destino = document.getElementById(decodeURIComponent(url.hash.slice(1))); } catch { return; }
  if (!destino || Math.abs(destino.getBoundingClientRect().top) <= 2 * innerHeight) return;
  const h = document.documentElement;
  h.style.scrollBehavior = 'auto';
  setTimeout(() => {
    h.style.scrollBehavior = '';
    if (e.defaultPrevented) return;   // outro script cancelou o link: o foco fica onde estava
    if (!destino.matches('a[href],button,input,select,textarea,[tabindex]')) {
      destino.setAttribute('tabindex', '-1'); destino.setAttribute('data-pulo', '');   // data-pulo: sem contorno no bloco inteiro
      destino.addEventListener('blur', () => { destino.removeAttribute('tabindex'); destino.removeAttribute('data-pulo'); }, { once: true });
    }
    destino.focus({ preventScroll: true });
  }, 120);
});

/* O erro "Transition was aborted ... ViewTransition opt-in disabled" que o Chrome às
   vezes solta ao trocar de produto nasce na página nova quando o navegador desiste da passagem antes de entregá-la a ela (o
   pagereveal chega sem passagem): nenhum script da página alcança essa promessa. Medido com 15 trocas: tratar as promessas no
   pageswap e no pagereveal (até antes de qualquer script) ou pular a passagem nas trocas rápidas não zerou o erro, que aparece
   também no ritmo normal. O visitante não vê nada: a página troca igual, só sem o esmaecer daquela vez. */
})();
