// npm run trazer-do-wordpress: traz os textos que entraram ou mudaram no blog do site antigo desde a última leitura. Serve até a troca dos
// sites; depois dela, os textos novos se escrevem direto em conteudo/blog/.
//   npm run trazer-do-wordpress                          cria os textos novos, como rascunho, e mostra o que mudou nos outros
//   npm run trazer-do-wordpress -- --so-olhar            só diz o que há de novo, sem gravar nada
//   npm run trazer-do-wordpress -- --trocar nome-do-texto    fica com a versão do WordPress desse texto
//   npm run trazer-do-wordpress -- --ja-vi nome-do-texto     deixa esse texto como está aqui e não avisa mais da mudança
// Texto que já está aqui nunca é trocado sem o nome dele no comando, nem quando tem mudança que ainda não foi guardada no Git: ele pode ter
// sido arrumado à mão, e a versão daqui precisa poder voltar.
// O endereço do WordPress fica no package.json (site.wordpress). A data da última leitura, em conteudo/do-wordpress.json. A lista das fotos, em
// guias/internos/fotos-do-blog-antigo.json.
import { existsSync, mkdirSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { separa } from './lib/cabecalho.mjs';
import { CONFIGURACAO, CONTEUDO } from './lib/caminhos.mjs';
import { chaveDaUnidade } from './lib/contatos.mjs';
import { semCodigo } from './lib/do-wordpress/arvore.mjs';
import { converte } from './lib/do-wordpress/converte.mjs';
import { diferencas } from './lib/do-wordpress/diferencas.mjs';
import { enderecoDaFoto, nomeCurto, PASTA, semTamanho } from './lib/do-wordpress/fotos.mjs';
import { fotoDoCorpo } from './lib/do-wordpress/imagens.mjs';
import { antigoNoTexto } from './lib/do-wordpress/links.mjs';
import { gravaMemoria, leTudo } from './lib/do-wordpress/memoria.mjs';
import { abrePorta, NaoVeio } from './lib/do-wordpress/porta.mjs';
import { leEnderecosAntigos, procuraAntigo } from './lib/enderecos-antigos.mjs';
import { ErroDeConteudo, para, roda } from './lib/erros.mjs';
import { git } from './lib/git.mjs';
import { leArquivo } from './lib/leitura.mjs';
import { leTexto } from './lib/marcas.mjs';
import { exigeOpcoes } from './lib/opcoes.mjs';
import { chamaSharp } from './lib/sharp.mjs';
import { montaSite } from './lib/site.mjs';

const COMANDO = 'npm run trazer-do-wordpress', BLOG = join(CONTEUDO, 'blog');
const MOSTRA = 24;                     // linhas de diferença na tela; um texto refeito do zero não enche a janela
const A_MAO = ['categoria', 'capa', 'capa-alt', 'capa-legenda', 'capa-recorte', 'leia-tambem', 'pecas', 'como-vem', 'pronto'];
const doArquivo = (nome) => join(BLOG, `${nome}.md`), doTexto = (p) => new URL(p.link).pathname.split('/').filter(Boolean).at(-1) ?? '';
const leJson = (nome) => JSON.parse(leTexto(join(CONTEUDO, nome)));
const dia = (gmt) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date(`${gmt}Z`));
/** Quando o texto apareceu ou mudou. O WordPress não mexe na hora da alteração quando publica um texto agendado: por isso vale a maior das duas. */
const quando = (p) => (p.modified_gmt > p.date_gmt ? p.modified_gmt : p.date_gmt);
const quantos = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;

/** Grava ao lado e só então põe no lugar: se faltar luz no meio, o arquivo antigo continua inteiro. */
function guarda(arquivo, dados) {
  writeFileSync(`${arquivo}.novo`, dados);
  renameSync(`${arquivo}.novo`, arquivo);
}

function leOpcoes(pedidos) {
  exigeOpcoes(['trocar', 'ja-vi'], ['so-olhar']);
  const opcoes = { soOlhar: false, trocar: new Set(), jaVi: new Set() };
  let atual;
  for (const p of pedidos) {
    if (p === '--so-olhar') opcoes.soOlhar = true;
    else if (p === '--trocar') atual = opcoes.trocar;
    else if (p === '--ja-vi') atual = opcoes.jaVi;
    else if (p.startsWith('-') || !atual) para(`não entendi "${p}". As opções são --so-olhar, --trocar nome-do-texto e --ja-vi nome-do-texto.`);
    else atual.add(p.replace(/^https?:\/\/[^/]+/, '').replace(/^.*conteudo\/blog\/|^\/|\/$|\.md$/g, ''));       // o endereço inteiro também serve
  }
  if (atual && !opcoes.trocar.size && !opcoes.jaVi.size) para(`falta o nome do texto. Por exemplo: ${COMANDO} -- --trocar comprar-aco`);
  if (opcoes.soOlhar && atual) para('--so-olhar não grava nada, e --trocar e --ja-vi gravam. Use um ou outro.');
  return opcoes;
}

/** A capa de um texto novo: uma foto da Udiaço que outro texto do mesmo assunto já usa, a que aparece há mais tempo. */
function capaReserva(textos, assunto) {
  const usos = textos.filter((t) => !t.capa.startsWith('blog/')), doAssunto = usos.filter((t) => t.categoria === assunto);
  const ultimo = new Map();
  for (const t of usos) if (!ultimo.has(t.capa)) ultimo.set(t.capa, t.data);             // os textos vêm do mais novo ao mais velho
  const { capa, 'capa-alt': alt, 'capa-recorte': recorte } = [...(doAssunto.length ? doAssunto : usos)].sort((a, b) => ultimo.get(a.capa).localeCompare(ultimo.get(b.capa)))[0];
  return { capa, alt, recorte };
}

await roda(async () => {
  const opcoes = leOpcoes(process.argv.slice(2)), memoria = leTudo();
  if (!/^https?:\/\//.test(CONFIGURACAO.wordpress ?? '')) para('package.json: em "site", falta "wordpress", o endereço do site antigo, como https://udiaco.com.br.');
  const site = montaSite({ rascunhos: true });             // antes de tudo: se o site daqui tem um erro, é ele que precisa ser visto
  const porta = abrePorta(CONFIGURACAO.wordpress);
  const parou = (erro) => (erro instanceof NaoVeio ? para(`${erro.message} Nada foi mudado aqui.`) : Promise.reject(erro));

  console.log(`\nLendo os textos de ${porta.nome}. A última leitura foi em ${dia(memoria.ultimaLeitura)}.`);
  const { hora, textos: deLa } = await porta.lista().catch(parou);
  if (deLa.length < memoria.textos.length / 2) para(`${porta.nome} só mostrou ${quantos(deLa.length, 'texto', 'textos')}, e já teve ${memoria.textos.length}. Parece defeito de lá: veja se o blog antigo abre inteiro no navegador. Nada foi mudado aqui.`);
  const aqui = new Set(readdirSync(BLOG).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)));
  const la = new Map(deLa.map((p) => [doTexto(p), p]));
  for (const nome of [...opcoes.trocar, ...opcoes.jaVi]) if (!la.has(nome)) para(`"${nome}" não é o endereço de nenhum texto de ${porta.nome}. O nome é o fim do endereço: em ${CONFIGURACAO.wordpress}/comprar-aco/, é comprar-aco.`);
  for (const nome of opcoes.jaVi) if (!aqui.has(nome)) para(`"${nome}" não está em conteudo/blog/, então não há o que deixar como está. Para trazer: ${COMANDO} -- --trocar ${nome}`);

  const depois = (nome, p) => quando(p) > (memoria.jaVistos[nome] ?? memoria.ultimaLeitura);
  const doMaisVelho = [...la].sort(([, a], [, b]) => a.date.localeCompare(b.date));
  const novos = doMaisVelho.filter(([nome, p]) => !aqui.has(nome) && (depois(nome, p) || opcoes.trocar.has(nome)));
  const tirados = doMaisVelho.filter(([nome, p]) => !aqui.has(nome) && !depois(nome, p) && !opcoes.trocar.has(nome)).map(([nome]) => nome);
  const mudados = doMaisVelho.filter(([nome, p]) => aqui.has(nome) && (depois(nome, p) || opcoes.trocar.has(nome)));

  // ---------- o conversor, com o que o site de hoje sabe ----------
  const procura = procuraAntigo(leEnderecosAntigos()), { produtos } = leJson('produtos.json'), { unidades } = leJson('contatos.json');
  const enderecos = new Set([...site.paginas.map((p) => p.endereco), ...novos.map(([nome]) => `/${nome}/`)]);
  const telefones = new Map(unidades.map((u) => [u.telefone, `{{contatos.telefoneDe.${chaveDaUnidade(u.nome)}}}`]));
  const mundo = (nome, fotos, capa) => ({
    antigo: antigoNoTexto(procura, nome),
    existe: (c) => enderecos.has(c), unidades: unidades.map((u) => u.nome), telefones, produtos, mortos: new Set(memoria.linksMortos),
    capas: new Map(capa ? [[nome, capa]] : []), fotos
  });

  /** As fotos já conhecidas: o nome que têm no site e, se o texto já está aqui, a descrição revista que está nele. */
  function conhecidas(atual) {
    const alts = new Map([...(atual?.matchAll(/!\[([^\]]*)\]\(([^\s)]+)/g) ?? [])].map(([, alt, src]) => [src, alt]));
    const doMapa = Object.entries(memoria.fotos).map(([chave, nome]) => {
      const alt = alts.get(enderecoDaFoto(nome));
      return [chave, { nome, ...(alt !== undefined && { alt, fica: true, enfeite: alt === 'enfeite' }) }];
    });
    return new Map([...doMapa, ...Object.entries(memoria.fotosDeFora).map(([chave, fora]) => [chave, { fora }])]);
  }

  /**
   * Converte e, com `baixar`, traz as fotos que não estão aqui: as novas e as que um dia vieram e foram apagadas (voltam com o mesmo nome).
   * A que não existe mais no WordPress sai do texto, com aviso.
   */
  async function traz(nome, post, atual, { capa, baixar } = {}) {
    const fotos = conhecidas(atual), prontas = [], deFora = {};
    let n = 0;
    for (const { src } of converte(post, mundo(nome, fotos, capa)).imagens) {
      const chave = semTamanho(src), conhecida = fotos.get(chave), esta = (f) => existsSync(join(PASTA, `${f}.webp`));
      if (conhecida && (!baixar || conhecida.fora || esta(conhecida.nome))) continue;
      if (!baixar) { fotos.set(chave, { nome: `${nomeCurto(nome)}-foto-nova-${++n}` }); continue; }
      const sharp = await chamaSharp();
      try {
        const original = await porta.foto(src), dados = await fotoDoCorpo(sharp, original).catch(() => { throw new NaoVeio('não é uma foto que eu saiba abrir', true); });
        if (!conhecida) {
          do n++; while (esta(`${nomeCurto(nome)}-${n}`));      // nunca por cima de uma foto que já existe: a daqui pode ser diferente da original
          fotos.set(chave, { nome: `${nomeCurto(nome)}-${n}` });
        }
        prontas.push({ chave, nome: fotos.get(chave).nome, dados, voltou: Boolean(conhecida) });
      } catch (erro) {
        if (!erro.deVez) throw erro;
        fotos.set(chave, { fora: erro.message });
        deFora[chave] = erro.message;
      }
    }
    return { ...converte(post, mundo(nome, fotos, capa)), prontas, deFora };
  }

  /** Grava as fotos, o texto e, por último, a memória: se algo falhar no caminho, o texto continua por trazer. */
  function grava(nome, p, texto, { prontas, deFora }) {
    mkdirSync(PASTA, { recursive: true });
    for (const f of prontas) guarda(join(PASTA, `${f.nome}.webp`), f.dados);
    guarda(doArquivo(nome), texto);
    for (const f of prontas) memoria.fotos[f.chave] = f.nome;
    Object.assign(memoria.fotosDeFora, deFora);
    memoria.jaVistos[nome] = quando(p);
    gravaMemoria(memoria);
  }
  const voltaram = (prontas) => prontas.filter((f) => f.voltou).map((f) => `A foto ${enderecoDaFoto(f.nome)} tinha sido apagada daqui e voltou, como está no WordPress. A que estava aqui podia ser diferente: compare as duas, e na dúvida use a de antes, que o Git guarda.`);
  const diz = (frases, marca = '  - ') => frases.forEach((f) => console.log(marca + f));
  const OLHE_AS_FOTOS = 'Olhe cada foto: placa de caminhão, crachá, tela e quadro com nome de pessoa não podem aparecer legíveis, e foto de banco de imagem não entra.';
  const falhas = [];
  /** Cuida de um texto. O que falha não impede os outros: fica para a próxima vez. */
  const cada = async (titulo, faz) => {
    try { await faz(); } catch (erro) {
      if (erro instanceof ErroDeConteudo) throw erro;        // o problema é daqui (falta o conversor de fotos, por exemplo) e vale para todos
      falhas.push(titulo);
      console.log(`\nNÃO VEIO: ${titulo}\n  - ${erro instanceof NaoVeio ? erro.message : `O WordPress mandou este texto de um jeito que eu não soube ler. Rode de novo mais tarde; se continuar, mostre esta linha ao Claude: ${String(erro?.message ?? erro).split('\n')[0]}`}`);
    }
  };

  // ---------- os novos ----------
  let criados = 0;
  for (const [nome, p] of novos) {
    const titulo = `"${semCodigo(p.title.rendered.replace(/<[^>]+>/g, ''))}" (${nome})`;
    if (opcoes.soOlhar) { console.log(`\nTEXTO NOVO: ${titulo}, publicado em ${dia(p.date_gmt)}.`); continue; }
    await cada(titulo, async () => {
      if (!/^[a-z0-9_-]+$/.test(nome)) throw new NaoVeio('o endereço tem letra maiúscula, acento ou sinal, e o site novo não aceita. Crie o arquivo à mão em conteudo/blog/, com outro nome, e ponha o endereço antigo em conteudo/enderecos-antigos.csv.');
      const post = await porta.texto(p.id), { texto: semCapa } = converte(post, mundo(nome, conhecidas(null)));
      const capa = capaReserva(site.textos, separa(semCapa, nome).dados.categoria);
      const trazido = await traz(nome, post, null, { capa, baixar: true }), { texto, capa: capaDeLa, avisos, prontas } = trazido;
      grava(nome, p, texto.replace(/^pronto: sim$/m, 'pronto: não'), trazido);
      site.textos.unshift(separa(texto, nome).dados);           // a capa do próximo já conta com esta
      criados++;
      console.log(`\nTEXTO NOVO: ${titulo}, publicado em ${dia(p.date_gmt)}.\n  Criei conteudo/blog/${nome}.md como rascunho (pronto: não)${prontas.length ? `, com ${quantos(prontas.length, 'foto', 'fotos')} em publico/img/blog/` : ''}.`);
      diz([
        `A capa é uma foto da Udiaço que outro texto já usa, "${capa.capa}".${capaDeLa ? ` A do WordPress não veio, porque pode ser de banco de imagem. Se for da Udiaço, baixe (${capaDeLa}), use o npm run preparar-foto e troque em "capa".` : ''}`,
        ...avisos, ...voltaram(prontas), ...(prontas.length ? [OLHE_AS_FOTOS] : [])
      ]);
    });
  }

  // ---------- os que mudaram ----------
  const pendentes = [], iguais = [];
  for (const [nome, p] of mudados) {
    const atual = leArquivo(doArquivo(nome)), cabeca = separa(atual, `conteudo/blog/${nome}.md`).dados, titulo = `"${cabeca.titulo}" (${nome})`;
    if (opcoes.jaVi.has(nome)) { memoria.jaVistos[nome] = quando(p); console.log(`\nFICA COMO ESTÁ AQUI: ${titulo}.`); continue; }
    await cada(titulo, async () => {
      const trocar = opcoes.trocar.has(nome), arquivo = `conteudo/blog/${nome}.md`;
      if (trocar) {
        const solto = git('status', '--porcelain', '--', arquivo);
        if (solto === null) throw new NaoVeio(`esta pasta não está no Git, e a versão daqui se perderia na troca. Use a pasta que veio do repositório.`);
        if (solto) throw new NaoVeio(`${arquivo} tem mudança que ainda não foi guardada no Git e se perderia na troca. Guarde primeiro (git add ${arquivo} e git commit -m "Como estava") e rode de novo.`);
      }
      const capa = { capa: cabeca.capa, alt: cabeca['capa-alt'], recorte: cabeca['capa-recorte'] };
      const trazido = await traz(nome, await porta.texto(p.id), atual, { capa, baixar: trocar }), { texto, avisos, prontas } = trazido;
      const mudou = diferencas(atual, texto);
      if (!mudou.length) {
        memoria.jaVistos[nome] = quando(p);
        iguais.push(nome);
        if (trocar) console.log(`\nNADA A TROCAR: ${titulo} já diz aqui o mesmo que no WordPress.`);
        return;
      }
      if (trocar) {
        // o que se arruma à mão no cabeçalho continua: assunto, capa, quadro "Nesta obra", "leia também" e se está pronto
        const novo = separa(texto, nome), campos = { ...novo.dados };
        for (const c of A_MAO) if (cabeca[c] !== undefined) campos[c] = cabeca[c]; else delete campos[c];
        if (cabeca['titulo-google'] && !campos['titulo-google']) campos['titulo-google'] = cabeca['titulo-google'];
        grava(nome, p, `---\n${Object.entries(campos).map(([c, v]) => `${c}: ${v}`).join('\n')}\n---\n${novo.corpo}`, trazido);
        console.log(`\nTROCADO: ${titulo} ficou com a versão do WordPress de ${dia(quando(p))}. O título, o resumo e o texto agora são os de lá, inclusive onde tinham sido arrumados aqui. A capa, o assunto, as peças de "Nesta obra" e o "Leia também" continuam os daqui.`);
        diz(mudou.slice(0, MOSTRA), '  ');
        if (mudou.length > MOSTRA) console.log(`  ... e mais ${quantos(mudou.length - MOSTRA, 'linha', 'linhas')}.`);
        console.log(`  Para voltar ao que estava aqui: git checkout -- ${arquivo}`);
        const sobrou = [...atual.matchAll(/\/img\/blog\/[\w-]+\.webp/g)].map(([f]) => f).filter((f) => !texto.includes(f));
        diz([...avisos, ...voltaram(prontas), ...(prontas.length ? [OLHE_AS_FOTOS] : []), ...(sobrou.length ? [`Fotos que saíram deste texto: ${[...new Set(sobrou)].join(', ')}. Se nenhum outro usa, apague de publico/.`] : [])]);
      } else {
        pendentes.push(nome);
        console.log(`\nMUDOU NO WORDPRESS: ${titulo}, em ${dia(quando(p))}.`);
        diz(mudou.slice(0, MOSTRA), '  ');
        if (mudou.length > MOSTRA) console.log(`  ... e mais ${quantos(mudou.length - MOSTRA, 'linha', 'linhas')}.`);
      }
    });
  }

  // ---------- o resumo ----------
  const soAqui = [...aqui].filter((nome) => !la.has(nome));
  console.log(`\n${quantos(la.size, 'texto', 'textos')} no WordPress: ${novos.length ? quantos(novos.length, 'novo', 'novos') : 'nenhum novo'}, ${mudados.length > iguais.length ? quantos(mudados.length - iguais.length, 'mudado', 'mudados') : 'nenhum mudado'}.`);
  if (iguais.length) console.log(`${iguais.length === 1 ? 'Conferi um texto que diz' : 'Conferi textos que dizem'} aqui o mesmo que no WordPress: ${iguais.length > 10 ? `${iguais.length} textos` : iguais.join(', ')}.`);
  if (tirados.length) console.log(`Estão no WordPress e não aqui, e são de antes da última leitura (foram tirados do site novo?): ${tirados.join(', ')}. Para trazer: ${COMANDO} -- --trocar nome-do-texto`);
  if (soAqui.length) console.log(`Estão só aqui (escritos no site novo, ou tirados do WordPress, ou com o endereço mudado lá): ${soAqui.join(', ')}.`);
  if (criados) console.log(`\nAgora rode npm run ver, leia cada texto novo e, quando estiver bom, escreva "pronto: sim" no arquivo dele.`);
  if (pendentes.length) console.log(`\nNos textos que mudaram, nada foi trocado aqui. Escolha, um por um:\n  ficar com a versão do WordPress:  ${COMANDO} -- --trocar ${pendentes[0]}\n  deixar como está e não ver mais:  ${COMANDO} -- --ja-vi ${pendentes[0]}`);

  if (opcoes.soOlhar) { console.log('\nSó olhei: nada foi gravado.\n'); return; }
  memoria.textos = [...new Set([...memoria.textos, ...la.keys()])].sort();      // o conferir avisa quando um destes fica sem ter para onde ir
  // a data só anda quando não ficou nada para trás; até lá, o que já foi resolvido fica anotado por texto
  if (falhas.length || pendentes.length) console.log(`\nA data da última leitura continua a mesma, porque ${falhas.length ? `${quantos(falhas.length, 'texto não veio', 'textos não vieram')}` : `${quantos(pendentes.length, 'texto mudado espera', 'textos mudados esperam')} a sua escolha`}.\n`);
  else { Object.assign(memoria, { ultimaLeitura: hora, jaVistos: {} }); console.log(`\nTudo em dia. A última leitura agora é de ${dia(hora)}.\n`); }
  gravaMemoria(memoria);
  if (falhas.length) process.exitCode = 1;
});
