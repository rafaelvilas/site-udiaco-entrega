// npm run conferir: monta o site e procura defeito antes de publicar. Sai com código 1 se achar erro. Aviso não impede de publicar.
// As conferências estão em lib/: confere-pagina (cada página), confere-arquivos (fotos, vídeos, tamanhos), confere-enderecos (a tabela dos
// endereços antigos), confere-hospedagem (o que a hospedagem recebe), confere-google (o que é para a busca), confere-medicao (o que conta as
// visitas), confere-escritos (contato fora do lugar, dado pessoal), confere-projeto (documentos internos, travas do Claude) e confere-guias (as
// habilidades e os guias que o Claude lê). Os dados de conteudo/ já foram conferidos na montagem (confere-dados).
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CONFIGURACAO, RAIZ } from './lib/caminhos.mjs';
import { confereArquivos } from './lib/confere-arquivos.mjs';
import { confereCodigo, confereEnderecosAntigos } from './lib/confere-enderecos.mjs';
import { confereContatosEscritos } from './lib/confere-escritos.mjs';
import { confereTextoNovo } from './lib/confere-google.mjs';
import { confereGuias } from './lib/confere-guias.mjs';
import { confereHospedagem } from './lib/confere-hospedagem.mjs';
import { conferePagina } from './lib/confere-pagina.mjs';
import { confereProjeto } from './lib/confere-projeto.mjs';
import { textosDoSiteAntigo } from './lib/do-wordpress/memoria.mjs';
import { antigosGuardados } from './lib/enderecos-antigos.mjs';
import { arquivoDoEndereco } from './lib/enderecos.mjs';
import { roda } from './lib/erros.mjs';
import { grava } from './lib/escrever.mjs';
import { comHospedagem } from './lib/hospedagem.mjs';
import { etiquetas } from './lib/html.mjs';
import { montaSite } from './lib/site.mjs';

await roda(() => {
  const pasta = join(RAIZ, 'pronto');
  const { paginas, textos, rascunhos, antigos, medicao, avisos: daMontagem, faltas, ...site } = montaSite();
  grava(pasta, comHospedagem(site));

  const erros = [...faltas], avisos = [...daMontagem];
  const anota = { erro: (m) => erros.push(m), aviso: (m) => avisos.push(m) };
  const arquivos = new Set(readdirSync(pasta, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
    .map((f) => join(f.parentPath ?? f.path, f.name).slice(pasta.length + 1).replaceAll('\\', '/')));
  const conteudos = confereArquivos(pasta, arquivos, rascunhos, anota);

  const htmls = new Map(paginas.map((p) => [p.endereco, conteudos[arquivoDoEndereco(p.endereco)]]));
  const guardados = new Map();
  const ids = (endereco) => {
    if (!guardados.has(endereco)) {
      const achados = new Set();
      for (const { atributos: a } of etiquetas(htmls.get(endereco) ?? '').lista) {
        if (a.id) achados.add(a.id);
        if (a['data-ir']) achados.add(a['data-ir']).add(`${a['data-ir']}/${a['data-prod']}`);    // as paradas e os produtos do passeio da obra
      }
      guardados.set(endereco, achados);
    }
    return guardados.get(endereco);
  };
  const doTexto = new Map(textos.map((t) => [`/${t.slug}/`, t]));
  const titulos = new Map(), descricoes = new Map();
  for (const [endereco, html] of htmls) {
    const texto = doTexto.get(endereco), onde = texto ? `${texto.onde}` : `a página ${endereco}`;
    const { titulo, descricao } = conferePagina({
      endereco, html, arquivos, peso: (arquivo) => statSync(join(pasta, arquivo)).size, ids, medicao, textoDoBlog: Boolean(texto), textoAntigo: Boolean(texto) && texto.data < CONFIGURACAO.textosNovosDesde
    }, { erro: (m) => erros.push(`${onde}: ${m}`), aviso: (m) => avisos.push(`${onde}: ${m}`) });
    if (titulos.has(titulo)) erros.push(`${onde}: o título "${titulo}" é o mesmo da outra: ${titulos.get(titulo)}. Cada página precisa do seu.`);
    titulos.set(titulo, onde);
    if (descricao && descricoes.has(descricao)) avisos.push(`${onde}: a descrição para o Google é a mesma da outra: ${descricoes.get(descricao)}. Escreva uma frase própria, para quem procura saber qual das duas abrir.`);
    descricoes.set(descricao, onde);
    if (texto && texto.data >= CONFIGURACAO.textosNovosDesde) confereTextoNovo(texto, { pasta, arquivos }, (m) => avisos.push(`${onde}: ${m}`));
  }
  confereCodigo({ codigo: antigos.codigo, trocadoEm: CONFIGURACAO.trocadoEm }, anota);
  const existem = [...htmls.keys(), ...[...arquivos].map((a) => `/${a}`)];
  confereHospedagem({ ...site.hospedagem, existem, textos: conteudos }, anota.erro);
  confereEnderecosAntigos(antigos.regras, {
    existem, ids, guardados: antigosGuardados(), textosAntigos: textosDoSiteAntigo()
  }, anota);
  confereContatosEscritos(anota);
  confereProjeto(anota);
  confereGuias(anota);

  avisos.forEach((a) => console.log(`Aviso: ${a}`));
  erros.forEach((e) => console.error(`ERRO: ${e}`));
  const conta = (n, um, muitos) => (n === 0 ? `nenhum ${um}` : `${n} ${n === 1 ? um : muitos}`);
  console.log(`\nConferidas ${paginas.length} páginas e ${arquivos.size} arquivos: ${conta(erros.length, 'erro', 'erros')}, ${conta(avisos.length, 'aviso', 'avisos')}.`);
  console.log(`Endereços antigos: ${antigos.regras.length} linhas na tabela, com o código ${antigos.codigo}${antigos.codigo === 302 ? ' (provisório; o porquê e quando mudar estão no package.json, em site)' : ''}.`);
  console.log(erros.length ? 'Não publique antes de corrigir os erros.' : 'Nenhum erro: dá para guardar.');
  if (erros.length) process.exitCode = 1;
});
