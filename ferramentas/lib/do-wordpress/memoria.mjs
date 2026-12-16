// O que o trazer-do-wordpress lembra de uma vez para a outra. Vai no Git, para valer em qualquer computador: conteudo/do-wordpress.json e, nos
// documentos internos, a lista das fotos.
import { existsSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONTEUDO, RAIZ } from '../caminhos.mjs';
import { INTERNOS } from '../documentos-internos.mjs';
import { para } from '../erros.mjs';
import { erroNoJson } from '../json.mjs';
import { leArquivo } from '../leitura.mjs';

const ONDE = 'conteudo/do-wordpress.json', ARQUIVO = join(CONTEUDO, 'do-wordpress.json');
const ONDE_AS_FOTOS = `${INTERNOS}/fotos-do-blog-antigo.json`, AS_FOTOS = join(RAIZ, ONDE_AS_FOTOS);

function leJson(arquivo, onde, falta) {
  if (!existsSync(arquivo)) para(`falta o arquivo ${onde}, ${falta}`);
  const texto = leArquivo(arquivo), achado = erroNoJson(texto);
  if (achado) para(`${onde}, linha ${achado.linha}: ${achado.motivo} O trecho: ${achado.trecho}`);
  return JSON.parse(texto);
}

function leMemoria() {
  const memoria = leJson(ARQUIVO, ONDE, 'que diz até quando os textos do site antigo já foram trazidos. Recupere-o no Git.');
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(memoria.ultimaLeitura)) para(`${ONDE}: "ultimaLeitura" precisa ser como 2026-12-15T12:56:00 (está ${JSON.stringify(memoria.ultimaLeitura)}).`);
  return { ...memoria, textos: memoria.textos ?? [], jaVistos: memoria.jaVistos ?? {}, linksMortos: memoria.linksMortos ?? [] };
}

/** A memória inteira, com as fotos: { textos, jaVistos, linksMortos, ultimaLeitura, fotos, fotosDeFora }. */
export function leTudo() {
  const { fotos, fotosDeFora } = leJson(AS_FOTOS, ONDE_AS_FOTOS, 'que diz que foto do blog antigo é qual daqui, e sem ele as fotos viriam todas de novo. Ele vem com os documentos internos da empresa: rode npm run criar-repositorio, que põe o que falta.');
  return { ...leMemoria(), fotos: fotos ?? {}, fotosDeFora: fotosDeFora ?? {} };
}

/** Os endereços dos textos que o blog do site antigo tinha. O conferir usa para avisar quando um deles fica sem ter para onde ir. */
export const textosDoSiteAntigo = () => (existsSync(ARQUIVO) ? leMemoria().textos : []);

function grava(arquivo, dados) {
  writeFileSync(`${arquivo}.novo`, `${JSON.stringify(dados, null, 2)}\n`);
  renameSync(`${arquivo}.novo`, arquivo);
}

export function gravaMemoria({ fotos, fotosDeFora, ...memoria }) {
  grava(AS_FOTOS, { ...JSON.parse(leArquivo(AS_FOTOS)), fotos, fotosDeFora });
  grava(ARQUIVO, memoria);
}
