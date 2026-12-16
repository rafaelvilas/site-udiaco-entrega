---
name: trocar-texto
description: Troca frases, títulos, botões e textos das páginas do site, do menu, do rodapé, da obra por dentro e da política de privacidade. Use quando a pessoa disser mude essa frase, reescreva esse parágrafo, troque o título, isso está errado, quero dizer de outro jeito, ou quando apontar um erro de português no site.
---

# Trocar um texto

1. **Ache a frase.** Procure um pedaço curto dela em `paginas/`, `conteudo/` e `moldes/`. Curto porque a frase pode estar partida por uma etiqueta
   (`<b>`) ou por uma marca (`{{empresa.pessoas}}`). Se a pessoa não disse em que página está, mostre o que achou e pergunte.
2. **Veja se é de outra habilidade:** blog é `/blog`; telefone, endereço e número da empresa são `/contatos`; produto é `/produto`; vaga é `/vaga`.
3. **Combine o texto novo.** Se ela trouxe pronto, use o dela e avise se corrigir algum erro. Se pediu para você escrever, ofereça duas opções no
   tom do `CLAUDE.md` e diga qual recomenda. Número, prazo ou promessa nova: pergunte de onde vem.
4. **Troque só as palavras.** Etiquetas e marcas `{{ }}` ficam como estão. Se a frase existe em outros lugares, diga quais e pergunte se mudam junto. Procure
   também a frase nova: se ela já está no site, avise antes de trocar.
5. **Mostre** com a `/ver`, com o antes e o depois. Em título, olhe se as linhas quebraram bem no celular.
6. Pergunte se ficou bom ou se quer outra versão. Se ficou, ofereça a `/guardar`.

## Lugares que enganam

- **A frase da abertura,** a que aparece em cima do caminhão quando o site abre, é "Reduza o cronograma da sua obra." Ela está em três pontos de
  `paginas/inicial.html`: no `titulo`, no alto do arquivo, que só aparece no cartão de quem compartilha o site (a aba e o Google mostram o `titulo-google`); no `<h1>` da abertura; e no `aria-label` dele, lido para quem não enxerga. Mude os três. Ela cabe em duas
  linhas curtas: mostre no celular.
- **O que o Google mostra** está no alto de cada arquivo de `paginas/`: `titulo-google` e `descricao-google`, ou `titulo` e `descricao` quando esses não
  existem. `descricao-ao-compartilhar` é a do cartão do WhatsApp. Não aparecem na página: conte isso.
- **Menu e rodapé:** em `conteudo/menu.json`, mude só o `texto` do item. O `id` e o `endereco` ficam.
- **A obra por dentro:** as paradas e as peças estão em `conteudo/obra.json`.
- **Política de privacidade:** é texto com efeito legal. Mostre o texto inteiro e troque só depois de um sim claro a ele.
- **As palavras de um produto** aparecem na página dele, na inicial e no cartão de outros: estão todas em `conteudo/produtos.json`.
