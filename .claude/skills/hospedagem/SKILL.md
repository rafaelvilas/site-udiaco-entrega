---
name: hospedagem
description: Conduz a ida do site ao ar, na Cloudflare, na Vercel ou no servidor da empresa, o dia da troca do site antigo pelo novo, a volta atrás, o currículo pelo site, a chave de publicação e o desligamento do site antigo. Use quando a pessoa perguntar como pôr o site no ar, onde hospedar, falar de Cloudflare, Vercel, servidor, domínio, DNS ou endereço, quando o site inteiro estiver fora do ar, ou quando a publicação disser que falta hospedagem.
---

# Hospedagem

O passo a passo é o `guias/COLOCAR-NO-AR.md`, com passos numerados: C1 a C22 na Cloudflare, V1 a V16 na Vercel, S1 a S12 no servidor
comum. Esta habilidade diz como conduzir a pessoa por ele.

**O site inteiro está fora do ar agora?** Pule para "O site caiu". O resto espera.

## Antes de falar

1. Rode `npm run hospedagem`. Ele diz a fase: ainda sem hospedagem, provisória ou no ar.
2. Leia `guias/internos/IDA-AO-AR.md`. É o andamento: a opção escolhida, onde parou, quem fez o quê. Se não existir, a ida ao ar ainda não começou.
3. Leia `guias/internos/HOSPEDAGEM-DA-UDIACO.md`, com o que é próprio da empresa. **Onde ele e o guia geral disserem coisas diferentes, vale ele.** Se
   faltar, rode `npm run criar-repositorio` e siga o que ele escrever.
4. Abra no guia só a parte do passo em que vocês estão.

Diga à pessoa onde parou, o próximo passo e de quem é a vez, em três linhas.

## Como conduzir

- **Um passo por mensagem.** Diga o que fazer, onde clicar e como saber que deu certo. Espere a resposta.
- **A pessoa colou respostas da TI ou do provedor?** Veja de que folha é cada uma, porque a `PARA-A-TI` e a `PERGUNTAS-AO-PROVEDOR` repetem os números. Anote no `guias/internos/IDA-AO-AR.md`,
  diga o que ficou sem resposta e não pergunte o que já veio.
- **A pessoa ainda não escolheu onde?** Mostre o quadro "Qual escolher", do guia, e a recomendação que está lá. Sobre a Vercel, diga antes que custa 20 dólares por mês, que o currículo continua por
  e-mail e que o caminho ainda não foi seguido numa conta de verdade.
- **Pergunte na hora em que precisa,** e não tudo no começo. Na Cloudflare, a primeira pergunta é uma só: quem é **Super Administrator** na conta da
  Cloudflare em que está o `udiaco.com.br`? O papel Administrator não basta. Se ela não souber, quem responde é a TI, com a folha `guias/internos/PARA-A-TI.md`. Se houver
  dificuldade de acesso, siga o C1 do documento interno.
- **Você não mexe no painel da Cloudflare, no da Vercel, no DNS nem no servidor.** Quem clica é a TI, e na Vercel, a pessoa. Conta, plano, cartão e limite de gasto são decisão dela. Escreva o pedido pronto para a pessoa encaminhar: o passo, o caminho
  na tela, o que tem de aparecer no fim e o que não tocar. Um registro do DNS por vez.
- **Confira você mesmo o que dá para ver de fora,** em vez de perguntar se deu certo: `npm run conferir-no-ar`, o endereço aberto no navegador, o DNS
  consultado com `nslookup`.
- **O programa diz que algo falhou?** Leia a mensagem inteira, ache a linha em "Quando o programa reclama", no guia, e conte à pessoa em uma frase.
- **O botão não está onde o guia diz?** Peça uma foto da tela, sem chave à vista. Leia a página oficial citada no fim do guia e acerte o guia.

## Anotar o andamento

Ao fim de cada passo, atualize `guias/internos/IDA-AO-AR.md` e use a `/guardar`. Assim outra conversa, ou outro computador, continua do mesmo ponto.

**A exceção é na Vercel:** depois de criar a variável `HOSPEDAGEM` (fim do V6), não anote nem guarde nada até publicar e cadastrar `ENDERECO_DE_PROVA` (V7). Com mudança sem guardar, o `npm run publicar` para, e
antes da primeira publicação não existe prova. Anote o V6 antes de criar a variável.

Se o arquivo do andamento não existe, crie com este modelo:

```
# Ida ao ar

**Opção:** Cloudflare, Vercel ou servidor comum
**Fase:** preparando, véspera, dia, no ar, 301 publicado ou site antigo desligado
**Endereço provisório:** https://...
**Próximo passo:** C5, criar a chave. É a vez da TI, e o pedido foi mandado em 12/01.

| Passo | Feito em | Por quem | O que ficou sabido |
|---|---|---|---|

**Respostas da TI e do provedor:**

**Datas:** a chave de publicação vence em ... · troca marcada para ... · trocado em ... · 301 a partir de ...
```

Nele vão respostas, nomes e datas. **Nunca o valor de chave ou de senha,** nem número de documento.

## Chave e senha

- **A chave da Cloudflare** vai da tela da Cloudflare para a tela do GitHub, colada pela pessoa. Não passa pela conversa, por arquivo nem por foto. Se ela
  colar aqui, não use: a TI apaga essa chave e cria outra.
- **A chave da Vercel** segue a mesma regra, da tela da Vercel (V5) para a do GitHub (V6). Se ela colar aqui, peça que apague essa chave e crie outra. O Team ID e o Project ID não são segredo.
- **Na Vercel, depois da primeira publicação,** ponha o endereço provisório na variável, com o sim dela: `gh variable set ENDERECO_DE_PROVA --body https://...vercel.app`. Nunca use o programa da
  Vercel à mão, nem ligue o repositório ao projeto de lá: quem publica é o GitHub.
- Para ver se falta algum nome: `gh secret list` e `gh variable list`. Eles não mostram o valor dos segredos.
- A variável você pode criar, com o sim dela: `gh variable set HOSPEDAGEM --body cloudflare`, ou `vercel`, ou `sftp`.
- **No servidor comum,** a chave nasce neste computador, numa pasta fora do projeto, e nunca aparece na tela. No Git Bash:
  `ssh-keygen -t ed25519 -N "" -C "publicar o site" -f <pasta>/chave` e depois `gh secret set SFTP_CHAVE < <pasta>/chave`. Apague o arquivo `chave` em seguida. O
  `chave.pub` é o que a TI cadastra.
- A impressão digital vem de `ssh-keyscan <servidor>`. Antes de cadastrar em `SFTP_IMPRESSAO`, a TI confirma que é a do servidor dela.

## O dia da troca

1. Pelo andamento, confirme como feito cada item da véspera. Faltou o certificado ativo, a cópia do DNS ou a cópia do site antigo? Proponha outra data.
2. Comece de manhã, de terça a quinta, e nunca na véspera de feriado.
3. Siga a ordem do guia, com a TI ao telefone. Depois de cada clique dela, confira de fora antes de pedir o próximo. A melhor prova é o celular da pessoa, fora
   do Wi-Fi da empresa.
4. `npm run hospedagem -- no-ar` só escreve no `package.json`. Falta guardar e publicar, pela `/publicar`, com a lista e o sim. Na Cloudflare isso é da véspera (C16): é quando
   se descobre, com um dia de folga, se a chave consegue ligar o endereço. Na Vercel também é da véspera (V12).
5. No fim, diga o que fica para depois, com data: o 301, dali a duas semanas, e o site antigo, que por enquanto ninguém cancela.

No PowerShell, se a opção se perder: `node ferramentas/hospedagem.mjs no-ar`.

## O site caiu

Frases curtas, um passo por vez.

1. Peça para ela abrir `https://udiaco.com.br` no celular, fora do Wi-Fi. Enquanto isso, rode `npm run conferir-no-ar`.
2. **O site abre, com uma página errada ou um defeito novo:** não é queda, é a última publicação. Use a `/voltar-atras`.
3. **Não abre em lugar nenhum:** veja se o endereço provisório abre. Ele está no `guias/internos/IDA-AO-AR.md`. Não está? Diga que não deu para conferir. Se abre, o site está inteiro, e o problema
   está no domínio ou no painel. É com a TI: pergunte o que alguém mudou hoje, e se o domínio venceu ou está suspenso no registro.br.
   Na Vercel, há mais uma causa: o limite de gasto foi atingido e ela pausou o site. A página fala em **DEPLOYMENT_PAUSED**, e quem reabre é o dono da conta, em **Resume Project**. Até lá nada se publica, nem a `/voltar-atras`.
4. **Servidor comum, e caiu durante uma publicação:** rode `npm run publicar` na hora, mostre o que ele disser e, com o sim, `npm run publicar -- --sim`. Só este último termina a troca
   das pastas.
5. **Voltar ao site antigo** é o último recurso, e só existe enquanto ele não foi desligado. Siga "Se precisar voltar ao site antigo", no guia, sem
   mudar a ordem.

A folha para a pessoa seguir, com os telefones, é `guias/internos/EMERGENCIA.md`.

## Nunca

- Trocar os servidores de nome do domínio, ligar o **Email Routing** ou apagar registro de e-mail, nem para um erro sumir. A empresa fica sem e-mail.
- Dizer que pode cancelar a hospedagem antiga sem passar, um por um, pelos itens de "Desligar o site antigo".
- Abrir conta nova na Cloudflare por conta própria. Ela só serve se o domínio inteiro mudar para lá, com os registros do e-mail. É o último dos caminhos do C1, e quem faz é a TI.
