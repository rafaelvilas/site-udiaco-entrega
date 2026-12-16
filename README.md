# Site da Udiaço

Este é o projeto do site da Udiaço, ferro e aço para construção. Estão aqui os textos, as fotos, as páginas e os programas que montam e publicam o site.

Para cuidar dele não é preciso programar. Você pede a mudança ao Claude com as suas palavras, vê como ficou no seu computador e diz quando pode ir ao ar.

## Por onde começar

Abra a pasta do projeto no aplicativo do Claude, na aba **Code**, e escreva:

| Situação | Escreva |
|---|---|
| Acabei de receber o projeto | Leia o COMECE-AQUI.md e me conduza. |
| Quero ver o site e o que vem a seguir | `/comecar` |
| Já sei usar | O que você quer mudar. Exemplo: "Troque o telefone do Guarujá." |

Para ler sem o Claude, uma receita por assunto: [guias/MANUAL.md](guias/MANUAL.md).

## O que há em cada pasta

| Pasta | O que tem |
|---|---|
| `conteudo/` | Contatos, produtos, vagas, menu e os textos do blog |
| `paginas/` | As páginas, com os textos delas |
| `publico/` | Fotos, vídeos, letras e cores |
| `guias/` | O manual e o passo a passo para pôr o site no ar |
| `moldes/`, `ferramentas/`, `hospedagem/` | A parte técnica: o que monta, confere e publica |

## Para a TI

O site é estático: páginas prontas, sem banco de dados nem painel de administração. Precisa do Node 20 ou mais novo. `npm run ver` mostra o site neste computador, e
`npm run conferir` procura erros. O trabalho fica no ramo `rascunho`. O ramo `main` é o que foi publicado, e só o `npm run publicar` e o `npm run voltar` mexem nele.

O site sai pronto para a Cloudflare, para a Vercel ou para um servidor comum com Apache. O que cada opção pede, na ordem, está em [guias/COLOCAR-NO-AR.md](guias/COLOCAR-NO-AR.md).

## Direitos

Textos, fotos, vídeos e marca: Udiaço, todos os direitos reservados. As partes de terceiros seguem as licenças que as acompanham.
