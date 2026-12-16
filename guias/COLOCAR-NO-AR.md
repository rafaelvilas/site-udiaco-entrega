# Colocar o site no ar

Este guia leva o site novo até o endereço oficial, **udiaco.com.br**, no lugar do site antigo. Há três lugares onde ele pode morar: a Cloudflare, a
Vercel ou um servidor comum. Você escolhe um e segue só a parte dele.

Não é preciso decorar nada. Escreva `/hospedagem`, e o Claude conduz um passo por vez, anota onde parou e diz quando é a vez da TI. Os passos têm
número (C1, V1, S1) para todo mundo falar da mesma coisa.

**Partes:** [antes de começar](#antes-de-começar) · [Cloudflare](#opção-1-cloudflare) · [Vercel](#opção-2-vercel) ·
[servidor comum](#opção-3-servidor-comum) ·
[duas semanas depois](#duas-semanas-depois) · [currículo pelo site](#receber-o-currículo-pelo-site) · [desligar o site antigo](#desligar-o-site-antigo) ·
[trocar a chave](#trocar-a-chave-de-publicação) · [quando o programa reclama](#quando-o-programa-reclama)

## Antes de começar

**Seis palavras que vão aparecer:**

| Palavra | O que é |
|---|---|
| DNS | A lista que diz à internet onde fica cada coisa da empresa: o site, o e-mail, os sistemas. Um erro ali pode parar o e-mail de todos |
| Registro | Uma linha dessa lista. O do site é do tipo A |
| Raiz | O endereço sem nada na frente: `udiaco.com.br`. O `www` é outra linha |
| Nuvem laranja | O desenho que a Cloudflare põe ao lado de um registro. Laranja (**Proxied**): a visita passa por ela, que entrega o site novo. Cinza (**DNS only**): a visita vai direto ao servidor de sempre |
| Endereço provisório | Onde o site novo abre antes da troca. Fica fora do Google |
| Chave | Uma senha comprida que um programa usa para publicar. Não vai por e-mail, nem por WhatsApp, nem na conversa com o Claude |

**Quem faz o quê:**

| Quem | Faz |
|---|---|
| **Você** | Escolhe a hospedagem e o dia, cola as chaves na tela do GitHub e diz sim antes de cada publicação |
| **TI** | Mexe no painel da Cloudflare, no DNS e no servidor, e guarda a cópia do site antigo |
| **Claude** | Prepara, publica com o seu sim, confere, e escreve o pedido pronto para você mandar à TI |

**Qual escolher:**

| | Cloudflare | Vercel | Servidor comum |
|---|---|---|---|
| Custo | Grátis para o site. O currículo pelo site pode pedir o plano de 5 dólares por mês | 20 dólares por mês, mais impostos, com uma pessoa que mexe. Cada pessoa a mais, outros 20. Passando com frequência de umas 4 mil visitas à página inicial por mês, mais 20 | O que a empresa já paga ao provedor |
| O que a TI muda | Dois registros do DNS, no dia | Dois registros do DNS, no dia, e o do FTP antes | Uma pasta do servidor. O DNS ganha só o endereço de ensaio |
| Endereço para mostrar antes de publicar | Um a cada `/guardar` | Um a cada `/guardar` | Só o endereço de ensaio |
| Velocidade | Entrega de um ponto perto de quem visita | Entrega de um ponto perto de quem visita | Depende do servidor |
| Currículo pelo site | Sim | Não. Continua por e-mail, como hoje | Sim, se o servidor mandar e-mail |
| Volta ao site antigo (o esperado: ninguém mediu ainda) | Uns 5 minutos | Uns 5 minutos | Uns minutos, com a TI ou o provedor |
| O que trava | Só funciona na conta em que o domínio já está | Um cartão, uma conta nova para cuidar e, no dia, a TI dentro da Cloudflare, para mudar o DNS | O servidor precisa aceitar as condições do passo S1 |
| Já foi ensaiado? | Sim, numa conta de verdade | Só no computador, ainda não numa conta de verdade | Só no computador |

**Recomendo a Cloudflare:** é mais rápida para quem visita, não depende de um servidor só e dá um endereço de prova a cada mudança. Se houver dificuldade
de acesso à conta da Cloudflare, siga o C1 do documento interno.

**A Vercel** faz o mesmo papel, pagando. Ela vale a pena se a empresa já usa a Vercel, ou se a TI aceita mudar o DNS mas não dar acesso à conta da Cloudflare: lá, tudo o que é do site fica
numa conta separada.

O que é próprio da empresa, como nomes, datas e cuidados, está em `guias/internos/HOSPEDAGEM-DA-UDIACO.md`. Onde ele disser algo diferente daqui, vale ele.

---

## Opção 1: Cloudflare

O painel fica em https://dash.cloudflare.com e está em inglês. Por isso os botões aparecem aqui em inglês.

### Antes: nada muda para quem visita

**C1. Entrar na conta certa.** Quem faz: TI, com o papel **Super Administrator**. Quem tem só o papel Administrator não consegue convidar ninguém nem criar a chave do C5. O
papel de cada pessoa aparece em **Manage account** → **Members**.

1. A conta é a que já cuida do DNS de `udiaco.com.br`. Se houver dificuldade de acesso, não abra outra: siga o C1 de `guias/internos/HOSPEDAGEM-DA-UDIACO.md`.
2. A TI põe você nela, em **Invite members**. O convite leva dois papéis: **Domain Administrator Read Only**, só para `udiaco.com.br`, e **Workers Platform Admin**. Com o
   primeiro você vê o domínio, sem mudar nada. Com o segundo você cuida do programa do site.
3. O **Workers Platform Admin** vale para a conta inteira: alcança também outros programas e as regras de página (**Page Rules**), que podem desviar um site. Se a conta tem
   outros sites ou programas, basta o primeiro papel, e a TI acompanha o programa. Os passos daqui são os mesmos.

*Deu certo quando:* você entra no painel com o seu e-mail e vê o domínio na lista.

**C2. Guardar uma cópia do DNS.** Quem faz: TI.

1. Domínio → **DNS** → **Records** → **Import and Export** → **Export**.
2. Guardar o arquivo com a data no nome. Não usar o **Import**.

*Deu certo quando:* o arquivo abre e mostra a lista inteira, com os registros do e-mail.

**C3. Ver quem depende do endereço do site.** Quem faz: TI, na mesma tela.

1. Procurar registro do tipo **CNAME** que aponte para `udiaco.com.br` ou para `www.udiaco.com.br`. Ele vai junto quando a nuvem ligar. Se não for site, como
   um acesso a arquivos (FTP), para de funcionar.
2. Cada um desses vira antes um registro próprio do tipo A, com o número do servidor e a nuvem cinza.
3. Perguntar se alguém usa `udiaco.com.br` para entrar no painel do servidor ou mandar arquivos. Essa pessoa passa a usar outro nome.

*Deu certo quando:* não sobra CNAME apontando para o site, ou a TI sabe o que é cada um.

**C4. Ver o endereço provisório da conta.** Quem faz: TI ou você.

1. No menu da conta, abrir **Workers & Pages**. Em **Your subdomain** tem de aparecer um nome terminado em `.workers.dev`. Se o painel pedir para criar um,
   escolha algo como `udiaco`: ele aparece no endereço provisório.
2. Na mesma tela, em **Account Details**, copiar o **Account ID**. Ele entra no passo C6.

**C5. Criar a chave.** Quem faz: a TI, com o papel **Super Administrator**, e você ao lado, na mesma tela. A chave aparece uma vez só. Quem já é **Administrator** também consegue, se
ganhar o papel **API Token Provisioning**. Só o **API Token Provisioning** não basta: a chave não pode mais do que a pessoa que a cria.

1. **Manage account** → **Account API tokens** → **Create token**. Se o painel for o novo, o caminho é **Manage account** → **Settings** → **Account API tokens**.
   É a chave da conta, e não a de uma pessoa: continua valendo se alguém sair da empresa.
2. Nome: `publicar o site`. Em **Permission policies**, escolher **Start from scratch**. O modelo pronto, **Edit Cloudflare Workers**, libera mais do que o site usa.
3. Dar só estas três permissões. A terceira fica numa segunda regra, criada em **Add policy**:

   | Onde vale | Permissão | Nível |
   |---|---|---|
   | **Entire Account** | Workers Scripts | **Edit** |
   | **Entire Account** | Account Settings | **Read** |
   | **Specified Domains**, só `udiaco.com.br` | Workers Routes | **Edit** |

4. Em **Token expiration**, **1 year**. Anotar o dia em que vence. Vencida, o site continua no ar, e só a próxima publicação para.
5. Deixar **Client IP address filtering** em branco, porque o GitHub publica de números que mudam.
6. **Review token** → **Create token**. Não fechar a tela antes do passo C6.

**C6. Cadastrar no GitHub.** Quem faz: você.

1. Na página do seu repositório: **Settings** → **Secrets and variables** → **Actions**.
2. Aba **Secrets** → **New repository secret**, duas vezes. Copie o nome como está:

   | Nome | Valor |
   |---|---|
   | `CLOUDFLARE_API_TOKEN` | a chave do passo C5 |
   | `CLOUDFLARE_ACCOUNT_ID` | o número do passo C4 |

3. Aba **Variables** → **New repository variable**: nome `HOSPEDAGEM`, valor `cloudflare`.

*Deu certo quando:* os três nomes aparecem nas listas. O GitHub não mostra mais o valor dos segredos, e é assim mesmo.

**C7. Publicar no endereço provisório.** Quem faz: Claude, com o seu sim.

1. Peça: "Publique." O site oficial não muda. No fim aparece o endereço provisório, terminado em `.workers.dev`, já conferido pelo programa. O Claude anota
   esse endereço no andamento: se um dia o site cair, é por ele que se sabe se o defeito é do site ou do domínio.
2. Abra esse endereço no computador, num Android e **num iPhone de verdade**. Veja a inicial, um produto, A obra por dentro e um texto do blog, e toque no
   WhatsApp. Repare se os vídeos tocam: no iPhone eles seguem um caminho próprio, que só foi testado em imitação.

*Deu certo quando:* tudo abre e toca nos três aparelhos. Se não, conte ao Claude o que aconteceu e conserte antes de marcar o dia.

### Na véspera

Escolha uma manhã de terça, quarta ou quinta. Sexta e véspera de feriado, não. Combine com a TI uma pessoa com o painel aberto durante a manhã.

**C8. Conferir o cadeado.** Quem faz: TI.

1. Domínio → **SSL/TLS** → **Edge Certificates**. O certificado **Universal** tem de estar **Active**. Se não estiver, a troca não acontece no dia seguinte.
2. **SSL/TLS** → **Overview** → **Configure** → **Full (strict)** → **Save**. Isso vale para todo nome que já tiver a nuvem laranja: antes, confirmar que o servidor de
   cada um tem certificado válido.

**C9. Preparar o www.** Quem faz: TI.

1. Domínio → **Rules** → **Overview** → **Create rule** → **Redirect Rule**, com o modelo **Redirect from WWW to root**.
2. Conferir: **Request URL** `https://www.*`, **Target URL** `https://${1}`, **Status code** 301 e **Preserve query string** ligado. Depois, **Deploy**.

Enquanto a nuvem do `www` estiver cinza, a regra não faz nada. O painel pode avisar isso.

**C10. Desligar o que a Cloudflare põe nas páginas.** Quem faz: TI.

1. Domínio → **Security** → **Settings** → **Email Address Obfuscation**: desligado. Ele vem ligado de fábrica e muda a página.
2. Conta → **Web Analytics**: se o domínio estiver na lista, **Manage site** → **Disable**. Ele contaria visitas sem o aviso de cookies.
3. De novo em **Security** → **Settings**, em **AI Crawler and Agent access policies**: as três linhas em **Allow (do not block)**. Com bloqueio ali, a
   Cloudflare pode barrar também robôs que fazem busca, e o site some de parte das pesquisas.

**C11. Manter a renovação do certificado antigo.** Quem faz: TI.

1. Domínio → **Workers Routes** → **Add route**. Em **Route**: `udiaco.com.br/.well-known/acme-challenge/*`. Em **Worker**: **None**. Depois, **Save**.
2. Esse caminho continua indo ao servidor antigo, que o usa para renovar o próprio certificado. Sem este passo a troca acontece igual, mas, com o tempo, a volta ao site antigo
   pode abrir com aviso de site inseguro.

**C12. Trazer os textos novos do blog.** Quem faz: Claude.

1. Peça: "Traga o que entrou no blog antigo." Ele usa `npm run trazer-do-wordpress`, mostra o que veio e publica no endereço provisório com o seu sim.
2. Avise quem escreve: a partir de agora, nada novo no site antigo. Depois da troca, esse comando não serve mais.

**C13. Copiar o site antigo.** Quem faz: TI. São os arquivos e o banco de dados. Guarde a cópia com acesso restrito, e nunca no GitHub nem em pasta compartilhada. Vale
testar se ela abre.

**C14. Preparar o Google e os anúncios.** Quem faz: você, umas duas semanas antes da troca, e não na véspera. Siga a parte "Antes da troca" de `guias/internos/GOOGLE-E-BUSCA.md` e de `guias/internos/MEDICAO-NAS-CONTAS.md`.

**C15. Avisar.** Quem faz: você. A agência de anúncios, umas duas semanas antes. Vendas e RH, na véspera, com o dia e a hora.

**C16. Passar o projeto para a fase "no ar".** Quem faz: Claude. Ele roda `npm run hospedagem -- no-ar`, guarda e publica com o seu sim. A lista já diz "Onde: https://udiaco.com.br". Pode
dizer sim: com a nuvem ainda cinza, o público continua vendo o site antigo.

*Deu certo quando:* o programa avisa que no endereço oficial ainda responde outro site. Se ele disser que o endereço oficial não foi ligado à versão, falta uma permissão na chave: refaça
o C5 hoje. É por isso que este passo fica na véspera.

### No dia, nesta ordem

**C17. Ligar a nuvem na raiz.** Quem faz: TI. É agora que o público passa a ver o site novo.

1. Domínio → **DNS** → **Records**. Achar a linha do tipo **A** com o nome `udiaco.com.br` (ou `@`).
2. **Edit** → **Proxy status** em laranja, **Proxied** → **Save**. O número da linha não muda. Nenhuma outra linha é tocada.

*Deu certo quando:* em uns 5 minutos, `udiaco.com.br` abre o site novo no celular, fora do Wi-Fi da empresa. Em alguns aparelhos demora mais. Mande também um
e-mail de fora para alguém da empresa, e veja se chega.

**C18. Levar todos para o endereço seguro.** Quem faz: TI. **SSL/TLS** → **Edge Certificates** → **Always Use HTTPS**: ligado. Vale para todo nome com a nuvem laranja.

**C19. Ligar a nuvem no www.** Quem faz: TI. A mesma coisa do C17, na linha `www`.

*Deu certo quando:* quem digita `www.udiaco.com.br` cai em `udiaco.com.br`.

**C20. Conferir tudo.** Quem faz: Claude, com `npm run conferir-no-ar`. Ele abre as páginas, testa os endereços antigos um por um, o `www` e a segurança.

*Deu certo quando:* a última linha diz que o site "é esta versão, e está certo". Se aparecer erro, a própria frase diz que ajuste falta no painel.

**C21. Marcar a versão.** Quem faz: Claude, com `npm run publicar -- --sim`. Nada novo sobe: o GitHub confere de novo no endereço oficial e põe a etiqueta, que é o que
permite voltar a essa versão depois.

*Deu certo quando:* aparece "Está no ar, e o GitHub conferiu" e o nome da versão, como `no-ar/2027-01-12-1040`. Veio uma lista? Algo do site foi guardado depois da véspera: leia e diga se
vai junto.

**C22. Fazer o resto do dia.** Quem faz: você. A parte "No dia da troca" de `guias/internos/MEDICAO-NAS-CONTAS.md` e a de `guias/internos/GOOGLE-E-BUSCA.md`. **Ninguém cancela nem
apaga nada do servidor antigo.**

### Se precisar voltar ao site antigo

**Volte** se o site novo não abre, ou se o WhatsApp não funciona, e meia hora de conserto não resolveu. **Não volte** por um texto, uma foto ou uma página errada: para isso
existe a `/voltar-atras`.

A ordem importa:

1. **TI:** **DNS** → **Records** → linha A da raiz → **Edit** → nuvem cinza, **DNS only** → **Save**. Depois, o mesmo no `www`.
2. **Você:** espere uns 5 minutos e veja o site antigo de volta, no celular.
3. **Claude, só então:** `npm run hospedagem -- provisoria`, guardar e publicar.

Ao contrário não funciona: com a nuvem ligada, tudo o que for publicado continua aparecendo no endereço oficial.

---

## Opção 2: Vercel

O painel fica em https://vercel.com e está em inglês. **Este caminho foi provado no computador, com o programa oficial da Vercel montando o site, e ainda não numa conta de
verdade.** O primeiro a segui-lo pode achar uma tela diferente do que está escrito: mostre a foto ao Claude.

### Antes: nada muda para quem visita

**V1. Criar o time no plano Pro.** Quem faz: você. O time nasce no nome de quem cuida do site, porque é ele que faz os passos seguintes. O dono do cartão só vem digitar o número.

1. Entrar em https://vercel.com com o seu e-mail da empresa. O plano grátis (**Hobby**) não serve: as regras dele proíbem site de empresa.
2. No alto, à esquerda, abrir a lista de times, criar um com o nome da empresa e escolher **Pro**. São 20 dólares por mês, mais impostos.
3. Se aparecer **Pro Trial**, é um teste grátis de 14 dias. Pode usar, mas cadastre o cartão no mesmo dia, em **Settings** → **Billing**: sem cartão, no fim do teste o time cai para o plano grátis.
4. Não convide mais ninguém para mexer: cada pessoa a mais (**Owner**, **Member** ou **Developer**) custa outros 20 dólares por mês. Dois papéis são de graça: **Billing**, para uma pessoa do
   financeiro cuidar do cartão e das faturas, e **Viewer**, para quem só quer olhar.

*Deu certo quando:* o time aparece como **Pro**, e em **Settings** → **Billing** há um cartão cadastrado.

**V2. Fechar as portas de cobrança.** Quem faz: você. São três ajustes, todos no time, e não no projeto.

1. **Settings** → **Members** → **Automatically add private repository committers as Developers**: desligado. Ligado, quem grava num repositório fechado ligado à Vercel pode virar, sem
   ninguém confirmar, mais um assento de 20 dólares.
2. **Settings** → **Billing** → **Flat Rate CDN**: veja se está ligado, na faixa que já vem no Pro (**Included with Pro**), e ligue se não estiver. Ela dá 1 milhão de arquivos carregados e 1 TB por mês. Uma
   visita à página inicial carrega uns 240, por causa da animação: dá cerca de 4 mil visitas dessas. Se o mês passar disso, o seguinte custa mais 20 dólares, e a faixa vai a 10 milhões. Um
   dia de muito movimento, sozinho, não muda o preço.
3. **Settings** → **Billing** → **Spend Management** → **Add Budget** → **Team**: pôr um valor por mês, como 50 dólares, além do plano. O aviso que vem de fábrica, de 200 dólares, só avisa, e não
   para a cobrança. Para parar, ligar também **Pause production deployments**. O preço disso: se o valor for atingido, **o site sai do ar,** e nada mais se publica, nem prova, nem a
   `/voltar-atras`, até alguém clicar em **Resume Project**.

*Deu certo quando:* os três aparecem assim na tela. Anote o valor e a escolha da pausa no andamento.

**V3. Criar o projeto vazio.** Quem faz: você.

1. Com o time escolhido, abrir https://vercel.com/new. No fim da página há uma frase que termina em **Create an empty project**. Nome: `site-udiaco`.
2. **Não ligar o repositório do GitHub ao projeto,** nem ali nem depois, mesmo que o painel ofereça. Quem publica é o GitHub, depois de conferir o site. Ligado, a Vercel tentaria publicar
   por conta própria, e o projeto tem uma trava para ela não conseguir.
3. Copiar dois códigos, que não são senha: o **Project ID**, que começa com `prj_` (no projeto, **Settings** → **General**), e o **Team ID**, que começa com `team_` (no time, **Settings** →
   **General**).

**V4. Abrir as provas e tirar a barra da Vercel.** Quem faz: você, no projeto.

1. **Settings** → **Deployment Protection** → **Vercel Authentication**: desligado, e **Save**. Ligado, o endereço de prova pede a senha da Vercel, e você não o abre no celular nem mostra a ninguém.
   Desligado, abre para quem tiver o endereço, que é comprido e fica fora do Google.
2. **Settings** → **General** → **Vercel Toolbar**: **Off** nas duas linhas. É uma barra de comentários que a Vercel põe por cima das provas.

**V5. Criar a chave.** Quem faz: você. A chave aparece uma vez só.

1. Abrir https://vercel.com/account/tokens, que é a sua conta, e não a do time.
2. Nome: `publicar o site`. Em **Scope**, escolher o time e, dentro dele, **só o projeto** `site-udiaco`, e não todos.
3. Em **Expiration**, **1 year**, ou o prazo mais longo que a lista mostrar, mas sempre com data. Anotar o dia em que vence. Vencida, o site continua no ar, e só a próxima publicação para.
4. **Create**. Não fechar a tela antes do passo V6.

A chave é da pessoa que a criou. Se ela sair do time, a publicação para até alguém fazer outra.

**V6. Cadastrar no GitHub.** Quem faz: você, e o Claude no item 2. A ordem importa.

1. Na página do seu repositório: **Settings** → **Secrets and variables** → **Actions** → aba **Secrets** → **New repository secret**, três vezes:

   | Nome | Valor |
   |---|---|
   | `VERCEL_TOKEN` | a chave do passo V5 |
   | `VERCEL_ORG_ID` | o Team ID do passo V3 |
   | `VERCEL_PROJECT_ID` | o Project ID do passo V3 |

2. O Claude anota o andamento e guarda (`/guardar`), antes do item 3.
3. Na mesma tela, aba **Variables** → **New repository variable**: nome `HOSPEDAGEM`, valor `vercel`. Daqui, direto ao V7, sem guardar nada no meio.

*Deu certo quando:* os quatro nomes aparecem nas listas.

**V7. Publicar no endereço provisório.** Quem faz: Claude, com o seu sim.

1. Peça: "Publique." A primeira publicação de um projeto a Vercel põe sempre como o site, mesmo que seja uma prova. Por isso o programa não manda prova nenhuma antes do item 2. Se
   chegar um e-mail do GitHub dizendo que o **rascunho** falhou, é isso, só nesta vez.
2. No fim aparece o endereço provisório, terminado em `.vercel.app`, já conferido. O Claude o põe na variável `ENDERECO_DE_PROVA` do GitHub e **só depois** o anota no andamento e guarda. Desse
   `/guardar` sai a primeira prova, em outro endereço.
3. Veja no computador, num Android e num iPhone, como no passo C7.

**V8. Cadastrar o domínio.** Quem faz: você. Isto ainda não muda nada para o público.

1. No projeto, **Settings** → **Domains** → **Add Existing** → `udiaco.com.br`. Aceitar também o `www.udiaco.com.br`.
2. O principal é o endereço sem www. Na linha do `www`: **Edit** → **Redirect to** → `udiaco.com.br` → **Save**. O painel recomenda o contrário, e aqui não serve.
3. Copiar o que ela mostra para o DNS: um número, para o registro **A** da raiz, e um nome, para o **CNAME** do `www`. Eles são deste projeto: não use os de outro lugar.
4. Ela diz que a configuração está inválida. É o esperado até o dia da troca. Se oferecer trocar os servidores de nome (**nameservers**), **não aceite**: o e-mail da empresa pararia.

**V9. Proteger o FTP e o resto.** Quem faz: TI, no painel da Cloudflare, onde fica o DNS.

1. Fazer o C2, a cópia do DNS. É dela que sai a volta, se for preciso: o número de hoje da raiz e o valor de hoje do `www`.
2. Fazer o C3. **Aqui ele é obrigatório:** tudo o que aponta para o site ou para o `www`, como um acesso a arquivos (FTP), iria junto para a Vercel e pararia. Cada um ganha antes um registro próprio do tipo A,
   com o número do servidor de hoje, em **DNS only**.

*Deu certo quando:* quem usa o FTP entrou nele depois da mudança, como sempre.

**V10. Fazer o cadeado antes.** Quem faz: você e a TI. Sem isto a troca acontece igual, mas o site pode ficar uns minutos com aviso de inseguro.

1. No time, **Domains** → `udiaco.com.br` → aba **Certificates** → **Pre-generate SSL Certificates**. Aparecem linhas do tipo **TXT**.
2. A TI acrescenta essas linhas no DNS, sem tocar nas outras. Espere uns minutos e clique em **Verify**.
3. Se existir no DNS uma linha do tipo **CAA**, a TI confere se ela permite `letsencrypt.org`, que é quem faz o cadeado.

### Na véspera

**V11.** Faça os passos C12 a C15: textos novos, cópia do site antigo, Google e anúncios, avisos. Escolha também uma manhã de terça, quarta ou quinta. A TI anota quando vence o
certificado do servidor antigo, **o da raiz e o do `www`**: com o endereço na Vercel, ele não se renova, e a volta ao site antigo só fica tranquila até esse dia. No `www` é mais sério. Quem
passar por ele no site novo leva da Vercel, pelo que se viu em outros sites de lá, a ordem de só aceitar cadeado válido por dois anos. Na volta, com o certificado vencido, essa pessoa não
consegue abrir o `www` nem ignorando o aviso.

**V12. Passar o projeto para a fase "no ar".** Quem faz: Claude. `npm run hospedagem -- no-ar`, guardar e publicar com o seu sim. O público continua vendo o site antigo.

*Deu certo quando:* o programa avisa que no endereço oficial ainda responde outro site.

### No dia, nesta ordem

**V13. Mudar a raiz.** Quem faz: TI. É agora que o público passa a ver o site novo.

1. Na Cloudflare: domínio → **DNS** → **Records** → linha do tipo **A** com o nome `udiaco.com.br` (ou `@`) → **Edit**.
2. Trocar o número pelo do passo V8. **Proxy status** em cinza, **DNS only**: com a nuvem laranja, a Vercel não consegue cuidar do cadeado. Depois, **Save**.
3. Se houver outra linha da raiz, do tipo **A** ou **AAAA**, anotar o valor e apagar: parte das visitas iria para o servidor antigo. As linhas do e-mail (**MX** e **TXT**) ninguém toca.

*Deu certo quando:* em uns 5 minutos, `udiaco.com.br` abre o site novo, com o cadeado, no celular, fora do Wi-Fi da empresa. Mande também um e-mail de fora para alguém da empresa, e veja
se chega.

**V14. Mudar o www.** Quem faz: TI. A linha `www` fica do tipo **CNAME**, com o nome do passo V8, também em **DNS only**. Se hoje ela é do tipo **A**, um nome não cabe nela: troque o tipo ou, se o painel
não deixar, apague a linha A e crie a CNAME em seguida.

*Deu certo quando:* quem digita `www.udiaco.com.br` cai em `udiaco.com.br`, e os dois aparecem como **Valid Configuration** em **Settings** → **Domains**.

**V15. Conferir tudo.** Quem faz: Claude, com `npm run conferir-no-ar`. A última linha tem de dizer que "é esta versão, e está certo".

**V16. Marcar a versão.** Quem faz: Claude, com `npm run publicar -- --sim`, como no C21. Depois, o passo C22.

### Se precisar voltar ao site antigo

Vale a mesma regra da Cloudflare: só se o site novo não abre ou não atende.

1. **TI:** devolve a linha da raiz e a do `www` ao que eram, pela cópia do passo V9, inclusive o tipo: se o `www` era **A**, apaga a CNAME e refaz a A. Pôr a nuvem cinza não resolve aqui: ela já está cinza.
2. **Você:** espera uns 5 minutos e vê o site antigo de volta, no celular.
3. **Claude, só então:** `npm run hospedagem -- provisoria`, guardar e publicar.

**Para voltar a uma versão anterior do site novo,** use sempre a `/voltar-atras`. O painel da Vercel tem um botão para isso, o **Instant Rollback**, e ele tem uma armadilha: depois dele, as
versões que você publicar não entram mais no ar sozinhas. Para desfazer: no projeto, no quadro **Production Deployment**, **Manage** → escolher a versão → **Confirm**.

---

## Opção 3: servidor comum

Serve para um servidor com Apache, que é o programa que entrega as páginas. O site vai por SFTP, uma forma segura de mandar arquivos. O DNS ganha uma linha nova, e
as que existem não mudam. Se a TI não cuida do servidor, parte das respostas vem do provedor.

### Antes: nada muda para quem visita

**S1. Fazer as perguntas.** Quem faz: TI ou provedor. A folha pronta para mandar é `guias/internos/PERGUNTAS-AO-PROVEDOR.md`. A tabela diz o que fazer com as respostas.

| Pergunta | Se a resposta for não |
|---|---|
| É Apache 2.4 e aceita `.htaccess` com `AllowOverride FileInfo`, sem `MultiViews`? | Esta opção não serve: os endereços antigos e a segurança dependem disso |
| Estão ligados os módulos rewrite, headers, setenvif, filter e deflate? | O provedor liga, ou esta opção não serve |
| Dá acesso por SFTP com chave, e não com senha? | A publicação automática não funciona |
| Aceita ligação de qualquer número de internet, inclusive de fora do Brasil? | O mesmo: o GitHub publica de números que mudam |
| A pasta do site antigo tem só o site? | O que mais houver ali muda de pasta antes, ou cai na troca |
| O PHP é 7.4 ou mais novo, e consegue mandar e-mail? Só importa para o currículo pelo site | O currículo continua por e-mail, como hoje |

**S2. Criar a pasta e o endereço de ensaio.** Quem faz: TI ou provedor.

1. Uma pasta só do site novo, como `site-novo`, fora da pasta do site antigo. Dentro dela, a pasta `publico`, vazia: é essa que o endereço abre.
2. Um endereço de ensaio que abra a `publico`, como `novo.udiaco.com.br`, com certificado. No DNS, é **uma linha a mais**. As outras ficam como estão. O site
   novo fica fora do Google em qualquer endereço que não seja o oficial.
3. Um usuário só para isso, que manda em `site-novo` e em mais nada. Com isso, cada publicação entra de uma vez só. Se ele puder mexer só na `publico`, entra arquivo por
   arquivo, e também funciona.

**Se a linha do item 2 não puder ser criada,** peça ao provedor um endereço provisório dele que abra a `publico`. Se ele não tiver, siga sem: o site sobe, mas
ninguém o vê antes da troca, e o programa não consegue conferir.

**S3. Criar a chave.** Quem faz: Claude e TI.

1. O Claude cria o par de chaves no seu computador, sem mostrar a parte secreta, e entrega o arquivo terminado em `.pub`. Essa é a parte que se pode mandar.
2. A TI cadastra o `.pub` no usuário do passo S2.
3. O Claude lê a impressão digital do servidor, que é como a identidade dele. A TI confere se é a mesma que ela vê lá dentro.

**S4. Cadastrar no GitHub.** Quem faz: você, com o Claude. Na página do repositório: **Settings** → **Secrets and variables** → **Actions**. A `SFTP_CHAVE` o Claude manda
direto do arquivo para o GitHub, sem mostrar, e apaga o arquivo em seguida.

| Aba | Nome | Valor |
|---|---|---|
| **Secrets** | `SFTP_CHAVE` | a parte secreta da chave, o arquivo inteiro |
| **Secrets** | `SFTP_SERVIDOR` | o nome ou o número do servidor |
| **Secrets** | `SFTP_USUARIO` | o usuário do passo S2 |
| **Secrets** | `SFTP_PASTA` | o caminho inteiro da `publico` do passo S2, só com letras sem acento e números |
| **Secrets** | `SFTP_IMPRESSAO` | a linha do passo S3 |
| **Variables** | `HOSPEDAGEM` | `sftp` |
| **Variables** | `ENDERECO_DE_PROVA` | o endereço de ensaio do passo S2, como `https://novo.udiaco.com.br`. Se não há nenhum, não crie |
| **Variables** | `SFTP_PORTA` | só se não for a 22 |

**S5. Publicar no endereço de ensaio.** Quem faz: Claude, com o seu sim. Depois, veja no computador, num Android e num iPhone, como no passo C7. O Claude anota esse endereço no
andamento.

*Deu certo quando:* a publicação termina com a conferência certa no endereço de ensaio.

### Na véspera

**S6.** Faça os passos C12 a C15: textos novos, cópia do site antigo, Google e anúncios, avisos. Escolha também uma manhã de terça, quarta ou quinta.

**S7. Combinar o jeito da troca.** Quem faz: TI ou provedor. São dois. O segundo, só se o provedor não fizer o primeiro:

- **Mudar a pasta que o endereço abre,** no painel da hospedagem. O `udiaco.com.br` e o `www` passam a abrir a `publico` do passo S2.
- **Trocar o nome das pastas.** A do site antigo ganha outro nome, como `site-antigo`, e a nova fica com o nome que era dela.

Se o servidor guarda páginas prontas (cache), a TI já separa o comando de limpar.

### No dia, nesta ordem

**S8. Passar o projeto para a fase "no ar".** Quem faz: Claude. `npm run hospedagem -- no-ar`, guardar e publicar com o seu sim. O programa diz que no endereço oficial ainda
responde outro site. É o esperado.

**S9. Trocar.** Quem faz: TI ou provedor, do jeito combinado no S7. Depois, limpar as páginas guardadas.

**S10. Acertar o caminho.** Só se a troca foi pelo nome das pastas: você muda o valor de `SFTP_PASTA`, no GitHub, para o caminho com o nome novo.

**S11. Conferir.** Quem faz: Claude, com `npm run conferir-no-ar`. A última linha tem de dizer que "é esta versão, e está certo". O `www` e o endereço seguro o próprio site
resolve nesta opção.

**S12. Marcar a versão.** Quem faz: Claude, com `npm run publicar -- --sim`, como no C21. Depois, o passo C22.

### Se precisar voltar ao site antigo

Vale a mesma regra da Cloudflare: só se o site novo não abre ou não atende.

1. **TI ou provedor:** desfaz a troca do S9.
2. **Você:** vê o site antigo de volta, no celular. Se mudou o `SFTP_PASTA`, põe o valor de antes.
3. **Claude, só então:** `npm run hospedagem -- provisoria`, guardar e publicar.

**Um cuidado:** não ligue a nuvem laranja da Cloudflare na frente deste servidor. As regras dela limitam vídeo entregue desse jeito, e o site tem vídeos.

---

## Duas semanas depois

Quem chega por um endereço do site antigo é levado ao novo. Nas duas primeiras semanas o site diz "por enquanto, é ali" (código 302). Se der tudo certo, passa a dizer "mudou
para sempre" (código 301).

- **Por que esperar:** o navegador guarda o 301 por meses. Se fosse preciso voltar ao site antigo, quem já tivesse passado pelo novo ficaria preso entre os dois.
- **Por que não esquecer:** é com o 301 que o Google passa para o endereço novo o que o antigo já tinha conquistado. O `/conferir` lembra quando chega a hora.

**Peça assim:** "Troque o 302 pelo 301 e publique." O Claude muda `codigoDosEnderecosAntigos`, no `package.json`.

A tabela dos endereços antigos, `conteudo/enderecos-antigos.csv`, fica para sempre. Há links para eles espalhados pela internet.

---

## Receber o currículo pelo site

O site já sai convidando a mandar o currículo por e-mail. Existe também um formulário pronto, desligado. Ligar traz currículos mais organizados, com a vaga e o nome no
assunto. Em troca, há mais uma coisa para cuidar. Espere o site estar estável no endereço oficial.

**Na Vercel, não há formulário:** falta lá o programa que recebe o arquivo, e a publicação para, com aviso, se alguém ligar. O currículo continua por e-mail.

**Antes, nas outras duas opções:** o responsável pelo site aprova o texto de privacidade sobre currículo, e ele entra na página. O formulário pede que a pessoa diga que leu.

**No repositório fechado, antes de ligar:** peça ao Claude "Troque os limites de envio e o nome do campo de controle do currículo." Os que vieram são um modelo. Os limites estão em
`hospedagem/curriculo/regras.json`. O nome do campo tem de ser o mesmo em `hospedagem/curriculo/`, `moldes/partes/candidatura-por-formulario.html` e
`ferramentas/lib/prova-do-curriculo.mjs`.

**Na Cloudflare.** Quem faz: TI, depois o Claude.

1. **Compute** → **Email Service** → **Email Sending** → **Onboard Domain** → `udiaco.com.br`. Olhar a lista que aparece antes de aceitar: só entram registros com `cf-bounce` no nome. Os do
   e-mail da empresa ficam como estão. Depois, **Done**.
2. No mesmo domínio, **Settings** → **Enable email preview**: desligado. Ligado, a Cloudflare guarda por uns 7 dias uma cópia de cada currículo.
3. **Compute** → **Email Service** → **Email Routing** → **Destination Addresses**: pôr o e-mail do RH. O RH recebe uma mensagem e clica em **Verify email address**.
   **Nessa parte, não clicar em Onboard Domain.** Se alguém clicar e aparecer o erro 2008, parar ali: ele só diz que o e-mail da empresa é de outro provedor. Nunca apagar os
   registros MX para o erro sumir. São eles que entregam o e-mail da empresa.
4. **Claude:** liga o formulário, em `conteudo/contatos.json`, guarda e publica.

**No servidor comum.** Precisa do PHP e do envio de e-mail do passo S1. O Claude liga o formulário e publica. Se os currículos caírem no lixo eletrônico, falta a TI autorizar esse servidor a
mandar e-mail pela empresa. É uma mudança no registro do e-mail: a TI acrescenta, sem tirar nada do que está lá.

**Testar:** no endereço oficial, mande um currículo de mentira em PDF e outro em Word. Confirme com o RH que os dois chegaram, com o anexo abrindo. No endereço de prova do
rascunho o formulário responde que ainda não está configurado, de propósito.

**Desligar:** peça "desligue o formulário do currículo e publique". A página volta a mostrar o e-mail do RH.

**Se o envio falhar na Cloudflare** com arquivos maiores, o plano grátis pode não dar conta. O pago custa a partir de 5 dólares por mês. O limite do site é 5 MB por arquivo.

---

## Desligar o site antigo

Só depois de **duas semanas no ar sem precisar voltar** e com o 301 publicado. Depois de cancelar, não há volta ao site antigo. Na ordem:

1. **Confirmar que existe a cópia** do passo C13, e que ela abre.
2. **Conferir com a TI o que mais usa aquele servidor.** Cada coisa ganha casa nova antes. É o passo que mais derruba coisa por esquecimento.
3. **Conferir o www:** `npm run conferir-no-ar` acusa erro se ele ainda depende do servidor antigo.
4. **Procurar imagens antigas em uso:** modelos de e-mail marketing, páginas de campanha e assinaturas que busquem foto no site antigo. Trocar.
5. **Na Cloudflare, a TI acerta as duas linhas do site.** A raiz e o `www` continuam existindo, com a nuvem laranja, e o número vira `192.0.2.1`, um endereço reservado que não leva a
   lugar nenhum. Antes, tirar as ligações do passo C11. **Não apagar essas linhas:** sem elas, o site novo sai do ar.
6. **Conferir de novo** o site e o e-mail. Esperar um dia.
7. **Cancelar o contrato.** Quem faz: quem assina por ele, por escrito.

Na Vercel, o item 5 não existe: as duas linhas do DNS já apontam para ela, e ficam como estão.

No servidor comum, quando o site novo mora no mesmo lugar do antigo, não se cancela nada: a TI só tira a pasta do site antigo, depois de guardar a cópia.

---

## Trocar a chave de publicação

Troque quando ela vencer, quando sair da empresa alguém que a viu ou se ela aparecer num e-mail ou conversa.

1. Crie a nova, como no passo C5, V5 ou S3.
2. No GitHub, na mesma tela do passo C6, V6 ou S4, clique no lápis ao lado do segredo e cole a nova.
3. Peça ao Claude uma publicação pequena, para provar.
4. Só então apague a antiga: a TI, na Cloudflare e no servidor, ou você, na Vercel.

---

## Quando o programa reclama

| O que ele diz | O que é | O que fazer |
|---|---|---|
| Falta cadastrar no GitHub o segredo tal | O nome não está na lista, ou foi escrito diferente | Passo C6, V6 ou S4 |
| A Cloudflare não aceitou, e fala em "Authentication" | A chave venceu ou não tem permissão | [Trocar a chave](#trocar-a-chave-de-publicação) |
| A versão subiu, mas o endereço oficial não foi ligado a ela | Falta a permissão Workers Routes, ou o domínio está em outra conta | Refazer o C5, conferindo a terceira linha |
| A Vercel recusou a chave | A chave venceu, foi apagada, ou quem a criou saiu do time | [Trocar a chave](#trocar-a-chave-de-publicação) |
| A Vercel não abriu o projeto | Um dos dois códigos está trocado, ou a chave é de outro projeto | V3, V5 e V6 |
| A Vercel segurou a publicação por causa da conta | Pagamento, limite de gasto ou assento | V2, com o dono da conta |
| Só abre para quem tem entrada na conta da Vercel | A proteção das provas está ligada | V4 |
| A versão subiu para a Vercel, mas NÃO entrou no endereço do site, ou ela não disse se entrou | Quase sempre, alguém voltou uma versão pelo painel dela | No painel, quadro **Production Deployment**: **Manage** → a versão mais nova → **Confirm**. Depois, publicar de novo |
| O endereço de prova só existe depois da primeira publicação | Na Vercel, a primeira vira sempre o site | V7: publicar, cadastrar `ENDERECO_DE_PROVA` e guardar de novo |
| O envio do currículo está ligado, e na Vercel não há quem receba | O formulário não funciona lá | Peça "desligue o formulário do currículo e publique" |
| Ainda responde outro site | A nuvem está cinza, ou o DNS não mudou, ou faltam uns minutos | C17 ou V13. Esperar 5 minutos e conferir de novo |
| `www` leva a outro lugar, ou ainda é atendido pelo servidor antigo | Falta a nuvem do `www`, ou a regra. Na Vercel, o cadastro ou o registro dele | C9 e C19, ou V8 e V14 |
| A hospedagem está pondo um programa dela na página | Sobrou algo ligado no painel | C10 |
| O servidor que respondeu não é o da impressão digital guardada | O servidor mudou, ou há outra máquina no lugar | Não insistir. Perguntar à TI |
| A pasta do servidor já tem arquivos que não são deste site | O caminho aponta para a pasta errada. Nada foi mexido | Conferir `SFTP_PASTA` |
| O site pode estar fora do ar | A ligação caiu bem na troca das pastas | Na hora: `npm run publicar`, o seu sim ao que ele mostrar e `npm run publicar -- --sim`. É este último que termina a troca |

**O site inteiro caiu?** A folha `guias/internos/EMERGENCIA.md` diz o que fazer, na ordem. Imprima antes de precisar.

## De onde vieram os nomes das telas

Conferidos em dezembro de 2026 nas páginas oficiais. Se um botão mudou de lugar, mostre a foto da tela ao Claude. Na Vercel, dois pontos não estão escritos lá e se confirmam na tela: se o **Flat Rate CDN** já vem
ligado (V2) e os prazos que a chave aceita (V5).

- Cloudflare: [papéis de cada pessoa](https://developers.cloudflare.com/fundamentals/manage-members/roles/) ·
  [chaves da conta](https://developers.cloudflare.com/fundamentals/api/get-started/account-owned-tokens/) ·
  [nuvem laranja](https://developers.cloudflare.com/dns/proxy-status/) · [cópia do DNS](https://developers.cloudflare.com/dns/manage-dns-records/how-to/import-and-export/) ·
  [Full (strict)](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/) ·
  [Always Use HTTPS](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/always-use-https/) ·
  [www para sem www](https://developers.cloudflare.com/rules/url-forwarding/examples/redirect-www-to-root/) ·
  [ligação sem programa](https://developers.cloudflare.com/workers/configuration/routing/routes/), e [a tela em que se cria](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/start/advanced-settings/worker-as-origin/) · [envio de e-mail](https://developers.cloudflare.com/email-service/configuration/domains/)
- Vercel: [planos e assentos](https://vercel.com/docs/plans/pro-plan) · [papéis](https://vercel.com/docs/rbac/access-roles) · [teste grátis](https://vercel.com/docs/plans/pro-plan/trials) ·
  [preço por movimento](https://vercel.com/docs/pricing/flat-rate-cdn) · [chaves](https://vercel.com/docs/accounts/access-tokens) · [voltar pelo painel](https://vercel.com/docs/instant-rollback) · [quem entra no time sozinho](https://vercel.com/docs/accounts#collaboration-settings) ·
  [limite de gasto](https://vercel.com/docs/spend-management) · [proteção das provas](https://vercel.com/docs/deployment-protection) ·
  [barra de comentários](https://vercel.com/docs/vercel-toolbar/managing-toolbar) · [publicar por fora](https://vercel.com/docs/cli/deploying-from-cli) ·
  [domínio](https://vercel.com/docs/domains/working-with-domains/add-a-domain) · [www para sem www](https://vercel.com/docs/domains/working-with-domains/deploying-and-redirecting) ·
  [cadeado antes da troca](https://vercel.com/docs/domains/pre-generating-ssl-certs)
- GitHub: [segredos](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets) ·
  [variáveis](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables)
- Apache: [.htaccess](https://httpd.apache.org/docs/2.4/howto/htaccess.html)
