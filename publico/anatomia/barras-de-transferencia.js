// O movimento do desenho "Por dentro" (o quadro está no .html de mesmo nome). js/produto.js o liga quando a seção chega perto da tela.
(window.desenhos = window.desenhos || {})["barras-de-transferencia"] = function (document) {
'use strict';
const EX = [0.9012481479867347,0.6202308283735078], EZ = [0,-1.327872361931611];
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const g = (n) => svg.querySelector('[data-p="' + n + '"]');
const esq = g("esq"), dir = g("dir"), rodaEl = g("roda"), barrasEl = g("barras"), bainhasEl = g("bainhas");
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const mv = (el, dx, dz) => el.setAttribute("transform", "translate(" + (EX[0] * dx + EZ[0] * dz).toFixed(2) + " " + (EX[1] * dx + EZ[1] * dz).toFixed(2) + ")");
let com = true, x = -100, alvo = -100, abre = 0, abreAlvo = 0, t = 0, tour = !still.matches, ultimo = 0, quieto = 0, visivel = false, frame = 0;
const FASES = [ ["roda", true, 4.6, 1], ["dilata", true, 3.6, 0], ["roda", false, 4.6, -1] ];
function fase(tt) { let s = tt % FASES.reduce((a, f) => a + f[2], 0); for (const f of FASES) { if (s < f[2]) return [f, s / f[2]]; s -= f[2]; } return [FASES[0], 0]; }
const desce = (xr, lado) => { const d = Math.max(0, 1 - Math.abs(xr) / 70); return (lado === "esq" ? xr < 0 : xr >= 0) ? 8 * d : 0; };
function desenha() {
  let zE, zD;
  if (com) { const d = 1.6 * Math.max(0, 1 - Math.abs(x) / 70); zE = -d; zD = -d; }
  else { zE = -desce(x, "esq"); zD = -desce(x, "dir"); }
  mv(esq, 0, zE); mv(dir, abre, zD); mv(barrasEl, 0, com ? zE : 0); mv(bainhasEl, 0, com ? zE : 0);
  mv(rodaEl, x, x < 0 ? zE : zD);
  barrasEl.style.opacity = bainhasEl.style.opacity = com ? "1" : "0";
  let txt;
  if (abre > 0.3) txt = "a junta abre (retração, frio) e a barra desliza";
  else if (com) txt = "com barras: carga dividida, sem degrau";
  else txt = Math.abs(x) < 60 ? "sem barras: degrau na junta" : "sem barras: a roda vai cruzar a junta";
  if (readout.textContent !== txt) readout.textContent = txt;
}
function tick(agora) {
  const dt = ultimo ? Math.min((agora - ultimo) / 1000, 1 / 30) : 1 / 60; ultimo = agora;
  if (tour) {
    t += dt; const [f, s] = fase(t);
    if (f[0] === "roda") { com = f[1]; alvo = f[3] > 0 ? -100 + 200 * s : 100 - 200 * s; abreAlvo = 0; }
    else { com = true; alvo = 100; abreAlvo = 6 * Math.sin(Math.PI * Math.min(1, s * 1.15)); }
  }
  x += (alvo - x) * (1 - Math.exp(-dt / 0.12)); abre += (abreAlvo - abre) * (1 - Math.exp(-dt / 0.25));
  desenha();
  frame = visivel ? requestAnimationFrame(tick) : 0;
}
const roda = () => { if (!frame && visivel) { ultimo = 0; frame = requestAnimationFrame(tick); } };
const mexeu = () => { tour = false; clearTimeout(quieto); quieto = setTimeout(() => { tour = !still.matches; roda(); }, 6000); roda(); };
stage.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; mexeu(); const b = svg.getBoundingClientRect(); alvo = -105 + 210 * Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)); abreAlvo = 0; });
stage.addEventListener("click", () => { mexeu(); com = !com; });
stage.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") alvo = Math.min(105, alvo + 15); else if (e.key === "ArrowLeft") alvo = Math.max(-105, alvo - 15);
  else if (e.key === " " || e.key === "Enter") com = !com; else return;
  e.preventDefault(); mexeu();
});
new IntersectionObserver((es) => { visivel = es[es.length - 1].isIntersecting; if (visivel) roda(); }).observe(stage);
if (still.matches) { tour = false; x = alvo = -20; }
desenha();
};
