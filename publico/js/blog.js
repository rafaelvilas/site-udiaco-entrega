// A lista do blog. Os botões de assunto filtram a página sem recarregar.
// Sem JavaScript os botões nem aparecem (hidden no HTML) e a página mostra tudo: o destaque, os recentes e todos os textos por ano.
// Com um assunto escolhido, o destaque e os recentes saem, e a lista por ano abre só com os textos daquele assunto.
// O assunto também entra pelo endereço: /blog/#assunto-aco abre a lista já filtrada. O botão escreve o mesmo no endereço, para dar para
// copiar e mandar. Sem JavaScript, esse endereço mostra a lista inteira.
(() => {
'use strict';
const caixa = document.querySelector('.assuntos');
if (!caixa) return;
caixa.hidden = false;
const botoes = [...caixa.querySelectorAll('button')];
const topo = [...document.querySelectorAll('[data-some-no-filtro]')];
const anos = [...document.querySelectorAll('.ano')];
const aviso = document.getElementById('arquivoTitulo');
const tituloOriginal = aviso ? aviso.innerHTML : '';
const abertos = anos.map((d) => d.open);

function filtra(assunto) {
  botoes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.assunto === assunto)));
  const tudo = assunto === 'tudo';
  topo.forEach((el) => { el.hidden = !tudo; });
  let total = 0;
  anos.forEach((ano, i) => {
    let n = 0;
    ano.querySelectorAll('li').forEach((li) => {
      const mostra = tudo || li.dataset.assunto === assunto;
      li.hidden = !mostra;
      if (mostra) n++;
    });
    ano.hidden = n === 0;
    ano.querySelector('summary small').textContent = n === 1 ? '1 texto' : n + ' textos';
    ano.open = tudo ? abertos[i] : true;
    total += n;
  });
  if (aviso) aviso.innerHTML = tudo ? tituloOriginal : `${assuntoNome(assunto)}: ${total} ${total === 1 ? 'texto' : 'textos'}<span class="ponto">.</span>`;
}
const assuntoNome = (a) => botoes.find((b) => b.dataset.assunto === a)?.firstChild.textContent.trim() || a;

botoes.forEach((b) => b.addEventListener('click', () => {
  filtra(b.dataset.assunto);
  history.replaceState(null, '', b.dataset.assunto === 'tudo' ? location.pathname + location.search : `#${b.id}`);
  if (b.dataset.assunto !== 'tudo') document.getElementById('arquivo').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}));

const doEndereco = () => {
  const botao = botoes.find((b) => `#${b.id}` === location.hash);
  if (!botao) return;
  filtra(botao.dataset.assunto);
  caixa.scrollIntoView({ behavior: 'instant' });
};
addEventListener('hashchange', doEndereco);
doEndereco();
})();
