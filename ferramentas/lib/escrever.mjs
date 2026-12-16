// Grava a pasta pronta mexendo só no que mudou: o que sobrou da montagem anterior sai, o que é igual fica, o resto é escrito.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, statSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/**
 * Apaga de `dir` o que não está em `saida` e devolve quantos arquivos saíram. Vem antes de escrever, e olha o nome como está no disco:
 * para o Windows e o Mac, Foto.webp e foto.webp são o mesmo arquivo. Escrever primeiro e apagar depois levava os dois embora.
 */
function tiraSobras(dir, saida, prefixo = '') {
  let apagados = 0;
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    const inteiro = join(dir, item.name), caminho = prefixo + item.name;
    if (item.isDirectory()) {
      apagados += tiraSobras(inteiro, saida, `${caminho}/`);
      if (!readdirSync(inteiro).length) rmdirSync(inteiro);
    } else if (!saida.has(caminho)) { unlinkSync(inteiro); apagados++; }
  }
  return apagados;
}

/** `saida`: Map de 'css/padrao.css' para { texto } (gerado) ou { origem, tamanho, quando } (cópia). Devolve { escritos, apagados }. */
export function grava(pasta, saida) {
  mkdirSync(pasta, { recursive: true });
  const apagados = tiraSobras(pasta, saida);
  let escritos = 0;
  const pastasFeitas = new Set();
  for (const [caminho, item] of saida) {
    const destino = join(pasta, caminho), dele = dirname(destino);
    if (!pastasFeitas.has(dele)) { mkdirSync(dele, { recursive: true }); pastasFeitas.add(dele); }
    const atual = existsSync(destino) ? statSync(destino) : null;
    if (item.texto !== undefined) {
      if (atual && readFileSync(destino, 'utf8') === item.texto) continue;
      writeFileSync(destino, item.texto);
    } else {
      // a cópia guarda a data do original: mesma data e mesmo tamanho é o mesmo arquivo
      if (atual && atual.size === item.tamanho && Math.abs(atual.mtimeMs - item.quando) < 2) continue;
      copyFileSync(item.origem, destino);
      utimesSync(destino, item.quando / 1000, item.quando / 1000);
    }
    escritos++;
  }
  return { escritos, apagados };
}
