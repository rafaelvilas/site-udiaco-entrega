---
name: produto
description: Muda, acrescenta ou tira um produto do site, e cuida da lista de produtos da página inicial e das perguntas de cada um. Use quando a pessoa falar da página de um produto, de medidas, de perguntas e respostas, disser que a empresa parou de vender ou passou a vender algo, ou quiser mudar a ordem ou a lista da inicial.
---

# Produtos

Tudo está em `conteudo/produtos.json`. Cada bloco de `produtos` vira a página `/produtos/` mais o `id` dele. As notas de `_leia`, no alto, explicam os campos.

## Mudar o que está escrito

| Na página | Campo |
|---|---|
| Nome e frase do alto | `nome`, `resumo` |
| O que é, onde entra, medidas | `oque`, `onde`, `medidas` (em branco, a página diz "Sob consulta: pergunte ao vendedor.") |
| Fotos | `foto`, `fotoAlt`, `galeria`: use a `/trocar-foto` |
| Perguntas | `perguntas`: o nome de uma de `perguntasComuns`, que vale para todos os produtos que a citam, ou uma própria, com `pergunta` e `resposta` |
| O que aparece no Google | `tituloGoogle`, `descricaoGoogle` |
| Lista da inicial | `naInicial`: `aparece`, `grupo`, `ordem` e, se forem outros, `nome` e `foto` |

Medida, bitola, norma e certificado: use só o que a pessoa confirmou. Na dúvida, a engenharia responde.

## Pôr um produto novo

1. Pergunte, de uma vez: o nome, o que é e para que serve, onde entra na obra, as medidas, se é sob medida ou pronta-entrega, e peça uma foto.
2. Copie o bloco de um produto parecido. Troque o `id` (minúsculas, sem acento, com hífen) e todos os textos. Campo sem resposta não se inventa: tire-o
   ou deixe em branco.
3. `grupo` é "Sob medida" ou "Pronta-entrega", e `como` é `sob-medida` ou `pronta-entrega`.
4. Prepare a foto pela `/trocar-foto`, com um nome novo e em preto e branco, como quase todas as outras.
5. Na `galeria`, ponha pelo menos uma foto: sem nenhuma, a página fica com um título sozinho. As do galpão, que já vêm no bloco copiado, servem.
   Em `relacionados`, ponha três `id` de produtos vizinhos. Pergunte se ele entra na lista da inicial, e em que lugar.
6. Rode `npm run conferir`, acerte o que ele apontar e mostre a página nova com a `/ver`.

O botão Ver em 3D só aparece nos produtos que já têm esse vídeo. Um produto novo fica sem ele.

## Tirar um produto

1. Confirme: é para tirar do site ou só da lista da inicial? Para a lista, basta `"aparece": false` em `naInicial`.
2. Apague o bloco dele e rode `npm run conferir`. Ele lista cada lugar que ainda fala do produto e o que fazer: `relacionados` de outros, o rodapé em
   `conteudo/menu.json`, a ficha em `conteudo/obra.json`, o blog e as páginas. Há duas escolhas, e elas são da pessoa: se a peça continua no passeio da obra,
   sem página, ou sai também; e para onde vão os links do blog, se para um produto parecido ou para a lista, `/#produtos`.
3. O endereço da página que saiu continua no Google e em links de outros. Leve quem chegar por ele a uma página parecida, com uma linha no fim de
   `conteudo/enderecos-antigos.csv`: `/produtos/pregos/;/#produtos;o produto saiu do site`. O conferir não lembra disso. Ele só mostra as linhas antigas
   que levavam à página que saiu: troque o destino delas também.
4. Repita o `npm run conferir` até não sobrar erro. Mostre a inicial e o rodapé.

Os arquivos de foto e de vídeo do produto podem ficar: o conferir avisa quando sobram, e a pessoa decide.
