// As regras de cada arquivo de conteudo/, um por função. Os campos que cada bloco aceita estão em formatos.mjs; aqui fica o que liga uma
// coisa a outra: a foto existe? o produto citado existe? o grupo é um dos que a página tem?
// Cada função recebe os dados, as ferramentas de conferente.mjs (c) e o que já se sabe dos outros arquivos.
import { SITE } from './caminhos.mjs';
import { vazio } from './conferente.mjs';
import { FIXO_OU_CELULAR, TELEFONE } from './contatos.mjs';
import { FORMATOS } from './formatos.mjs';
import { RECEPTOR } from './hospedagem.mjs';

const EXEMPLO = '(11) 4189-9144';
const EMAIL = /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/;
const EMPRESA = { textos: ['nome', 'razaoSocial', 'cnpj', 'enderecoLegal', 'cep', 'areaDeEntrega'], numeros: ['desde', 'pessoas', 'caminhoes'] };
const SAIU = 'Se o produto saiu do site,';

export function confereContatos(dados, c) {
  c.bloco(dados, 'contatos', 'o arquivo');
  if (!vazio(dados.whatsapp) && !FIXO_OU_CELULAR.test(dados.whatsapp)) c.erro(`"whatsapp" precisa estar no formato ${EXEMPLO} (está "${dados.whatsapp}").`);
  const telefone = (numero, quem) => { if (!vazio(numero) && !TELEFONE.test(numero)) c.erro(`${quem} precisa estar no formato ${EXEMPLO}, ou 0800 123 4567 se for desse tipo (está "${numero}").`); };
  telefone(dados.telefone, '"telefone"');
  for (const u of c.blocos(dados, 'unidades', 'dos contatos', 'unidade', (x) => `a unidade "${x.nome ?? '?'}"`, { vazia: false })) telefone(u.telefone, `o telefone de ${u.nome}`);
  for (const r of c.blocos(dados, 'redes', 'dos contatos', 'rede', (x) => `a rede "${x.nome ?? '?'}"`)) if (!/^https:\/\//.test(r.endereco ?? '')) c.erro(`o endereço da rede "${r.nome ?? '?'}" precisa começar com https://.`);
  for (const e of c.blocos(dados, 'emails', 'dos contatos', 'email', (x) => `o e-mail "${x.nome ?? '?'}"`)) if (!EMAIL.test(e.endereco ?? '')) c.erro(`o e-mail "${e.endereco ?? ''}" não parece um e-mail.`);
  if (c.bloco(dados.curriculo, 'curriculo', '"curriculo"')) {
    const { envio, email } = dados.curriculo;
    if (typeof envio !== 'string') c.erro('falta "curriculo": { "envio": "", "email": "" }.');
    else if (envio && envio !== RECEPTOR && !/^https:\/\/[\w./~:-]+$/.test(envio)) c.erro(`curriculo.envio liga o formulário do currículo. Só vale "${RECEPTOR}", que é o programa deste site, ou o endereço inteiro, com https://, de um serviço de formulários (está "${envio}").`);
    else if (envio === RECEPTOR && vazio(email)) c.erro('com curriculo.envio ligado, falta curriculo.email: é para ele que o site manda cada currículo.');
    if (!vazio(email) && !EMAIL.test(email)) c.erro(`curriculo.email precisa ser um e-mail só, como rh@exemplo.com.br (está "${email}").`);
  }
  const mensagens = dados.mensagensDoWhatsapp, { sim: doSite } = FORMATOS.mensagens, nova = ([n]) => !doSite.includes(n) && !n.startsWith('_');
  if (mensagens === null || typeof mensagens !== 'object') { c.bloco(mensagens, 'mensagens', '"mensagensDoWhatsapp"'); return; }
  c.bloco(Object.fromEntries(Object.entries(mensagens).filter((m) => !nova(m))), 'mensagens', '"mensagensDoWhatsapp"');
  // a mensagem a mais, de uma página ou campanha, vira o link {{conversa.natal}}
  for (const [n, texto] of Object.entries(mensagens).filter(nova)) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(n)) c.erro(`a mensagem "${n}" de "mensagensDoWhatsapp" precisa de um nome com letras minúsculas sem acento, números e hífen.`);
    if (vazio(texto)) c.erro(`a mensagem "${n}" de "mensagensDoWhatsapp" está em branco.`); else c.texto(texto, n, 'mensagensDoWhatsapp');
  }
}

export function confereEmpresa(dados, c) {
  // aqui campo a mais é permitido: vira uma marca nova, como {{empresa.certificado}}
  for (const n of [...EMPRESA.textos, ...EMPRESA.numeros]) if (vazio(dados[n])) c.erro(`falta "${n}".`);
  for (const [n, valor] of Object.entries(dados)) if (!n.startsWith('_') && !EMPRESA.numeros.includes(n)) c.texto(valor, n, 'empresa.json');
  for (const n of EMPRESA.numeros) c.numero(dados[n], n, 'empresa.json');
}

export function confereMenu(dados, c, { idsDosProdutos }) {
  c.bloco(dados, 'menu', 'o arquivo');
  c.blocos(dados, 'menu', 'do arquivo', 'itemDoMenu', (x) => `o item "${x.texto ?? '?'}" de "menu"`);
  c.blocos(dados, 'rodape', 'do arquivo', 'itemDoRodape', (x) => `o item "${x.texto ?? '?'}" de "rodape"`);
  for (const id of c.textos(dados, 'produtosNoRodape', 'do arquivo')) if (!idsDosProdutos.has(id)) c.erro(`produtosNoRodape cita "${id}", que não é o id de nenhum produto. ${SAIU} tire-o desta lista.`);
}

/** Devolve o conjunto dos ids dos produtos. */
export function confereProdutos(dados, c, { fotos, arquivos }) {
  c.bloco(dados, 'produtos', 'o arquivo');
  const foto = (nome, quem) => { if (!vazio(nome) && !fotos.tem(nome)) c.erro(`${quem} usa a foto "${nome}", mas ${fotos.falta(nome)}`); };
  const arquivo = (endereco, quem) => { if (!arquivos.has(endereco)) c.erro(`${quem} precisa de publico${endereco}, que não existe.`); };
  const video = (nome, quem) => { if (!vazio(nome)) ['mp4', 'webp'].forEach((tipo) => arquivo(`/video/celular/${nome}.${tipo}`, quem)); };
  const passos = (dono, quem) => c.blocos(dono, 'passos', `de ${quem}`, 'passo', (x) => `o passo "${x.titulo ?? '?'}" de ${quem}`, { vazia: false });

  const jeitos = dados.como ?? {};
  for (const [nome, jeito] of Object.entries(jeitos)) {
    const quem = `"como" → ${nome}`;
    if (c.bloco(jeito, 'como', quem)) { passos(jeito, quem); video(jeito.video, quem); }
  }
  const comuns = dados.perguntasComuns ?? {};
  for (const [nome, pergunta] of Object.entries(comuns)) c.bloco(pergunta, 'pergunta', `"perguntasComuns" → ${nome}`);

  const grupos = c.blocos(dados, 'gruposDaInicial', 'do arquivo', 'grupoDaInicial', (x) => `o grupo "${x.titulo ?? '?'}" de gruposDaInicial`).map((g) => g.titulo);
  const naLista = (item, quem) => {
    if (!grupos.includes(item.grupo)) c.erro(`${quem} está no grupo "${item.grupo ?? ''}" da inicial. Os que existem: ${grupos.join(', ')}.`);
    if (typeof item.ordem !== 'number') c.erro(`${quem} precisa da "ordem" na lista da inicial: um número, sem aspas.`);
    foto(item.foto, quem);
  };
  for (const p of c.blocos(dados, 'soNaInicial', 'do arquivo', 'pecaSoNaInicial', (x) => `a peça "${x.nome ?? '?'}" de soNaInicial`)) naLista(p, `a peça "${p.nome}"`);

  const nomeDe = (p) => `o produto "${p.id ?? p.nome ?? '?'}"`;
  const produtos = c.blocos(dados, 'produtos', 'do arquivo', 'produto', nomeDe, { vazia: false });
  const todos = c.ids(produtos, 'dos produtos');
  for (const p of produtos) {
    const quem = nomeDe(p);
    if (p.como && !jeitos[p.como]) c.erro(`${quem} tem como: "${p.como}". Os que existem: ${Object.keys(jeitos).join(', ')}.`);
    foto(p.foto, quem);
    if (!vazio(p.fotoRecorte) && !/^\d{1,3}% \d{1,3}%$/.test(p.fotoRecorte)) c.erro(`"fotoRecorte" de ${quem} precisa ser como "50% 90%": quanto da esquerda e quanto do alto (está "${p.fotoRecorte}").`);
    video(p.video, quem);
    if (!vazio(p.video) && vazio(p.videoLegenda)) c.erro(`${quem} tem vídeo próprio e precisa da "videoLegenda" dele.`);
    if (p.passos !== undefined) passos(p, quem);
    if (p.etiqueta !== undefined) c.blocos(p, 'etiqueta', `de ${quem}`, 'linhaDaEtiqueta', (x) => `a linha "${x.campo ?? '?'}" da etiqueta de ${quem}`);
    if (arquivos.has(`/video/lacos/${p.id}.mp4`)) arquivo(`/video/lacos/${p.id}.jpg`, `${quem} (vídeo em 3D)`);
    if (p.desenho !== undefined && c.bloco(p.desenho, 'desenho', `o desenho de ${quem}`)) ['html', 'js'].forEach((t) => arquivo(`/anatomia/${p.id}.${t}`, quem));
    for (const g of c.blocos(p, 'galeria', `de ${quem}`, 'fotoDaGaleria', (x) => `a foto "${x.foto ?? '?'}" da galeria de ${quem}`)) foto(g.foto, quem);
    const citadas = Array.isArray(p.perguntas) ? p.perguntas.filter((q) => typeof q === 'string') : [];
    for (const nome of citadas) if (!comuns[nome]) c.erro(`${quem} cita a pergunta "${nome}", que não está em perguntasComuns. As que existem: ${Object.keys(comuns).join(', ')}.`);
    c.blocos({ perguntas: Array.isArray(p.perguntas) ? p.perguntas.filter((q) => typeof q !== 'string') : p.perguntas }, 'perguntas', `de ${quem}`, 'pergunta', (x) => `a pergunta "${x.pergunta ?? '?'}" de ${quem}`);
    for (const r of c.textos(p, 'relacionados', `de ${quem}`)) if (!todos.has(r)) c.erro(`${quem} tem "${r}" em relacionados, e esse id não existe. ${SAIU} troque por outro.`);
    if (p.naInicial !== undefined && c.bloco(p.naInicial, 'naInicial', `"naInicial" de ${quem}`) && p.naInicial.aparece) naLista(p.naInicial, quem);
  }
  return todos;
}

export function confereObra(dados, c, { fotos, arquivos, idsDosProdutos }) {
  c.bloco(dados, 'obra', 'o arquivo');
  const fichas = dados.produtos ?? {};
  const paradas = c.blocos(dados, 'paradas', 'do arquivo', 'parada', (x) => `a parada "${x.id ?? '?'}"`, { vazia: false });
  const idsDasParadas = c.ids(paradas, 'das paradas');
  for (const p of paradas) {
    const quem = `a parada "${p.id}"`, dePerto = p.perto !== undefined && c.bloco(p.perto, 'perto', `"perto" de ${quem}`);
    if (!Array.isArray(p.regiao) || p.regiao.length !== 4) c.erro(`"regiao" de ${quem} precisa ser [esquerda, alto, direita, baixo].`);
    for (const ponto of c.blocos(p, 'pontos', `de ${quem}`, 'ponto', (x) => `o ponto "${x.produto ?? x.parada ?? '?'}" de ${quem}`)) {
      if (vazio(ponto.produto) === vazio(ponto.parada)) c.erro(`${quem} tem um ponto (x ${ponto.x}, y ${ponto.y}) que precisa dizer para onde leva: "produto" ou "parada", um dos dois.`);
      if (ponto.parada && !idsDasParadas.has(ponto.parada)) c.erro(`${quem} aponta para a parada "${ponto.parada}", que não existe.`);
      if (ponto.produto && !fichas[ponto.produto]) c.erro(`${quem} mostra "${ponto.produto}", que não tem ficha em "produtos". Faça a ficha ou tire o ponto (aqui e em perto.pontos).`);
      if (ponto.produto && dePerto && !p.perto.pontos?.[ponto.produto]) c.erro(`${quem} não diz onde fica "${ponto.produto}" na foto de perto (perto.pontos).`);
    }
    for (const l of dePerto ? [1280, 1920, 2560] : []) if (!arquivos.has(`/img/obra/${p.perto.foto}-${l}.webp`)) c.erro(`${quem} precisa de publico/img/obra/${p.perto.foto}-${l}.webp, que não existe.`);
  }
  for (const [id, f] of Object.entries(fichas)) {
    const quem = `a ficha "${id}"`;
    if (!c.bloco(f, 'ficha', quem)) continue;
    if (!vazio(f.pagina) && !idsDosProdutos.has(f.pagina)) {
      c.erro(`${quem} leva à página "${f.pagina}", que não é o id de nenhum produto. ${SAIU} escolha: a peça continua na obra, sem página (deixe "pagina": "" e escreva "nome" e "foto" na ficha); ou sai da obra também (apague a ficha e os pontos dela nas paradas).`);
    } else for (const n of vazio(f.pagina) ? ['nome', 'foto'] : []) if (vazio(f[n])) c.erro(`${quem} não tem página de produto: escreva "${n}" nela.`);
    if (!vazio(f.foto) && !fotos.tem(f.foto)) c.erro(`${quem} usa a foto "${f.foto}", mas ${fotos.falta(f.foto)}`);
    if (!['projeto', 'estoque'].includes(f.grupo)) c.erro(`${quem} tem grupo "${f.grupo}". Use "projeto" ou "estoque".`);
  }
}

export function confereVagas(dados, c, { contatos }) {
  c.bloco(dados, 'vagas', 'o arquivo');
  const unidades = (Array.isArray(contatos.unidades) ? contatos.unidades : []).map((u) => u?.nome);
  if (c.bloco(dados.textos, 'textosDasVagas', '"textos"')) for (const jeito of ['comFormulario', 'porEmail', 'porTelefone']) c.bloco(dados.textos[jeito], 'frasesDasVagas', `"textos" → ${jeito}`);
  const nomeDe = (v) => `a vaga "${v.titulo ?? v.id ?? '?'}"`;
  const vagas = c.blocos(dados, 'vagas', 'do arquivo', 'vaga', nomeDe);
  c.ids(vagas, 'das vagas');
  for (const v of vagas) {
    const quem = nomeDe(v);
    if (!vazio(v.unidade) && !unidades.includes(v.unidade)) c.erro(`${quem} está na unidade "${v.unidade}". As que existem em contatos.json: ${unidades.join(', ')}.`);
    if (v.linhas !== undefined) c.textos(v, 'linhas', `de ${quem}`);
    for (const b of v.blocos === undefined ? [] : c.blocos(v, 'blocos', `de ${quem}`, 'blocoDaVaga', (x) => `o bloco "${x.titulo ?? '?'}" de ${quem}`)) if (b.itens !== undefined) c.textos(b, 'itens', `do bloco "${b.titulo}" de ${quem}`);
  }
}

export function confereBlog(dados, c, { fotos, idsDosProdutos }) {
  c.bloco(dados, 'blog', 'o arquivo');
  c.ids(c.blocos(dados, 'assuntos', 'do blog', 'assunto', (x) => `o assunto "${x.id ?? '?'}"`, { vazia: false }), 'dos assuntos');
  for (const t of c.blocos(dados, 'naInicial', 'do blog', 'textoNaInicial', (x) => `o texto "${x.texto ?? '?'}" da página inicial`)) {
    if (!vazio(t.foto) && !fotos.tem(t.foto)) c.erro(`o texto "${t.texto}" da página inicial usa a foto "${t.foto}", mas ${fotos.falta(t.foto)}`);
  }
  if (c.bloco(dados.etiqueta, 'etiquetaDoBlog', '"etiqueta"')) for (const id of c.textos(dados.etiqueta, 'pecas', 'da etiqueta')) if (!idsDosProdutos.has(id)) c.erro(`a etiqueta cita a peça "${id}", que não é o id de nenhum produto. ${SAIU} troque por outro.`);
}

export function confereMedicao(dados, c) {
  c.bloco(dados, 'medicao', 'o arquivo');
  const simOuNao = (valor, nome) => { if (typeof valor !== 'boolean') c.erro(`"${nome}" precisa ser true ou false, sem aspas (está ${JSON.stringify(valor) ?? 'faltando'}).`); };
  simOuNao(dados.ligada, 'ligada');
  if (dados.ligada && !/^GTM-[A-Z0-9]+$/.test(dados.gerenciadorDeTags ?? '')) c.erro(`"gerenciadorDeTags" é o código que começa com GTM-, escrito no alto da tela do Gerenciador de Tags do Google (está "${dados.gerenciadorDeTags ?? ''}"). O código do Analytics, que começa com G-, fica dentro dele.`);

  const casa = new URL(SITE).hostname, oficiais = c.textos(dados, 'enderecosOficiais', 'do arquivo');
  if (!oficiais.includes(casa)) c.erro(`"enderecosOficiais" precisa ter "${casa}", sem https:// e sem barra: é o endereço do site no package.json. Sem ele, a medição não liga em lugar nenhum.`);
  for (const e of oficiais.filter((x) => ![casa, `www.${casa}`].includes(x))) c.erro(`"enderecosOficiais" tem "${e}", que não é o endereço do site. Endereço de prova fica de fora de propósito: visita de teste sujaria os números.`);

  if (c.bloco(dados.aviso, 'avisoDeCookies', '"aviso"')) {
    for (const opcao of ['estatistica', 'anuncios']) c.bloco(dados.aviso[opcao], 'opcaoDoAviso', `"aviso" → ${opcao}`);
    for (const n of ['versao', 'validadeEmMeses']) if (typeof dados.aviso[n] === 'number' && !(Number.isInteger(dados.aviso[n]) && dados.aviso[n] > 0)) c.erro(`"${n}" do aviso precisa ser um número inteiro, de 1 para cima (está ${dados.aviso[n]}).`);
  }
  if (c.bloco(dados.whatsapp, 'whatsappDaMedicao', '"whatsapp"')) {
    simOuNao(dados.whatsapp.referenciaNaMensagem, 'referenciaNaMensagem');
    if (!String(dados.whatsapp.semTextoComPagina).includes('{pagina}')) c.erro('"semTextoComPagina" precisa ter {pagina}, que é onde entra o nome da página.');
  }
  if (c.bloco(dados.textoLido, 'textoLido', '"textoLido"') && dados.textoLido.porcentagem > 100) c.erro(`"porcentagem" de textoLido vai de 1 a 100 (está ${dados.textoLido.porcentagem}).`);
  if (c.bloco(dados.liberar, 'liberar', '"liberar"')) for (const n of ['googleAds', 'meta', 'linkedin', 'microsoft', 'etiquetaHtml', 'modoDeVisualizacao']) simOuNao(dados.liberar[n], `liberar → ${n}`);
}
