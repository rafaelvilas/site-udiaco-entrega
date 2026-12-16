// A página "Trabalhe conosco". Só entra quando o envio do currículo está ligado (conteudo/contatos.json, curriculo.envio). Depois do padrao.js.
// 1) "Candidatar-se" já escolhe a vaga (e a unidade dela) no formulário; 2) o formulário confere cada campo antes de enviar, com a
// mensagem do erro embaixo do campo; 3) o envio vai pelo navegador (a foto grande vai reduzida) e a página mostra o que o receptor
// respondeu. Sem JavaScript, quem confere os obrigatórios é o próprio navegador (o HTML não tem "novalidate").
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const form = $('#tcForm');
if (!form) return;

form.noValidate = true;   // daqui em diante, a conferência é a desta página, com a frase embaixo de cada campo
const LIMITE_MB = 5;
const FOTO_MAX_MB = 25;   // foto até esse tamanho passa: é reduzida antes do envio (foto de celular costuma ter de 3 a 12 MB)
const TIPOS = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png'];
const FOTOS = ['jpg', 'jpeg', 'png'];
const extensao = f => (f.name.split('.').pop() || '').toLowerCase();
const mb = n => (n / 1048576).toFixed(1).replace('.', ',');
const campos = {
  nome: $('#tcNome'), celular: $('#tcCelular'), email: $('#tcEmail'), unidade: $('#tcUnidade'),
  vaga: $('#tcVaga'), curriculo: $('#tcCurriculo'), aceite: $('#tcAceite')
};
const resposta = $('#tcResposta'), botao = $('#tcBotao'), tempo = $('#tcTempo');

/* 1. CANDIDATAR-SE: escolhe a vaga no campo "Vaga" e, se a unidade ainda estiver em branco, a unidade da vaga. O link segue para
   #enviar sozinho (o padrao.js cuida do pulo). */
const escolhe = (sel, valor) => {
  const op = [...sel.options].find(o => o.value === valor || o.value.startsWith(valor + ' ('));      // a unidade vem sem o estado: "Resende"
  if (op) { sel.value = op.value; limpa(sel); }
};
$$('a[data-vaga]').forEach(a => a.addEventListener('click', () => {
  escolhe(campos.vaga, a.dataset.vaga);
  if (a.dataset.unidade && !campos.unidade.value) escolhe(campos.unidade, a.dataset.unidade);
}));

/* 2. CONFERIR. Cada regra devolve a frase do erro, ou '' se está certo. */
const digitos = s => s.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');   // tira o +55 do Brasil, se a pessoa escreveu
const regras = {
  nome: c => { const v = c.value.trim(); return v.length >= 3 && /\p{L}/u.test(v) ? '' : 'Escreva o seu nome completo.'; },
  celular: c => { const d = digitos(c.value); return /^[1-9][1-9]\d{8,9}$/.test(d) ? '' : 'Escreva o celular com DDD. Por exemplo: (11) 90000-0000.'; },
  email: c => { const v = c.value.trim(); return !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Confira o e-mail, ou deixe o campo em branco.'; },
  unidade: c => c.value ? '' : 'Escolha a unidade mais perto de você.',
  vaga: c => c.value ? '' : 'Escolha a vaga, ou o banco de talentos.',
  curriculo: c => {
    const f = c.files && c.files[0];
    if (!f) return 'Anexe o currículo.';
    const ext = extensao(f);
    if (!TIPOS.includes(ext)) return 'O currículo precisa ser PDF, Word (DOC ou DOCX) ou foto (JPG ou PNG).';
    if (!f.size) return 'O arquivo está vazio. Escolha outro.';
    const max = FOTOS.includes(ext) ? FOTO_MAX_MB : LIMITE_MB;
    if (f.size > max * 1048576) return `O arquivo tem ${mb(f.size)} MB e o limite é ${LIMITE_MB} MB. Uma foto menor ou um PDF resolve.`;
    return '';
  },
  aceite: c => c.checked ? '' : 'Para enviar, marque que leu o aviso de privacidade.'
};
const erroDe = c => document.getElementById(c.id + 'Erro');
function mostra(c, msg) {
  const p = erroDe(c);
  if (msg) { c.setAttribute('aria-invalid', 'true'); if (p) { p.textContent = msg; p.hidden = false; } }
  else limpa(c);
}
function limpa(c) {
  c.removeAttribute('aria-invalid');
  const p = erroDe(c); if (p) { p.hidden = true; p.textContent = ''; }
}
let tentou = false;   // depois da primeira tentativa, cada campo se confere de novo ao ser corrigido
Object.entries(campos).forEach(([nome, c]) => {
  if (!c) return;
  const ev = c.type === 'checkbox' || c.type === 'file' || c.tagName === 'SELECT' ? 'change' : 'input';
  c.addEventListener(ev, () => { if (tentou || c.hasAttribute('aria-invalid')) mostra(c, regras[nome](c)); });
});
function confere() {
  let primeiro = null;
  Object.entries(campos).forEach(([nome, c]) => {
    if (!c) return;
    const msg = regras[nome](c);
    mostra(c, msg);
    if (msg && !primeiro) primeiro = c;
  });
  return primeiro;
}

/* A FOTO GRANDE vai reduzida: até 2000 px no lado maior, em JPEG. Se o navegador não souber reduzir, vai como está. */
async function reduz(f) {
  if (!FOTOS.includes(extensao(f)) || f.size <= 1.5 * 1048576 || !window.createImageBitmap) return f;
  try {
    const img = await createImageBitmap(f, { imageOrientation: 'from-image' });
    const esc = Math.min(1, 2000 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);   // PNG transparente não fica preto
    ctx.drawImage(img, 0, 0, c.width, c.height);
    if (img.close) img.close();
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82));
    if (!blob || blob.size >= f.size) return f;
    return new File([blob], f.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch (e) { return f; }
}

/* 3. A RESPOSTA, montada com textContent (nada do que vem de fora vira HTML) */
function responde(tipo, titulo, linhas, telefones) {
  resposta.replaceChildren();
  resposta.className = 'tc-resposta ' + tipo;
  const h = document.createElement('h3'); h.textContent = titulo; resposta.append(h);
  linhas.forEach(t => { const p = document.createElement('p'); p.textContent = t; resposta.append(p); });
  if (telefones) {
    const ul = document.createElement('ul');
    const unid = (campos.unidade.value || '').split(' (')[0];
    const tels = $$('.rodape-unid a[href^="tel:"]').map(a => ({ href: a.getAttribute('href'), texto: a.textContent.trim(), unidade: a.dataset.unidade }));
    tels.sort((a, b) => (b.texto.startsWith(unid) && unid ? 1 : 0) - (a.texto.startsWith(unid) && unid ? 1 : 0));
    tels.forEach(t => {
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = t.href; a.textContent = t.texto; a.dataset.unidade = t.unidade; li.append(a); ul.append(li);
    });
    resposta.append(ul);
  }
  resposta.hidden = false;
  resposta.focus({ preventScroll: true });
  resposta.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

form.addEventListener('submit', async ev => {
  ev.preventDefault();
  tentou = true;
  const errado = confere();
  if (errado) {
    resposta.hidden = true;
    errado.focus();
    return;
  }
  botao.disabled = true;
  const textoBotao = botao.textContent;
  botao.textContent = 'Enviando…';
  const arquivo = await reduz(campos.curriculo.files[0]);
  if (arquivo.size > LIMITE_MB * 1048576) {
    botao.disabled = false; botao.textContent = textoBotao;
    mostra(campos.curriculo, `O arquivo tem ${mb(arquivo.size)} MB e o limite é ${LIMITE_MB} MB. Uma foto menor ou um PDF resolve.`);
    campos.curriculo.focus();
    return;
  }
  const dados = new FormData(form);
  dados.set('curriculo', arquivo, arquivo.name);
  if (tempo) dados.set('tempo', String(Math.round(performance.now())));   // há quanto tempo a página está aberta
  const corta = new AbortController();
  const relogio = setTimeout(() => corta.abort(), 180000);   // 3 minutos: 5 MB num 3G fraco demora
  try {
    const r = await fetch(form.action, { method: 'POST', body: dados, headers: { Accept: 'application/json' }, signal: corta.signal, credentials: 'same-origin' });
    const volta = await r.json().catch(() => ({})) || {};      // servidor com defeito pode responder uma página em vez de JSON
    if (r.ok && volta.ok) {
      const detail = { evento: 'candidatura_enviada', detalhe: dados.get('vaga'), unidade: dados.get('unidade').split(' (')[0] };   // só a vaga e a unidade, nada da pessoa
      form.reset();
      Object.values(campos).forEach(c => c && limpa(c));
      tentou = false;
      document.dispatchEvent(new CustomEvent('udi:medir', { detail }));   // com o formulário já vazio: só agora a medição pode carregar (js/medicao.js)
      responde('ok', 'Recebemos o seu currículo.', ['Ele foi para o RH da Udiaço. Se o seu perfil combinar com uma vaga, o RH pode chamar você pelo celular que você informou.']);
    } else {
      const motivo = typeof volta.erro === 'string' && volta.erro.length < 300 ? volta.erro : 'Algo deu errado no envio.';
      responde('falha', 'O currículo não foi enviado.', [motivo, 'Confira e tente de novo, ou ligue para a unidade mais perto e peça o contato do RH:'], true);
    }
  } catch (e) {
    responde('falha', 'O currículo não foi enviado.', ['Não foi possível falar com o servidor agora (a internet caiu ou demorou demais).', 'Tente de novo em alguns minutos, ou ligue para a unidade mais perto e peça o contato do RH:'], true);
  } finally {
    clearTimeout(relogio);
    botao.disabled = false;
    botao.textContent = textoBotao;
  }
});
})();
