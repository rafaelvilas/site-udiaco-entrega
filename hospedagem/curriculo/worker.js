// O receptor do currículo na Cloudflare: recebe o formulário da página Trabalhe conosco e manda o arquivo, em anexo, ao e-mail do RH.
// Não guarda nada e não escreve no registro quem mandou. Faz o mesmo que curriculo.php, na mesma ordem e com as mesmas respostas, que estão
// em regras.json: mudou aqui, mude lá. Só é publicado quando conteudo/contatos.json liga o envio (curriculo.envio); o endereço do RH vem de
// lá na publicação, e o navegador de quem visita nunca o recebe daqui.
import regras from './regras.json';

const { respostas } = regras;
const CABECALHOS = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' };

/** A recusa, com o nome da resposta em regras.json. */
class Recusa extends Error {}
const recusa = (qual) => { throw new Recusa(qual); };

/** Responde JSON ao trabalhe.js. Sem JavaScript no navegador, devolve a pessoa à página. */
function responde(pedido, qual) {
  const [codigo, erro] = qual ? respostas[qual] : [200];
  const cabecalhos = qual === 'metodo' ? { ...CABECALHOS, allow: 'POST' } : CABECALHOS;
  if ((pedido.headers.get('accept') ?? '').includes('application/json')) return Response.json(qual ? { ok: false, erro } : { ok: true }, { status: codigo, headers: cabecalhos });
  return new Response(null, { status: 303, headers: { ...cabecalhos, location: `${regras.pagina}#${qual ? 'nao-enviado' : 'enviado'}` } });
}

/** O pedido veio de uma página deste mesmo site? Todo navegador diz de onde envia um formulário. */
function daCasa(pedido) {
  try { return new URL(pedido.headers.get('origin')).host === new URL(pedido.url).host; } catch { return false; }
}

const letras = (bytes) => new TextDecoder('latin1').decode(bytes);
const comeca = (bytes, ...inicio) => inicio.every((valor, i) => bytes[i] === valor);
/** O que o arquivo é, pelo começo dele, e não pelo nome. O .docx é um pacote compactado: a lista do que há dentro fica no fim. */
const CONTEUDO = {
  pdf: (b) => letras(b.subarray(0, 1024)).includes('%PDF-'),
  doc: (b) => comeca(b, 0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1),
  docx: (b) => comeca(b, 0x50, 0x4b, 0x03, 0x04) && letras(b.subarray(-65536)).includes('word/'),
  jpg: (b) => comeca(b, 0xff, 0xd8, 0xff),
  png: (b) => comeca(b, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)
};
CONTEUDO.jpeg = CONTEUDO.jpg;
/** Um programa escondido no arquivo do Word, que é golpe conhecido contra quem recebe currículo. No .doc, o nome dele vem com duas casas por letra. */
const MACRO = /_VBA_PROJECT|_\0V\0B\0A\0_\0P\0R\0O\0J\0E\0C\0T|vbaProject\.bin/i;

/** De quem é o envio, para o limite: o endereço de internet. No IPv6 vale só a primeira metade, que é a da ligação: a outra o aparelho troca à vontade. */
function daLigacao(ip) {
  if (!ip.includes(':') || ip.includes('.')) return ip;       // ::ffff:203.0.113.7 é um IPv4
  const [antes, depois] = ip.split('::').map((lado) => lado.split(':').filter(Boolean));
  const grupos = depois ? [...antes, ...Array(8 - antes.length - depois.length).fill('0'), ...depois] : antes;
  return grupos.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(':');
}

async function recebe(pedido, env) {
  if (pedido.method !== 'POST') recusa('metodo');
  if (!daCasa(pedido)) recusa('origem');
  if (!env.CORREIO || !env.DESTINO) recusa('desligado');       // no endereço de prova do rascunho é assim: nada vai ao RH
  const limite = regras.limiteEmMB * 1024 * 1024;
  if (Number(pedido.headers.get('content-length')) > limite + 1024 * 1024) recusa('grande');

  let campos;
  try { campos = await pedido.formData(); } catch { recusa('ilegivel'); }
  const cru = (nome) => { const v = campos.get(nome); return typeof v === 'string' ? v : ''; };
  // texto de uma linha só: sem quebra nem caractere de controle, que abririam espaço no cabeçalho do e-mail
  const linha = (nome, maximo) => [...cru(nome).replace(/[\x00-\x1f\x7f]+/g, ' ').replace(/\s+/g, ' ')].slice(0, maximo).join('').trim();

  // o campo que a pessoa não vê: quem o preenche é robô, e ele fica achando que deu certo
  if (cru('confirma_x7').trim()) return;
  const tempo = Number(cru('tempo').replace(/\D/g, ''));
  if (tempo > 0 && tempo < regras.segundosNaPagina * 1000) recusa('pressa');

  const nome = linha('nome', 120), email = linha('email', 120), unidade = linha('unidade', 300), vaga = linha('vaga', 300);
  const celular = linha('celular', 30).replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  const mensagem = [...cru('mensagem').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]+/g, '')].slice(0, 1000).join('').trim();
  if ([...nome].length < 3 || !/\p{L}/u.test(nome)) recusa('nome');
  if (!/^[1-9][1-9]\d{8,9}$/.test(celular)) recusa('celular');
  if (email && !/^[A-Za-z0-9._%+'-]+@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}$/.test(email)) recusa('email');
  // só o que está nas listas da página: texto livre aqui viraria o assunto de um e-mail que o RH recebe em nome do site
  if (!env.UNIDADES.includes(unidade)) recusa('unidade');
  if (!env.VAGAS.includes(vaga)) recusa('vaga');
  if (cru('aceite') !== 'sim') recusa('aceite');

  const arquivo = campos.get('curriculo');
  if (!arquivo || typeof arquivo === 'string' || !arquivo.name) recusa('semArquivo');
  if (!arquivo.size) recusa('vazio');
  if (arquivo.size > limite) recusa('grande');
  const extensao = /\.([^.]+)$/.exec(arquivo.name)?.[1].toLowerCase() ?? '';
  if (!Object.hasOwn(regras.tipos, extensao)) recusa('extensao');
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  if (!CONTEUDO[extensao](bytes)) recusa('conteudo');
  if (extensao.startsWith('doc') && MACRO.test(letras(bytes))) recusa('macro');

  // por último, para quem errou um campo não gastar a vez. A Cloudflare conta e esquece. O do site vem depois: quem passou do seu não gasta o de todos
  const cabe = async (limite, key) => (await limite.limit({ key })).success;
  if (!(await cabe(env.LIMITE, daLigacao(pedido.headers.get('cf-connecting-ip') ?? 'sem endereço'))) || !(await cabe(env.LIMITE_DO_SITE, 'site'))) recusa('muitos');

  const apelido = nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-+|-+$/g, '');
  try {
    await env.CORREIO.send({
      to: env.DESTINO,
      from: { email: env.REMETENTE, name: regras.remetente.nome },
      ...(email && { replyTo: email }),
      subject: `${regras.assunto}: ${vaga} · ${nome}`,
      text: [
        'Currículo enviado pela página Trabalhe conosco do site.', '',
        `Nome: ${nome}`, `Celular: ${celular}`, `E-mail: ${email || '(não informou)'}`, `Unidade: ${unidade}`, `Vaga: ${vaga}`,
        `Mensagem: ${mensagem ? `\n${mensagem}` : '(nenhuma)'}`, '',
        'Consentimento: a pessoa marcou que leu o aviso de privacidade e autorizou o uso dos dados só para seleção de vagas.',
        `Recebido em ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }).replace(',', '')}.`, ''
      ].join('\n'),
      attachments: [{ filename: `curriculo-${apelido || 'candidato'}.${extensao}`, type: regras.tipos[extensao], disposition: 'attachment', content: bytes.buffer }]
    });
  } catch (erro) {
    console.error(`o currículo não saiu: ${erro?.code ?? erro?.name}`);       // só o código: a mensagem do erro pode trazer um endereço
    recusa('correio');
  }
}

export default {
  async fetch(pedido, env) {
    if (new URL(pedido.url).pathname !== '/api/curriculo') return env.ASSETS.fetch(pedido);       // a página 404 do site
    try {
      await recebe(pedido, env);
      return responde(pedido);
    } catch (erro) {
      if (erro instanceof Recusa) return responde(pedido, erro.message);
      console.error(`o receptor do currículo falhou: ${erro?.name}`);
      return responde(pedido, 'correio');
    }
  }
};
