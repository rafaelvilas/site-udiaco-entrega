---
name: desfazer
description: Volta atrás numa mudança que ainda não foi publicada, guardada ou não, e traz de volta o que foi desfeito. Use quando a pessoa disser desfaça, não gostei, volte como estava, cancele isso, me arrependi, quero de volta o que tirei. Se a mudança já está no ar, use voltar-atras.
---

# Desfazer

Primeiro veja em que caso está, com `git status --short` e `git diff`:

| O que ela quer desfazer | O que fazer |
|---|---|
| Uma mudança entre várias ainda não guardadas | `npm run desfazer`, que tira todas e deixa cópia. Depois, `--recuperar` com o nome dessa cópia, que traz todas de volta. Só então tire aquele trecho, editando o arquivo |
| Tudo o que ainda não foi guardado | `npm run desfazer` |
| O último trabalho guardado e não publicado | `npm run desfazer`, sem nada por guardar na pasta |
| O anterior a ele | `npm run desfazer`, mais uma vez |
| Um trabalho guardado antes de outros que devem ficar | `npm run desfazer` até chegar nele. Depois, `--recuperar` de cada um que fica, com a `/guardar` entre um e outro. Se a mudança é pequena, edite o arquivo de volta e guarde |
| Algo que já está no ar | `/voltar-atras` |

1. Diga o que vai sair, em palavras dela, e o que fica. Se há mudança de outro assunto na pasta, pergunte antes.
2. Rode o comando. Ele mostra o que desfez e o nome da cópia que deixou, como `guardado/2026-12-16-1430`.
3. Mostre a página com a `/ver`.
4. Se desfez um trabalho que já estava guardado, ofereça a `/guardar`: o desfazer também precisa ir ao GitHub.

## Ela quer de volta o que desfez

1. `npm run desfazer -- --recuperar` mostra as cópias, com a data e o que cada uma tem.
2. `npm run desfazer -- --recuperar guardado/2026-12-16-1430` traz uma delas para a pasta. Antes, guarde ou desfaça o que estiver pela metade.
3. Mostre, e ofereça a `/guardar`.

As cópias ficam só neste computador até a próxima `/guardar`, que as leva ao GitHub.

Se o PowerShell perder a opção, o programa avisa e nada acontece: rode `node ferramentas/desfazer.mjs --recuperar`.

Não use outros comandos do Git para desfazer. Os do projeto deixam cópia.
