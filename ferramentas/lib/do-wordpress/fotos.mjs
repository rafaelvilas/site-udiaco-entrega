// O nome das fotos de um texto do WordPress no site novo: o endereço do texto e um número, sempre o mesmo a cada vez que o texto é trazido.
import { PUBLICO } from '../caminhos.mjs';

const CURTO = 48;
/** O endereço do texto, cortado numa palavra inteira quando é comprido. */
export const nomeCurto = (endereco) => (endereco.length <= CURTO ? endereco : endereco.slice(0, CURTO + 1).replace(/-[^-]*$/, '')).replaceAll('_', '-');

/** As fotos de um texto ficam em publico/img/blog/. No texto, o endereço é /img/blog/<nome>.webp. */
export const PASTA = `${PUBLICO}/img/blog`;
export const enderecoDaFoto = (nome) => `/img/blog/${nome}.webp`;

/** O WordPress guarda a mesma foto em vários tamanhos (foto.jpg, foto-1024x525.jpg, foto-scaled.jpg). Isto diz se duas são a mesma.
 * 1.jpg e 1.png são fotos diferentes: o final do nome conta. */
export const semTamanho = (src) => decodeURI(src).replace(/^https?:\/\/(?:www\.)?/, '').replace(/[?#].*$/, '').replace(/(?:-\d{2,4}x\d{2,4}|-scaled|-min)*(?=\.\w+$)/, '').toLowerCase();
