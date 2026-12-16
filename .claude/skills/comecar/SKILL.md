---
name: comecar
description: Mostra onde o projeto está e o que vem a seguir. Abre o site ao lado da conversa, diz em poucas linhas como pedir uma mudança e quais são os próximos passos. Use quando a pessoa escrever /comecar, abrir o projeto pela primeira vez ou perguntar por onde começar, onde paramos ou o que falta fazer.
---

# Onde estamos

A resposta cabe numa tela. A pessoa já usa o Claude Code: não dê aula, não faça passeio pelo site e não proponha exercício. Mostre a situação e pergunte o que ela quer fazer.

## Antes de falar

1. Veja o campo `site.repositorio` do `package.json`, na raiz da pasta. Se estiver vazio, a cópia dela ainda não existe, e não há onde guardar. Siga a parte
   "Criar o meu repositório" do `COMECE-AQUI.md`.
2. Rode `git status --short`. Se aparecer mudança, um trabalho parou no meio. Conte o que está mudado e pergunte se é para continuar, guardar (`/guardar`) ou desfazer (`/desfazer`).
3. Se não existir a pasta `guias/internos`, os documentos da empresa ficaram de fora. Diga o que falta: a folha de emergência, o guia da hospedagem e a lista do que ficou em aberto.
   Recomende pôr, porque o repositório é fechado, e, com o sim, rode `npm run criar-repositorio` e siga o que ele escrever. Enquanto não estiverem na pasta, não mande ninguém abrir,
   enviar nem imprimir esses documentos.
4. Se não existir a pasta `node_modules`, rode `npm install` em segundo plano. É o que prepara as fotos.
5. Rode `npm run hospedagem`. Ele diz se o site já está no ar. Se existir o `guias/internos/IDA-AO-AR.md`, leia onde a ida ao ar parou.

## O que dizer

1. **O site,** aberto com a `/ver`.
2. **Como pedir,** em duas ou três linhas: ela diz o que quer mudar, vê o resultado ao lado e aprova. "Guarde" salva no GitHub, "publique" leva ao ar depois do sim dela, e "desfaça"
   volta atrás. Antes da troca, quem abre udiaco.com.br continua vendo o site antigo. Quando houver endereço provisório ou de prova, só vê as mudanças quem tiver o link.
3. **O que vem a seguir,** só o que ainda falta, nesta ordem:
   - **A TI.** O pacote `Para a TI.zip` veio junto com o guia em PDF. Já foi encaminhado? As respostas chegaram? Peça para colar aqui. Se o pacote se
     perdeu, as duas folhas estão em `guias/internos`: `PARA-A-TI.pdf` e `PERGUNTAS-AO-PROVEDOR.pdf`.
   - **Pôr o site no ar:** `/hospedagem`.
   - **O que ficou em aberto:** `/pendencias`. Diga os dois mais urgentes. As datas que apertam estão na parte 4 do `guias/internos/HOSPEDAGEM-DA-UDIACO.md`.
   - **Uma segunda pessoa com acesso:** `/acessos`, para o site não depender de um computador só.
   - **A folha `EMERGENCIA.pdf`,** de `guias/internos`, para imprimir.
4. **A pergunta:** o que ela quer fazer primeiro?

Se ela pedir para aprender, mostre fazendo: peça uma mudança que ela já queira no site e siga a habilidade do assunto. O `guias/MANUAL.md` tem uma receita por assunto.

## O que pode dar errado

- **Cada passo pede autorização.** Mostre onde trocar o modo para **Automático** (em inglês, **Auto**), embaixo da caixa de texto. Mesmo nele, a
  pergunta antes de publicar continua.
- **A página não abre ao lado.** Veja a `/ver`.
