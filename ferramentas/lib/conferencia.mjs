// Roda o npm run conferir antes de guardar e de publicar. É um programa à parte, para valer também o que acabou de chegar do GitHub.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { RAIZ } from './caminhos.mjs';
import { para } from './erros.mjs';

/** Mostra os avisos. Com erro, mostra os erros e para. `consequencia`: o que deixou de acontecer por causa deles. `pasta`: onde o projeto está. */
export function exigeConferido(consequencia, pasta = RAIZ) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(pasta, 'ferramentas', 'conferir.mjs')], { cwd: pasta, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const avisos = stdout.split('\n').filter((l) => l.startsWith('Aviso: '));
  if (status === 0) { console.log(`Conferido: nenhum erro${avisos.length ? `, e ${avisos.length === 1 ? '1 aviso' : `${avisos.length} avisos`}:\n${avisos.slice(0, 8).join('\n')}${avisos.length > 8 ? '\n(a lista inteira: npm run conferir)' : ''}` : ' e nenhum aviso.'}`); return; }
  const erros = stderr.split('\n').filter((l) => /^(?:ERRO: |  - )/.test(l));
  console.error(erros.join('\n') || stderr.trim());                           // sem essas linhas, foi o programa que falhou, e o rastro importa
  para(`a conferência achou erro no site, e está escrito acima. ${consequencia}`);
}
