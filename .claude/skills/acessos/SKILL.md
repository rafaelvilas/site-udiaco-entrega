---
name: acessos
description: Cuida de quem pode mexer no site. Põe uma segunda pessoa, tira quem saiu da empresa, instala o projeto em outro computador, leva o projeto para outra conta ou organização do GitHub e troca o responsável pelo site. Use quando a pessoa disser dê acesso a alguém, fulano saiu, vou trocar de computador, quem pode mexer no site, quero passar isso para outra pessoa.
---

# Acessos

O projeto mora num repositório fechado do GitHub. O nome está no campo `site.repositorio` do `package.json`, como `conta/site-udiaco`. Quem tem acesso a ele
pode mudar e publicar o site.

Dar e tirar acesso é sempre com a pessoa: abra a página certa para ela, diga onde clicar e espere. O GitHub está em inglês, e por isso os botões vão em inglês.

## Pôr uma segunda pessoa

Recomende alguém da TI. Com uma pessoa só, uma senha perdida trava o site.

Antes, diga: "Quem tem acesso vê o projeto inteiro, inclusive os documentos internos, e consegue publicar. É alguém da empresa?" Para agência, fornecedor ou quem só escreve no blog, recomende outro
caminho: o endereço de prova para ver, e o texto por e-mail para publicar.

1. A segunda pessoa cria a própria conta em https://github.com/signup, com o e-mail da empresa, e passa o nome de usuário.
2. Abra a página do repositório no GitHub: **Settings** → **Collaborators** → **Add people**. Ela escreve o nome de usuário, escolhe a pessoa na lista e
   clica em **Add ... to ...**
3. A convidada recebe um e-mail e aceita. Antes disso, não tem acesso.
4. Anote em `guias/internos/CONTAS-E-DONOS.md`, só com nome e data, e use a `/guardar`.

## Outro computador, ou o da segunda pessoa

Siga "Outro computador", no `COMECE-AQUI.md`. Não rode `npm run criar-repositorio` nele: o repositório já existe.

## Alguém saiu da empresa

1. Confirme antes que sobra alguém com acesso, e que essa pessoa consegue guardar.
2. Na mesma página, ao lado do nome de quem saiu, ela clica em **Remove**.
3. Diga o que isso não faz: a cópia que a pessoa baixou continua no computador dela, e as outras contas da empresa não mudam. Siga a parte "Quando alguém sai da
   empresa", em `guias/internos/CONTAS-E-DONOS.md`, e trate das chaves de publicação com a `/hospedagem`.

## Levar o projeto para outra conta, ou para uma organização da empresa

Organização é uma conta do GitHub em nome da empresa, com mais de um dono. O plano grátis basta. É o melhor lugar para o projeto, porque não depende de uma
pessoa.

1. Guarde tudo com a `/guardar`, em todos os computadores.
2. Para criar a organização, ela clica na foto dela, no alto do GitHub, e segue **Settings** → **Organizations** → **New organization**. Entre os planos, escolhe o grátis.
3. No repositório: **Settings** → no fim da página, **Danger Zone** → **Transfer**. Ela escolhe a organização ou escreve a outra conta, digita o nome do
   repositório e confirma em **I understand, transfer this repository**. Se o destino é a conta de outra pessoa, essa pessoa tem um dia para aceitar, pelo e-mail.
4. Confira que continua fechado: `gh repo view nova-conta/site-udiaco --json visibility`.
5. Nesta pasta, acerte os dois lugares que guardam o nome: `git remote set-url origin https://github.com/nova-conta/site-udiaco.git` e `repositorio`, no
   `package.json`.
6. Peça para ela abrir uma conversa nova nesta pasta. Nela, use a `/guardar`: o programa diz se algo faltou. Repita os passos 5 e 6 nos outros computadores.
7. Se o site já está publicado, veja em **Settings** → **Secrets and variables** → **Actions** se a chave e a variável `HOSPEDAGEM` foram junto, e faça uma
   publicação pequena para provar.

## Trocar o responsável pelo site

1. O novo entra como segunda pessoa, instala tudo no computador dele e guarda uma mudança pequena, para provar que o acesso funciona.
2. Se o repositório está na conta de quem sai, leve para a organização ou para a conta do novo, como acima.
3. Passe as outras contas pelo `guias/internos/CONTAS-E-DONOS.md`.
4. Só então tire o acesso de quem sai.

A assinatura do Claude é de cada pessoa. O projeto não depende da conta de ninguém: as regras e as habilidades vão junto com ele.
