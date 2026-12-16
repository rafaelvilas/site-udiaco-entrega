// As opções escritas depois do -- num comando, como em npm run voltar -- --para no-ar/2026-12-31-0915 --sim.
import { parseArgs } from 'node:util';
import { para } from './erros.mjs';

/**
 * Para, se uma opção não chegou. No PowerShell, o npm que vem no Node 20, e em parte do 22 e do 24, come o -- do comando e fica com a opção para
 * ele: o programa rodaria sem saber dela, e o desfazer desfaria o que era só para mostrar. O rastro fica no ambiente, como npm_config_sim. O
 * programa não se serve do rastro: só o comando escrito por inteiro passa pela pergunta das travas do Claude.
 * `comValor` são as opções que levam alguma coisa depois; `semValor`, as outras.
 */
export function exigeOpcoes(comValor, semValor = []) {
  const rastro = (nome) => process.env[`npm_config_${nome.replaceAll('-', '_')}`], vieram = (nomes) => nomes.filter(rastro), perdidas = [...vieram(comValor), ...vieram(semValor)];
  if (!perdidas.length) return;
  const soltos = process.argv.slice(2), entreAspas = (t) => (/[^\w./:-]/.test(t) ? `"${t}"` : t);
  const pedido = [...vieram(comValor).flatMap((n) => [`--${n}`, ...(rastro(n) === 'true' ? soltos.splice(0, 1) : [rastro(n)])]), ...soltos, ...vieram(semValor).map((n) => `--${n}`)];
  para(`a opção --${perdidas[0]} não chegou ao programa: faltaram os dois traços soltos antes dela, ou o npm deste computador, no PowerShell, os comeu. Nada foi feito. Rode o mesmo pedido sem o npm: node ferramentas/${process.env.npm_lifecycle_event ?? 'o-programa'}.mjs ${pedido.map(entreAspas).join(' ')}`);
}

/** `options` no formato do parseArgs do Node. Opção escrita errada para o programa, com a frase `uso`, que diz o jeito certo. */
export function opcoes(options, uso) {
  const doTipo = (tipo) => Object.keys(options).filter((nome) => options[nome].type === tipo);
  exigeOpcoes(doTipo('string'), doTipo('boolean'));
  try { return parseArgs({ options }).values; } catch { return para(`não entendi "${process.argv.slice(2).join(' ')}". ${uso}`); }
}
