// Monta o site inteiro na memória: junta dados, moldes e arquivos, e devolve o que deve existir na pasta pronta.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { MOLDES, PAGINAS } from './caminhos.mjs';
import { separa } from './cabecalho.mjs';
import { carimba } from './carimbo.mjs';
import { montaContatos } from './contatos.mjs';
import { leDados } from './dados.mjs';
import { codigoDosAntigos, leEnderecosAntigos } from './enderecos-antigos.mjs';
import { arquivoDoEndereco, enderecoDaPagina, enderecoDoProduto, enderecoDoTexto } from './enderecos.mjs';
import { para } from './erros.mjs';
import { feed } from './feed.mjs';
import { fotografo } from './fotos.mjs';
import { daEmpresa } from './google.mjs';
import { montaHospedagem } from './hospedagem.mjs';
import { montaBlog } from './blog.mjs';
import { montaInicial } from './inicial.mjs';
import { mapaDoSite, robots } from './mapa.mjs';
import { Html, leTexto, parte } from './marcas.mjs';
import { montaMedicao } from './medicao.mjs';
import { nomeCerto, nomeErrado } from './nomes.mjs';
import { montaObra } from './obra.mjs';
import { montaPagina } from './pagina.mjs';
import { montaProdutos, pergunta } from './produtos.mjs';
import { carimbosDePasta, impressao, lePublico } from './publico.mjs';
import { leTextos } from './textos.mjs';
import { listasDoFormulario, montaVagas } from './vagas.mjs';

/** "Carapicuíba, Guarujá, São Carlos e Resende" */
const emFrase = (nomes) => (nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes.join(''));

/** As páginas escritas à mão, em paginas/. */
const lePaginas = () => readdirSync(PAGINAS).filter((f) => /\.html$/i.test(f)).map((arquivo) => {
  if (!nomeCerto(arquivo)) para(nomeErrado(`paginas/${arquivo}`, arquivo));
  const onde = `paginas/${arquivo}`, texto = leTexto(join(PAGINAS, arquivo));
  return { onde, texto, endereco: separa(texto, onde).dados.endereco || enderecoDaPagina(arquivo.slice(0, -5)) };
});

/** Os endereços de todas as páginas, conferindo se dois arquivos não querem o mesmo. */
function confereEnderecos(listas, arquivos) {
  const donos = new Map([...arquivos.keys()].map((a) => [`/${a.split('/')[1]}/`, 'uma pasta de publico/']));
  for (const { endereco, onde } of listas) {
    if (donos.has(endereco)) para(`${onde} quer o endereço ${endereco}, que já é de ${donos.get(endereco)}. Troque o nome de um dos dois.`);
    donos.set(endereco, onde);
  }
  return new Set(listas.map((l) => l.endereco));
}

/**
 * `teste`: todas as páginas pedem para ficar fora do Google. `rascunhos`: inclui os textos do blog com "pronto: não".
 * Devolve também `avisos` (não impedem de publicar), `faltas` (o site monta, mas o conferir não deixa publicar), `rascunhos` (os textos
 * que esperam), `antigos` (a tabela dos endereços do site antigo, com o código da resposta), `medicao` (se a medição de visitas está ligada)
 * e `hospedagem` (o que diz à hospedagem como entregar o site; quem junta ao resto é comHospedagem).
 */
export function montaSite({ teste = false, rascunhos = false } = {}) {
  const arquivos = lePublico(), pastas = carimbosDePasta(arquivos);
  const fotos = fotografo(arquivos);
  const { dados, problemas, avisos } = leDados({ fotos, arquivos });
  const { textos, naInicial, ...doBlog } = leTextos(dados, fotos, rascunhos);
  const antigos = { regras: leEnderecosAntigos(), codigo: codigoDosAntigos() };
  if (problemas.length || doBlog.problemas.length) para([...problemas, ...doBlog.problemas]);
  const aMao = lePaginas();

  const enderecos = confereEnderecos([
    ...aMao,
    { endereco: '/blog/', onde: 'a lista do blog' },
    { endereco: '/produtos/', onde: 'a pasta dos produtos' },
    ...dados.produtos.produtos.map((p) => ({ endereco: enderecoDoProduto(p.id), onde: `o produto "${p.id}"` })),
    ...textos.map((t) => ({ endereco: enderecoDoTexto(t.slug), onde: t.onde }))
  ], arquivos);
  enderecos.delete('/produtos/');          // a pasta existe, mas não tem página própria: a lista está na inicial
  const existe = (endereco) => enderecos.has(endereco);

  // o que todas as páginas enxergam nas marcas {{...}}
  const contatos = montaContatos(dados.contatos);
  const produtos = montaProdutos({ dados, fotos, contatos, arquivos });
  const marcas = {
    ...contatos.marcas,
    empresa: {
      ...dados.empresa,
      unidades: dados.contatos.unidades.length,
      cidades: emFrase(dados.contatos.unidades.map((u) => u.nome)),
      // "no Guarujá, em São Carlos e em Resende": as unidades além da matriz, que é a primeira da lista
      outrasUnidades: emFrase(dados.contatos.unidades.slice(1).map((u) => u.emFrase))
    },
    medicao: montaMedicao(dados.medicao),
    ano: new Date().getFullYear(),
    carimbo: { entrada: pastas['/entrada/'], obra: pastas['/img/obra/'] },
    produtos: produtos.marcas,
    perguntas: Object.fromEntries(Object.entries(dados.produtos.perguntasComuns ?? {}).map(([nome, q]) => [nome, pergunta(q)]))
  };
  marcas.google = { empresa: daEmpresa(dados) };
  const obra = montaObra({ dados });
  const blog = montaBlog({ dados, textos, fotos, existe, marcas });
  Object.assign(marcas, {
    inicial: montaInicial({ dados, doBlog: naInicial, fotos, existe }),
    obra: obra.marcas,
    blog: blog.marcas,
    vagas: montaVagas({ dados, contatos, marcas }),
    // a política de privacidade só fala em cookie de estatística e de anúncio quando a medição (conteudo/medicao.json) está ligada
    privacidade: { medicao: new Html(parte(dados.medicao.ligada ? 'cookies-da-medicao' : 'cookies-sem-medicao', marcas)) }
  });

  // css e dados primeiro: a impressão deles já conta os arquivos que eles citam
  const troca = (endereco, texto) => arquivos.set(endereco, { texto, v: impressao(texto) });
  for (const [endereco, { origem }] of arquivos) if (endereco.endsWith('.css')) troca(endereco, carimba(leTexto(origem), arquivos, pastas, `publico${endereco}`));
  troca('/dados/obra.json', carimba(obra.dadosDoPasseio(), arquivos, pastas, 'conteudo/obra.json'));

  const base = { teste, marcas, menu: dados.menu, produtos: dados.produtos.produtos, existe };
  const molde = (nome) => ({ onde: `moldes/${nome}.html`, texto: leTexto(join(MOLDES, `${nome}.html`)) });
  const paginas = [
    ...aMao.map((p) => ({ ...p })),
    ...produtos.paginas.map((p) => ({ ...molde('produto'), ...p })),
    { ...molde('lista-do-blog'), endereco: '/blog/', area: '/blog/' },
    ...blog.paginas.map((p) => ({ ...molde('texto-do-blog'), ...p, area: '/blog/' }))
  ].map((p) => ({ quando: p.quando, ...montaPagina({ ...p, base }) }));

  const saida = new Map([...arquivos].map(([endereco, a]) => [endereco.slice(1), a]));
  for (const p of paginas) saida.set(arquivoDoEndereco(p.endereco), { texto: carimba(p.texto, arquivos, pastas, `a página ${p.endereco}`) });
  const noMapa = paginas.filter((p) => p.publicavel).sort((a, b) => a.endereco.localeCompare(b.endereco));
  saida.set('feed.xml', { texto: feed(blog.prontos) });
  if (!teste) saida.set('sitemap.xml', { texto: mapaDoSite(noMapa) });
  saida.set('robots.txt', { texto: robots(teste) });
  const hospedagem = montaHospedagem({ antigos, medicao: dados.medicao, contatos: dados.contatos, listas: listasDoFormulario({ dados, contatos }), carimba: (texto) => carimba(texto, arquivos, pastas, 'a tabela dos endereços antigos') });
  return { saida, paginas, textos, rascunhos: doBlog.rascunhos, antigos, medicao: dados.medicao.ligada, hospedagem, avisos: [...avisos, ...doBlog.avisos], faltas: blog.faltas };
}
