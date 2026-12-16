// A prova do receptor do currículo, a mesma para os dois (worker.js e curriculo.php): manda currículos inventados, bons e ruins, a um servidor
// de prova que guarda os e-mails em vez de enviar, e confere a resposta e o que chegou.
import { RECEPTOR } from './hospedagem.mjs';
import { pede } from './pedido.mjs';

const MB = 1024 * 1024;
const PDF = Buffer.from('%PDF-1.4\nprova\n%%EOF\n'), DOC = Buffer.from('d0cf11e0a1b11ae10000', 'hex');
/** De quem vem o arquivo de 12 MB. Quem lê o registro do servidor sabe, por este endereço, que aquela queixa é da prova. */
export const DO_ENORME = '127.0.1.240';
// a unidade e a vaga não estão aqui: saem das listas da página
const BOM = { nome: 'Pessoa de Prova Conceição', celular: '(11) 98888-7777', email: 'prova@example.com', mensagem: 'Primeira linha.\nSegunda linha.', confirma_x7: '', tempo: '9000', aceite: 'sim' };
const com = (muda = {}, conteudo = PDF, nome = 'meu currículo.pdf') => ({ campos: { ...BOM, ...muda }, arquivo: conteudo && { conteudo, nome } });

/** Cada pedido: [o que é, o que se manda, o código esperado, quantos e-mails saem]. O código 'recusa' é qualquer um de erro. */
const PEDIDOS = [
  ['um PDF bom', com(), 200, 1],
  ['um DOCX bom', com({}, Buffer.from('PK\x03\x04 ... word/document.xml', 'latin1'), 'cv.DOCX'), 200, 1],
  ['um DOC bom', com({}, DOC, 'cv.doc'), 200, 1],
  ['uma foto JPG', com({}, Buffer.from('ffd8ffe000104a46', 'hex'), 'foto.jpeg'), 200, 1],
  ['uma foto PNG', com({}, Buffer.from('89504e470d0a1a0a00', 'hex'), 'foto.png'), 200, 1],
  ['um PDF de 5 MB certos', com({}, Buffer.concat([PDF, Buffer.alloc(5 * MB - PDF.length, 'x')])), 200, 1],
  ['sem e-mail, que é opcional', com({ email: '' }), 200, 1],
  ['um programa com nome de PDF', com({}, Buffer.from('MZ este arquivo é um programa')), 422, 0],
  ['um arquivo que não é currículo', com({}, PDF, 'cv.exe'), 422, 0],
  ['uma planilha com nome de Word', com({}, Buffer.from('PK\x03\x04 ... xl/workbook.xml', 'latin1'), 'cv.docx'), 422, 0],
  ['um DOC com um programa dentro (macro)', com({}, Buffer.concat([DOC, Buffer.from('_VBA_PROJECT', 'utf16le')]), 'cv.doc'), 422, 0],
  ['um DOCX com um programa dentro (macro)', com({}, Buffer.from('PK\x03\x04 ... word/document.xml word/vbaProject.bin', 'latin1'), 'cv.docx'), 422, 0],
  ['um arquivo um pouco acima de 5 MB', com({}, Buffer.concat([PDF, Buffer.alloc(5 * MB, 'x')])), 413, 0],
  // acima do que o servidor aceita receber, quem recusa pode ser ele, com a página de erro dele, antes de o receptor ver o pedido
  ['um arquivo de 12 MB', { ...com({}, Buffer.concat([PDF, Buffer.alloc(12 * MB, 'x')])), de: DO_ENORME }, 'recusa', 0],
  ['um arquivo vazio', com({}, Buffer.alloc(0)), 422, 0],
  ['nenhum arquivo', com({}, null), 422, 0],
  ['robô, que preenche o campo escondido', com({ confirma_x7: 'sim' }), 200, 0],
  ['robô, que envia em meio segundo', com({ tempo: '500' }), 422, 0],
  ['nome em branco', com({ nome: ' ' }), 422, 0],
  ['celular sem DDD', com({ celular: '98888-7777' }), 422, 0],
  ['e-mail torto', com({ email: 'prova@' }), 422, 0],
  ['sem a unidade', com({ unidade: '' }), 422, 0],
  ['sem a vaga', com({ vaga: '' }), 422, 0],
  ['uma unidade que não existe', com({ unidade: 'Unidade de mentira (SP)' }), 422, 0],
  ['uma vaga inventada, com um link', com({ vaga: 'URGENTE: troque sua senha em https://mau.example' }), 422, 0],
  ['sem o aviso de privacidade', com({ aceite: '' }), 422, 0],
  ['formulário de outro site', { ...com(), origem: 'https://outro-site.example' }, 403, 0],
  ['pedido que não diz de onde vem', { ...com(), origem: null }, 403, 0]
];

/** A resposta do receptor, ou nada, se quem respondeu foi o servidor, com uma página. */
function emJSON(corpo) {
  try { return JSON.parse(corpo.toString('utf8')); } catch { return {}; }
}

/**
 * `casa` e `opcoes`: como em provaNoAr(). `limite`: quantos envios a mesma pessoa pode fazer; `doSite`: quantos o site aceita de todo mundo
 * junto. `await correio()`: os e-mails que chegaram até agora, cada um { cabecalho, texto, anexo }. `destino`: o e-mail do RH.
 * Uma resposta estranha é um erro anotado, e a prova segue.
 */
export async function provaDoCurriculo({ casa, opcoes, limite, doSite, correio, destino }, anota) {
  const pagina = (await pede(`${casa}/trabalhe-conosco/`, opcoes)).corpo.toString('utf8');
  const lista = (nome) => [...(new RegExp(`<select[^>]* name="${nome}".*?</select>`, 's').exec(pagina)?.[0] ?? '').matchAll(/<option>([^<]+)/g)].map((m) => m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
  const unidades = lista('unidade'), vagas = lista('vaga');

  let pessoas = 0;
  /** Cada chamada é uma pessoa diferente (outro endereço de internet), para o limite de envios não atrapalhar as outras provas. */
  const envia = async ({ campos, arquivo, origem = casa, de = `127.0.1.${++pessoas}` }, aceita = 'application/json') => {
    const dados = new FormData();
    for (const [nome, valor] of Object.entries({ unidade: unidades[0] ?? '', vaga: vagas[0] ?? '', ...campos })) dados.append(nome, valor);
    if (arquivo) dados.append('curriculo', new Blob([arquivo.conteudo]), arquivo.nome);
    const pronto = new Response(dados), corpo = Buffer.from(await pronto.arrayBuffer());
    return pede(casa + RECEPTOR, { ...opcoes, metodo: 'POST', corpo, de, cabecalhos: { Accept: aceita, 'Content-Type': pronto.headers.get('content-type'), 'Content-Length': corpo.length, ...(origem && { Origin: origem }) } })
      .catch((erro) => ({ codigo: `sem resposta (${erro.code ?? erro.message})`, cabecalhos: {}, corpo: Buffer.alloc(0) }));
  };
  const comeco = (r) => r.corpo.toString('utf8').replace(/\s+/g, ' ').slice(0, 200);
  const confere = (frase, certo, veio) => (certo ? anota.certo(frase) : anota.erro(`${frase}: ${veio}`));

  for (const [nome, pedido, codigo, saem] of PEDIDOS) {
    const antes = (await correio()).length, r = await envia(pedido), chegaram = (await correio()).slice(antes), json = emJSON(r.corpo);
    const respondeu = codigo === 'recusa' ? r.codigo >= 400 : r.codigo === codigo && (codigo === 200 ? json.ok === true : json.ok === false && json.erro?.length > 10);
    const certo = respondeu && chegaram.length === saem && chegaram.every((c) => c.anexo.equals(pedido.arquivo.conteudo));
    confere(`currículo, ${nome}: ${r.codigo}, ${json.ok ? '' : `${json.erro ? `"${json.erro}"` : `com a página do servidor ("${comeco(r)}")`}, `}${saem ? 'e o e-mail sai com o arquivo igual' : 'e nenhum e-mail sai'}`, certo, `era para ser ${codigo}, e veio ${r.codigo} ${comeco(r)}, com ${chegaram.length} e-mail(s)`);
  }

  // o que a página oferece tem de ser aceito, e chegar ao RH como estava escrito
  const recusadas = [];
  for (const [campo, valor] of [...unidades.map((u) => ['unidade', u]), ...vagas.map((v) => ['vaga', v])]) {
    const r = await envia(com({ [campo]: valor }));
    if (r.codigo !== 200 || !(await correio()).at(-1).texto.includes(`: ${valor}`)) recusadas.push(`${valor} (${r.codigo})`);
  }
  confere(`cada unidade (${unidades.length}) e cada vaga (${vagas.length}) das listas da página é aceita`, unidades.length && vagas.length && !recusadas.length, recusadas.join(', ') || 'a página veio sem as listas');

  // o e-mail: para quem vai, o que diz, e se um nome malvado consegue escrever no cabeçalho dele
  await envia(com({ nome: 'Pessoa\r\nBcc: outro@example.com' }));
  const { cabecalho, texto } = (await correio()).at(-1) ?? { cabecalho: '', texto: '' };
  confere('o e-mail vai só para o RH', cabecalho.includes(destino) && !/^(b?cc|x):/im.test(cabecalho), cabecalho);
  confere('o assunto diz a vaga e o nome', cabecalho.includes(`Currículo pelo site: ${vagas[0]} · Pessoa Bcc: outro@example.com`), cabecalho);
  confere('o texto traz os campos e o consentimento', ['Nome: Pessoa Bcc', 'Celular: 11988887777', 'E-mail: prova@example.com', `Unidade: ${unidades[0]}`, 'Primeira linha.', 'Segunda linha.', 'Consentimento:'].every((t) => texto.includes(t)), texto);

  // sem JavaScript no navegador, a pessoa volta à página; e quem só abre o endereço não vê nada
  const semPrograma = await envia(com(), 'text/html'), torto = await envia(com({ nome: '' }), 'text/html'), volta = (r, aviso) => r.codigo === 303 && r.cabecalhos.location.endsWith(`/trabalhe-conosco/#${aviso}`);
  confere('sem JavaScript, a pessoa volta à página, no aviso certo', volta(semPrograma, 'enviado') && volta(torto, 'nao-enviado'), `${semPrograma.codigo} ${semPrograma.cabecalhos.location}, ${torto.codigo} ${torto.cabecalhos.location}`);
  const aberto = await pede(casa + RECEPTOR, { ...opcoes, cabecalhos: { Accept: 'application/json' } });
  confere('abrir o endereço no navegador não faz nada', aberto.codigo === 405 && aberto.cabecalhos.allow === 'POST', `respondeu ${aberto.codigo}`);

  const codigos = [];
  for (let i = 0; i < limite + 1; i++) codigos.push((await envia({ ...com(), de: '127.0.1.250' })).codigo);
  confere(`a mesma pessoa manda ${limite} e é barrada na vez seguinte; outra pessoa continua mandando`, codigos.slice(0, -1).every((c) => c === 200) && codigos.at(-1) === 429 && (await envia(com())).codigo === 200, codigos.join(', '));

  // o limite do site: gente diferente, até fechar. O dobro, porque a contagem pode recomeçar no meio da prova
  let ultimo = 200, mais = 0;
  while (ultimo === 200 && mais <= 2 * doSite) { ultimo = (await envia(com())).codigo; mais++; }
  confere(`o site para de receber depois de muitos envios, mesmo de gente diferente (aqui, no ${mais}º seguido)`, ultimo === 429, `o último respondeu ${ultimo}`);
}
