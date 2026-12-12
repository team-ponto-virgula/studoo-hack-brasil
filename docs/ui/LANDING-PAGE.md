# Landing page do Studoo

## Roteiro para a banca

Em [**/conheca**](../../src/app/conheca/pagina.tsx), convide uma pessoa a errar de propósito. O melhor momento para mostrar o Studoo é a segunda tentativa.

1. Abra **Lição interativa**. Pergunte “Por que alguém responderia 3/5?” Há três partes pintadas e cinco em branco.
2. Escolha **3/5**. Leia a pista sobre o total de partes. O Stu usa uma barra de chocolate para explicar o denominador.
3. Marque **3/8** e acompanhe a travessia do Stu. Siga para **Ensinar ao Stu** e compare **Bem curta** com **Com exemplo**.
4. Para mostrar de onde saiu a lição, abra **Como funciona** e toque em **[1]**. A frase do caderno ganha destaque. A captura ao lado e o PDF mostram um caso do aplicativo.
5. Termine em **Assuntos**. Digite um objetivo sugerido pela banca e use **Continuar** para levá-lo ao app.

A lição de frações usa exemplos preparados. A banca pode repeti-la sem enviar dados à IA ou abrir uma conta. O app recebe o assunto próprio e permite iniciar a geração. O [vídeo do projeto](https://youtu.be/lGHuugtIjQU) abre em uma nova aba.

## Referências e decisões de UI e UX

| Referência consultada | O que observar | Decisão no Studoo |
| --- | --- | --- |
| [Brilliant](https://brilliant.org/) | A prática visual e a orientação durante o exercício dão uma amostra da experiência de aprender. | O estudante escolhe a fração que representa a área pintada de um retângulo. Cada erro recebe uma pista própria e o estudante pode tentar de novo. |
| [StudyFetch](https://www.studyfetch.com/) | A apresentação liga o material do estudante às ferramentas de estudo e dá acesso à demonstração em vídeo. | A abertura apresenta a foto, o PDF e o assunto em duas frases. O vídeo fica ao lado da ação principal. Três atalhos dão acesso direto à lição, à prática e à revisão. |
| [Knowt](https://knowt.com/) | Os tipos de material e as opções de estudo são reconhecíveis antes de começar. | O exemplo começa com uma anotação do caderno. A pessoa pode conferir a fonte e depois escolher um assunto ou escrever o próprio objetivo. |

O título mantém a promessa do produto. O caderno, o marcador amarelo e o Stu saindo das páginas ilustram essa transformação. A mesma composição acompanha o link na [imagem de compartilhamento](../../src/app/conheca/opengraph-image.tsx).

## Como a página se adapta

- O endereço `/conheca` exibe a apresentação. A raiz do domínio público usa a mesma página. Em ambiente local, `STUDOO_ENTRADA_APRESENTACAO=1` habilita a apresentação na raiz para visitantes sem sessão.
- Com `STUDOO_VISITANTE=1`, **Experimentar sem conta** abre uma sessão de visitante. Com o modo desligado, **Testar uma lição** leva ao exercício da própria página. Quem já tem sessão no app pode voltar a ela.
- No celular, o menu abre as mesmas cinco seções do computador. O convite de instalação segue o aparelho. Os atalhos também funcionam como links diretos com `#material`, `#ponte` e `#ensinar`.
- A rolagem revela as pistas depois de uma escolha e mantém as opções acessíveis. A preferência por movimento reduzido desativa as animações e a espera do Stu. A página só busca as capturas de tela quando elas se aproximam da área visível.

## Ilustrações e tipografia

As duas gerações usaram o **ImageGen integrado** com fundo transparente. A primeira usou o [Stu oficial](../../public/marca/stu/stu-acolhida-480.png) como referência. As exportações em WebP foram preparadas com Sharp.

| Arte | Arquivos finais |
| --- | --- |
| Stu no caderno | [480 px](../../public/landing/stu-caderno-480.webp) · [780 px](../../public/landing/stu-caderno-780.webp) · [1.200 px](../../public/landing/stu-caderno-1200.webp) |
| Atalhos | [Câmera](../../public/landing/camera.webp) · [Lição](../../public/landing/licao.webp) · [Conversa](../../public/landing/conversa.webp) |
| Traço vetorial do título | [Sublinhado](../../public/landing/sublinhado.svg) |
| Anotações manuscritas | [Caveat 700](../../public/marca/caveat-latim.woff2) via [Fontsource](https://fontsource.org/fonts/caveat) · [Licença SIL OFL](../../public/marca/OFL-Caveat.txt) |

<details>
<summary>Prompt final da ilustração principal</summary>

```text
Use case: identity-preserve. Asset type: transparent 3D hero illustration for Studoo, a Brazilian study app. Image 1 is the official Stu mascot, the edit target. Create an exciting premium hero composition with THIS exact character. Preserve his distinctive smooth cobalt blue bean shape, tiny curl of blue hair, very big white eyes with sparkling deep navy pupils, thick round navy glasses with bridge, blue body, purple cheeks, little open smiling mouth with pink tongue, stubby mitten-like arms and feet, small backpack, joyful expression, and his exact design and short chubby proportions.
Stu is joyfully leaping up and slightly toward us from the center of an oversized open spiral school notebook, one arm raised in a wave, clutching his small purple book with golden-yellow bookmark in the other just like the reference. He fills most of the picture. The notebook is a beautiful broad foreshortened three-quarter view floating below his feet, tilted up toward the viewer, with clean white lined pages curled up a little, dark periwinkle wire binding along the center fold, bright blue hardcover, and two small golden yellow index tabs. On the pages include only a few pale blue pen hand-drawn geometric doodles, a triangle and a simple divided circle and yellow marker strokes. A little surrounding movement: to his left a single floating chunky sunshine yellow wooden pencil with pink eraser at an angle, and to his right an airy folded light sky-blue paper airplane sailing up to the right. Add 2 or 3 small, plump golden yellow four-pointed sparkles around him. This is a single balanced, dynamic die-cut composition, wide compact silhouette suitable for a 1.18:1 space.
Stylized designer 3D toy illustration matching image 1, premium smooth subtly tactile matte surfaces and studio lighting from top left, gentle highlights, subtle contact shadows onto the notebook. Rich, vivid ultramarine. Luminous clean white paper. Simple clear playful shapes and exquisite polished details. Leave breathing space between the floating props. Keep the composition bold and legible even when small. A truly transparent background, no backdrop or ground, no big glow, no sticker border, no words, no letters, no numbers, no watermark, no other objects. Show the complete notebook, character and all floating props, no cropping, tiny clear margin on all four edges. This is only the illustration; no website UI.
```

</details>

<details>
<summary>Prompt final dos três atalhos</summary>

```text
Use case: stylized-concept. Asset type: a transparent sprite sheet of exactly three separate premium illustrated 3D objects to use as spot illustrations for the three steps of Studoo, a friendly education product. Wide landscape 3:1 banner canvas, TRANSPARENT BACKGROUND with three independent icons at exactly 1/6, 3/6 and 5/6 of the width, on one row vertically centered, equal-sized, generous clear space between. Avoid all overlaps between the three objects. Each object and its accessories fit completely within its own third of the canvas. No edge clipping.
Left third: a cheerful, slightly tilted cute instant camera with a soft periwinkle and cobalt blue body, large raised dark blue glass lens with a white highlight and lavender rim, golden yellow shutter button, and one small white flash.
Middle third: a slightly tilted open little golden yellow spiral-bound notepad with white top sheet, three dark metal loops, a couple bold blue checkmarks and short pale blue horizontal lines; a small matching yellow four-point spark floating by the top right.
Right third: two overlapping puffy chat bubbles, larger lavender purple bubble in front with three big white dots, and a smaller vibrant blue speech bubble behind peeking out above to the right.
Professional playful render, rounded dimensional soft matte vinyl toys with delicate glossy edges and touchable materials, soft studio light from top left, deep and saturated colors and subtle contact shadows. Clean, minimal, chunky shapes legible even at 72px. Consistent perspective across this set. Float in isolation on a genuinely transparent backdrop. Absolutely no other elements, no ground, no background shapes, no letters or text, no UI or mockup, no tiles, no border, no dividers.
```

</details>
