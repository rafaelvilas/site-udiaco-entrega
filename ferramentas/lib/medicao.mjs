// O que a medição de visitas (conteudo/medicao.json) põe em toda página: o estilo do aviso de cookies, o programa (publico/js/medicao.js) com
// a configuração dele, e o botão do rodapé que abre o aviso de novo. Desligada, não põe nada.
import { h } from './marcas.mjs';

/** Os tipos de página que os relatórios já conhecem: o campo "pagina" do cabeçalho de cada uma. Página nova pode ter um nome novo. */
export const TIPOS_DE_PAGINA = ['inicial', 'produto', 'obra', 'como-funciona', 'vagas', 'blog', 'blog-texto', 'privacidade', '404'];

export function montaMedicao({ ligada, gerenciadorDeTags, enderecosOficiais, aviso, whatsapp, textoLido }) {
  const configuracao = JSON.stringify({ ligada, gerenciadorDeTags, enderecosOficiais, aviso, whatsapp, textoLido });
  return {
    validadeEmMeses: aviso.validadeEmMeses,
    nomeDoBotao: aviso.rodape,
    estilo: ligada && h`
  <link rel="stylesheet" href="/css/medicao.css">`,
    programa: ligada && h`<script src="/js/medicao.js" defer data-config="${configuracao}"></script>`,
    // nasce escondido: quem mostra é o programa, e só no endereço oficial
    botao: ligada && h`
    <button type="button" data-cookies hidden>${aviso.rodape}</button>`
  };
}
