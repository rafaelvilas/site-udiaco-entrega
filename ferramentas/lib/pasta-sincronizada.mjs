// As pastas que se copiam sozinhas para a nuvem estragam um projeto guardado no Git: trocam arquivo no meio de uma gravação, criam "cópia em
// conflito" e tiram do computador o que acham que não se usa. Os nomes abaixo são os dos programas, como aparecem no caminho da pasta.
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, relative, sep } from 'node:path';

const NUVENS = {
  OneDrive: /^onedrive/i, Dropbox: /^dropbox/i, iCloud: /^(?:icloud ?drive|mobile documents)$/i, 'Google Drive': /^(?:google ?drive.*|meu drive|my drive)$/i
};

/** O nome do programa que sincroniza esta pasta, ou vazio. */
export function ondeSincroniza(pasta) {
  const [primeira] = relative(homedir(), pasta).split(sep);
  // no Mac, a Mesa e os Documentos podem estar no iCloud sem que o caminho mostre
  if (['Desktop', 'Documents'].includes(primeira) && existsSync(join(homedir(), 'Library', 'Mobile Documents', 'com~apple~CloudDocs', primeira))) return 'iCloud';
  return Object.keys(NUVENS).find((nome) => pasta.split(sep).some((parte) => NUVENS[nome].test(parte))) ?? '';
}
