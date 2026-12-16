// As páginas de produto e a "Como funciona". Carregado depois de padrao.js e video.js.
// 1) o vídeo real da fábrica só baixa quando chega perto da tela e toca mudo em laço, com botão de pausar; com "menos movimento"
//    ou "economia de dados", fica a imagem parada com o botão "Tocar";
// 2) a peça no recorte da obra em 3D (o laço de 2,5 s) só baixa quando a pessoa toca em "Ver em 3D";
// 3) o desenho "Por dentro".
// (A chegada por link com âncora está no padrao.js, bloco 4.)
(() => {
'use strict';
const menos = matchMedia('(prefers-reduced-motion: reduce)').matches;
const poupa = !!(navigator.connection && navigator.connection.saveData);   // "economia de dados" ligada no celular

/* todo vídeo que toca sozinho ganha o botão "Pausar"/"Tocar" sobre o canto (a classe .vid-botao está no padrao.css). Com "reduzir
   movimento" ou "economia de dados" o vídeo da fábrica fica parado na capa, com o botão "Tocar", e só baixa se a pessoa tocar. */
const botaoDe = (v, nome) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'vid-botao';
  // o vídeo que ainda está sendo baixado (video.js, no Safari) também conta como tocando: quem tocou no botão já pediu
  const tocando = () => (!v.paused && !v.ended) || (v.dataset.baixando !== undefined && !!v.dataset.quer);
  const mostra = () => {
    const toca = tocando();
    b.dataset.estado = toca ? 'toca' : 'parado';
    b.textContent = toca ? 'Pausar' : 'Tocar';
    b.setAttribute('aria-label', (toca ? 'Pausar ' : 'Tocar ') + nome);
  };
  b.addEventListener('click', () => {
    if (tocando()) { v.dataset.quer = ''; v.pause(); }
    else { v.dataset.quer = '1'; tocaVideo(v); }
    mostra();
  });
  ['play', 'playing', 'pause', 'ended', 'baixando'].forEach((ev) => v.addEventListener(ev, mostra));
  // sem laço (reduzir movimento), o vídeo que a pessoa tocou e chegou ao fim não volta a tocar sozinho quando ela rola
  v.addEventListener('ended', () => { if (!v.loop) v.dataset.quer = ''; });
  mostra();
  return b;
};

/* 1. O VÍDEO DE "COMO FUNCIONA": baixa e toca mudo em laço quando chega perto da tela; a capa também, se a página a trouxer em
   data-poster (o atributo poster baixa logo na abertura) */
const videos = [...document.querySelectorAll('.prod-video video[data-src]')];
videos.forEach((v) => {
  v.dataset.quer = menos || poupa ? '' : '1';
  v.loop = !menos;
  v.after(botaoDe(v, 'o vídeo da fábrica'));
  v.addEventListener('error', () => {   // fica a capa; se o foco estava no botão, passa ao vídeo antes de o botão sumir
    const b = v.nextElementSibling;
    if (!b || !b.classList.contains('vid-botao')) return;
    if (document.activeElement === b) { v.tabIndex = -1; v.focus({ preventScroll: true }); }
    b.hidden = true;
  });
});
const chega = (v) => {
  if (v.dataset.poster && !v.getAttribute('poster')) v.poster = v.dataset.poster;
  if (v.dataset.quer) tocaVideo(v);
};
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    const v = en.target;
    if (en.isIntersecting) { delete v.dataset.longe; chega(v); }
    else { v.dataset.longe = ''; v.pause(); }   // saiu da tela: pausa (e volta a tocar ao voltar, se a pessoa não pausou)
  }), { rootMargin: '200px 0px' });
  videos.forEach((v) => io.observe(v));
} else videos.forEach(chega);

/* 2. "VER EM 3D": troca a imagem pelo vídeo curto, que repete; o foco passa ao botão "Pausar" do vídeo, e se o vídeo falhar o botão
   "Ver em 3D" volta, com o foco */
document.querySelectorAll('.laco-toca').forEach((b) => b.addEventListener('click', () => {
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.loop = !menos;
  v.width = 240; v.height = 240;
  v.setAttribute('aria-label', b.getAttribute('aria-label'));
  v.poster = b.querySelector('img').src;
  const p = botaoDe(v, 'o vídeo em 3D');
  v.addEventListener('error', () => {   // o foco só volta ao "Ver em 3D" se ainda estava no botão do vídeo (ou em lugar nenhum)
    const levaFoco = document.activeElement === p || document.activeElement === document.body || !document.activeElement;
    p.remove(); v.replaceWith(b); if (levaFoco) b.focus({ preventScroll: true });
  }, { once: true });
  v.dataset.src = b.dataset.video; v.dataset.quer = '1';
  b.replaceWith(v);
  v.after(p);
  p.focus({ preventScroll: true });
  tocaVideo(v);
}));
})();

/* 3. "POR DENTRO": o desenho da peça. O quadro (data-quadro) e o movimento (data-movimento) só baixam quando a seção chega perto da tela;
   o movimento recebe a raiz do desenho no lugar de "document". */
(() => {
'use strict';
const figs = [...document.querySelectorAll('.prod-anat-fig[data-anat]')];
if (!figs.length) return;
const liga = (fig) => {
  const { anat: id, quadro, movimento } = fig.dataset;
  fetch(quadro).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }).then((html) => {
    fig.innerHTML = html;
    fig.style.aspectRatio = '';
    fig.classList.add('pronto');
    const s = document.createElement('script');
    s.src = movimento;
    s.onload = () => { const f = (window.desenhos || {})[id]; if (f) f({ querySelector: (q) => fig.querySelector(q) }); };
    document.body.appendChild(s);
  }).catch(() => { fig.innerHTML = '<p class="prod-anat-carrega">Não foi possível carregar o desenho.</p>'; });
};
if (!('IntersectionObserver' in window)) { figs.forEach(liga); return; }
const io = new IntersectionObserver((ents) => ents.forEach((en) => {
  if (en.isIntersecting) { io.unobserve(en.target); liga(en.target); }
}), { rootMargin: '800px 0px' });
figs.forEach((f) => io.observe(f));
})();
