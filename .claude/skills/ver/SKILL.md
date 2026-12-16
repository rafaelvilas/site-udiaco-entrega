---
name: ver
description: Mostra o site neste computador, ao lado da conversa, sem publicar nada. Use quando a pessoa pedir para ver, abrir ou mostrar o site, uma página ou uma mudança, quando perguntar como fica no celular, e sempre que outra habilidade mandar mostrar uma página.
---

# Ver o site

1. No aplicativo do Claude, abra a prévia com o servidor `site`, que está em `.claude/launch.json`. Fora do aplicativo, rode `npm run ver` em segundo
   plano e abra no navegador o endereço que ele escreve.
2. Vá à página da mudança e role até o trecho. Não pare na inicial se a mudança está em outra página.
3. Confira você mesmo antes de chamar a pessoa: o texto cabe, a foto não cortou mal, nada saiu do lugar.
4. Se a mudança é de título, foto ou disposição, olhe também no tamanho de celular, com 375 de largura. A maioria das pessoas vê o site pelo celular.
   Depois volte ao tamanho normal.
5. Diga o que mudou, com o antes e o depois, e que só ela está vendo: o site no ar continua igual.

A página se atualiza sozinha a cada arquivo salvo.

## Os endereços

| Página | Endereço |
|---|---|
| Inicial, e as partes dela | `/`, `/#marca` (corte e dobra), `/#tamanho` (A Udiaço), `/#produtos`, `/#historia`, `/#blog`, `/#contato` |
| Como funciona | `/como-funciona/` |
| Um produto | `/produtos/pregos/`: o fim é o `id` em `conteudo/produtos.json` |
| A obra por dentro | `/obra/` |
| Trabalhe conosco | `/trabalhe-conosco/` |
| Lista do blog | `/blog/` |
| Um texto do blog | `/nome-do-arquivo/`, sem o `.md`. Os rascunhos também aparecem |
| Política de privacidade | `/politica-de-privacidade/` |

## O que pode dar errado

- **A página não aparece ao lado.** Peça para ela clicar em **Abrir** (em inglês, **Open**), no cartão do servidor que apareceu na conversa.
- **A página não mudou.** Leia o que o servidor escreveu. Com um erro num arquivo, ele continua mostrando a última versão boa e diz o que corrigir.
- **A página sumiu ou deu erro de conexão.** O servidor fechou. Abra de novo.
- **Ela quer ver no celular dela.** Neste computador só dá para imitar o tamanho. Com o site na Cloudflare ou na Vercel, a `/guardar` devolve um endereço de prova que
  abre em qualquer celular.
