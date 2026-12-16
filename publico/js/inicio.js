// A página inicial. O comum a todas as páginas (menu do celular, voltar, menos movimento) está em padrao.js; a abertura (o caminhão), em
// abertura.js e entrada.js. Aqui: capítulo ativo no menu, as janelas que abrem até a tela toda, as três portas dos ganhos, os cartões que
// sobem e contam, e o índice de produtos.
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const prende = (v, a, b) => Math.min(Math.max(v, a), b);
if (!calmo) document.documentElement.classList.add('anima');
/* Chama quando o bloco entra no quarto de baixo da tela. A conta é pela tela, e não por uma parte do bloco: com o celular deitado, o bloco é
   muito mais alto que a tela, e uma parte dele (15%, 20%) pode nunca caber inteira nela. */
const quandoChega = (el, faz) => new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); faz(); } }, { rootMargin: '0px 0px -25% 0px' }).observe(el);

/* ---------- capítulo ativo no menu ---------- */
const links = $$('.menu-itens a');
const capObs = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) links.forEach((a) => a.classList.toggle('ativo', a.dataset.cap === e.target.dataset.cap));
}), { rootMargin: '-45% 0px -50% 0px' });
$$('section[data-cap]').forEach((s) => capObs.observe(s));

/* ---------- 2 e 5. AS JANELAS: a foto abre por uma janela até a tela toda, no ritmo da rolagem.
   p = 0 quando o bloco chega no alto da tela; p = 1 quando falta uma tela para ele acabar. A janela começa à direita, embaixo do título
   (no celular, embaixo e no meio) e cresce até as bordas; cheia, o título fica branco sobre a foto escurecida. ---------- */
const janelas = $$('.janela').map((el) => ({ el, foto: $('.janela-foto', el), cheia: false, ve: false }));
const estreito = matchMedia('(max-width:819px)');
const anda = (j) => {
  const r = j.el.getBoundingClientRect(), curso = r.height - innerHeight;
  const p = curso > 0 ? prende((-r.top + innerHeight * 0.15) / (curso * 0.8), 0, 1) : 1;
  /* em dois tempos: primeiro a janela se alarga embaixo do título (sem passar por trás dele); depois sobe até o alto, e o fundo em volta
     escurece junto, para o título ficar branco sem nunca ficar branco sobre branco */
  const suave = (x) => x * x * (3 - 2 * x);
  const e1 = suave(prende(p / 0.5, 0, 1)), e2 = suave(prende((p - 0.5) / 0.5, 0, 1));
  /* na história, e no outdoor no celular, o título fica embaixo (para não cobrir os rostos da equipe nem o outdoor do pátio): a janela começa em cima e desce por último */
  const deCima = j.el.classList.contains('janela-hist') || (estreito.matches && j.el.id === 'marca');
  const [t, d, b, l] = deCima ? (estreito.matches ? [14, 7, 50, 7] : [12, 6, 50, 40]) : (estreito.matches ? [50, 7, 9, 7] : [55, 6, 7, 44]);
  const [et, eb] = deCima ? [e1, e2] : [e2, e1];
  j.foto.style.clipPath = `inset(${(t * (1 - et)).toFixed(2)}% ${(d * (1 - e1)).toFixed(2)}% ${(b * (1 - eb)).toFixed(2)}% ${(l * (1 - e1)).toFixed(2)}%)`;
  const cheia = p > 0.5;
  if (cheia !== j.cheia) { j.cheia = cheia; j.el.classList.toggle('cheia', cheia); }
};
if (!calmo && janelas.length) {
  const jo = new IntersectionObserver((es) => es.forEach((e) => { const j = janelas.find((x) => x.el === e.target); if (j) { j.ve = e.isIntersecting; if (j.ve) anda(j); } }));
  janelas.forEach((j) => jo.observe(j.el));
  let pedido = 0;
  const quadro = () => { pedido = 0; janelas.forEach((j) => { if (j.ve) anda(j); }); };
  addEventListener('scroll', () => { if (!pedido) pedido = requestAnimationFrame(quadro); }, { passive: true });
  addEventListener('resize', () => janelas.forEach(anda));
  janelas.forEach(anda);
}

/* ---------- 2b. AS PORTAS DOS GANHOS: sobem uma a uma ao entrar na tela; o vídeo curto de uma porta, se houver, só baixa perto da
   tela e toca mudo em laço (video.js); com "menos movimento" fica a imagem parada ---------- */
const ganhos = $('.ganhos');
if (ganhos) {
  if (calmo) ganhos.classList.add('visto');
  else quandoChega(ganhos, () => ganhos.classList.add('visto'));
  const vids = $$('.porta-midia video[data-src]', ganhos);
  if (!calmo && vids.length) {
    const vo = new IntersectionObserver((es) => es.forEach((en) => {
      const v = en.target;
      if (en.isIntersecting) { delete v.dataset.longe; tocaVideo(v); } else { v.dataset.longe = ''; v.pause(); }
    }), { rootMargin: '200px 0px' });
    vids.forEach((v) => { v.dataset.quer = '1'; vo.observe(v); });
  }
}

/* ---------- 3. OS CARTÕES: sobem um a um e o número conta até o valor ---------- */
const tamanho = $('.tamanho');
if (tamanho) {
  const conta = (b) => {
    const fim = +b.dataset.conta, ini = fim > 1000 ? fim - 37 : 0, t0 = performance.now(), dur = 1400;
    const passo = (t) => {
      const k = prende((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
      b.textContent = String(Math.round(ini + (fim - ini) * e));
      if (k < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  };
  quandoChega(tamanho, () => {
    tamanho.classList.add('visto');
    if (!calmo) $$('[data-conta]', tamanho).forEach((b, i) => setTimeout(() => conta(b), 150 + i * 120));
  });
}

/* ---------- 4. O ÍNDICE DE PRODUTOS ---------- */
const flut = $('.ind-flutua');
const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
$$('.ind-lista li').forEach((li) => {
  const a = $('a', li);
  if (fino) {
    a.addEventListener('mouseenter', () => { flut.src = li.dataset.foto; flut.classList.add('on'); });
    a.addEventListener('mouseleave', () => flut.classList.remove('on'));
  } else {
    // toque: o primeiro abre a foto na própria linha; o segundo segue o link
    a.addEventListener('click', (e) => {
      if (li.classList.contains('aberto')) return;
      e.preventDefault();
      $$('.ind-lista li.aberto').forEach((o) => o.classList.remove('aberto'));
      if (!$('.ind-foto', li)) {
        const im = new Image(800, 533); im.className = 'ind-foto'; im.alt = $('.ind-nome', li).textContent + ': foto real'; im.src = li.dataset.foto;
        a.after(im);
      }
      li.classList.add('aberto');
    });
  }
});
if (fino && flut) addEventListener('pointermove', (e) => {
  const x = Math.min(e.clientX + 28, innerWidth - 360);
  flut.style.transform = `translate(${x}px,${e.clientY - 113}px)`;
}, { passive: true });

/* ---------- a chamada da obra: ida e volta ao mesmo ponto ----------
   Ao sair para a página da obra, guarda o endereço e a altura da rolagem. O "Voltar aos produtos" de lá usa o voltar do navegador (que já
   devolve a página no ponto exato); quando isso não dá (a pessoa mexeu no endereço lá dentro), ele abre esta página de novo.
   Nos dois casos deixa em 'udiaco-rolar' a altura para onde rolar, e o js/abertura.js, ao ver o aviso, não manda a página ao topo. */
$$('a[data-obra]').forEach((a) => a.addEventListener('click', (e) => {
  if (e.defaultPrevented) return;
  try { sessionStorage.setItem('udiaco-volta', JSON.stringify({ url: location.pathname + location.search, y: Math.round(scrollY) })); } catch { /* navegação privada */ }
}));
const lerRolar = () => {     /* o aviso é lido uma vez e apagado; velho (mais de 15 s) não vale, para nunca puxar uma visita nova para baixo */
  try { const r = JSON.parse(sessionStorage.getItem('udiaco-rolar')); sessionStorage.removeItem('udiaco-rolar'); return r && Date.now() - r.t < 15000 ? +r.y || 0 : null; } catch { return null; }
};
const rolarAte = lerRolar();
if (rolarAte !== null && !location.hash) {
  const pula = () => scrollTo({ top: rolarAte, behavior: 'instant' });
  /* de novo ao terminar de carregar (as fotos podem ter mudado a altura), a não ser que a pessoa já tenha mexido na página */
  let mexeu = false; const gestos = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  gestos.forEach((g) => addEventListener(g, () => { mexeu = true; }, { once: true, passive: true, capture: true }));
  pula(); addEventListener('load', () => { if (!mexeu) pula(); }, { once: true });
}
/* a página voltou inteira da memória do navegador (voltar instantâneo): já está no lugar; só confere e apaga o aviso */
addEventListener('pageshow', (e) => { if (e.persisted) { const y = lerRolar(); if (y !== null) scrollTo({ top: y, behavior: 'instant' }); } });

/* ---------- o que surge ao entrar na tela ---------- */
const surge = $$('.ganhos-cab, .tamanho-cab, .ind-cab, .ind-obra, .tempo li, .parede, .blog-cab, .blog-lista li, .fim > *');
if (!calmo) {
  surge.forEach((el) => el.classList.add('surge'));
  const so = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); so.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  surge.forEach((el) => so.observe(el));
}
})();
