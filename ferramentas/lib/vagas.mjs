// A página Trabalhe conosco: os cartões das vagas e o jeito de se candidatar, que depende de "curriculo", em conteudo/contatos.json. Com o
// envio ligado, entra o formulário; sem ele, o e-mail do RH; sem os dois, os telefones das unidades. Formulário que não envia nunca vai
// para o ar.
import { h, Html, parte } from './marcas.mjs';

const BANCO = 'Banco de talentos';
const PARTE = { comFormulario: 'candidatura-por-formulario', porEmail: 'candidatura-por-email', porTelefone: 'candidatura-por-telefone' };

/** Como a vaga aparece no campo Vaga do formulário e chega ao RH. `unidade`: com o estado, como "Resende (RJ)". */
const rotuloDaVaga = (v, unidade) => `${v.titulo} · ${unidade}`.replace(/\s+/g, ' ');
/** A unidade com o estado, a partir do nome. `escritas`: contatos.unidades, de contatos.mjs, na mesma ordem de contatos.json. */
const comEstado = (nome, { contatos: { unidades } }, escritas) => escritas[unidades.findIndex((u) => u.nome === nome)];

/** As duas listas do formulário do currículo. Quem o recebe (hospedagem/curriculo) só aceita o que está nelas. */
export const listasDoFormulario = ({ dados, contatos }) => ({
  unidades: contatos.unidades,
  vagas: [BANCO, ...dados.vagas.vagas.map((v) => rotuloDaVaga(v, comEstado(v.unidade, dados, contatos.unidades)))]
});

function cartao(v, unidade, candidatar, escrito) {
  const rotulo = rotuloDaVaga(v, unidade);
  const blocos = (v.blocos || []).map((b) => h`
          <div class="tc-bloco"><h4>${b.titulo}</h4>${b.itens?.length > 0 && h`<ul>${b.itens.map((i) => h`<li>${i}</li>`)}</ul>`}${b.texto && h`<p>${b.texto}</p>`}</div>`);
  const completa = (blocos.length > 0 || v.fecho) && h`
      <details class="tc-vaga-mais">
        <summary>Ver a vaga completa</summary>${blocos.length > 0 && h`
        <div class="tc-vaga-blocos">${blocos}
        </div>`}${v.fecho && h`
        <p class="tc-vaga-fecho">${v.fecho}</p>`}
      </details>`;
  return h`
    <li class="tc-vaga" id="vaga-${v.id}">
      <div class="tc-vaga-cab">
        <h3 class="h-m">${v.titulo}</h3>
        <p class="tc-vaga-onde"><span>${unidade}</span><span>${v.setor}</span></p>
      </div>${v.chamada && h`
      <p class="tc-vaga-chamada">${v.chamada}</p>`}${v.linhas?.length > 0 && h`
      <ul class="tc-vaga-linhas">${v.linhas.map((l) => h`<li>${l}</li>`)}</ul>`}${completa}
      <a class="btn" href="${candidatar}" data-vaga="${rotulo}" data-unidade="${v.unidade}">Candidatar-se<span class="so-leitor"> à vaga de ${v.titulo}</span></a>${escrito}
    </li>`;
}

export function montaVagas({ dados, contatos, marcas }) {
  const { vagas, textos } = dados.vagas, { envio, email } = dados.contatos.curriculo, jeito = envio ? 'comFormulario' : email ? 'porEmail' : 'porTelefone';
  // para onde leva o botão: ao fim da página, onde estão o formulário ou os telefones; ou ao programa de e-mail, com o assunto já escrito
  const escrever = (assunto) => `mailto:${email}?subject=${encodeURIComponent(assunto.replace(/["“”]/g, ''))}`;
  const candidatar = (paraQue) => (jeito === 'porEmail' ? escrever(`Currículo: ${paraQue}`) : '#enviar');
  // no computador sem programa de e-mail o botão não faz nada: o endereço fica escrito ao lado, para copiar
  const escrito = jeito === 'porEmail' && h`
      <p class="tc-nota">ou mande o currículo para <span class="junto">${email}</span></p>`;
  const unidade = (nome) => comEstado(nome, dados, contatos.unidades), listas = listasDoFormulario({ dados, contatos });
  const opcoes = (lista) => lista.map((o) => h`
            <option>${o}</option>`);
  const frases = textos[jeito], temVaga = vagas.length > 0;
  const daCandidatura = {
    opcoesDeUnidade: opcoes(listas.unidades),
    opcoesDeVaga: opcoes(listas.vagas),
    email,
    escrever: escrever('Currículo')
  };
  return {
    ...frases,
    // sem nenhuma vaga, a página não pode prometer "vagas abertas" no texto nem no cartão de compartilhar
    descricao: temVaga ? frases.descricao : frases.descricaoSemVagas,
    lead: temVaga ? frases.lead : frases.leadSemVagas,
    aoCompartilhar: temVaga ? textos.aoCompartilhar : textos.aoCompartilharSemVagas,
    verAsVagas: temVaga && h`
      <a class="btn btn-linha" href="#vagas">Ver as vagas</a>`,
    candidatarAoBanco: candidatar(BANCO),
    escrito,
    script: envio ? 'trabalhe' : '',
    lista: temVaga
      ? h`<ul class="tc-lista">${vagas.map((v) => cartao(v, unidade(v.unidade), candidatar(`${v.titulo}, ${v.unidade}`), escrito))}
  </ul>`
      : h`<p class="tc-sem-vagas">${frases.semVagas}</p>`,
    candidatura: new Html(parte(PARTE[jeito], { ...marcas, vagas: daCandidatura }))
  };
}
