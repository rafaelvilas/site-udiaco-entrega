---
name: conferir
description: Procura erro no site antes de guardar ou publicar, como link que não abre, foto que falta, página sem título e telefone escrito à mão. Use quando a pessoa perguntar se está tudo certo, se tem algum erro, se pode publicar, ou pedir para revisar o site, e depois de qualquer mudança maior.
---

# Conferir o site

1. Rode `npm run conferir`. Leva menos de um minuto e não muda nada.
2. **Erro** impede de guardar e de publicar. A mensagem diz o arquivo e o que fazer: corrija e rode de novo, até não sobrar nenhum.
3. **Aviso** não impede. Explique cada um em uma frase e diga se vale resolver agora. Não esconda aviso.
4. Conte o resultado em uma linha, como "Nenhum erro. Um aviso: a foto da capa é pequena e pode ficar embaçada."

## O que ele não vê

O programa não sabe se o preço está certo, se a frase ficou boa ou se a foto é a do produto. Para isso, mostre as páginas mudadas com a `/ver` e leia com a
pessoa.

## Outras conferências

- **O que está no ar:** `npm run conferir-no-ar` olha o site publicado. Cada publicação já faz isso sozinha.
- **Erro nos guias ou nas habilidades:** o conferir também barra comando, arquivo ou habilidade citado neles que não existe, e `SKILL.md` com o cabeçalho
  quebrado. Acerte o texto do guia. Se o nome citado vai existir só depois, escreva-o sem o caminho até lá.
