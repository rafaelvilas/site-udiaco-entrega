---
name: voltar-atras
description: Põe de volta no ar uma versão anterior do site, quando algo publicado saiu errado. Use quando a pessoa disser o site quebrou depois da publicação, volte a versão de ontem, tire isso do ar, publiquei errado, como estava antes. Para uma mudança que ainda não foi publicada, use desfazer.
---

# Voltar a uma versão anterior

1. **Pergunte o que está errado** e olhe a página no ar. Se é uma coisa pequena e fácil de acertar, recomende corrigir e publicar de novo. Se o site
   está ruim para quem visita, volte primeiro e conserte depois.
2. Rode `npm run voltar`, aqui e no passo 3 sem cortar a saída: nada de `tail`, `head` nem `grep`. Ele lista as versões que estiveram no ar, com a data e as frases de cada uma. Ajude a pessoa a achar a última boa.
   Se ele avisar que a versão enviada por último não está na lista, é ela que deve estar no ar, com o defeito: a boa é a primeira da lista.
3. Rode `npm run voltar -- --para no-ar/2026-12-16-1430`, com a versão escolhida e limite de 10 minutos. Ele mostra o que muda no site. Nada muda ainda.
4. Mostre essa lista, inteira, em palavras dela e diga o que mais sai da frente, se ele avisar que há trabalho não publicado. Pergunte: "Posso voltar?"
5. Com o sim a essa lista, rode o mesmo comando com `--sim` no fim. O aplicativo também pergunta: ela clica em **Permitir uma vez** (em inglês, **Allow once**).
   Lista nova pede outro sim.
6. Abra o site, no endereço que o programa mostrou, e confira com a pessoa.

Nada se perde. O que saiu do ar fica numa cópia, e o programa diz o nome dela, como `guardado/2026-12-16-1512`.

## Consertar e publicar de novo

1. `npm run desfazer -- --recuperar guardado/2026-12-16-1512` traz de volta o que saiu, só para esta pasta.
2. Corrija o erro, mostre com a `/ver`, e siga com a `/guardar` e a `/publicar`.

## O que pode dar errado

- **Ainda não há versão para a qual voltar.** É a primeira publicação. Corrija e publique de novo.
- **Depois da volta, o conferir reclama de um guia.** Os guias ficam como estão hoje e podem citar um arquivo que a versão antiga não tinha. Tire a citação ou
  recupere o arquivo. A volta já foi feita.
- **O site inteiro está fora do ar.** Uma versão antiga pode não resolver: o defeito pode ser da hospedagem. Siga a `/hospedagem`.
- **O PowerShell perdeu a opção.** O programa avisa, e nada mudou: rode `node ferramentas/voltar.mjs --para no-ar/2026-12-16-1430`.
