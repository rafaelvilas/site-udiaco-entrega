// Onde cada coisa mora. Tudo a partir da pasta do projeto, para funcionar em qualquer computador.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CONTEUDO = join(RAIZ, 'conteudo');
export const PAGINAS = join(RAIZ, 'paginas');
export const MOLDES = join(RAIZ, 'moldes');
export const PUBLICO = join(RAIZ, 'publico');

/** O que é do site e não é conteúdo: o endereço oficial e as listas que a conferência usa. Fica no package.json. */
export const { site: CONFIGURACAO } = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8'));
/** O endereço oficial, sem barra no fim. Usado no canonical, no mapa do site e na imagem de compartilhar. */
export const SITE = CONFIGURACAO.endereco.replace(/\/+$/, '');
