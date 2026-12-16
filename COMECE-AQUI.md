# Comece aqui

Este guia é para o Claude. Ele leva o responsável pelo site da pasta recém-baixada até o projeto guardado na conta dele.

Essa pessoa já usa o Claude Code, mas não programa. Seja direto: português simples, sem aula e sem explicar o que ela não perguntou. Comece com uma frase só, dizendo o que vai
acontecer: instalar o que faltar, entrar no GitHub e criar a cópia dela. Faça você tudo o que não precisa dela, e chame só na hora de aceitar uma instalação, reabrir o Claude, entrar no
GitHub ou dizer sim. Trate cada passo pelo nome, sem número. Cada passo pode ser repetido sem estrago. Se algo parou no meio, comece do 1 e siga até achar o que falta.

Se o campo `site.repositorio` do `package.json`, na raiz da pasta, já estiver preenchido, esta parte foi feita. Em outro computador, vá para "Outro computador".
No mesmo, vá para a `/comecar`.

## Criar o meu repositório

### 1. A pasta

- O projeto não pode ficar numa pasta que se copia sozinha para a nuvem: OneDrive, Google Drive, Dropbox ou iCloud. No Windows, Documentos e Área de Trabalho
  costumam estar no OneDrive. Use uma pasta curta, como `C:\Site-Udiaco`, ou, no Mac, `Site-Udiaco` dentro da pasta da pessoa.
- A pasta aberta no aplicativo tem de ser a que contém o `package.json`. Se ele ficou numa pasta de dentro, siga até o fim do passo 3 e peça para a pessoa abrir
  essa pasta numa conversa nova.

### 2. Os programas

São três: Git (guarda as versões), Node (monta o site) e GitHub CLI (fala com o GitHub). Veja o que já existe com `git --version`, `node --version` e
`gh --version`. O Node precisa ser o 20 ou mais novo. Instale só o que falta, um por vez:

| | Windows | Mac |
|---|---|---|
| Git | `winget install --id Git.Git -e --source winget` | `xcode-select --install` |
| Node | `winget install --id OpenJS.NodeJS.24 -e --source winget` | o instalador `.pkg` do Node 24, em https://nodejs.org |
| GitHub CLI | `winget install --id GitHub.cli -e --source winget` | o instalador `.pkg`, em https://cli.github.com |

- O Windows ou o Mac pode pedir autorização. Avise antes: "Vai aparecer uma janela pedindo permissão para instalar. Pode aceitar." Se pedir senha, quem digita é
  a pessoa.
- **Sem senha de administrador, no Windows.** Git e GitHub CLI: o mesmo comando, com `--scope user` no fim. Node: baixe o `.zip` do Node 24 para Windows em
  https://nodejs.org, descompacte em `%LOCALAPPDATA%\Programs` e ponha essa pasta no Path do usuário. Se a empresa bloqueia isso também, o caminho é a TI:
  "Preciso do Git, do Node 24 e do GitHub CLI instalados neste computador."
- **Sem o winget.** Baixe os instaladores em https://git-scm.com, https://nodejs.org e https://cli.github.com. Só desses endereços.
- **Se o PowerShell disser que a execução de scripts está desabilitada** ao chamar `npm`, use `npm.cmd`. Não mude a configuração do Windows.

**Depois de instalar, o aplicativo do Claude precisa ser fechado de verdade e aberto de novo,** porque só então ele enxerga os programas. Diga:

> Feche o Claude por completo. Fechar no X não basta: botão direito no ícone dele, perto do relógio, e **Sair**. Não achou o ícone? Clique na setinha ao lado do relógio, ou reinicie o
> computador. No Mac, Cmd+Q. Abra de novo, clique nesta conversa na lista da esquerda e escreva "continue". Se ela não aparecer, ou se eu disser que não sei o que continuar, cole de novo a primeira frase, a que traz o endereço do projeto.

Se a pessoa usa o Claude Code no terminal, basta fechar o terminal, abrir outro na mesma pasta e rodar `claude --continue`.

### 3. O projeto na pasta

Se o `package.json` já está na pasta, pule. Se não está, traga o projeto do endereço que a pessoa passou. A pasta costuma já ter o `documentos-internos.zip`, e por
isso um `git clone` comum nela para com erro. Dentro da pasta, rode:

```
git init -b main
git config core.longpaths true
git remote add origin ENDERECO-DO-PROJETO
git fetch origin
git checkout main
```

Numa pasta nova, basta `git clone -c core.longpaths=true ENDERECO-DO-PROJETO`. A opção `core.longpaths` evita o erro de nome comprido demais no Windows.

### 4. A entrada no GitHub

1. Pergunte se a pessoa já tem conta no GitHub. Se não tem, abra https://github.com/signup. Ela cria a conta, de preferência com o e-mail da empresa. O
   plano grátis basta. A senha é dela. Recomende, em uma linha, ligar depois a verificação em duas etapas, em **Settings**, **Password and authentication**.
2. Siga "Entrar no GitHub", mais abaixo.

### 5. O repositório dela

1. Diga o que vai acontecer: "Vou criar na sua conta um repositório fechado, chamado site-udiaco. Só você vê. Ele não fica ligado ao original. Os
   documentos do zip entram nele, e o zip sai daqui e vai para a sua pasta Downloads. Depois você pode apagá-lo." Espere um sim claro a isto. "Continue" não é o sim: pergunte de novo.
2. Rode `npm run criar-repositorio`, com limite de 10 minutos, e leia tudo o que ele escrever. Se o modo Automático barrar o comando, não é defeito: diga em uma frase o que vai ser
   criado, peça o sim e rode de novo. O programa para e explica quando precisa de uma decisão:
   - a conta já tem um repositório com esse nome: pergunte se é este site, criado em outro computador, ou outra coisa;
   - a pasta está na nuvem: volte ao passo 1.
3. Confira os documentos internos. Eles vêm num arquivo à parte, o `documentos-internos.zip`. O programa procura na pasta do projeto, na pasta de cima e em Downloads. Se
   achou fora da pasta do projeto, ele pede uma confirmação. Se não achou, pergunte à pessoa onde está e rode de novo:
   `npm run criar-repositorio -- --documentos "caminho do arquivo"`.
4. **A recomendação é pôr os documentos agora.** Se a pessoa perguntar se é seguro, ou disser que não quer, responda assim: o repositório é fechado, só ela vê, e sem os documentos ela fica
   sem a folha de emergência, sem o guia da hospedagem e sem a lista do que ficou em aberto. Só o site funciona sem eles. Não sugira
   você deixar para depois. Ela ouviu isso e ainda prefere deixar de fora? A escolha é dela: leve o zip para Downloads antes do item 2, porque o programa põe no repositório o que achar na
   pasta do projeto. Dá para pôr depois, com o comando do item 3. Se ela não tem o arquivo, quem mandou o projeto tem.

### 6. O fim

Diga à pessoa, em poucas linhas:

- O projeto está na sua conta, fechado. Passe o endereço que o programa mostrou.
- Avise quem mandou o projeto que deu certo. Assim o original, que está aberto, pode ser fechado.
- Agora abra uma conversa nova **nesta mesma pasta**: aba **Code**, **Nova sessão** (em inglês, **New session**), **Abrir pasta…** (**Open folder…**). Deixe a opção **Worktree**
  desligada. Se aparecer a pergunta se você confia na pasta, confirme.
- Nela, é só pedir o que quiser mudar. Para ver o site e o que vem a seguir, escreva `/comecar`.

## Entrar no GitHub

Vale para a primeira vez e para quando a entrada vence.

1. Rode em segundo plano, porque o comando só termina quando a pessoa entra:

   ```
   gh auth login --hostname github.com --git-protocol https --web --scopes workflow
   ```

   Se um programa do projeto disser que falta a permissão `workflow`, o comando é outro: `gh auth refresh --hostname github.com --scopes workflow`.
2. Leia na saída o código de oito letras e números. Abra https://github.com/login/device e mostre o código a ela.
3. Ela entra com a conta, escreve o código e clica em **Authorize github**. A senha não passa pela conversa.
4. Quando o comando terminar, confira com `gh auth status` e rode de novo o que tinha parado.

## Outro computador

Serve para um segundo computador da mesma pessoa e para a segunda pessoa, que já aceitou o convite (`/acessos`).

1. Faça os passos 1 e 2, e depois "Entrar no GitHub".
2. Baixe o projeto, com o nome que está na página do repositório:

   ```
   gh repo clone CONTA/site-udiaco -- -c core.longpaths=true
   ```

3. Não rode `npm run criar-repositorio`: o repositório já existe, e os documentos internos vêm junto.
4. Peça para a pessoa abrir a pasta `site-udiaco` numa conversa nova. Nela, rode `npm run guardar`, que confere a ligação e traz o que houver de novo. Se for a primeira vez dela, use
   a `/comecar`.
