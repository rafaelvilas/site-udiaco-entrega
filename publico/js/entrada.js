// A ABERTURA DA PÁGINA INICIAL, parte 2: o filme do caminhão.
// Um palco só, preso na tela por 5,05 telas de rolagem (s = telas roladas; os instantes exatos estão no objeto T, logo abaixo):
//   abertura (~3 s, sem rolar): linha amarela → a cena se abre → a cor nasce → o caminhão anda um pouco sozinho → menu e "role para ver";
//   os 181 quadros (de frente até a vista de cima), com a frase 1 digitada pela rolagem (letra nova em amarelo);
//   o caminhão vira pontos amarelos e a frase 1 se apaga do começo para o fim;
//   a máquina do tubulão solda e solta faíscas (60 quadros); os pontos pairam como faíscas;
//   os pontos voam até o traçado das barras e dos estribos; frase 2 e o botão; as linhas se desenham por baixo;
//   a foto da armação aparece por um instante; cotas, rótulos e a frase 3;
//   o desenho se apaga e o palco sai com a frase 2, o botão e a legenda.
// Para conferir sem rolar (só no computador local, localhost ou 127.0.0.1): ?prova=inicio:0.5 (fração) ou ?prova=inicio:s2.6 (telas)
// congela a cena e esconde o resto; ?abertura=1.4 congela o relógio.
// Com "reduzir movimento", ou sem a classe 'en-viva' (o js/abertura.js desistiu), este arquivo não faz nada e fica a abertura parada do
// css/entrada.css: nada de 181 quadros, máquina, foto da armação ou pontos.
(() => {
  const $ = (s) => document.querySelector(s);
  const entrada = $('#inicio'), palco = entrada && entrada.querySelector('.en-palco'), tela = $('#en-tela'), pontos = $('#en-pontos');
  const raiz = document.documentElement;
  const seguraMenu = raiz.classList.contains('en-montando');   // abertura.js não segura com menos movimento, # no endereço ou ?prova
  if (!entrada || !palco || !tela || !pontos) { raiz.classList.remove('en-montando', 'en-viva'); return; }
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calmo || !raiz.classList.contains('en-viva')) { raiz.classList.remove('en-montando', 'en-viva'); return; }

  const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const faixa = (p, a, b) => limitar((p - a) / (b - a));
  const suave = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const sai = (t) => 1 - Math.pow(1 - limitar(t), 3);
  // a altura do palco, não a da janela: no celular a barra de endereço some e a janela cresce
  let progresso = (el) => { const r = el.getBoundingClientRect(), d = r.height - palco.clientHeight; return d > 0 ? limitar(-r.top / d) : 0; };
  const curva = (t) => {                     // cubic-bezier(.52,0,0,1)
    if (t <= 0) return 0; if (t >= 1) return 1;
    let a = 0, b = 1;
    for (let k = 0; k < 20; k++) { const m = (a + b) / 2, x = 3 * (1 - m) * (1 - m) * m * .52 + m * m * m; x < t ? a = m : b = m; }
    const m = (a + b) / 2; return 3 * (1 - m) * m * m + m * m * m;
  };
  const ab = (t, a, b) => curva(limitar((t - a) / (b - a)));
  // ---------- A LINHA DO TEMPO (s = telas roladas): todo instante da abertura sai daqui ----------
  const T = {
    filme: [0, 1.6],          // os 181 quadros do caminhão, de frente até a vista de cima
    digita: [.2, .9],         // a frase 1 é digitada pela rolagem (as duas letras novas em amarelo)
    grifo: [.95, 1.2],        // o grifo amarelo sob a palavra marcada
    dissolve: [1.6, 2.2],     // o caminhão vira pontos e o filme some
    apaga: [1.6, 2.15],       // a frase 1 se apaga do começo para o fim
    grifoSai: [1.6, 1.72],
    maquina: [2.1, 3.1],      // a máquina do tubulão solda; os pontos pairam como faíscas (sobem; meio apagados no brilho da solda)
    sobe: [2.2, 3.1], brilho: [2.3, 2.6, 2.85, 3.1],
    voo: [3.05, 3.8],         // os pontos voam até o traçado das barras e dos estribos
    somem: [3.8, 3.95],
    desenho: 3.05,            // o quadro do desenho passa a existir
    palavras: [3.15, 3.65],   // a frase 2, palavra a palavra, e depois o botão
    prancha: [3.35, 3.85], linhas: [3.57, 3.83],
    foto: [3.7, 4.05],        // a foto da armação por um instante
    cotas: [3.95, 4.25], legenda: [4.15, 4.4],
    fim: [4.75, 5.05]         // o desenho se apaga; a legenda, a frase 2 e o botão saem com o palco
  };
  const TELAS = T.fim[1];     // = (605vh da .en-entrada − 100vh do palco) / 100: mudar um muda o outro (css/entrada.css)

  // ---------- os quadros: o caminhão (181) e a máquina do tubulão (60) ----------
  // Pastas em /entrada: q2 (deitados, 1152×648) e q2m (em pé, 540×960) são os do caminhão; q3 e q3m, os da máquina. O endereço da pasta e o
  // carimbo dela (que muda sozinho quando um quadro muda) vêm do HTML: data-quadros e data-carimbo, na seção #inicio. As quantidades
  // também (data-total e data-total-maquina), e o npm run conferir olha se nenhum quadro falta.
  // Carga: ao abrir, só a primeira leva (os 30 do começo; a abertura usa 24). No primeiro sinal de rolagem (ou, no computador, com a
  // página parada depois do load): o quadro 181 (a matéria dos pontos), 5 quadros da máquina e o resto do caminhão em saltos (1 a cada 4,
  // depois os do meio), a partir de onde a pessoa está. A máquina inteira e a foto da armação, só depois da metade do filme. Quem economiza
  // dados ou está em internet 2g/3g nem chega aqui: o js/abertura.js deixa a abertura parada.
  const { quadros: PASTA, carimbo: CARIMBO } = entrada.dataset;
  const TOTAL = +entrada.dataset.total, M_TOTAL = +entrada.dataset.totalMaquina, QUADROS_ABERTURA = 24, PRIMEIRA_LEVA = 30;
  const emPe = () => innerWidth <= innerHeight;   // a mesma regra do preload e do css: (orientation:portrait)
  const endereco = (pasta, i) => `${PASTA}${pasta}/${String(i).padStart(4, '0')}.webp?v=${CARIMBO}`;
  const pronto = (im) => im && im.complete && im.naturalWidth > 0;
  let jogo = null, antigo = null, acordou = false, maquinaPedida = false, girou = false;
  let atual = 0, alvo = 0, ultimo = '', ultimoM = '', ultimoVe = -1;
  function novoJogo(retrato) {
    const j = { retrato, pasta: retrato ? 'q2m' : 'q2', q: [], m: [], chegaram: 0, chegouM: 0, pedidos: 0 };
    const chegou = () => {                   // girou o aparelho: o jogo velho sai quando o novo tem tudo o que foi pedido
      if (antigo && j.chegaram + j.chegouM >= j.pedidos) antigo = null;
      if (naTela) pede();                    // a chave do desenho já muda com o quadro novo
    };
    for (let i = 1; i <= TOTAL; i++) {
      const im = new Image();
      im.onload = () => {
        if (j !== jogo) return;
        j.chegaram++;
        if (i === TOTAL) { particulas = null; preparaPontos(); }    // o último quadro é a matéria dos pontos
        chegou();
      };
      j.q.push(im);
    }
    for (let i = 1; i <= M_TOTAL; i++) { const im = new Image(); im.onload = () => { if (j === jogo) { j.chegouM++; chegou(); } }; j.m.push(im); }
    return j;
  }
  const pedeQ = (j, i) => { const im = j.q[i - 1]; if (!im.getAttribute('src')) { j.pedidos++; im.src = endereco(j.pasta, i); } };
  const pedeM = (j, i) => { const im = j.m[i - 1]; if (!im.getAttribute('src')) { j.pedidos++; im.src = endereco(j.pasta.replace('q2', 'q3'), i); } };
  const quadroDe = (s) => Math.round(QUADROS_ABERTURA + faixa(s, ...T.filme) * (TOTAL - 1 - QUADROS_ABERTURA)) + 1;
  const maquinaDe = (s) => Math.round(faixa(s, T.maquina[0], T.maquina[1] - .1) * (M_TOTAL - 1)) + 1;
  // os que faltam, em saltos (1 a cada 4, depois 1 a cada 2, depois o resto), cada salto a partir do quadro mais perto de onde a pessoa está
  function emSaltos(de, ate, perto) {
    const ordem = [], visto = new Set();
    for (const passo of [4, 2, 1]) {
      const leva = [];
      for (let i = de; i <= ate; i += passo) if (!visto.has(i)) { visto.add(i); leva.push(i); }
      ordem.push(...leva.sort((a, b) => Math.abs(a - perto) - Math.abs(b - perto)));
    }
    return ordem;
  }
  function primeiraLeva(j) {                 // ao abrir (ou ao girar): os quadros em volta de onde a pessoa está
    const c = Math.round(atual) + 1;
    for (let i = Math.max(1, c - 5); i <= Math.min(TOTAL, Math.max(PRIMEIRA_LEVA, c + 25)); i++) pedeQ(j, i);
  }
  const AMOSTRA_MAQUINA = [1, 15, 30, 45, 60];
  function segundaLeva(j, perto) {
    pedeQ(j, TOTAL);
    AMOSTRA_MAQUINA.forEach((i) => pedeM(j, i));
    emSaltos(1, TOTAL - 1, perto).forEach((i) => pedeQ(j, i));
  }
  // o resto só desce para quem está no trecho que precisa dele: o caminhão para quem rola o filme, o
  // quadro 181 para quem está nos pontos, a máquina para quem está nela. Quem passa direto (o botão "Mandar o projeto" rola a página
  // suave até o contato; voltar do navegador para baixo da abertura) não baixa o filme: a posição é conferida parada, 300 ms depois.
  // O dedo ou a roda do mouse na abertura (antes mesmo de a página andar) já acordam o caminhão.
  const SINAIS = ['wheel', 'touchmove', 'keydown'];
  const posicao = () => progresso(entrada) * TELAS;
  const sinal = () => { if (naTela && posicao() < T.dissolve[1]) acorda(posicao()); };
  function acorda(s) {                       // o resto do caminhão, a partir de onde a pessoa está
    if (acordou) return;
    acordou = true;
    SINAIS.forEach((e) => removeEventListener(e, sinal));
    segundaLeva(jogo, s === undefined ? Math.round(atual) + 1 : quadroDe(s));
  }
  function pedeMaquina(s) {                  // a máquina inteira (a partir do quadro dela onde a pessoa está) e a foto da armação
    if (maquinaPedida) return;
    maquinaPedida = true;
    emSaltos(1, M_TOTAL, s === undefined ? 1 : maquinaDe(s)).forEach((i) => pedeM(jogo, i));
    fotoFinal();
  }
  function pedeOQuePrecisa(s) {
    if (s > .02 && s < T.dissolve[1]) acorda(s);
    if (s > T.dissolve[0] - .4 && s < T.somem[1]) pedeQ(jogo, TOTAL);
    if (s > T.filme[1] / 2 && s < T.maquina[1]) pedeMaquina(s);
    if (s > T.maquina[0] && s < T.foto[1]) fotoFinal();
  }
  let conferindo = false;
  function confere() {
    if (conferindo) return;
    conferindo = true;
    setTimeout(() => {
      const s1 = posicao();
      setTimeout(() => {
        conferindo = false;
        const s = posicao();
        if (naTela && Math.abs(s - s1) < .5) pedeOQuePrecisa(s);   // andou mais de meia tela em 150 ms: está passando direto
      }, 150);
    }, 300);
  }
  // girar o aparelho: a pasta segue a posição da tela, mas só troca com a abertura na tela; enquanto o
  // jogo novo não chega, o velho continua desenhando (nada de palco vazio), e quem gira no rodapé não baixa nada
  function conferePasta() {
    if (emPe() === jogo.retrato) { girou = false; return; }
    if (!naTela) { girou = true; return; }
    girou = false;
    antigo = jogo; jogo = novoJogo(emPe());
    acordou = false; maquinaPedida = false;   // o resto vem pelo confere(), só do trecho onde a pessoa está
    primeiraLeva(jogo);
    particulas = null; ultimo = ''; ultimoM = '';
  }
  // o quadro pedido; se ainda não chegou (rolagem rápida em internet ruim), o mais perto que já chegou
  function maisPerto(lista, n, ate = lista.length) {
    if (pronto(lista[n])) return lista[n];
    for (let k = 1; k < ate; k++) { if (pronto(lista[n - k])) return lista[n - k]; if (pronto(lista[n + k])) return lista[n + k]; }
    return null;
  }
  // girou o aparelho: enquanto o jogo novo não tem quadro perto do que foi pedido, vale o do velho
  function escolhe(chave, n) {
    if (!antigo) return maisPerto(jogo[chave], n);
    for (let k = 0; k < jogo[chave].length; k++) {
      const a = maisPerto(jogo[chave], n, k + 1); if (a) return a;
      const b = maisPerto(antigo[chave], n, k + 1); if (b) return b;
    }
    return null;
  }

  // ---------- a máquina do tubulão: a solda e as faíscas entre os pontos e o desenho (60 quadros) ----------
  const maquina = $('#en-maquina'), ctxM = maquina.getContext('2d');
  function desenharMaquina(s) {
    const [M0, M1] = T.maquina;
    const ve = sai(faixa(s, M0, M0 + .25)) * (1 - faixa(s, M1 - .3, M1));
    if (ve !== ultimoVe) { ultimoVe = ve; maquina.style.opacity = ve.toFixed(3); }
    if (ve <= 0) return;
    const n = Math.round(faixa(s, M0, M1 - .1) * (M_TOTAL - 1));
    const im = escolhe('m', n);
    if (!im) return;
    const W = maquina.width, H = maquina.height, iw = im.naturalWidth, ih = im.naturalHeight;
    const e = Math.max(W / iw, H / ih) * (1 + .08 * faixa(s, M0, M1)), w = iw * e, h = ih * e;   // cobre a tela, com um leve avanço
    const chave = `${im.src}|${W}|${H}|${e.toFixed(3)}`;
    if (chave === ultimoM) return;
    ultimoM = chave;
    ctxM.clearRect(0, 0, W, H);
    ctxM.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  }
  const ctx = tela.getContext('2d');
  let marcado = false;
  function geometria(W, H, iw, ih, k) {
    if (W / H < 1 && ih > iw) {              // celular em pé: o quadro já vem recortado em pé; só cobre a tela
      const e = Math.max(W / iw, H / ih), w = iw * e, h = ih * e;
      return { w, h, x: (W - w) / 2, y: (H - h) / 2 };
    }
    if (W / H < 1) {                         // janela estreita com quadro deitado (até a pasta trocar): a câmera passeia da cabine até a carga
      const h = H * 0.58, w = iw * h / ih;
      return { w, h, x: -(w - W) * (0.04 + 0.92 * k), y: H - h - H * 0.05 };
    }
    const e = Math.max(W / iw, H / ih) * 1.12, w = iw * e, h = ih * e;   // computador: a cena desliza e o caminhão avança pela tela
    return { w, h, x: -(w - W) * (0.9 - 0.8 * k), y: (H - h) * 0.55 };
  }
  // decodificar os quadros à frente com createImageBitmap foi medido num celular imitado (processador 4× mais lento, 4G) e piorou: 5 a
  // 10 travadas acima de 50 ms, contra 2 ou 3 sem ele. O desenho usa a própria foto.
  // a cena parada depois da abertura, mais nítida no computador: o quadro 25 na largura cheia (repouso-q2.webp, 1912 px), desenhado com
  // as medidas do quadro leve; no primeiro movimento voltam os quadros leves. No celular em pé o ganho seria pequeno: fica sem.
  const repouso = new Image();
  let repousoPedido = false;
  function pedeRepouso() {
    if (repousoPedido || jogo.retrato || matchMedia('(pointer: coarse)').matches) return;
    repousoPedido = true;
    repouso.onload = () => { ultimo = ''; pede(); };
    repouso.src = `${PASTA}repouso-q2.webp?v=${CARIMBO}`;
  }
  function desenhar(n) {
    const k = Math.round(n);
    const im = escolhe('q', k);
    if (!im) return;
    const parado = k === QUADROS_ABERTURA && Math.abs(n - k) < .02 && !jogo.retrato && im === jogo.q[k] && pronto(repouso);
    const W = tela.width, H = tela.height, iw = im.naturalWidth, ih = im.naturalHeight;
    const { w, h, x, y } = geometria(W, H, iw, ih, limitar(n / (TOTAL - 1)));
    const chave = `${im.src}|${parado}|${W}|${H}|${x.toFixed(1)}`;
    if (chave === ultimo) return;            // nada mudou: não redesenha (poupa bateria)
    ultimo = chave;
    if (y > 0) { ctx.fillStyle = '#0B2614'; ctx.fillRect(0, 0, W, H); }
    ctx.drawImage(parado ? repouso : im, x, y, w, h);
    if (!marcado) { marcado = true; performance.mark('primeiro-quadro'); }   // o canvas não entra nas medições automáticas de carregamento
  }
  // o tamanho das telas de desenho: só muda quando o tamanho muda de verdade (todo resize apagava as
  // telas e sorteava os pontos de novo); o caminhão e a máquina não ganham nitidez acima do quadro (até 1,25 vez), os pontos sim
  let tamanho = '', medirPedido = false;
  function medir() {
    const d = Math.min(devicePixelRatio || 1, 2), cw = tela.clientWidth, ch = tela.clientHeight;
    if (!cw || !ch) return;
    conferePasta();
    const [iw, ih] = jogo.retrato ? [540, 960] : [1152, 648];
    const dq = Math.min(d, Math.max(1, 1.25 * Math.max(iw / cw, ih / ch)));
    const chave = `${cw}x${ch}@${d}|${dq.toFixed(3)}`;
    if (chave === tamanho) return;
    tamanho = chave;
    tela.width = Math.round(cw * dq); tela.height = Math.round(ch * dq);
    maquina.width = Math.round(maquina.clientWidth * dq); maquina.height = Math.round(maquina.clientHeight * dq);
    pontos.width = Math.round(pontos.clientWidth * d); pontos.height = Math.round(pontos.clientHeight * d);
    ultimo = ''; ultimoM = ''; ultimoS = -1; pontosLimpo = false; particulas = null; preparaPontos();
    desenhar(atual);
  }
  addEventListener('resize', () => { if (!medirPedido) { medirPedido = true; requestAnimationFrame(() => { medirPedido = false; medir(); }); } });

  // ---------- a frase digitada pela rolagem ----------
  // as letras e as palavras são montadas nó a nó (textContent), sem fatiar o innerHTML; a palavra grifada vem marcada no HTML
  // (class="en-g"); o leitor de tela lê cada frase inteira num span só para ele, e os pedaços ficam escondidos dele.
  const soLeitor = (t) => { const s = document.createElement('span'); s.className = 'so-leitor'; s.textContent = t; return s; };
  const frase = $('#en-frase');
  const letras = [], grifadas = [], montada = document.createDocumentFragment();
  const parte = (no, grifa) => no.childNodes.forEach((c) => {
    if (c.nodeType === Node.TEXT_NODE) {
      for (const ch of c.textContent) {
        if (/\s/.test(ch)) { montada.append(' '); continue; }
        const l = document.createElement('span'); l.className = 'l'; l.setAttribute('aria-hidden', 'true'); l.textContent = ch;
        letras.push(l); if (grifa) grifadas.push(l); montada.append(l);
      }
    } else if (c.nodeName === 'BR') montada.append(document.createElement('br'));
    else if (c.nodeType === Node.ELEMENT_NODE) parte(c, grifa || c.classList.contains('en-g'));
  });
  parte(frase, false);
  frase.replaceChildren(soLeitor(frase.textContent.replace(/\s+/g, ' ').trim()), montada);
  frase.removeAttribute('aria-label');
  let grifo = null;
  if (grifadas.length) { grifo = document.createElement('span'); grifo.className = 'en-grifo'; grifo.setAttribute('aria-hidden', 'true'); frase.appendChild(grifo); }
  function medirGrifo() {
    const a = grifadas[0].getBoundingClientRect(), b = grifadas[grifadas.length - 1].getBoundingClientRect(), f = frase.getBoundingClientRect();
    Object.assign(grifo.style, { left: (a.left - f.left) + 'px', width: (b.right - a.left) + 'px', top: (a.bottom - f.top - 2) + 'px' });
  }
  addEventListener('resize', () => { if (grifo && grifo.dataset.ok) medirGrifo(); });
  const frase2 = $('#en-frase2');
  const texto2 = frase2.textContent.replace(/\s+/g, ' ').trim();
  const palavras = texto2.split(' ').map((p) => {
    const w = document.createElement('span'); w.className = 'p'; w.setAttribute('aria-hidden', 'true'); w.textContent = p; return w;
  });
  frase2.replaceChildren(soLeitor(texto2), ...palavras.flatMap((w, i) => i ? [' ', w] : [w]));
  const btn = $('#en-btn'), rolar = $('#en-rolar'), legenda = $('#en-legenda');

  // ---------- o relógio da abertura (sem texto: a frase vem com a rolagem) ----------
  const cena = $('#en-cena'), tinta = $('#en-tinta'), linha = $('#en-linha'), veu = $('#en-veu'), menu = $('#menu');
  const FIM = 3.0;
  let inicio = null, primeiro = 0, tempoFixo = null, acabou = false;
  function soltaCena() { cena.style.willChange = 'auto'; tinta.hidden = true; }   // a abertura acabou: a camada da cena se solta
  function pulaAbertura() {                  // a página não abriu no topo (link com #, voltar do navegador): sem abertura
    acabou = true; inicio = performance.now() - 99e3; soltaCena(); pedeRepouso();
    linha.style.opacity = 0; cena.style.clipPath = 'none'; cena.style.transform = 'none'; cena.style.filter = 'none'; tinta.style.opacity = 0;
    raiz.classList.remove('en-montando'); if (menu) menu.style.opacity = '';
  }
  function abertura(t) {
    if (acabou) return QUADROS_ABERTURA;
    linha.style.transform = `scaleX(${ab(t, 0, .7)})`;
    linha.style.opacity = 1 - ab(t, .75, 1.3);
    const abre = ab(t, .6, 1.7);
    cena.style.clipPath = abre >= 1 ? 'none' : `inset(${50 * (1 - abre)}% 0 ${50 * (1 - abre)}% 0)`;
    const zoom = ab(t, .6, 3.0);
    cena.style.transform = zoom >= 1 ? 'none' : `scale(${1.22 - .22 * zoom})`;
    const cor = ab(t, .55, 2.0);
    tinta.style.opacity = .85 * (1 - cor);
    cena.style.filter = cor >= 1 ? 'none' : `grayscale(${1 - cor}) contrast(${1.15 - .15 * cor})`;
    if (menu && seguraMenu && tempoFixo === null) {
      // a trava de 5 s vale também para a opacidade escrita aqui: passou dela, o menu fica inteiro
      if (performance.now() > 5000 || t >= 2.8) { raiz.classList.remove('en-montando'); menu.style.opacity = ''; }
      else { if (t > 2.0) raiz.classList.remove('en-montando'); menu.style.opacity = ab(t, 2.0, 2.8); }
    }
    rolar.style.opacity = .75 * ab(t, 2.2, 2.8);
    if (t >= FIM && tempoFixo === null) { acabou = true; soltaCena(); pedeRepouso(); if (menu) menu.style.opacity = ''; raiz.classList.remove('en-montando'); }
    return ab(t, .5, 2.9) * QUADROS_ABERTURA;
  }

  // ---------- a prancha, o desenho e a foto da armação ----------
  const prancha = $('#en-prancha'), quadro = $('#en-quadro'), svg = $('#en-svg'), foto = $('#en-foto');
  const tracos = [...svg.querySelectorAll('.en-traco')];
  tracos.forEach((t) => { const L = t.getTotalLength(); t.style.strokeDasharray = L; t.style.strokeDashoffset = L; t.dataset.L = L; });
  const cotas = [...svg.querySelectorAll('.en-cota, .en-rotulo'), $('#en-pecas')];
  // a foto da armação só baixa depois dos 30 primeiros quadros (ela aparece por 0,35 tela)
  function fotoFinal() { if (foto.dataset.src) { foto.srcset = foto.dataset.srcset; foto.src = foto.dataset.src; delete foto.dataset.src; } }

  // ---------- os pontos (o caminhão vira partículas, as partículas viram o desenho) ----------
  // a nuvem é preparada fora da rolagem, no tempo livre do navegador, assim que o quadro 181 chega, e com
  // sorteio de semente fixa: refeita depois de um resize, ela volta no mesmo lugar. A amostra da foto é feita em pixels da tela (não do
  // aparelho), os candidatos vão em vetores de números e a escolha é por faixa de peso, sem ordenar tudo; os alvos no traçado são lidos
  // do desenho uma vez só, em coordenadas do próprio desenho, e só reescalados.
  const ctxP = pontos.getContext('2d');
  const N = innerWidth < 768 ? 1800 : 4200, AMARELO = getComputedStyle(entrada).getPropertyValue('--amarelo-rgb').trim().split(' ').map(Number);   // o do css/padrao.css
  let particulas = null, pontosLimpo = true, ultimoS = -1, preparando = false, alvosDesenho = null;
  const semente = (a) => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const vb = svg.viewBox && svg.viewBox.baseVal, VBW = (vb && vb.width) || 1200, VBH = (vb && vb.height) || 798;
  const tons = [0, .2, .4, .6, .8, 1].map((m) => `rgb(${Math.round(255 * .45 * m + AMARELO[0] * .55)},${Math.round(255 * .45 * m + AMARELO[1] * .55)},${Math.round(60 * .45 * m + AMARELO[2] * .55)})`);
  function preparaPontos() {
    if (particulas || preparando || !materia() || !pontos.clientWidth) return;
    preparando = true;
    const faz = () => { preparando = false; if (!particulas) { particulas = amostrar(); ultimoS = -1; pede(); } };
    if (window.requestIdleCallback) requestIdleCallback(faz, { timeout: 1500 }); else setTimeout(faz, 200);
  }
  const materia = () => [jogo, antigo].map((j) => j && j.q[TOTAL - 1]).find(pronto);   // o 181 do jogo novo ou, até ele chegar, do velho
  function amostrar() {
    const im = materia();
    const W = pontos.width, H = pontos.height;
    if (!im || !W || !H || !pontos.clientWidth) return null;
    const d = W / pontos.clientWidth, rnd = semente(20261209);
    // 1. a última foto do filme, pequena, com a mesma geometria da tela: onde há borda ou textura nasce um ponto
    const R = 4 * d, cw = Math.ceil(W / R), ch = Math.ceil(H / R);
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d', { willReadFrequently: true });
    const { w, h, x, y } = geometria(W, H, im.naturalWidth, im.naturalHeight, 1);
    g.fillStyle = '#0B2614'; g.fillRect(0, 0, cw, ch);
    g.drawImage(im, x / R, y / R, w / R, h / R);
    const px = g.getImageData(0, 0, cw, ch).data;
    const lum = new Float32Array(cw * ch);
    for (let i = 0; i < lum.length; i++) lum[i] = px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11;
    const cx = new Float32Array(cw * ch), cy = new Float32Array(cw * ch), cl = new Float32Array(cw * ch), cf = new Uint8Array(cw * ch);
    const porFaixa = new Uint32Array(64);
    let nc = 0;
    for (let j = 1; j < ch - 1; j++) for (let i = 1; i < cw - 1; i++) {
      const k = j * cw + i, r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd();
      const borda = Math.min(1, Math.hypot(lum[k + 1] - lum[k - 1], lum[k + cw] - lum[k - cw]) / 90);
      if (borda < .08 && r1 > .04) continue;
      cx[nc] = (i + r2) * R; cy[nc] = (j + r3) * R; cl[nc] = lum[k];
      cf[nc] = Math.min(63, ((borda + r4 * .3) / 1.3 * 64) | 0); porFaixa[cf[nc]]++; nc++;
    }
    if (nc < 50) return null;
    // os N de mais peso: a faixa de corte sai da contagem por faixa (sem ordenar os milhares de candidatos)
    let corte = 63, acima = 0;
    while (corte > 0 && acima + porFaixa[corte] < N) acima += porFaixa[corte--];
    const chance = porFaixa[corte] ? (N - acima) / porFaixa[corte] : 0;
    const lista = [];
    for (let q = 0; q < nc && lista.length < N; q++) {
      if (cf[q] < corte || (cf[q] === corte && rnd() > chance)) continue;
      lista.push({
        x0: cx[q], y0: cy[q], tom: Math.min(5, Math.round(cl[q] / 51)),
        jx: (rnd() - .5) * W * .15, jy: (rnd() - .5) * H * .17 - H * .07,
        dx: (rnd() - .5) * W * .08, dy: -(.04 + rnd() * .14) * H,   // a deriva de faísca enquanto a máquina solda
        atraso: rnd() * .35, r: (.9 + rnd() * 1.5) * d
      });
    }
    // 2. os alvos: pontos espalhados pelo traçado, na mesma proporção do comprimento de cada linha (lidos do desenho uma vez só)
    if (!alvosDesenho || alvosDesenho.length !== lista.length * 2) {
      const comp = tracos.map((t) => +t.dataset.L), total = comp.reduce((a, b) => a + b, 0), ra = semente(7), a = [];
      tracos.forEach((t, k) => {             // 48 leituras por linha e o resto no meio delas (4.200 leituras levavam ~0,3 s no celular)
        const P = 48, m = [];
        for (let i = 0; i <= P; i++) { const p = t.getPointAtLength(comp[k] * i / P); m.push(p.x, p.y); }
        const q = Math.round(lista.length * comp[k] / total);
        for (let i = 0; i < q; i++) {
          const u = ra() * P, b = Math.min(P - 1, u | 0), f = u - b;
          a.push(m[b * 2] + (m[b * 2 + 2] - m[b * 2]) * f, m[b * 2 + 1] + (m[b * 2 + 3] - m[b * 2 + 1]) * f);
        }
      });
      while (a.length < lista.length * 2) { const i = Math.floor(ra() * (a.length / 2)) * 2; a.push(a[i], a[i + 1]); }
      a.length = lista.length * 2;
      alvosDesenho = Float32Array.from(a);
    }
    const rs = svg.getBoundingClientRect(), rp = palco.getBoundingClientRect();
    const ex = rs.width / VBW * d, ey = rs.height / VBH * d, ox = (rs.left - rp.left) * d, oy = (rs.top - rp.top) * d;
    const alvos = [];
    for (let i = 0; i < lista.length; i++) alvos.push({ x: ox + alvosDesenho[i * 2] * ex, y: oy + alvosDesenho[i * 2 + 1] * ey });
    // 3. cada ponto vai para o alvo na mesma faixa horizontal, para o voo parecer natural; depois, agrupados por tom
    lista.sort((a, b) => a.x0 - b.x0); alvos.sort((a, b) => a.x - b.x);
    lista.forEach((p, i) => { p.x1 = alvos[i].x; p.y1 = alvos[i].y; });
    lista.sort((a, b) => a.tom - b.tom);
    return { lista, tons, W, H };
  }
  function desenharPontos(s) {
    // 1,6 → 2,2: o caminhão vira pontos; 2,2 → 3,05: os pontos pairam como faíscas sobre a máquina (sobem devagar, meio apagados
    // enquanto a solda brilha); 3,05 → 3,8: voam até o traçado; 3,8 → 3,95: somem
    const dissolve = sai(faixa(s, ...T.dissolve)), voo = faixa(s, ...T.voo), somem = faixa(s, ...T.somem);
    const sobe = faixa(s, ...T.sobe), brilho = faixa(s, T.brilho[0], T.brilho[1]) * (1 - faixa(s, T.brilho[2], T.brilho[3]));
    if (dissolve <= 0 || somem >= 1) {
      if (!pontosLimpo) { ctxP.clearRect(0, 0, pontos.width, pontos.height); pontosLimpo = true; }
      ultimoS = -1; return false;
    }
    if (!particulas) particulas = amostrar();   // em geral já veio pronta do tempo livre (preparaPontos); se não, agora
    if (!particulas) return false;
    if (s === ultimoS) return false;         // parado: não redesenha (o laço dorme)
    ultimoS = s;
    ctxP.clearRect(0, 0, particulas.W, particulas.H);
    ctxP.globalAlpha = dissolve * (1 - somem) * (1 - .5 * brilho);
    let tom = -1;
    for (const p of particulas.lista) {
      if (p.tom !== tom) { tom = p.tom; ctxP.fillStyle = particulas.tons[tom]; }
      const v = sai((voo - p.atraso * .6) / (1 - p.atraso * .6)), esp = dissolve * (1 - v), f = sobe * (1 - v);
      ctxP.fillRect(p.x0 + (p.jx + p.dx * f) * esp + (p.x1 - p.x0) * v, p.y0 + (p.jy + p.dy * f) * esp + (p.y1 - p.y0) * v, p.r, p.r);
    }
    ctxP.globalAlpha = 1;
    pontosLimpo = false;
    return true;
  }

  // ---------- o laço (só trabalha com a entrada na tela e com algo se movendo) ----------
  let naTela = false, rodando = false, tAnterior = 0;
  function laco(agora) {
    rodando = false;
    if (!palco.clientHeight) return;         // a entrada está escondida (o modo de conferência de outra seção): nada a desenhar
    const dt = tAnterior ? Math.min(100, agora - tAnterior) : 16.7; tAnterior = agora;
    const p1 = progresso(entrada), s = p1 * TELAS;
    if (jogo.chegaram && !primeiro) primeiro = performance.now();
    if (inicio === null && tempoFixo === null && (s > .05 || location.hash)) pulaAbertura();   // não abriu no topo: sem abertura
    // começa com 30 quadros, ou 1,5 s depois do primeiro, ou em 2,5 s de qualquer jeito (internet ruim ou foto que não chega)
    if (inicio === null && ((primeiro && (jogo.chegaram >= PRIMEIRA_LEVA || performance.now() - primeiro > 1500)) || performance.now() > 2500))
      { inicio = performance.now(); performance.mark('abertura'); }   // a cena começa a abrir
    const t = tempoFixo ?? (inicio === null ? 0 : (performance.now() - inicio) / 1000);
    const andou = abertura(t);
    if (s > .02 && s < TELAS - .01) confere();   // está dentro da abertura: o que o trecho dela precisa
    alvo = t < 2.9 ? andou : QUADROS_ABERTURA + faixa(s, ...T.filme) * (TOTAL - 1 - QUADROS_ABERTURA);
    atual += (alvo - atual) * (1 - Math.pow(0.9, dt / 16.7));   // o mesmo ritmo a 60 ou 120 quadros por segundo
    if (Math.abs(alvo - atual) < 0.01) atual = alvo;
    desenhar(atual);

    // o filme some enquanto o caminhão vira pontos
    const dis = sai(faixa(s, ...T.dissolve));
    cena.style.opacity = 1 - dis;
    veu.style.opacity = (acabou ? 1 : ab(t, 1.0, 2.0)) * (1 - dis);

    // frase 1: digitada entre 0,2 e 0,9 telas (as duas letras novas em amarelo), apagada do começo para o fim entre 1,6 e 2,15
    const n = Math.floor(faixa(s, ...T.digita) * letras.length + 1e-6);
    const apagadas = Math.floor(faixa(s, ...T.apaga) * letras.length + 1e-6);
    letras.forEach((l, i) => {
      l.classList.toggle('on', i < n);
      l.classList.toggle('nova', n < letras.length && i >= n - 2 && i < n);
      l.classList.toggle('off', i < apagadas);
    });
    if (grifo) {
      if (n >= letras.length && !grifo.dataset.ok) { medirGrifo(); grifo.dataset.ok = 1; }
      grifo.style.transform = `scaleX(${ab(s, ...T.grifo) * (1 - faixa(s, ...T.grifoSai))})`;
    }

    // frase 2 e o botão: palavra a palavra; ficam acesos até o palco sair da tela, junto com a legenda
    const nPal = Math.floor(faixa(s, ...T.palavras) * (palavras.length + 1));
    palavras.forEach((w, i) => w.classList.toggle('on', i < nPal));
    btn.classList.toggle('on', nPal > palavras.length);

    // a prancha, as linhas, a foto da armação por um instante, as cotas e a frase 3
    const fim = 1 - faixa(s, ...T.fim);
    prancha.style.opacity = suave(faixa(s, ...T.prancha)) * fim;   /* a grade se apaga junto, para o fundido começar limpo */
    quadro.style.opacity = (s > T.desenho ? 1 : 0) * fim;
    tracos.forEach((tr, i) => { tr.style.strokeDashoffset = tr.dataset.L * (1 - suave(faixa(s, T.linhas[0] + i * .02, T.linhas[1] + i * .02))); });
    const u = faixa(s, ...T.foto);
    foto.style.opacity = u > 0 && u < 1 ? (Math.sin(u * Math.PI) * .9).toFixed(3) : 0;
    const r = suave(faixa(s, ...T.cotas));
    cotas.forEach((c) => { if (c) c.style.opacity = r * fim; });   // no celular a lista N1/N2 fica fora do quadro: apaga junto
    legenda.style.opacity = suave(faixa(s, ...T.legenda));
    if (t > FIM) rolar.style.opacity = p1 > .02 ? 0 : .75;

    desenharMaquina(s);
    const voando = desenharPontos(s);
    const mexendo = Math.abs(alvo - atual) > 0 || (!acabou && tempoFixo === null) || inicio === null || voando;
    if (naTela && mexendo) pede();
  }
  const pede = () => { if (!rodando) { rodando = true; requestAnimationFrame(laco); } };
  const io = new IntersectionObserver((es) => {
    naTela = es[es.length - 1].isIntersecting;   // o aviso mais novo, não o mais velho
    if (naTela) { if (girou) medir(); pede(); return; }
    // saiu da entrada no meio da abertura (ex.: tocou em "Mandar o projeto" na barra de baixo): o menu volta já
    if (acabou || tempoFixo !== null) return;
    if (inicio !== null) pulaAbertura();
    else { raiz.classList.remove('en-montando'); if (menu) menu.style.opacity = ''; }
  });
  io.observe(entrada);
  addEventListener('scroll', () => { if (naTela) pede(); }, { passive: true });
  addEventListener('resize', pede);

  jogo = novoJogo(emPe());

  // ---------- conferência sem rolar (só no computador local; valor estranho é ignorado) ----------
  if (['localhost', '127.0.0.1'].includes(location.hostname)) {
    const q = new URLSearchParams(location.search);
    const prova = q.get('prova');
    const [qual, valor] = (prova || '').split(':');
    if (qual && document.getElementById(qual)) {
      document.querySelectorAll('main > section, main > .en-fundido, footer').forEach((s) => { if (s.id !== qual) s.style.display = 'none'; });
      if (qual === 'inicio') {
        let fr = valor && valor[0] === 's' ? parseFloat(valor.slice(1)) / TELAS : parseFloat(valor);
        if (!isFinite(fr)) fr = 0;
        entrada.style.height = '100vh';
        palco.style.position = 'relative';
        progresso = () => limitar(fr);
        atual = QUADROS_ABERTURA + faixa(fr * TELAS, ...T.filme) * (TOTAL - 1 - QUADROS_ABERTURA);
        tempoFixo = 99;
        acorda(); pedeMaquina();
      }
    }
    const relogio = parseFloat(q.get('abertura'));
    if (isFinite(relogio)) tempoFixo = relogio;
  }

  primeiraLeva(jogo);
  SINAIS.forEach((e) => addEventListener(e, sinal, { passive: true }));
  medir();
  pede();
  raiz.classList.add('en-pronta');           // o filme está montado: o js/abertura.js não precisa voltar à abertura parada
  // no computador (mouse, internet boa), o resto baixa sozinho depois do load, com a página parada; no celular, só quando a pessoa rola
  const ociosa = () => {
    if (matchMedia('(pointer: coarse)').matches || !palco.clientHeight) return;
    const vai = () => { acorda(); setTimeout(pedeMaquina, 2000); };
    if (window.requestIdleCallback) requestIdleCallback(vai, { timeout: 4000 }); else setTimeout(vai, 1500);
  };
  if (document.readyState === 'complete') ociosa(); else addEventListener('load', ociosa, { once: true });
})();
