// As perguntas que se fazem a um site já publicado, em qualquer das três hospedagens: as páginas são as desta versão? Cada endereço antigo chega ao
// lugar certo? A segurança, o que fica fora do Google e o tempo de guarda vieram como a montagem escreveu?
import { SITE } from './caminhos.mjs';
import { GUARDADAS, RECEPTOR, SO_DA_CLOUDFLARE } from './hospedagem.mjs';
import { pede } from './pedido.mjs';

/** O programa que a própria hospedagem enfia na página, se alguém ligar isso no painel dela. */
const INTRUSO = /<script[^>]*(?:cloudflareinsights\.com|\/cdn-cgi\/)[^>]*>\s*<\/script>/g;
/** O endereço de e-mail que a Cloudflare troca por um código dela. Só algumas páginas têm e-mail: as outras vêm inteiras. */
const EMAIL_TROCADO = '/cdn-cgi/l/email-protection';
/** O que vem depois do ? nos links de anúncio. Aqui é só para ver se chega à página nova. */
const ANUNCIO = 'gclid=prova-do-site';
/** Pedido de programa, e não de navegador: assim o receptor do currículo responde com um código, em vez de mandar à página. */
const EM_JSON = { cabecalhos: { Accept: 'application/json' } };

/** De cada linha da tabela, os endereços que uma pessoa pode ter guardado: com a barra do fim, sem ela e, no grupo, qualquer um de dentro. */
const jeitosDe = ({ de, grupo }) => (grupo ? [de.slice(0, -1), de.slice(0, -2), de.replace('*', 'um-qualquer/')] : [...new Set([de, de.replace(/(.)\/$/, '$1')])]);

/** Faz `tarefa` com cada um da `fila`, que se esvazia, seis por vez: mais que isso, um servidor comum pode tomar por ataque. */
const seisPorVez = (fila, tarefa) => Promise.all(Array.from({ length: 6 }, async () => { while (fila.length) await tarefa(fila.shift()); }));

/** Quem responde ali: 'este', o nosso site, ou 'outro', o antigo ou a página de espera de uma hospedagem. Fora do ar, falha com o motivo. */
export async function quemResponde(casa, opcoes) {
  const { codigo, corpo } = await pede(`${casa}/`, opcoes);
  if (codigo >= 400) throw new Error(`respondeu ${codigo}`);
  return corpo.includes('/css/padrao.css?v=') ? 'este' : 'outro';
}

/** O endereço está trancado para quem não entra na Vercel? É como nascem as provas num projeto novo de lá. */
const trancado = ({ codigo, cabecalhos }) => 'x-vercel-id' in cabecalhos && (codigo === 401 || /^https:\/\/vercel\.com\//.test(cabecalhos.location ?? ''));

/**
 * As outras portas do endereço oficial: quem digita sem o https, ou com www, também tem de cair nele. No Apache quem leva é o .htaccess; na
 * Cloudflare são dois ajustes do painel, que nada daqui liga, e na Vercel, o cadastro do www no projeto. Nas duas, o www pode ter ficado no
 * servidor antigo.
 */
export async function provaAsPortas(anota, opcoes) {
  const { host } = new URL(SITE), inicial = await pede(`${SITE}/`, opcoes), naVercel = 'x-vercel-id' in inicial.cabecalhos;
  const marca = naVercel ? 'x-vercel-id' : 'cf-ray', daqui = (r) => marca in r.cabecalhos, oficial = daqui(inicial);
  const NA_VERCEL = `na Vercel, www.${host} é cadastrado no projeto (Settings, Domains) com "Redirect to" ${host}, e o registro www do DNS aponta para o endereço que ela mostra ali`;
  const REGRA = `o registro www fica com a nuvem laranja (DNS) e uma regra o leva a ${SITE} (Rules, Redirect Rules)`;
  for (const [porta, ajuste] of [[`http://${host}/`, 'se liga Always Use HTTPS (SSL/TLS, Edge Certificates)'], [`https://www.${host}/`, REGRA], [`http://www.${host}/`, REGRA]]) {
    let aqui = porta, primeira;
    try {
      for (let i = 0; i < 3 && aqui !== `${SITE}/`; i++) {
        const r = await pede(aqui, opcoes);
        primeira ??= r;
        if (!r.cabecalhos.location) break;
        aqui = new URL(r.cabecalhos.location, aqui).href;
      }
    } catch (erro) { aqui = `lugar nenhum (${erro.message || erro.code})`; }
    if (aqui !== `${SITE}/`) anota.erro(`${porta} leva a ${aqui}, e não a ${SITE}/. ${naVercel ? `Para isso, ${NA_VERCEL}` : `Se a hospedagem é a Cloudflare, no painel dela ${ajuste}`}`);
    else if (oficial && !daqui(primeira)) anota.erro(`${porta} ainda é atendido pelo servidor antigo, e para de abrir quando ele for cancelado. Antes disso, ${naVercel ? NA_VERCEL : `no painel da Cloudflare, ${REGRA}`}`);
    else anota.certo(`${porta} leva a ${SITE}/`);
  }
}

/**
 * `casa`: o endereço, sem barra no fim. `site`: o que montaSite() devolve. `opcoes`: as de pede(). Chama anota.certo, anota.aviso ou
 * anota.erro com uma frase cada.
 */
export async function provaNoAr({ casa, site, opcoes }, anota) {
  const { saida, textos, antigos, hospedagem } = site, oficial = casa === SITE;
  const pega = (caminho, mais) => pede(casa + caminho, { ...opcoes, ...mais });
  const confere = (frase, problemas) => (problemas.length ? problemas.forEach((p) => anota.erro(`${frase}: ${p}`)) : anota.certo(frase));
  const daMontagem = (caminho) => saida.get(`${caminho.slice(1)}index.html`).texto;

  if (trancado(await pega('/'))) {
    anota.erro(`${casa} só abre para quem tem entrada na conta da Vercel, e por isso não deu para conferir nem daria para ver no celular. No painel dela, abra o projeto, Settings, Deployment Protection, desligue Vercel Authentication e salve. Depois, publique ou guarde de novo`);
    return;
  }

  // as páginas
  const produto = `/${[...saida.keys()].find((f) => /^produtos\/.+\/index\.html$/.test(f)).slice(0, -'index.html'.length)}`, texto = `/${textos[0].slug}/`;
  const respostas = new Map();
  for (const caminho of ['/', produto, texto]) {
    const r = await pega(caminho), html = r.corpo.toString('utf8'), problemas = [];
    respostas.set(caminho, r);
    if (r.codigo !== 200) problemas.push(`respondeu ${r.codigo}`);
    else if (html.replace(INTRUSO, '') !== daMontagem(caminho)) problemas.push('não é a página desta versão do site');
    else if (html !== daMontagem(caminho)) anota.aviso(`a hospedagem está pondo um programa dela em ${caminho}. Desligue no painel da Cloudflare: Web Analytics e Email Address Obfuscation.`);
    confere(`abre ${caminho}`, problemas);
  }

  // as outras: a versão de antes pode ser igual a esta nas três de cima, e diferente só numa página que ninguém olhou
  if ([...respostas].every(([caminho, r]) => r.corpo.toString('utf8').replace(INTRUSO, '') === daMontagem(caminho))) {
    const velhas = [], trocadas = [], faltam = [...saida.keys()].filter((f) => f.endsWith('/index.html')).map((f) => `/${f.slice(0, -'index.html'.length)}`).filter((c) => !respostas.has(c)), quantas = faltam.length + respostas.size;
    await seisPorVez(faltam, async (caminho) => {
      const r = await pega(caminho);
      if (r.codigo !== 200) velhas.push(`${caminho} respondeu ${r.codigo}`);
      else if (r.corpo.includes(EMAIL_TROCADO)) trocadas.push(caminho);
      else if (r.corpo.toString('utf8').replace(INTRUSO, '') !== daMontagem(caminho)) velhas.push(`${caminho} não é a página desta versão do site`);
    });
    if (trocadas.length) anota.aviso(`a hospedagem está trocando os e-mails escritos em ${trocadas.join(', ')} por um código dela, e não deu para comparar ${trocadas.length > 1 ? 'essas páginas' : 'essa página'}. Desligue no painel da Cloudflare: Email Address Obfuscation.`);
    confere(`as ${quantas - trocadas.length} páginas são as desta versão`, velhas.length > 5 ? [...velhas.slice(0, 5), `e mais ${velhas.length - 5}`] : velhas);
  }

  // o que não existe, o que é da hospedagem e os documentos
  const falta = await pega('/pagina-que-nao-existe/');
  // no endereço de prova do rascunho, que na Cloudflare ainda é um serviço em teste, ela responde 404 com um "Not found" dela, sem a página do
  // site nem os cabeçalhos (visto no ar em 16/12/2026). No site publicado, a página é a nossa
  const secaDaProva = /^https:\/\/rascunho-[\w-]+\.[\w-]+\.workers\.dev$/.test(casa) && falta.codigo === 404 && falta.corpo.toString('utf8').trim() === 'Not found';
  if (secaDaProva) anota.certo('endereço que não existe responde 404 (no endereço de prova, a página é a da Cloudflare; no site publicado, é a do site)');
  else confere('endereço que não existe mostra a página 404 do site', falta.codigo !== 404 ? [`respondeu ${falta.codigo}`] : falta.corpo.toString('utf8').replace(INTRUSO, '') === saida.get('404.html').texto ? [] : ['a página 404 não é a do site']);
  const escondidos = [];
  for (const caminho of [...SO_DA_CLOUDFLARE.map((f) => `/${f}`), '/.htaccess', `${RECEPTOR}.php`, '/documento-de-prova.pdf', '/documento-de-prova.DOCX']) { const { codigo } = await pega(caminho, EM_JSON); if (codigo < 400) escondidos.push(`${caminho} respondeu ${codigo}`); }
  confere('os arquivos da hospedagem e os documentos não aparecem', escondidos);

  // os cabeçalhos
  for (const [onde, r] of [['na inicial', respostas.get('/')], ...(secaDaProva ? [] : [['na página 404', falta]])]) {
    confere(`a segurança está ${onde}`, Object.entries(hospedagem.seguranca).filter(([nome, valor]) => r.cabecalhos[nome.toLowerCase()] !== valor).map(([nome]) => `${nome} veio ${JSON.stringify(r.cabecalhos[nome.toLowerCase()]?.slice(0, 80) ?? 'em branco')}`));
  }
  const foraDaBusca = (r) => /noindex/.test(r.cabecalhos['x-robots-tag'] ?? '');
  const feed = await pega('/feed.xml'), desenho = await pega(`/${[...saida.keys()].find((f) => /^anatomia\/.+\.html$/.test(f))}`);
  confere(oficial ? 'o site aparece no Google, menos os desenhos soltos e o aviso de texto novo' : 'este endereço, que não é o oficial, fica fora do Google', [
    ...(foraDaBusca(respostas.get('/')) === oficial ? [oficial ? 'a inicial veio marcada para ficar fora do Google' : 'a inicial veio sem X-Robots-Tag: noindex'] : []),
    ...[['o feed.xml', feed], ['o desenho solto', desenho]].filter(([, r]) => !foraDaBusca(r)).map(([nome]) => `${nome} veio sem X-Robots-Tag: noindex`)
  ]);

  // o tipo e o tempo de guarda
  const guardado = (r) => r.cabecalhos['cache-control'] ?? 'em branco';
  const problemas = /max-age=(?!0\b)/.test(guardado(respostas.get('/'))) ? [`a inicial fica guardada no navegador (${guardado(respostas.get('/'))}), e quem já visitou não veria a mudança`] : [];
  for (const [final, tipo] of [['css', 'text/css'], ['js', 'javascript'], ['webp', 'image/webp'], ['mp4', 'video/mp4'], ['woff2', 'font/woff2']]) {
    const r = await pega(`/${[...saida.keys()].find((f) => f.endsWith(`.${final}`) && GUARDADAS.some((g) => `/${f}`.startsWith(g)))}?v=prova`);
    if (r.codigo !== 200 || !r.cabecalhos['content-type']?.includes(tipo)) problemas.push(`o arquivo .${final} respondeu ${r.codigo}, com o tipo ${r.cabecalhos['content-type']}`);
    if (!/max-age=31536000/.test(guardado(r))) problemas.push(`o arquivo .${final} não fica guardado um ano no navegador (${guardado(r)})`);
  }
  confere('cada arquivo vem com o tipo e o tempo de guarda certos', problemas);

  // os endereços antigos. A Cloudflare corta o # do destino numa linha com *: um endereço de dentro do grupo, como
  // /categoria/nome/page/2/, abre o blog inteiro, sem o assunto escolhido
  const deDentro = (de, regra) => regra.grupo && de.replace(/\/$/, '') !== regra.de.replace(/\/\*?$/, '');
  const fila = antigos.regras.flatMap((regra) => jeitosDe(regra).map((de) => ({ de, regra }))), errados = [], total = fila.length;
  await seisPorVez(fila, async ({ de, regra }) => {
    const { para } = regra, r = await pega(`${de}?${ANUNCIO}`), certo = new URL(para, SITE);
    if (r.codigo !== antigos.codigo) { errados.push(`${de} respondeu ${r.codigo}, e não ${antigos.codigo}`); return; }
    const foi = new URL(r.cabecalhos.location, casa + de);
    if (![SITE, new URL(casa).origin].includes(foi.origin) || foi.pathname !== certo.pathname || (foi.hash !== certo.hash && !(foi.hash === '' && deDentro(de, regra)))) errados.push(`${de} levou a ${foi.href}, e não a ${para}`);
    else if (certo.pathname.endsWith('/') && foi.search !== `?${ANUNCIO}`) errados.push(`${de} perdeu, no caminho, a marca do anúncio (${foi.href})`);
  });
  confere(`os ${antigos.regras.length} endereços antigos levam, de uma vez só, à página certa (${total} pedidos)`, errados);

  // o receptor do currículo
  const receptor = await pega(RECEPTOR, EM_JSON), ligado = hospedagem.arquivos.has(`${RECEPTOR.slice(1)}.php`);
  confere(ligado ? 'o receptor do currículo está de pé' : 'o receptor do currículo não existe, porque o envio está desligado', receptor.codigo === (ligado ? 405 : 404) ? [] : [`${RECEPTOR} respondeu ${receptor.codigo}`]);
}
