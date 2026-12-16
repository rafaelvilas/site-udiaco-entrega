// Telefones, WhatsApp e unidades, a partir de conteudo/contatos.json. É o único lugar que monta link de ligar e de WhatsApp.
import { h } from './marcas.mjs';

export const FIXO_OU_CELULAR = /^\(\d{2}\) \d{4,5}-\d{4}$/;
/** Com DDD, ou os que valem no país inteiro: 0800 123 4567, 0300 123 4567, 4003-1234. */
export const TELEFONE = /^(?:\(\d{2}\) \d{4,5}-\d{4}|0[38]00[ -]\d{3}[ -]?\d{3,4}|[34]00\d[ -]\d{4})$/;

const soNumeros = (telefone) => telefone.replace(/\D/g, '');
/** (11) 4189-9144 vira tel:+551141899144. O 0800 e o 4003 não têm DDD e não levam o +55: com ele, a ligação não completa. */
export const ligar = (telefone) => `tel:${FIXO_OU_CELULAR.test(telefone) ? '+55' : ''}${soNumeros(telefone)}`;

/** "São Carlos" vira sao-carlos: o nome da unidade dentro de uma marca, {{contatos.telefoneDe.sao-carlos}}. */
export const chaveDaUnidade = (nome) => nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

export function montaContatos(contatos) {
  const conversa = `https://wa.me/55${soNumeros(contatos.whatsapp)}`;
  const mensagens = contatos.mensagensDoWhatsapp;
  /** O link do WhatsApp com a mensagem já escrita. `nome` entra no lugar de {nome}. */
  const whatsapp = (qual, nome = '') => `${conversa}?text=${encodeURIComponent(mensagens[qual].replace('{nome}', nome))}`;
  const onde = (u) => [u.funcao, u.endereco].filter(Boolean).join(' · ');

  return {
    whatsapp,
    unidades: contatos.unidades.map((u) => `${u.nome} (${u.estado})`),
    /** O que os moldes enxergam como {{contatos...}}, {{conversa...}} */
    marcas: {
      contatos: {
        whatsapp: contatos.whatsapp,
        telefone: contatos.telefone,
        ligar: ligar(contatos.telefone),
        // de que unidade é o telefone geral: a medição conta as ligações por unidade (data-unidade em todo link de ligar)
        unidadeDoTelefone: contatos.unidades.find((u) => u.telefone === contatos.telefone)?.nome ?? 'geral',
        conversa,
        conversaComTexto: `${conversa}?text=`,
        envioDoCurriculo: contatos.curriculo.envio,
        // o telefone de uma unidade no meio de um texto: {{contatos.telefoneDe.guaruja}}
        telefoneDe: Object.fromEntries(contatos.unidades.map((u) => [chaveDaUnidade(u.nome), u.telefone])),
        // as quatro unidades, no fecho verde do fim da página
        unidades: contatos.unidades.map((u) => h`
    <li><b>${u.nome}</b><span>${onde(u)}</span><a href="${ligar(u.telefone)}" data-unidade="${u.nome}">${u.telefone}</a></li>`),
        // as mesmas, na coluna do rodapé (com o horário, quando preenchido)
        unidadesNoRodape: contatos.unidades.map((u) => h`
        <li><a href="${ligar(u.telefone)}" data-unidade="${u.nome}">${u.nome} · ${u.telefone}</a><small>${onde(u)}</small>${u.horario && h`<small>${u.horario}</small>`}</li>`),
        // e na página Trabalhe conosco, enquanto não há formulário
        telefonesDasUnidades: contatos.unidades.map((u) => h`
    <li><b>${u.nome} (${u.estado})</b><span>${onde(u)}</span><a class="btn btn-linha" href="${ligar(u.telefone)}" data-unidade="${u.nome}">${u.telefone}</a></li>`),
        emails: contatos.emails.map((e) => h`
        <li><a href="mailto:${e.endereco}">${e.nome} · ${e.endereco}</a></li>`),
        redes: contatos.redes.map((r) => h`
        <li><a href="${r.endereco}" target="_blank" rel="noopener">${r.nome}</a></li>`)
      },
      // os links prontos de WhatsApp que não dependem de produto: {{conversa.orcamento}}, {{conversa.corte-e-dobra}}...
      conversa: Object.fromEntries(Object.keys(mensagens).filter((k) => !mensagens[k].includes('{nome}')).map((k) => [k, whatsapp(k)]))
    }
  };
}
