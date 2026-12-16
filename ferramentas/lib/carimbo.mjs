// Põe ?v=<impressão> em todo endereço de arquivo do próprio site citado no HTML, no CSS e nos dados. Quem escreve página ou molde não
// pensa nisso: escreve /img/foto-800.webp e pronto. De quebra, descobre o arquivo citado que não existe.
import { SITE } from './caminhos.mjs';
import { para } from './erros.mjs';
import { PASTAS_INTEIRAS } from './publico.mjs';

const oficial = SITE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// o endereço vem depois de aspas, parêntese, espaço, vírgula ou =, com ou sem https://udiaco.com.br na frente, e ainda sem carimbo
const ENDERECO = new RegExp(`(["'(=,\\s](?:${oficial})?)(/(?:css|js|img|video|fontes|entrada|anatomia|dados)/[\\w./-]+\\.\\w+)(?![\\w?])`, 'g');

/** `arquivos` é o Map de endereço para { v }; `pastas`, os carimbos das pastas inteiras. */
export function carimba(texto, arquivos, pastas, onde) {
  const faltam = new Set();
  const pronto = texto.replace(ENDERECO, (tudo, antes, endereco) => {
    const arquivo = arquivos.get(endereco);
    if (!arquivo) { faltam.add(endereco); return tudo; }
    const pasta = PASTAS_INTEIRAS.find((p) => endereco.startsWith(p));
    return `${antes}${endereco}?v=${pasta ? pastas[pasta] : arquivo.v}`;
  });
  if (faltam.size) para([...faltam].map((f) => `${onde} cita ${f}, que não existe. Ponha o arquivo em publico${f} ou corrija o nome (maiúscula e minúscula contam).`));
  return pronto;
}
