---
name: blog
description: Escreve, corrige, publica ou tira um texto do blog da Udiaço, do assunto à publicação, com foto e sem WordPress. Use quando alguém do Marketing disser quero publicar um texto, escreva um post, tenho uma pauta, corrija esse artigo, tire esse texto do blog, traga o que saiu no WordPress, ou quiser trocar os textos que aparecem na inicial.
---

# Um texto do blog, do começo ao fim

Cada texto é um arquivo em `conteudo/blog/`. O nome do arquivo é o endereço: `estribo-na-obra.md` abre em `udiaco.com.br/estribo-na-obra/`.

**Antes de tudo,** veja o campo `site.trocadoEm` do `package.json`. Se estiver vazio, o site novo ainda não está no endereço oficial, e o que se publica
aqui só aparece no endereço provisório. Conte isso à pessoa.

## 1. O texto

- **Já escrito** (colado, Word ou PDF): use o dela. Corrija português e diga o que corrigiu. Não mude o sentido.
- **Só a ideia:** pergunte para quem é (engenheiro, mestre de obras, quem está construindo), o que a pessoa deve saber no fim e de onde vêm os dados.
  Escreva no tom do `CLAUDE.md` e mostre antes de seguir.

Número, norma e dado de mercado levam a fonte no próprio texto, com link. Conselho técnico sobre aço passa pela engenharia antes de ir ao ar: pergunte
quem confere. Não copie texto de outro site.

## 2. O arquivo

Escolha um nome curto, com as palavras que a pessoa digitaria no Google, em minúsculas, sem acento, com hífen. Veja se já não existe um igual. Comece assim:

```
---
titulo: Como guardar o aço na obra
data: 2026-12-16
resumo: Uma ou duas frases, até 160 letras. Aparecem na lista do blog e no Google.
categoria: obra
capa: blog/aco-na-obra
capa-alt: O que a foto mostra, em uma frase
pronto: não
---

O primeiro parágrafo já diz a que veio.

## Um título a cada três ou quatro parágrafos

Texto, com **negrito** e [link para um produto](/produtos/vergalhoes/).
```

- `data` é a de hoje. `categoria` é uma de: `aco`, `obra`, `seguranca`, `mercado`, `udiaco`.
- `pronto: não` segura o texto fora do site até ficar bom.
- Vale a pena usar também: `titulo-google`, quando o título é longo; `capa-legenda`; `autor`, que em branco fica "Udiaço"; `leia-tambem`, com nomes de
  outros textos separados por vírgula; `pecas`, com o `id` dos produtos de que o texto fala.

## 3. A foto

Siga a `/trocar-foto`, com `blog/` na frente do nome: `npm run preparar-foto -- "caminho da foto" blog/aco-na-obra`. Sem foto nova, escolha uma de
`publico/img/` que combine e mostre à pessoa: a capa não precisa ser exclusiva. No meio do texto, a foto é uma linha sozinha:

```
![O que a foto mostra](blog/pilha-de-vergalhoes "Legenda, se quiser")
```

## 4. Ver e publicar

1. Mostre o texto com a `/ver`, no endereço dele, e depois em `/blog/`. Os rascunhos aparecem neste computador, se tiverem tudo o que é obrigatório: título, data,
   resumo, categoria e capa.
2. Leia com a pessoa: o título promete o que o texto entrega? Os números têm fonte?
3. Com o sim dela ao texto, troque para `pronto: sim`, com a data do dia. Se ela não é a responsável pelo site, pergunte se quem responde por ele já aprovou.
4. Use a `/guardar` e a `/publicar`. Só então o endereço existe para os outros: antes disso, não mande o link a ninguém.

Para divulgar com contagem, dê a ela o link marcado: o endereço do texto mais `?utm_source=instagram&utm_medium=social&utm_campaign=` e um nome curto.

## Os três textos da inicial

Não mudam sozinhos. Estão em `naInicial`, no arquivo `conteudo/blog.json`: troque o `texto` pelo nome do arquivo, sem o `.md`, e confira `titulo`, `rotulo` e `foto`,
que valem só ali. Depois de publicar um texto novo, pergunte se ele entra, e no lugar de qual.

## Corrigir ou tirar

- **Corrigir:** mude o arquivo. Se mudou informação, e não só uma vírgula, ponha `alterado` com a data de hoje no cabeçalho. Não mude o nome do arquivo
  de um texto publicado: os links antigos param de funcionar.
- **Tirar:** troque para `pronto: não`. Assim ele sai do site e fica guardado. O conferir diz onde ele ainda é citado. Leve quem tiver o link antigo a
  um texto parecido, com uma linha em `conteudo/enderecos-antigos.csv` (endereço que saiu, endereço novo e motivo, separados por ponto e vírgula).

## Enquanto o site antigo estiver no ar

Texto publicado lá não vem sozinho. `npm run trazer-do-wordpress` traz os novos como rascunho e mostra os que mudaram. Mostre cada um, troque para
`pronto: sim` os que ela aprovar e guarde. Depois da troca dos sites, esse comando não serve mais.
