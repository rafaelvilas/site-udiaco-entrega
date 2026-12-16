/* A ABERTURA DA PÁGINA INICIAL, parte 1: o que precisa ser decidido antes de a página aparecer. O filme do caminhão está em js/entrada.js;
   aqui só se decide se ele vai rodar (classes 'en-viva' e 'en-montando' no <html>) e se a página começa do topo. É o único script do site
   que segura a página: se esperasse os outros, a tela pularia. */
(function () {
  var d = document.documentElement, ve = function (q) { return window.matchMedia && matchMedia(q).matches; };
  if (ve('(prefers-reduced-motion: reduce)')) return;
  /* quem pediu economia de dados ou está em internet 2g/3g fica na abertura parada (1 quadro em vez de 181, mais a máquina e a foto);
     o Safari não informa a rede e segue com o filme, que só baixa o resto quando a pessoa rola */
  var rede = navigator.connection;
  if (rede && (rede.saveData || /2g|3g/.test(rede.effectiveType || ''))) return;
  /* a abertura parada (uma tela, frase, botão) é o padrão do css/entrada.css; o filme de 5,05 telas só existe com a classe 'en-viva',
     posta aqui, antes da primeira pintura (para a página não pular). Quem tem "reduzir movimento" fica sem ela. Se o js/entrada.js não
     chegar a rodar (falhou, internet caiu), a classe sai e a abertura volta a ser a parada, em vez de 6 telas de verde liso com o botão
     invisível. O entrada.js marca 'en-pronta' quando montou o filme. */
  d.classList.add('en-viva');
  /* a decisão é no DOMContentLoaded: o entrada.js é 'defer' e já rodou ali; se não marcou 'en-pronta', falhou, e a
     abertura parada aparece na hora, sem esperar. Só um arquivo que trava sem chegar segura o DOMContentLoaded: aos 15 s, ainda
     carregando, desiste do filme (se o entrada.js chegar depois, ele vê que não há 'en-viva' e não monta nada). */
  var semFilme = function () {   // sem filme, o menu também não espera a abertura montar (en-montando)
    if (d.classList.contains('en-pronta')) return;
    d.classList.remove('en-viva', 'en-montando');
    var m = document.getElementById('menu'); if (m) m.style.opacity = '';
  };
  document.addEventListener('DOMContentLoaded', semFilme);
  setTimeout(function () { if (document.readyState === 'loading') semFilme(); }, 15000);
  /* tipo da abertura: 'reload' (F5), 'back_forward' (voltar/avançar) ou 'navigate'; o performance.navigation cobre o Safari antigo */
  var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  var tipo = nav ? nav.type : (window.performance && performance.navigation ? ['navigate', 'reload', 'back_forward'][performance.navigation.type] : 'navigate');
  /* topo no F5 (mesmo com # no endereço, que o menu grava) e ao abrir sem #; o voltar e um link de fora com # seguem o navegador.
     Teste no Chrome: com a pessoa tendo rolado de verdade, o F5 restaurava a rolagem mesmo com scrollRestoration 'manual'
     posto aqui. Por isso a própria página volta ao topo até o load (e um pouco depois), enquanto a pessoa não fizer nenhum gesto.
     O 'manual' fica só até o primeiro gesto: depois volta a 'auto', para o voltar entre capítulos e entre páginas continuar
     voltando ao lugar. Não se troca ao sair da página: trocado ali, o F5 seguinte voltava ao meio. */
  /* quem clica em "Voltar aos produtos" na página da obra volta ao ponto onde estava, e não ao topo. A página da obra deixa o aviso
     'udiaco-rolar' ({y, t}) na memória da sessão; ele vale por 15 s, e quem rola é o js/inicio.js. */
  var volta = false;
  try { var r = JSON.parse(sessionStorage.getItem('udiaco-rolar')); volta = !!r && Date.now() - r.t < 15000 && tipo !== 'reload'; } catch (e) {}
  if (!volta && tipo !== 'back_forward' && (tipo === 'reload' || !location.hash)) {
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    /* A vigia que segura a página no topo solta em qualquer gesto: roda, toque, tecla, clique (também o do leitor de tela e o de voz),
       foco e troca de # no endereço. E dura pouco: 1,5 s depois de a página estar montada na primeira visita (o navegador não restaura
       rolagem numa visita nova), e até o load + 1 s só no F5, que é quando o Chrome restaura (com teto de 8 s). A volta ao topo é
       instantânea, sem a rolagem suave do site. */
    var mexeu = false, gestos = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'click', 'focusin', 'hashchange'];
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    var topo = function () {
      if (mexeu || !(window.scrollY || window.pageYOffset)) return;
      try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, 0); }
    };
    var para = function () { window.removeEventListener('scroll', topo); };
    var solta = function () {
      mexeu = true; para();
      if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
      gestos.forEach(function (ev) { window.removeEventListener(ev, solta, true); });
    };
    gestos.forEach(function (ev) { window.addEventListener(ev, solta, { capture: true, passive: true }); });
    topo();
    window.addEventListener('scroll', topo, { passive: true });
    if (tipo === 'reload') {
      document.addEventListener('DOMContentLoaded', topo);
      window.addEventListener('load', function () { topo(); setTimeout(function () { topo(); para(); }, 1000); });
      setTimeout(solta, 8000);   // o teto de 8 s vale de verdade: depois dele, nem o load puxa ao topo
    } else {
      document.addEventListener('DOMContentLoaded', function () { topo(); setTimeout(function () { topo(); para(); }, 1500); });
    }
  }
})();
/* Parte 2: o menu espera enquanto a abertura se monta. O entrada.js o solta aos 2 s, e ele volta sozinho em 5 s se aquele arquivo não
   rodar. */
(function () {
  var d = document.documentElement;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!d.classList.contains('en-viva')) return;   /* abertura parada (economia de dados, 2g/3g): nada a montar */
  if ((/[?&]prova=/.test(location.search) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) || location.hash) return;
  try { var r = JSON.parse(sessionStorage.getItem('udiaco-rolar')); if (r && Date.now() - r.t < 15000) return; } catch (e) {}   /* volta da obra: sem entrada */
  d.classList.add('en-montando');
  /* aos 5 s o menu volta de qualquer jeito, também a opacidade que o entrada.js escreve nele */
  setTimeout(function () { d.classList.remove('en-montando'); var m = document.getElementById('menu'); if (m) m.style.opacity = ''; }, 5000);
})();
