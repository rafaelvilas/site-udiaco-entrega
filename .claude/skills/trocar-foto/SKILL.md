---
name: trocar-foto
description: Troca ou acrescenta uma foto do site, prepara no tamanho certo e mostra como ficou. Use quando a pessoa disser troque essa foto, use esta imagem, a foto está velha, ruim ou cortada, ou quando mandar uma foto para pôr num produto, numa página ou num texto do blog.
---

# Trocar uma foto

1. **Ache o arquivo.** Se ela disse que está em Downloads, liste a pasta e ache você, pela data e pelo nome. Se não achar, peça: "Deixe a foto na pasta Downloads e me diga o
   nome." A foto colada na conversa serve para você olhar, mas o arquivo pode não
   chegar ao computador. Peça o original, com 1600 pontos de largura ou mais: a que passou pelo WhatsApp chega pequena.
2. **Olhe a foto** antes de usar. Placa de caminhão, crachá, tela e papel com nome não podem estar legíveis. Pergunte se a foto é da Udiaço e se
   quem aparece autorizou. Com menor de idade, só com autorização dos pais. Foto achada na internet não entra.
3. **Ache a foto de hoje** e o nome dela:
   - produto: `foto` e `galeria`, em `conteudo/produtos.json`. Na lista da inicial pode haver outra, em `naInicial`;
   - página: procure `/img/` no arquivo de `paginas/`;
   - blog: `capa`, no alto do texto, ou a linha `![...](...)` no meio dele.
4. **Procure onde mais ela aparece,** pelo nome, em `conteudo/` e `paginas/`. Se for só num lugar, prepare a nova com o mesmo nome. Se for em vários,
   diga quais e pergunte: troca em todos (mesmo nome) ou só ali (nome novo).
5. **Prepare:**

   ```
   npm run preparar-foto -- "<pasta Downloads>/pregos novos.jpg" prod-pregos
   ```

   Quase todas as fotos de produto são em preto e branco. Antes de preparar, veja como está a que vai sair. É em preto e branco, ou o produto é novo? Use
   `--preto-e-branco` no fim do comando. É em cores, como a dos pregos ou a da viga? Pergunte à pessoa como ela quer a nova.

   O caminho vai entre aspas. O nome é curto, sem acento e sem espaço: `prod-` para produto, `blog/` na frente para foto de texto do blog. O programa
   faz os tamanhos do site e tira da foto os dados escondidos. O original fica onde estava.
6. **Com nome novo, ponha-o no lugar:** no campo `foto`, em `capa` ou, em `paginas/`, nos endereços de `src` e de `srcset`.
7. **Acerte a descrição:** `fotoAlt` no produto, `alt` na página, `capa-alt` no blog. Ela diz o que a foto mostra, em uma frase, para quem não enxerga e
   para o Google. Se a foto antiga tinha um recorte próprio (`fotoRecorte` ou `capa-recorte`), tire-o e veja como fica.
8. **Mostre** com a `/ver`, no computador e no celular, em cada página em que ela aparece. Ficou boa? Ofereça a `/guardar`.

## O que pode dar errado

- **"Falta o programa que converte fotos".** Rode `npm install` e repita. É uma vez só, e os avisos sobre
  `install-scripts` não atrapalham.
- **A foto em pé corta mal no alto da página.** No produto, use `fotoRecorte`; no blog, `capa-recorte`. `"50% 90%"` mostra o pé da foto; `"50% 10%"`, o alto.
- **Foto HEIC, do iPhone.** O programa não abre. Peça para exportar como JPG.
- **Foto da obra por dentro** (`publico/img/obra/`) **ou a animação do caminhão** (`publico/entrada/`). Elas existem em muitos tamanhos e quadros, e o
  programa não as prepara. Explique que trocar essas pede um trabalho de produção à parte.
- **Publicou e a foto antiga continua.** Espere um minuto e recarregue com Ctrl+F5 (no Mac, Cmd+Shift+R).

Os originais não entram em `publico/` nem no projeto. Eles ficam numa pasta da empresa.
