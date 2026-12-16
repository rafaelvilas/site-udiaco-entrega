// Publica a pasta pronto/ na hospedagem. Quem chama é o GitHub (.github/workflows/publicar.yml), depois do npm run conferir; os endereços e as
// senhas vêm das variáveis e dos segredos do repositório, e nunca de um arquivo.
//   HOSPEDAGEM   cloudflare, vercel ou sftp
//   RAMO         main publica o site; rascunho publica um endereço de prova (na Cloudflare e na Vercel)
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CONFIGURACAO, RAIZ, SITE } from './lib/caminhos.mjs';
import { para, roda } from './lib/erros.mjs';
import { RECEPTOR, pastaDaVercel } from './lib/hospedagem.mjs';
import { ligacao, publicaPorSftp } from './lib/sftp.mjs';

const PRONTO = join(RAIZ, 'pronto');
/** Quanto se espera pelo programa da Vercel, em minutos. Ele só termina quando ela diz que a versão entrou no endereço, e ela pode não dizer nunca. */
const LIMITE_DA_VERCEL = 20;

/** O valor das variáveis, ou a lista das que faltam cadastrar no GitHub. */
function pega(...nomes) {
  const faltam = nomes.filter((n) => !process.env[n]?.trim());
  if (faltam.length) para(`falta cadastrar no GitHub ${faltam.length === 1 ? 'o segredo' : 'os segredos'} ${faltam.join(', ')}. Fica em Settings, Secrets and variables, Actions.`);
  return nomes.map((n) => process.env[n].trim());
}

/**
 * O programa da Cloudflare falhou. Ele põe a versão no ar primeiro e só depois liga os endereços: falha nessa segunda parte deixa a versão nova
 * valendo, e dizer o contrário mandaria procurar no lugar errado.
 */
function naoAceitou(tela) {
  if (/only partially updated/.test(tela)) para(`a versão nova SUBIU para a Cloudflare, e o que falhou foi ligar a ela o endereço ${SITE}. Se ele já estava ligado, é a versão nova que o público vê; se não estava, ela abre no endereço provisório. O motivo está logo acima. Quase sempre é um destes dois: a chave não tem a permissão Workers Routes (Edit) no domínio ${new URL(SITE).hostname}, ou o domínio está em outra conta da Cloudflare. Faça outra chave, com a permissão, troque o segredo CLOUDFLARE_API_TOKEN e publique de novo.`);
  if (/^Uploaded /m.test(tela)) para('a versão nova SUBIU para a Cloudflare, mas ela recusou um passo depois disso, e a versão pode já estar no ar. O motivo está logo acima. Corrija e publique de novo.');
  para('a Cloudflare não aceitou a publicação, e o que estava no ar continua como estava. O motivo está logo acima. Se fala em "Authentication", a chave venceu ou não tem permissão: faça outra e troque o segredo CLOUDFLARE_API_TOKEN.');
}

/** Roda o programa da Cloudflare e devolve o que ele anotou sobre a publicação. */
function wrangler(...pedido) {
  const programa = join(RAIZ, 'node_modules', 'wrangler', 'bin', 'wrangler.js'), temporaria = mkdtempSync(join(tmpdir(), 'site-')), anotacao = join(temporaria, 'publicado.ndjson');
  if (!existsSync(programa)) para('falta o programa da Cloudflare. Rode npm ci e tente de novo.');
  try {
    const { status, stdout, stderr } = spawnSync(process.execPath, [programa, ...pedido], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 2 ** 26, env: { ...process.env, WRANGLER_OUTPUT_FILE_PATH: anotacao, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' } });
    console.log(`${stdout}${stderr}`);
    if (status !== 0) naoAceitou(`${stdout}${stderr}`);
    return readFileSync(anotacao, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  } finally { rmSync(temporaria, { recursive: true, force: true }); }
}

function naCloudflare(ramo) {
  pega('CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID');
  if (ramo === 'rascunho') {
    const { preview_urls: [endereco] } = wrangler('preview', '--name', 'rascunho').find((a) => a.type === 'preview');
    return { endereco, frase: `A prova do rascunho está em ${endereco}. Quem tiver o endereço consegue abrir; o Google não mostra.` };
  }
  const { version_id: versao, targets } = wrangler('deploy').find((a) => a.type === 'deploy');
  const provisorio = targets.find((t) => /^https:\/\/\S+$/.test(t)), endereco = CONFIGURACAO.trocadoEm ? SITE : provisorio;
  return { endereco, frase: `Publicado na Cloudflare, versão ${versao}. Endereço: ${endereco}${endereco !== provisorio && provisorio ? `. A mesma versão abre também em ${provisorio}, fora do Google` : ''}` };
}

/** O programa da Vercel falhou. Numa publicação recusada, o que estava no ar continua; se a falha foi no fim, a versão nova pode ter entrado. */
function naoAceitouNaVercel(tela, resposta) {
  if (resposta?.aliasError) para('a versão nova SUBIU para a Vercel, mas ela não ligou os endereços do site a essa versão. O que estava no ar continua como estava. O motivo está logo acima. Corrija e publique de novo.');
  if (/token[^\n]*not valid|invalidToken|VERCEL_TOKEN/i.test(tela)) para('a Vercel recusou a chave, e o que estava no ar continua como estava. Ela venceu, foi apagada ou foi copiada pela metade: faça outra e troque o segredo VERCEL_TOKEN.');
  if (/Could not retrieve Project|Project not found|not authorized|forbidden|do(?:es)? not have access/i.test(tela)) para('a Vercel não abriu o projeto, e o que estava no ar continua como estava. Confira os segredos VERCEL_ORG_ID (o Team ID, que começa com team_) e VERCEL_PROJECT_ID (o Project ID, que começa com prj_), e se a chave foi feita para esse time e esse projeto.');
  if (/blocked|paused|payment|billing/i.test(tela)) para('a Vercel segurou a publicação por causa da conta: pagamento, limite de gasto ou alguém sem assento no time. O motivo está logo acima. Quem resolve é o dono da conta, no painel dela (Settings, Billing).');
  para('a publicação na Vercel não terminou bem, e o que estava no ar deve continuar como estava: abra o site para ter certeza. O motivo está logo acima. Corrija e publique de novo.');
}

/** O que fazer quando a versão subiu e não entrou no endereço do site. O botão Manage só aparece no painel depois de um Instant Rollback. */
const SE_NAO_ENTROU = 'quase sempre é porque alguém voltou uma versão pelo painel dela (Instant Rollback): depois disso, as novas não entram sozinhas. Para desfazer, quem tem a conta abre o projeto no painel e, no quadro da publicação de produção (Production Deployment), clica em Manage, escolhe a versão mais nova e clica em Confirm. Depois, publique de novo.';

/** Roda o programa da Vercel numa pasta só com o site, longe do projeto, e devolve o que ela respondeu: { url, productionUrl, target }. */
function vercel(...opcoes) {
  const [VERCEL_TOKEN, VERCEL_ORG_ID, VERCEL_PROJECT_ID] = pega('VERCEL_TOKEN', 'VERCEL_ORG_ID', 'VERCEL_PROJECT_ID');
  const programa = join(RAIZ, 'hospedagem', 'vercel', 'node_modules', 'vercel', 'dist', 'vc.js'), temporaria = mkdtempSync(join(tmpdir(), 'site-')), site = join(temporaria, 'site');
  if (!existsSync(programa)) para('falta o programa da Vercel. Quem instala é o GitHub, com npm ci --prefix hospedagem/vercel.');
  try {
    pastaDaVercel(PRONTO, site);
    // a chave vai pelo ambiente: escrita no comando, apareceria na lista de programas. --global-config: não lê nem grava entrada nenhuma
    const { status, stdout, stderr, error } = spawnSync(process.execPath, [programa, 'deploy', ...opcoes, '--yes', '--json', '--global-config', join(temporaria, 'sem-entrada')], { cwd: site, encoding: 'utf8', maxBuffer: 2 ** 26, timeout: LIMITE_DA_VERCEL * 60_000, env: { ...process.env, VERCEL_TOKEN, VERCEL_ORG_ID, VERCEL_PROJECT_ID, VERCEL_TELEMETRY_DISABLED: '1', NO_COLOR: '1' } });
    const tela = `${stdout}${stderr}`.replaceAll(VERCEL_TOKEN, '(chave)');
    console.log(tela);
    if (error?.code === 'ETIMEDOUT') para(`a Vercel não disse, em ${LIMITE_DA_VERCEL} minutos, se a versão nova entrou no endereço do site. Abra o site para ver qual está valendo. Se ainda é a de antes, ${SE_NAO_ENTROU}`);
    let resposta;
    try { resposta = JSON.parse(stdout); } catch { /* não chegou a responder */ }
    resposta = resposta?.deployment ?? resposta;
    if (status !== 0 || !resposta?.url || resposta.aliasError) naoAceitouNaVercel(tela, resposta);
    return resposta;
  } finally { rmSync(temporaria, { recursive: true, force: true }); }
}

function naVercel(ramo) {
  if (existsSync(join(PRONTO, 'api'))) para(`o envio do currículo está ligado para ${RECEPTOR}, e na Vercel não há quem receba: o candidato preencheria o formulário à toa. Em conteudo/contatos.json, deixe "envio" vazio, e o site pede o currículo por e-mail, ou ponha o endereço de um serviço de formulário. O que estava no ar continua como estava.`);
  const daVercel = (e) => /^https:\/\/[\w-]+\.vercel\.app$/.test(e ?? ''), cadastrado = process.env.ENDERECO_DE_PROVA?.trim().replace(/\/$/, '');
  if (ramo === 'rascunho') {
    // a primeira publicação de um projeto a Vercel põe sempre como o site, mesmo que seja uma prova. O endereço cadastrado diz que já houve uma
    if (!CONFIGURACAO.trocadoEm && !daVercel(cadastrado)) para('o endereço de prova só existe depois da primeira publicação, que na Vercel vira sempre o site, e não uma prova. Nada subiu. Publique o site (npm run publicar), ponha o endereço terminado em .vercel.app na variável ENDERECO_DE_PROVA do GitHub, como no passo V7 do guias/COLOCAR-NO-AR.md, e guarde de novo.');
    const { url: endereco, target } = vercel();
    if (target === 'production') para('o projeto da Vercel ainda não tinha nenhuma publicação, e a primeira ela põe sempre como o site: o rascunho entrou no lugar dele. Publique o site agora (npm run publicar), e ele volta a ser o certo. As próximas provas saem como provas.');
    return { endereco, frase: `A prova do rascunho está em ${endereco}. Quem tiver o endereço consegue abrir; o Google não mostra.` };
  }
  const { url, productionUrl } = vercel('--prod');
  // seguir adiante seria dar por publicado o que ninguém vê
  if (!productionUrl) para(`a versão nova SUBIU para a Vercel, mas NÃO entrou no endereço do site, e o público continua vendo a de antes: ${SE_NAO_ENTROU}`);
  // vale primeiro o endereço cadastrado. O que ela responde pode ser outro dos que dá a cada versão, ou o domínio, que antes da troca abre o site antigo
  const provisorio = [cadastrado, productionUrl].find(daVercel) ?? '', endereco = CONFIGURACAO.trocadoEm ? SITE : provisorio;
  return { endereco, frase: `Publicado na Vercel, versão ${new URL(url).hostname}. Endereço: ${endereco || 'a Vercel não disse qual é o provisório'}${endereco !== provisorio && provisorio ? `. A mesma versão abre também em ${provisorio}, fora do Google` : ''}` };
}

async function porSftp() {
  const [chave, servidor, usuario, destino, impressao] = pega('SFTP_CHAVE', 'SFTP_SERVIDOR', 'SFTP_USUARIO', 'SFTP_PASTA', 'SFTP_IMPRESSAO');
  const temporaria = mkdtempSync(join(tmpdir(), 'chave-'));
  try {
    const frase = await publicaPorSftp({ pronto: PRONTO, destino, alvo: ligacao({ servidor, usuario, porta: process.env.SFTP_PORTA?.trim() || '22', chave, impressao }, temporaria) });
    // antes da troca, o servidor de ensaio responde em outro endereço: quem diz qual é a variável ENDERECO_DE_PROVA
    return { endereco: CONFIGURACAO.trocadoEm ? SITE : process.env.ENDERECO_DE_PROVA?.trim() ?? '', frase };
  } finally { rmSync(temporaria, { recursive: true, force: true }); }
}

await roda(async () => {
  const { RAMO: ramo } = process.env, hospedagem = process.env.HOSPEDAGEM?.trim().toLowerCase();
  if (!['cloudflare', 'vercel', 'sftp'].includes(hospedagem)) para('quem publica é o GitHub, e a variável HOSPEDAGEM do repositório precisa ser cloudflare, vercel ou sftp. Neste computador, o comando é npm run publicar.');
  if (ramo !== 'main' && !(ramo === 'rascunho' && hospedagem !== 'sftp')) para(`do ramo "${ramo}" não se publica: só do main e, na Cloudflare e na Vercel, do rascunho.`);
  if (!existsSync(join(PRONTO, 'index.html'))) para('a pasta pronto/ está vazia. Rode npm run conferir antes.');
  const { endereco, frase } = hospedagem === 'cloudflare' ? naCloudflare(ramo) : hospedagem === 'vercel' ? naVercel(ramo) : await porSftp();
  console.log(`\n${frase}`);
  const { GITHUB_OUTPUT: saida, GITHUB_STEP_SUMMARY: resumo } = process.env;
  if (saida) appendFileSync(saida, `endereco=${endereco}\n`);
  if (resumo) appendFileSync(resumo, `${frase}\n\n${endereco ? '' : 'O site não foi conferido no ar: enquanto ele não está no endereço oficial, ponha o endereço de ensaio na variável ENDERECO_DE_PROVA.\n\n'}`);
});
