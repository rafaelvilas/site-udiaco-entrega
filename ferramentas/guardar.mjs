// npm run guardar -- "o que mudou": confere o site, guarda as mudanças no rascunho e envia ao GitHub da pessoa. Não publica.
// Com a Cloudflare ou a Vercel ligada, espera e devolve o endereço de prova, para ver no celular. Sem nada mudado aqui, traz o que foi guardado em outro
// computador. Se duas pessoas mudaram a mesma coisa, para e mostra as duas versões; depois de escolhida uma, o mesmo comando termina a junção.
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { CONFIGURACAO, RAIZ, SITE } from './lib/caminhos.mjs';
import { exigeConferido } from './lib/conferencia.mjs';
import { para, roda } from './lib/erros.mjs';
import { fazGit, versao } from './lib/git.mjs';
import { daProva, hospedagemLigada } from './lib/github.mjs';
import { buscaNovidades, envia, enviaCopias, explicaConflitos, junta, paraEDecide } from './lib/juntar.mjs';
import { emLinhas, mudancas } from './lib/mudancas.mjs';
import { mostraAProva } from './lib/publicacao.mjs';
import { RASCUNHO, arquivosEmConflito, assina, exigeRepositorio, fotografia, haMudanca, juntando, registra, vaiParaORascunho } from './lib/repositorio.mjs';

const MB = 1024 * 1024, LIMITE = 50 * MB;        // acima de 100 MB o GitHub recusa o envio inteiro, e depois de guardado o arquivo não sai mais da história

function exigeArquivosPequenos() {
  const mudados = fazGit(['ls-files', '--others', '--modified', '--exclude-standard', '-z']).split('\0').filter(Boolean);
  const grandes = mudados.filter((f) => { try { return statSync(join(RAIZ, f)).size > LIMITE; } catch { return false; } });
  if (grandes.length) para(`${grandes.join(', ')} ${grandes.length === 1 ? 'é grande demais' : 'são grandes demais'} para o GitHub, que aceita até 100 MB por arquivo. Tire da pasta do projeto: os originais de foto e vídeo ficam numa pasta da empresa, e aqui só entra a versão pronta para o site.`);
}

/** Guarda neste computador o que mudou na pasta. Devolve false se não havia nada. */
function guardaAqui(mensagem) {
  const emJuncao = juntando();
  if (!emJuncao && !haMudanca()) return false;
  if (!emJuncao && !mensagem) {
    emLinhas(mudancas('HEAD', fotografia())).forEach((l) => console.log(l));
    para('falta dizer o que mudou, numa frase: npm run guardar -- "Troquei o telefone de Resende". É por ela que a pessoa reconhece a versão depois.');
  }
  exigeArquivosPequenos();
  exigeConferido('Nada foi guardado, e as mudanças continuam na pasta.');
  const lista = mudancas('HEAD', fotografia());
  registra(mensagem || 'Juntar o que foi guardado em outro computador');
  console.log(`\nGuardado neste computador${mensagem ? `: "${mensagem}"` : ', com a escolha feita nos trechos em que as duas versões se atrapalhavam'}.`);
  emLinhas(lista).forEach((l) => console.log(l));
  return true;
}

/** Traz o que houver de novo no GitHub, junta e envia. `conferido`: o que está aqui acabou de passar na conferência. Devolve 'foi', 'nada' ou 'sem-internet'. */
function levaAoGitHub(repositorio, deOutroRamo, conferido) {
  for (let vez = 1; vez <= 3; vez++) {
    if (!buscaNovidades({ obrigatorio: false })) return 'sem-internet';
    const veio = junta(deOutroRamo);
    if (veio) {
      console.log(deOutroRamo ? '\nVeio do ramo em que a pasta estava, ou do GitHub:' : '\nVeio do GitHub, guardado em outro computador:');
      emLinhas(veio).forEach((l) => console.log(l));
      conferido = false;
    }
    // só vai o que passou: cada parte pode estar certa, e as duas juntas não. E a vez anterior pode ter parado aqui mesmo, ou no npm run desfazer
    if (!conferido && versao('HEAD') !== versao(`refs/remotes/origin/${RASCUNHO}`)) {
      exigeConferido(`${veio ? 'O que estava aqui e o que veio, juntos, não formam um site certo. ' : ''}Está tudo guardado neste computador, e nada foi enviado.`);
      conferido = true;
    }
    const ida = envia(repositorio, { [RASCUNHO]: 'HEAD' });
    if (ida !== 'atrasado') return ida;          // alguém enviou neste meio-tempo: traz de novo e tenta outra vez
  }
  return para('outra pessoa está guardando ao mesmo tempo, e o GitHub recusou três envios seguidos. Está tudo guardado neste computador: espere um minuto e rode npm run guardar.');
}

await roda(async () => {
  const mensagem = process.argv.slice(2).join(' ').replace(/\s+/g, ' ').trim();
  if (mensagem.startsWith('-')) para(`não entendi "${mensagem}". Use npm run guardar -- "o que mudou, numa frase".`);
  const repositorio = exigeRepositorio();
  assina();
  let deOutroRamo = null;
  if (!arquivosEmConflito().length) deOutroRamo = juntando() ? null : vaiParaORascunho(mensagem);
  else if (explicaConflitos(juntando() ? 'MERGE_HEAD' : null)) paraEDecide(juntando());

  const guardou = guardaAqui(mensagem), ida = levaAoGitHub(repositorio, deOutroRamo, guardou);
  if (ida === 'sem-internet') {
    console.log(`\nSem internet: ${guardou ? 'o trabalho está guardado só neste computador' : 'não deu para falar com o GitHub'}. Quando ela voltar, rode npm run guardar para enviar.`);
    process.exitCode = 1;
    return;
  }
  console.log(ida === 'foi' ? `\nEstá no GitHub, no rascunho: https://github.com/${repositorio}. Nada foi publicado.` : `\n${guardou ? '' : 'Não há nada novo para guardar: '}este computador e o GitHub estão iguais.`);
  const copias = enviaCopias(repositorio);
  if (copias) console.log(`Também foi para o GitHub ${copias === 1 ? 'a cópia que só existia' : `o que só existia em ${copias} cópias`} neste computador (npm run desfazer -- --recuperar mostra todas).`);
  if (daProva(hospedagemLigada(repositorio))) await mostraAProva(repositorio, { acabouDeIr: ida === 'foi' });
  else console.log('Para ver o site neste computador: npm run ver');
  if (!CONFIGURACAO.trocadoEm) console.log(`O site novo ainda não entrou no ar: quem abre ${new URL(SITE).hostname} ainda vê o site antigo. Diga isso à pessoa.`);
});
