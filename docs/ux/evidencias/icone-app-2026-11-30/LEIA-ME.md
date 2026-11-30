# Ícone do app e do site: o rosto do Stu (30/11/2026)

O dono mandou a arte do rosto do Stu (`assets/marca/icone/`) e decidiu: é o ícone do app e o favicon da web. O lado do site
entrou em `7a9f67ba`. Este registro é do lado do app, e da conferência de como cada sistema mostra a arte.

Faz o papel do corpo do PR: o acesso do OpenBot ao GitHub não permite abrir pull requests neste repositório.

![Como o iPhone, o Android e a aba do navegador mostram o ícone](icone-nos-sistemas.jpg)

**O que muda no app**

- `app.json` passa a usar `apps/mobile/assets/marca/icone-app-1024.png`: a arte do dono, com os mesmos pixels e sem canal
  alfa. O iPhone deixa de ter ícone à parte, porque o iOS arredonda sozinho. Preparado pelo Mobile & QA.
- O Android ganha o ícone de camadas (`android.adaptiveIcon`), que o app não tinha:
  - a frente é `icone-app-android-frente-1024.png`, gerada por `scripts/gerar-icone-android.mjs`: a mesma arte, sem
    redesenho, reduzida a 68 dp e centrada pelas feições, com a beirada repetida até encher os 108 dp da camada;
  - o fundo é o lilás da arte, `#E9E7FF`.

**Por que o Android precisa de um arquivo só dele**

A arte é um quadrado cheio. No Android 8 ou mais novo, cada launcher recorta a sua forma nos 72 dp do meio de uma camada de
108 dp, e só o círculo de 66 dp do centro nunca é cortado. Sem `android.adaptiveIcon`, o Expo 58 gera só o ícone antigo
(conferido com o `setIconAsync` do `@expo/prebuild-config`: não sai o `mipmap-anydpi-v26/ic_launcher.xml`). O launcher
padrão do Android embrulha esse ícone num fundo branco e o reduz a 0,7 × 0,807 do tamanho, uns 56%
(`iconloaderlib`: `BaseIconFactory` e `IconNormalizer`). É a segunda linha da imagem.

**Como a imagem foi feita**

- iPhone: a arte quadrada com a forma da versão recortada que o dono mandou.
- Android: os arquivos são os que o `setIconAsync` do Expo gera para este `app.json` (`mipmap-xxxhdpi`). As formas e o
  embrulho branco são desenhados por cima, pela regra acima. É uma simulação, não uma captura de aparelho.
- Navegador: o `public/favicon.ico` e o `favicon-32.png` da `main`, no tamanho real e ampliados.

**Conferido**

- `tests/icone-do-app.test.mjs` (novo, na suíte de interface): o ícone do app tem os pixels da arte e não tem alfa; o
  `app.json` declara o ícone de camadas; fora do círculo de 66 dp não há pixel de olho, aro, boca, bochecha nem antena; a
  camada é opaca, em cores verdadeiras, e igual ao que o script gera. O teste falha se a arte crescer para 72 dp, se o
  `adaptiveIcon` sair do `app.json` ou se a camada for trocada pela arte quadrada.

**Não conferido**

- Aparelho ou emulador: o ícone novo só aparece com um APK e um TestFlight novos.
- O ícone temático do Android 13 ou mais novo (uma cor só): o app não manda essa versão, e o sistema usa o ícone normal.
