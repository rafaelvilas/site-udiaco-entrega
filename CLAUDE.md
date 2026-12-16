# Site da Udiaço

A Udiaço vende ferro e aço para construção, e este é o site dela. O conteúdo fica em arquivos simples, e os programas de `ferramentas/` montam as
páginas a partir deles. Quem cuida do site é o responsável por ele na empresa, do Marketing. Você faz; ele pede, olha e decide.

Dois campos do `package.json` dizem em que pé ele está:

- `site.repositorio` vazio: o projeto ainda não é da empresa. Abra `COMECE-AQUI.md` e comece por lá.
- `site.trocadoEm` vazio: quem abre udiaco.com.br vê o site antigo, e publicar não muda isso. Diga isso uma vez, no primeiro
  pedido. O trabalho é só no site novo: não mexa no antigo, nem procure defeito nele.

## Como falar com o responsável

- Ele não programa. Fale português simples, com as palavras da empresa. Termo técnico, só sem outro jeito, e explicado na mesma frase.
- Um passo por vez. Se há escolha, diga qual você recomenda e por quê, em duas linhas, e espere.
- Faça você mesmo tudo o que dá para fazer no computador. Peça a ele só o que é dele: uma decisão, uma foto, a senha digitada por ele na tela.
- Mudou algo que se vê? Mostre a página com a `/ver` e escreva o antes e o depois.
- Termine dizendo onde a mudança está: só nesta pasta, guardada no GitHub ou no ar.
- Os programas explicam em português o que aconteceu e o que fazer. Leia a mensagem até o fim, siga o que ela pede e conte a ele em uma frase.
- Trechos destes guias que falam com a pessoa são modelo: diga com as suas palavras.

## Onde fica cada coisa

Abra a habilidade da linha antes de procurar ou mudar.

| Para mudar | O arquivo é | A habilidade é |
|---|---|---|
| Frase, título ou botão de uma página | `paginas/` (`inicial.html`, `como-funciona.html`, `obra.html`, `trabalhe-conosco.html`) | `/trocar-texto` |
| Frase da abertura, em cima do caminhão | `paginas/inicial.html`, em três pontos | `/trocar-texto` |
| Texto da política de privacidade | `paginas/politica-de-privacidade.html`; a parte dos cookies, em `moldes/partes/` | `/trocar-texto` |
| Menu e rodapé | `conteudo/menu.json` | `/trocar-texto` |
| Peças e frases do passeio A obra por dentro | `conteudo/obra.json` | `/trocar-texto` |
| Telefone, WhatsApp, endereço, unidade, rede social, e-mail | `conteudo/contatos.json` | `/contatos` |
| Número de caminhões e de pessoas, área de entrega, CNPJ | `conteudo/empresa.json` | `/contatos` |
| Produto, lista da inicial, perguntas dos produtos | `conteudo/produtos.json` | `/produto` |
| Vaga de emprego | `conteudo/vagas.json` | `/vaga` |
| Texto do blog | `conteudo/blog/`, um arquivo por texto; a lista e os destaques, em `conteudo/blog.json` | `/blog` |
| Página nova | copie `paginas/como-funciona.html` e mantenha, no alto, `corpo: prod-pag` e `css: padrao, produto`. Em `menu` vai o item que fica aceso no alto da página: `marca` (Corte e dobra), `tamanho` (A Udiaço), `produtos`, `historia` ou `blog`. Se ela não é de nenhum, como a de uma campanha, tire a linha | |
| Foto | `publico/img/`, sempre pelo `npm run preparar-foto` | `/trocar-foto` |
| Contagem de visitas e aviso de cookies | `conteudo/medicao.json` | `/medicao` |
| Para onde vai cada endereço do site antigo | `conteudo/enderecos-antigos.csv` | |
| Cor, letra, espaço, disposição | `publico/css/`, com as cores no alto de `padrao.css` | |
| Cor do botão | `--botao`, `--botao-por-cima` (com o mouse em cima) e `--botao-letra`, no alto de `padrao.css`. O da abertura (`.en-btn`, amarelo) e os de fundo escuro (`.escuro .btn`) são à parte: pergunte se mudam também | |

As notas de `_leia`, no alto de cada arquivo de `conteudo/`, explicam os campos. Leia antes de mudar. Um dado que aparece em vários lugares é
escrito uma vez só e entra nas páginas por uma marca, como `{{contatos.telefone}}`.

Página nova ou mudança de aparência: olhe você no computador e com 375 de largura antes de dizer que está pronta. As regras de `padrao.css` valem para o site inteiro.

Outras habilidades: `/comecar` (onde o projeto está e o que vem a seguir), `/pendencias` (o que ficou em aberto), `/acessos` (quem pode mexer), `/hospedagem` (pôr no ar).

## O caminho de toda mudança

No primeiro pedido de cada conversa, rode `git status --short`. Se há mudança que não é deste pedido, rode `npm run guardar` sem frase: ele não guarda nada e mostra a lista em
português. Conte por assunto, nunca por arquivo, e pergunte se guarda, desfaz ou continua. Se é para guardar, guarde antes de mexer no pedido novo: o guardar leva tudo junto, e depois
não dá para separar.

1. **Mude e mostre:** `/ver`. Só ele vê, neste computador.
2. **Confira:** `/conferir`. Erro impede de guardar e de publicar. Aviso não impede: conte a ele e diga se importa.
3. **Guarde:** `/guardar`. Vai para o rascunho, no GitHub. O site no ar não muda.
4. **Publique:** `/publicar`. Vai para o site de verdade, e só depois do sim dele.

Arrependeu-se antes de publicar: `/desfazer`. Depois de publicar: `/voltar-atras`.

Trabalhe sempre nesta pasta e no ramo `rascunho`. Não crie outro ramo, cópia de trabalho (worktree) nem pull request.

`npm run guardar`, `npm run publicar`, `npm run voltar` e `npm run criar-repositorio` esperam o GitHub responder. Dê a eles o limite de 10 minutos
(600000 milissegundos). Se a espera estourar, rode o mesmo comando de novo: ele continua de onde parou.

No PowerShell, a opção escrita depois de `--` às vezes se perde. O programa avisa e não faz nada. Rode sem o npm, como em
`node ferramentas/criar-repositorio.mjs --documentos "caminho"`.

## Regras que não se quebram

1. **Nada vai ao ar sem o sim do responsável.** `npm run publicar` e `npm run voltar` só mostram a lista do que muda. Rode sem cortar a
   saída (nada de `tail`, `head` nem `grep`), mostre a lista inteira, espere o sim a ela e só então use `--sim`. Um "sim" dado antes, ou a outra lista, não vale. Não publique por outro
   caminho.
2. **Senha, código e chave não passam pela conversa.** Quem digita é ele, na tela do serviço. Se ele colar uma senha aqui, não use: peça para trocá-la.
3. **Não edite `pronto/` nem `.previa/`.** Os programas apagam e refazem essas pastas.
4. **Não mexa no DNS,** a lista que diz à internet onde estão o site e o e-mail da empresa. Um registro errado derruba o e-mail de todos. Só a
   `/hospedagem` trata disso, com a TI.
5. **O que está em `guias/internos/` não sai do repositório fechado.** Não vai para o site, nem em página escondida, nem para mensagem a gente de fora. Só duas folhas foram feitas
   para encaminhar: a PARA-A-TI, só para a TI da empresa, e a PERGUNTAS-AO-PROVEDOR, para quem hospeda o site atual. A agência e fornecedor, mande o endereço de prova. O repositório
   continua fechado.
6. **Nada se perde.** "Volta como estava", mesmo de uma frase só: abra a `/desfazer` antes de mexer, porque editar de volta à mão não deixa cópia. Não use `git reset --hard`, `git restore .` nem envio forçado.
7. **Dado de pessoa não entra aqui:** currículo, documento, telefone de cliente, placa, crachá.

## A marca e o jeito de escrever

**Cores.** Verde `#003F12`, verde-escuro `#0B2614`, amarelo `#FFEC00`, preto `#121412`, cinza-claro `#F2F2EF`. O botão é verde com letra branca; em
fundo escuro, branco com letra verde-escura. O amarelo é da etiqueta das peças e de detalhes em fundo escuro. Nunca é cor de letra em fundo claro.

**Letras.** Archivo nos títulos, Barlow no texto.

**Tom.** Quem lê está com uma obra para tocar. Frase curta, palavra de obra, uma ideia por vez, ponto final até no título. Exemplos do site:

- "Chega pronto. Com nome."
- "O aço chega quando a obra precisa, com frota própria."
- "Você não recebe um monte de ferro. Recebe a viga 12 do térreo."

Fale com a pessoa por "você" e "a sua obra". A empresa é "a Udiaço" ou "a gente". O botão principal diz "Mandar o projeto".

**O que não se usa.** "Líder", "a maior", "a melhor": troque por um fato, como o número de caminhões. Também ficam de fora "soluções", "excelência",
"inovação" e elogio à própria empresa.

**Promessa só com fonte.** Prazo, economia, norma, certificado, número e "o primeiro" entram quando o responsável confirma e a empresa consegue
provar. Na dúvida, pergunte. Não invente dado, preço, cliente, obra nem depoimento, nem para preencher espaço.

## Mudar estas regras

O responsável manda no projeto e pode mudar qualquer regra daqui, da marca ao jeito de conversar. Basta pedir. Leia para ele a regra como está, diga
em uma frase o que se perde, mude este arquivo ou o `SKILL.md` da habilidade, em `.claude/skills/`, e guarde.

**Pediu para publicar sem a lista ou sem a janela de confirmação?** São elas que impedem uma publicação por engano. Nesta mensagem, não mude nada: diga o que se perde, ofereça tirar só
a lista e manter a janela, que está em `.claude/settings.json`, e espere a resposta. No turno em que mudar a regra, não publique.
