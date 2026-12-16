// npm run ver: mostra o site neste computador, com os textos do blog que ainda estão em rascunho ("pronto: não"), e monta de novo a cada
// arquivo salvo. A página aberta no navegador se atualiza sozinha. Para encerrar: Ctrl+C.
// Usa a porta 4173 ou a próxima livre; com PORT=5000 no ambiente, usa essa.
import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import { join } from 'node:path';
import { RAIZ } from './lib/caminhos.mjs';
import { para, roda } from './lib/erros.mjs';
import { servidor } from './lib/servidor.mjs';

const SAIDA = '.previa';          // pasta própria: o rascunho nunca se mistura com a pasta pronto/, que é a que vai para o ar

/** Cada montagem é um processo novo, para valer também a mudança feita nos próprios programas de ferramentas/. */
const monta = () => new Promise((ok) => {
  spawn(process.execPath, [join(RAIZ, 'ferramentas', 'montar.mjs'), '--rascunhos', '--saida', SAIDA], { cwd: RAIZ, stdio: 'inherit' })
    .on('close', (codigo) => ok(codigo === 0));
});

await roda(async () => {
  if (!await monta()) { process.exitCode = 1; return; }
  const site = servidor(join(RAIZ, SAIDA));
  site.montou();

  const pedida = process.env.PORT;
  if (pedida && !/^\d{2,5}$/.test(pedida)) para(`PORT precisa ser um número de porta, como 4173 (está "${pedida}").`);
  const porta = await site.abre(Number(pedida || 4173), !pedida)
    .catch((erro) => para(erro.code === 'EADDRINUSE' ? `a porta ${pedida || 4173} já está em uso. Feche o outro programa ou escolha outra porta.` : `não consegui abrir a porta: ${erro.message}`));
  console.log(`\nO site está em http://localhost:${porta}/\nSalve um arquivo e a página se atualiza. Para encerrar: Ctrl+C.\n`);

  // Salvar dispara vários avisos seguidos: espera 150 ms de silêncio. Mudança no meio de uma montagem pede outra depois.
  let espera, montando = false, pendente = false;
  const remonta = async () => {
    if (montando) { pendente = true; return; }
    montando = true;
    do {
      pendente = false;
      if (await monta()) site.montou();
      else console.log('A página continua mostrando a última versão que deu certo.\n');
    } while (pendente);
    montando = false;
  };
  for (const pasta of ['conteudo', 'paginas', 'moldes', 'publico', 'ferramentas']) {
    watch(join(RAIZ, pasta), { recursive: true }, () => { clearTimeout(espera); espera = setTimeout(remonta, 150); });
  }
});
