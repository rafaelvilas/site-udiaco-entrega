// A porta pública do WordPress (wp-json), que qualquer pessoa pode abrir sem senha: a lista dos textos, um texto inteiro e uma foto.
// Só lê, um pedido por vez e com um respiro entre um e outro, para não pesar no site que está no ar.
import { setTimeout as espera } from 'node:timers/promises';

const PACIENCIA = 30_000, RESPIRO = 300, POR_PAGINA = 100;
const QUEM_LE = 'Mozilla/5.0 (leitura dos textos do blog; npm run trazer-do-wordpress)';

/** Algo não veio. A mensagem já é a frase para quem está na frente do computador. `deVez`: não adianta tentar de novo. */
export class NaoVeio extends Error { constructor(frase, deVez = false) { super(frase); this.deVez = deVez; } }

/** `site`: o endereço do WordPress, do package.json. */
export function abrePorta(site) {
  const casa = new URL(site), nome = casa.hostname;
  let ultimo = 0;

  async function pede(endereco) {
    await espera(Math.max(0, ultimo + RESPIRO - Date.now()));
    try {
      const resposta = await fetch(endereco, { headers: { 'user-agent': QUEM_LE }, signal: AbortSignal.timeout(PACIENCIA) });
      return { resposta, corpo: Buffer.from(await resposta.arrayBuffer()) };
    } catch {
      throw new NaoVeio(`não consegui falar com ${new URL(endereco).hostname}. Veja se a internet está funcionando e se o site antigo ainda abre no navegador, e rode de novo.`);
    } finally { ultimo = Date.now(); }
  }

  async function dados(caminho) {
    const { resposta, corpo } = await pede(new URL(`/wp-json/wp/v2/${caminho}`, casa).href), codigo = resposta.status;
    if (codigo === 429 || codigo >= 500) throw new NaoVeio(`${nome} está com problema (erro ${codigo}). Espere alguns minutos e rode de novo.`);
    if (codigo === 401 || codigo === 403) throw new NaoVeio(`${nome} não deixou ler os textos (erro ${codigo}). Alguém fechou a porta pública do WordPress: peça a quem cuida do site antigo para abrir de novo.`);
    let lido;
    try { lido = resposta.ok ? JSON.parse(new TextDecoder().decode(corpo)) : null; } catch { lido = null; }
    if (!lido) throw new NaoVeio(`${nome} respondeu, mas não como o WordPress responde. Se o site novo já está no ar nesse endereço, este comando não serve mais: os textos novos se escrevem direto em conteudo/blog/.`);
    return { lido, cabecalhos: resposta.headers };
  }

  return {
    nome,
    /**
     * Todos os textos publicados: { hora, textos: [{ id, link, date, date_gmt, modified_gmt, title }] }. `hora`: a do servidor, em UTC.
     * Só vale a lista inteira: com uma pela metade, a data da última leitura andaria e uma mudança de lá nunca mais seria mostrada.
     */
    async lista() {
      const textos = new Map();
      let hora, total, paginas = 1;
      for (let pagina = 1; pagina <= paginas; pagina++) {
        const { lido, cabecalhos } = await dados(`posts?per_page=${POR_PAGINA}&page=${pagina}&_fields=id,link,date,date_gmt,modified_gmt,title`);
        if (!Array.isArray(lido) || lido.some((t) => !t?.link || !t.modified_gmt || !t.title)) throw new NaoVeio(`${nome} mandou uma lista de textos que não entendi. Mostre esta mensagem ao Claude.`);
        if (pagina === 1) {
          hora = new Date(cabecalhos.get('date') ?? Date.now()).toISOString().slice(0, 19);
          total = Number(cabecalhos.get('x-wp-total'));
          paginas = Math.ceil(total / POR_PAGINA);
          if (!total) throw new NaoVeio(`${nome} ${cabecalhos.has('x-wp-total') ? 'respondeu que não tem nenhum texto' : 'mandou a lista de textos sem dizer quantos são'}. Parece defeito de lá. Espere alguns minutos e rode de novo.`);
        }
        for (const t of lido) textos.set(t.id, t);
      }
      if (textos.size < total) throw new NaoVeio(`a lista de textos de ${nome} veio pela metade (${textos.size} de ${total}). Espere alguns minutos e rode de novo.`);
      return { hora, textos: [...textos.values()] };
    },
    /** Um texto inteiro, com o autor, as categorias e a capa, no formato que o converte.mjs lê. */
    texto: async (id) => (await dados(`posts/${id}?_embed=author,wp:term,wp:featuredmedia`)).lido,
    /** Uma foto citada num texto. A que não existe mais, ou que está num site de fora que não responde, não vem nunca: o texto segue sem ela. */
    async foto(src) {
      const endereco = new URL(src, casa), deFora = endereco.hostname !== nome;
      if (!/^https?:$/.test(endereco.protocol)) throw new NaoVeio('não tem um endereço de internet', true);
      const { resposta, corpo } = await pede(endereco.href).catch((erro) => { throw deFora ? new NaoVeio(`o site em que ela está, ${endereco.hostname}, não responde`, true) : erro; });
      if (!resposta.ok) throw new NaoVeio(`não abre mais (erro ${resposta.status})`, deFora || resposta.status < 500 && resposta.status !== 429);
      return corpo;
    }
  };
}
