---
name: medicao
description: Explica o que o site conta das visitas, onde ver os números, e cuida do aviso de cookies e do Gerenciador de Tags. Use quando a pessoa perguntar quantas visitas teve, quem clicou no WhatsApp, se o anúncio deu resultado, falar de Analytics, Google Ads, pixel, conversão ou cookies, ou quiser ligar, desligar ou testar a medição.
---

# Medição de visitas

Os ajustes do site estão em `conteudo/medicao.json`. Os números ficam nas contas da empresa, e quem entra nelas é a pessoa.

## Como funciona, em quatro frases

1. O site só conta quem aceita no aviso de cookies, e só no endereço oficial. Visita de teste e endereço de prova não contam.
2. Quem recusa usa o site do mesmo jeito. Por isso o número do Analytics é menor que o de visitas de verdade: serve para comparar um mês com outro.
3. O site avisa o Gerenciador de Tags, do Google, e é ele que passa o aviso ao Analytics e aos anúncios.
4. O site novo só conta depois de estar no endereço oficial. Até lá, quem conta é o site atual.

## O que é contado

| A pessoa fez | Nome no Analytics |
|---|---|
| Tocou no WhatsApp | `wpp_click` |
| Tocou no telefone | `click_telefone` |
| Tocou num botão que leva ao pedido de orçamento, no fim da página | `cta_click` |
| Começou a se candidatar a uma vaga | `candidatura_vaga` |
| Mandou o formulário do currículo | `candidatura_enviada` |
| Abriu uma parada ou uma peça na obra por dentro | `obra_parada`, `obra_ficha` |
| Tocou um vídeo ou a peça em 3D | `video_tocar` |
| Leu três quartos de um texto do blog, por 30 segundos ou mais | `texto_lido` |
| Caiu numa página que não existe | `pagina_404` |

O mais importante para vendas é o `wpp_click`: quase todo pedido passa pelo WhatsApp.

Nos relatórios, "direto" é quem chegou sem página anterior, e "(not set)" é o que não se sabe.

## Pedidos comuns

- **Ver os números.** Primeiro pergunte se o arquivo `guias/internos/gtm-importar.json` já foi importado e publicado no Gerenciador de Tags (item 4 do
  `guias/internos/MEDICAO-NAS-CONTAS.md`). Se foi: no Analytics, **Relatórios** → **Engajamento** → **Eventos**, linha `wpp_click`. Se não foi, o toque no WhatsApp não aparece ali, e o
  número está no Google Ads, na conversão do WhatsApp. Se ela não tem acesso, veja o `guias/internos/CONTAS-E-DONOS.md`.
- **Arrumar as contas para a troca do site, o Google Ads ou os relatórios.** Conduza pelo `guias/internos/MEDICAO-NAS-CONTAS.md`, um item por vez. Quem clica é
  ela. Se a tela estiver diferente, peça uma foto da tela.
- **Saber de onde veio cada contato.** A mensagem do WhatsApp já termina com a origem da visita. Para post e anúncio, use link marcado:
  `utm_medium=social` no post e `utm_medium=cpc` no anúncio pago.
- **Ver o aviso de cookies.** Abra a `/ver` com `?medicao=ver` no fim do endereço. Nada é enviado.
- **Mudar o texto do aviso.** `aviso`, em `conteudo/medicao.json`. O botão de recusar continua tão fácil quanto o de aceitar: é o que a lei pede.
- **Entrou uma ferramenta nova.** Some 1 em `aviso.versao`, para o site perguntar de novo a todos. Ponha a ferramenta no texto do aviso e em
  `moldes/partes/cookies-da-medicao.html`, e libere o endereço dela em `liberar` ou em `ferramentas/lib/csp.mjs`.
- **Desligar tudo.** `"ligada": false`. Somem o aviso e a contagem.

## Testar com o botão Visualizar do Gerenciador de Tags

1. Ponha `"modoDeVisualizacao": true`, dentro de `liberar`, em `conteudo/medicao.json`.
2. Siga a `/guardar` e a `/publicar`.
3. Ela abre o Visualizar no Gerenciador, entra no site e aceita o aviso de cookies antes de olhar o resultado.
4. Volte para `false`, guarde e publique. Não termine a conversa com isso ligado.

Falta um documento de `guias/internos/`? Rode `npm run criar-repositorio` e siga o que ele escrever.
