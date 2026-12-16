---
name: contatos
description: Muda telefone, WhatsApp, e-mail, endereço, horário, unidades, redes sociais e os números da empresa (caminhões, pessoas, área de entrega). Use quando a pessoa disser mudou o telefone, o WhatsApp é outro, mudamos de endereço, abrimos ou fechamos uma unidade, o e-mail do RH mudou, agora são tantos caminhões.
---

# Contatos e dados da empresa

Tudo está em dois arquivos: `conteudo/contatos.json` e `conteudo/empresa.json`. Mudou ali, muda no rodapé, nos botões, nas listas e nas páginas.

1. Ache o campo. Telefone de unidade: `unidades`, pelo `nome`, campo `telefone`.
2. Escreva para a pessoa o dado de hoje e o novo, um embaixo do outro, e peça para ela confirmar. Com um dígito errado, o cliente não chega.
3. Escreva no mesmo formato: `(13) 3344-3333`. Valem também `0800 123 4567` e `4003-1234`.
4. Veja se algo muda junto, na tabela abaixo.
5. Mostre o rodapé com a `/ver`. Telefone e WhatsApp: peça para ela clicar e ver se chama o número certo.
6. Ofereça a `/guardar`.

## O que muda junto

| Mudou | Veja também |
|---|---|
| Telefone da matriz | `telefone`, no alto de `conteudo/contatos.json`: é o número geral, o dos botões de ligar |
| Endereço da matriz | `enderecoLegal` e `cep`, em `conteudo/empresa.json` |
| WhatsApp | `whatsapp`, um número só para o site inteiro. Pergunte quem vai atender e se o aparelho já está ligado |
| E-mail do RH | `curriculo`, campo `email`. Se `envio` estiver preenchido, o formulário manda o currículo por e-mail, e o endereço novo precisa ser liberado antes na hospedagem (`/hospedagem`) |
| Texto que já vem escrito no WhatsApp | `mensagensDoWhatsapp`. `{nome}` vira o nome do produto |

**Abriu ou fechou uma unidade.** Acrescente ou apague o bloco dela em `unidades`; a primeira da lista é a matriz. Depois acerte à mão:

- `areaDeEntrega`, em `conteudo/empresa.json`;
- a resposta de `para-onde-entregam`, em `conteudo/produtos.json`;
- a `descricao` no alto de `paginas/inicial.html`, que diz "Quatro unidades em SP e RJ";
- as vagas daquela unidade, em `conteudo/vagas.json`.

**Números da empresa** (`desde`, `pessoas`, `caminhoes`): confirme de onde vem o número novo antes de trocar.

## Lembre a pessoa

O site é um lugar só. O mesmo dado costuma estar na ficha do Google de cada unidade, nas redes sociais e na assinatura dos e-mails. O
`guias/internos/GOOGLE-E-BUSCA.md` traz as fichas do Google.

Se o conferir avisar que um texto do blog tem um número escrito, veja se é o antigo. No blog, prefira a marca `{{contatos.telefone}}`, que muda sozinha.
