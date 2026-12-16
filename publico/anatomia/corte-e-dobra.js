// O movimento do desenho "Por dentro" (o quadro está no .html de mesmo nome). js/produto.js o liga quando a seção chega perto da tela.
(window.desenhos = window.desenhos || {})["corte-e-dobra"] = function (document) {
'use strict';
const Q = [["barra reta chegando à tesoura",500],["corte: a barra sai com 110 cm",90],["corte: a barra sai com 110 cm",90],["corte: a barra sai com 110 cm",90],["corte: a barra sai com 110 cm",90],["corte: a barra sai com 110 cm",90],["corte: a barra sai com 110 cm",450],["avança até a dobra 1",90],["avança até a dobra 1",90],["avança até a dobra 1",90],["dobra 1 de 5: 135°",85],["dobra 1 de 5: 135°",85],["dobra 1 de 5: 135°",85],["dobra 1 de 5: 135°",85],["dobra 1 de 5: 135°",85],["dobra 1 de 5: 135°",85],["dobra 1 de 5: 135°",380],["avança até a dobra 2",90],["avança até a dobra 2",90],["avança até a dobra 2",90],["dobra 2 de 5: 90°",85],["dobra 2 de 5: 90°",85],["dobra 2 de 5: 90°",85],["dobra 2 de 5: 90°",85],["dobra 2 de 5: 90°",380],["avança até a dobra 3",90],["avança até a dobra 3",90],["avança até a dobra 3",90],["dobra 3 de 5: 90°",85],["dobra 3 de 5: 90°",85],["dobra 3 de 5: 90°",85],["dobra 3 de 5: 90°",85],["dobra 3 de 5: 90°",380],["avança até a dobra 4",90],["avança até a dobra 4",90],["avança até a dobra 4",90],["dobra 4 de 5: 90°",85],["dobra 4 de 5: 90°",85],["dobra 4 de 5: 90°",85],["dobra 4 de 5: 90°",85],["dobra 4 de 5: 90°",380],["avança até a dobra 5",90],["avança até a dobra 5",90],["avança até a dobra 5",90],["dobra 5 de 5: 135°",85],["dobra 5 de 5: 135°",85],["dobra 5 de 5: 135°",85],["dobra 5 de 5: 135°",85],["dobra 5 de 5: 135°",85],["dobra 5 de 5: 135°",85],["estribo pronto: 15 × 35 cm, ganchos a 135°",1800]];
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const gs = [...svg.querySelectorAll("[data-q]")];
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
let i = 0, visivel = false, timer = 0, pausa = false;
function mostra(n) { gs[i].style.display = "none"; i = (n + gs.length) % gs.length; gs[i].style.display = ""; if (readout.textContent !== Q[i][0]) readout.textContent = Q[i][0]; }
function anda() { clearTimeout(timer); if (!visivel || pausa) return; timer = setTimeout(() => { mostra(i + 1); anda(); }, Q[i][1]); }
stage.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; pausa = true; clearTimeout(timer); const b = svg.getBoundingClientRect(); mostra(Math.floor(Math.min(0.999, Math.max(0, (e.clientX - b.left) / b.width)) * gs.length)); });
stage.addEventListener("pointerleave", () => { pausa = false; anda(); });
stage.addEventListener("click", () => { pausa = !pausa; anda(); });
stage.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") mostra(i + 1); else if (e.key === "ArrowLeft") mostra(i - 1); else return; e.preventDefault(); pausa = true; clearTimeout(timer); });
new IntersectionObserver((es) => { visivel = es[es.length - 1].isIntersecting; anda(); }).observe(stage);
if (still.matches) { pausa = true; mostra(gs.length - 1); }
};
