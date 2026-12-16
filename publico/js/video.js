// Como o site toca vídeo. Carregado antes de inicio.js e de produto.js, nas páginas que têm vídeo.
// O vídeo toca enquanto baixa, pelo endereço direto. A exceção é o Safari (no iPhone, todo navegador é o Safari por dentro): ele só toca
// um vídeo se o servidor souber mandar o arquivo em pedaços, e muita hospedagem manda sempre inteiro. Lá, o vídeo ficava parado. Por isso,
// só no Safari, o site pergunta antes: pede dois bytes. Se vierem os dois, o endereço direto serve; se vier o arquivo todo, ele é tocado
// da memória do navegador, que funciona em qualquer hospedagem. E, em qualquer navegador, se um jeito falhar o site tenta o outro; se os
// dois falharem, o erro chega à página, que deixa a foto de capa no lugar.
//
// tocaVideo(v) liga e toca o <video>. Quem chama diz o que quer nos atributos do próprio vídeo:
//   data-src        o endereço do arquivo;
//   data-quer       '1' enquanto o vídeo deve estar tocando; vazio se a pessoa pausou;
//   data-longe      presente enquanto o vídeo está fora da tela (o que termina de baixar longe da tela não começa a tocar sozinho).
// E aqui se escreve data-baixando, enquanto o vídeo não pode tocar ainda; a cada mudança, o vídeo recebe o evento 'baixando'.
(() => {
'use strict';
const SAFARI = /^Apple/.test(navigator.vendor);
let emPedacos = !SAFARI;          // já se sabe que o endereço direto serve? (uma resposta vale para todos os vídeos da página)
const tentados = new WeakMap();   // de cada vídeo, o que já se tentou: 'direto', 'memoria'

const toca = (v) => { if (v.dataset.quer && v.dataset.longe === undefined) v.play().catch(() => {}); };
const liga = (v, jeito, endereco) => { tentados.get(v).add(jeito); v.src = endereco; toca(v); };
const baixando = (v, sim) => { if (sim) v.dataset.baixando = ''; else delete v.dataset.baixando; v.dispatchEvent(new Event('baixando')); };

const daMemoria = async (v, resposta) => {
  baixando(v, true);
  try {
    const r = resposta || await fetch(v.dataset.src);
    if (!r.ok) throw new Error(r.status);
    liga(v, 'memoria', URL.createObjectURL(await r.blob()));
  } catch {
    tentados.get(v).add('memoria');
    if (tentados.get(v).has('direto')) v.dispatchEvent(new Event('error')); else liga(v, 'direto', v.dataset.src);
  }
  baixando(v, false);
};

const pergunta = async (v) => {
  baixando(v, true);
  let r;
  try { r = await fetch(v.dataset.src, { headers: { Range: 'bytes=0-1' } }); } catch { /* sem resposta: tenta o endereço direto */ }
  if (r && r.status === 200) { daMemoria(v, r); return; }
  emPedacos = !!r && r.status === 206;
  liga(v, 'direto', v.dataset.src);
  baixando(v, false);
};

window.tocaVideo = (v) => {
  if (v.dataset.baixando !== undefined) return;          // toca sozinho quando chegar, se a pessoa ainda quiser
  if (v.getAttribute('src')) { toca(v); return; }        // já ligado: toca na hora, dentro do toque da pessoa
  if (!tentados.has(v)) {
    tentados.set(v, new Set());
    v.addEventListener('error', (e) => {
      const ja = tentados.get(v);
      if (ja.has('direto') && ja.has('memoria')) return;
      e.stopImmediatePropagation();
      if (ja.has('direto')) daMemoria(v); else liga(v, 'direto', v.dataset.src);
    }, { capture: true });
  }
  if (emPedacos) liga(v, 'direto', v.dataset.src); else pergunta(v);
};
})();
