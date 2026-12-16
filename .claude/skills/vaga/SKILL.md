---
name: vaga
description: Abre, muda, fecha ou reabre uma vaga de emprego na página Trabalhe conosco. Use quando a pessoa disser abriu uma vaga, estamos contratando, feche a vaga, a vaga foi preenchida, mude o salário ou o horário da vaga, não há mais vagas, ou perguntar para onde vão os currículos.
---

# Vagas

As vagas estão em `vagas`, no arquivo `conteudo/vagas.json`. A página é `/trabalhe-conosco/`.

## Abrir

1. Pergunte, de uma vez: cargo, unidade, setor, horário, tipo de contrato, o que a pessoa faz, o que precisa ter e os benefícios. Se o RH mandou um texto
   pronto, tire dele e pergunte só o que faltar. Cargo, unidade e setor são obrigatórios: pergunte, não deduza. O resto que ninguém informou fica de fora.
2. Copie o bloco de uma vaga que existe e troque tudo:
   - `id`: um nome novo, em minúsculas, sem acento, com hífen, como `soldador`;
   - `titulo`, `setor` e `chamada`, a frase de abertura;
   - `unidade`: o nome exato que está em `conteudo/contatos.json`;
   - `linhas`: local, horário e contrato, uma frase cada;
   - `blocos`: cada um com `titulo` e `itens`, ou `texto`;
   - `fecho`: a frase final, ou `""`.
3. Anúncio de vaga não pode pedir idade, sexo, cor nem situação familiar (CLT, artigo 373-A), nem exigir que a pessoa comprove mais de 6 meses de experiência (CLT, artigo
   442-A). Se vier no texto do RH, avise e tire.
4. Mostre com a `/ver` e clique em "Ver a vaga completa".
5. Ofereça a `/guardar`. A vaga só aparece para os candidatos depois da `/publicar`.

## Fechar

Apague o bloco da vaga, do `{` ao `}`. Se era a última, a lista fica `"vagas": []`, e a página passa sozinha a falar só do banco de talentos. Enquanto não
publicar, a vaga continua no ar: ofereça publicar já. Antes da ida ao ar, a mudança só aparece no endereço provisório.

## Reabrir

O texto antigo está na história do projeto. Ache com `git log -p -- conteudo/vagas.json`, traga o bloco de volta e confirme com a pessoa horário e
benefícios, que podem ter mudado.

## Para onde vão os currículos

Depende de `curriculo`, em `conteudo/contatos.json`. Com `envio` vazio, a página convida a mandar o currículo para o `email` do RH. Com `envio` preenchido,
ela mostra o formulário, que só se liga depois de preparar a hospedagem (`/hospedagem`). Para trocar o e-mail, use a `/contatos`. Currículo nunca entra
neste projeto.
