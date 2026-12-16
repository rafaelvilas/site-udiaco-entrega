// A conferência da medição de visitas em cada página: sem estas marcas o site funciona igual e os números saem errados, sem ninguém notar.
// E a regra que protege quem visita: programa de medição nenhum carrega antes do aceite, nem lê o formulário do currículo.
import { TIPOS_DE_PAGINA } from './medicao.mjs';

const MEDIDOR = /\b(googletagmanager\.com|google-analytics\.com|googleadservices\.com|doubleclick\.net|connect\.facebook\.net|facebook\.com\/tr\b|snap\.licdn\.com|bat\.bing\.com|clarity\.ms|hotjar\.com|tiktok\.com\/i18n|rdstation)/i;
/** O endereço do programa de medição citado num trecho, ou undefined. */
export const medidorEm = (trecho) => MEDIDOR.exec(trecho)?.[0];
export const MEDIDOR_FORA_DO_LUGAR = 'Ali ele carregaria antes de a pessoa aceitar os cookies. Tire da página e ponha a ferramenta dentro do Gerenciador de Tags: quem o carrega, depois do aceite, é o js/medicao.js.';

/** `lista`: as etiquetas da página. `medicao`: se a medição está ligada em conteudo/medicao.json. */
export function confereMedicao(lista, { medicao }, erro) {
  if (!lista.find((e) => e.nome === 'body')?.atributos['data-pagina']) erro(`não diz à medição de visitas que página é. No cabeçalho do arquivo, escreva "pagina: " e o tipo (${TIPOS_DE_PAGINA.join(', ')}); numa página nova, uma palavra que diga o que ela é, como "pagina: certificados".`);
  for (const { nome, atributos: a } of lista) if (nome === 'a' && /^tel:/i.test(a.href ?? '') && !a['data-unidade']) erro(`tem um link de ligar (${a.href}) sem data-unidade, e a medição não saberia de que unidade foi a ligação. Use data-unidade="{{contatos.unidadeDoTelefone}}" ou o nome da unidade.`);

  const programas = lista.filter((e) => e.nome === 'script' && /^\/js\/medicao\.js(\?|$)/.test(e.atributos.src ?? '')).length;
  if (medicao && programas !== 1) erro(`${programas ? 'chama o js/medicao.js mais de uma vez' : 'está sem o js/medicao.js, e as visitas a ela não seriam contadas'}. Quem o põe é a marca {{medicao.programa}}, uma vez só, no fim de moldes/pagina.html.`);
  if (!medicao && programas) erro('chama o js/medicao.js com a medição desligada em conteudo/medicao.json. Quem o põe é a marca {{medicao.programa}}, no fim de moldes/pagina.html: tire o que foi escrito à mão.');
  if (medicao && lista.some((e) => e.nome === 'footer') && !lista.some((e) => 'data-cookies' in e.atributos)) erro('tem o rodapé sem o botão que abre o aviso de cookies de novo, e a pessoa não teria como mudar a resposta. Quem o põe é a marca {{medicao.botao}}, em moldes/partes/rodape.html.');

  const pedeDado = lista.some((e) => e.nome === 'input' && /^(email|tel|file)$/i.test(e.atributos.type ?? ''));
  if (medicao && pedeDado && lista.some((e) => e.nome === 'form' && e.atributos['data-medicao'] !== 'depois')) erro('tem um formulário com e-mail, telefone ou arquivo e sem data-medicao="depois" no <form>. Sem isso, os programas de medição leem o que a pessoa digita e mandam para fora.');
}
