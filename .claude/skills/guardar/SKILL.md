---
name: guardar
description: Salva as mudanças no GitHub da empresa, no rascunho, sem mexer no site que está no ar, e traz o que foi guardado em outro computador. Use quando a pessoa disser guarde, salve, ficou bom, pode deixar assim, por hoje é só, quero continuar em outro computador, ou pedir o endereço de prova para ver no celular.
---

# Guardar

1. Escreva em uma frase o que mudou, como ela diria. É por essa frase que ela reconhece a versão depois. Guardar não publica:
   "Escrevi o texto tal", e não "Publiquei o texto tal".
2. Rode, com limite de 10 minutos:

   ```
   npm run guardar -- "Troquei o telefone do Guarujá"
   ```

   O programa confere o site antes. Com erro, nada é guardado: corrija e rode de novo.
3. Conte o que foi guardado e que o site no ar não mudou.
4. Se ele devolver um endereço de prova, passe à pessoa: abre no celular, e serve para mostrar a alguém da empresa antes de publicar. Quem tiver o link
   consegue abrir.
5. Pergunte se quer publicar agora (`/publicar`) ou depois. Se o programa disser que o site novo ainda não entrou no ar, não ofereça: diga que o cliente continua vendo o antigo.

Um assunto por vez: guardar o telefone e a vaga separados permite desfazer um sem o outro.

Ao começar o dia em outro computador, rode `npm run guardar` sem frase e sem nada mudado: ele traz o que foi guardado no outro.

## O que pode dar errado

- **Duas pessoas mudaram a mesma coisa.** O programa para e mostra as duas versões. Leia as duas para ela, pergunte qual fica, deixe nos arquivos só a
  escolhida, sem as linhas `<<<<<<<`, `=======` e `>>>>>>>`, e rode `npm run guardar`. Nada se perdeu.
- **Sem internet.** Ficou guardado neste computador. Quando ela voltar, rode de novo.
- **Falta entrar no GitHub.** Siga "Entrar no GitHub", no `COMECE-AQUI.md`, e repita o comando.
- **O projeto ainda não tem repositório.** Siga "Criar o meu repositório", no `COMECE-AQUI.md`.
- **O repositório está aberto ao público.** O programa para, porque há documento interno. Só a pessoa pode fechar, e a mensagem diz onde.
- **Arquivo grande demais.** Original de foto ou vídeo não entra no projeto: mova para uma pasta da empresa.
