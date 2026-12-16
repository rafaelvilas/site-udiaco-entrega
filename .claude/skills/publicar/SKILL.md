---
name: publicar
description: Põe no ar, no site de verdade, o que já foi guardado, depois de mostrar a lista do que muda e de ouvir o sim da pessoa. Use quando ela disser publique, pode subir, põe no ar, quero que apareça no site, atualize o site. Para salvar sem publicar, use guardar. Para ligar o site à internet pela primeira vez, use hospedagem.
---

# Publicar

A ordem não muda. São duas etapas, e o sim fica no meio.

1. Há mudança ainda não guardada? Use a `/guardar` primeiro. Só se publica o que está guardado.
2. Rode `npm run publicar`, com limite de 10 minutos e sem cortar a saída: nada de `tail`, `head` nem `grep`. Ele confere o site e mostra a lista do que vai ao ar. Nada é publicado.
3. Mostre a lista inteira à pessoa, em palavras dela, e diga onde vai aparecer: no site oficial ou no endereço provisório. Passe junto o endereço de prova, que
   vem escrito depois da lista, para ela abrir no celular antes de responder. Não veio um? Ofereça a `/ver`. Pergunte: "Posso publicar isto?"
4. Espere a resposta. "Publique", dito antes de ver a lista, ainda não é o sim.
5. Com o sim a essa lista, rode `npm run publicar -- --sim`, com limite de 10 minutos. O aplicativo também pergunta: ela clica em **Permitir uma vez**
   (em inglês, **Allow once**).
6. Se o programa mostrar uma lista nova em vez de publicar, algo mudou no meio. Volte ao passo 3.
7. Quando disser que está no ar, abra a página mudada, no endereço que ele mostrou, e confira com a pessoa. Passe também o nome da versão, como `no-ar/2026-12-16-1430`, e
   diga que dá para voltar com a `/voltar-atras`.

**Só uma parte do que está guardado.** A publicação leva tudo. Para deixar algo de fora, desfaça antes com a `/desfazer`, publique e depois recupere.

## O que pode dar errado

- **Ainda não há hospedagem.** O site não tem onde ser publicado. Quem conduz é a `/hospedagem`.
- **Parou no meio ou estourou o tempo.** Rode o mesmo comando. Depois de "A versão foi enviada, e o GitHub vai publicá-la", a publicação segue sem este
  computador.
- **A publicação falhou.** O site no ar continua como estava ou o programa diz o que fazer. Abra os detalhes que ele indica, com
  `gh run view` e o número, e explique a causa em uma frase antes de propor o conserto. Corrigido o motivo, rode os dois comandos de novo. Sem mudança nova, não há
  lista: o programa diz que a última publicação não terminou, e o `--sim` manda a mesma versão outra vez.
- **Publicou e ela não vê a mudança.** Espere um minuto e recarregue com Ctrl+F5 (no Mac, Cmd+Shift+R).
- **O PowerShell perdeu a opção.** O programa avisa, e nada foi publicado: rode `node ferramentas/publicar.mjs --sim`.
