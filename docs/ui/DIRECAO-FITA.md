# Direção Fita (B), contrato de UI e movimento

**A direção do Studoo a partir de 28/11/2026, na web e no app ao mesmo tempo.** O Miguel escolheu a B da rodada fora da
casinha (`docs/ux/rodada-fora-da-casinha-2026-11-28`, branch `design/rodada-fora-da-casinha`). A ideia central é
**revista e papelaria**: fundo de papel, tinta marinho em contornos e relevos, título gigante, marca-texto, bilhete
picotado, fita impressa e carimbo. Esta direção substitui a Clareza (`clareza.css`, prop `plano` do `Botao`) como
direção visual. A Clareza continua valendo só onde arruma o layout.

As regras de sempre continuam:
- um Stu por tela, nunca sobre o azul de ação (spec 13);
- nada de XP, sequência, moeda, medalha ou ranking (D16);
- nada que lembre o Duolingo (spec 04);
- azul cheio só na ação principal;
- AA de contraste, alvos de 44 px (48 nas ações principais), 360 px sem rolagem lateral;
- paridade web/app (`docs/REGRAS-DO-PROJETO.md`);
- sem dependências novas.

## 1. Tokens

| Papel | Web (`globals.css :root`) | App (`apps/mobile/src/tema.ts`) | Uso |
|---|---|---|---|
| Papel | `--papel: #f6f4ff` | `cores.papel` | Fundo das telas. Cartões continuam brancos (`--fundo` / `cores.fundo`) |
| Tinta | `--tinta: #0b1b5c` | `cores.tinta` | Contorno de 2 px e relevo de 4 px dos botões, cartões-bilhete, campos, abas |
| Tinta suave | `--tinta2: #3a4472` | `cores.tintaSuave` | O olho mono (rótulos curtos) |
| Marca-texto | `--marca: var(--ouro)` (#fbbf24) | `cores.ouro` | Atrás de uma palavra do título; aba ativa. **Nunca `#ffd166`**: os testes de paleta proíbem |
| Mono | `--mono` (ui-monospace, Menlo…) | `fontes.mono` (Menlo no iOS, monospace no Android) | O olho: 11–12 px, 700, caixa alta, `letter-spacing` 0,14em (≈1,6 px) |
| Ação, lavanda, sucesso, alerta, erro | sem mudança | sem mudança | |

## 2. Componentes-base (dono: Claude Code, o maestro)

- **Botão retrô:** face com contorno de 2 px na tinta e degrau de 4 px na tinta (`box-shadow: 0 4px 0 var(--tinta)` /
  `degrauFora(4, 16, cores.tinta)`). O primário é azul com texto branco; o secundário é branco com texto na tinta. O toque
  afunda a face, como hoje. O desativado continua névoa com borda gelo. O `plano` (Clareza) passa a ter o mesmo relevo
  e mantém os tamanhos 52/44.
- **Campo:** contorno de 2 px na tinta. O foco segue azul.
- **Cartão-bilhete:** branco, contorno de 2 px na tinta, raio 20–22 e degrau de 4–6 px na tinta. **Furos** opcionais (meias-luas
  na cor do papel nas laterais) e **picote** (linha tracejada de 2 px) para separar partes do mesmo bilhete.
- **Olho:** rótulo mono em caixa alta na tinta suave (ex.: `N.º 04 · NOVA TRILHA`, `LIÇÃO 02`, `ETAPA 3 DE 5`).
- **Título:** Quicksand 700 grande e apertado. Celular: 34/37, -1,4 px. Web larga até 48 px. Uma palavra pode levar a
  **marca-texto** (fundo ouro atrás do texto, igual na web e no app).
- **Barra de abas (cápsula):** branca, contorno de 2 px na tinta e degrau de 4 px na tinta. A aba atual é uma subcápsula ouro
  com contorno de 2 px na tinta, ícone e rótulo na tinta.
- **Aviso, confirmação, menu e folha:** bilhete branco com contorno na tinta. O aviso (toast) fica na tinta, com texto branco.

## 3. Assinaturas por tela

| Tela | Assinatura | Dono |
|---|---|---|
| Nova trilha (pedido) | Título gigante com marca-texto, campo como **ingresso** (bilhete com furos e picote; embaixo, "Tenho um material"), ideias como **fitas adesivas** inclinadas que deslizam (tocáveis), Stu acima da fita amarela | Prensa |
| Criação ao vivo | **Impressora**: fenda na tinta com luz verde; as lições saem num **papel** que desce, em mono, a que está sendo escrita com texto decodificando; contador grande "2/6" | Prensa |
| Prévia / proposta | Mesmo papel impresso, com as partes como seções picotadas | Prensa |
| Mapa da trilha | **Fita** em zigue-zague na metade esquerda, com o assunto impresso ao longo dela (textPath); legendas `LIÇÃO 0X` à direita; lição atual como **etiqueta-bilhete** presa por cordão; parte nova como fio na tinta | Rumo |
| Minhas trilhas | **Pilha**: "Seu próximo passo" como cartão azul na frente, as outras trilhas inclinadas atrás (±3°) em lavanda e ouro; "Nova trilha" tracejada | Rumo |
| Aula e exercício | Etapa como `ETAPA 3 DE 5` com fio de contas (Thread Stepper); opções como bilhetes com letra mono; errada em âmbar com **carimbo** gentil; painel de retorno com faixa ouro no alto | Lacre |
| Ponte, ensine, resolva comigo | Mesma gramática: bilhetes, picote, olho mono | Lacre |
| Conclusão da lição e da trilha | **Recibo** picotado inclinado (1,2°) com linhas pontilhadas (tempo, acertos, etapas, ponte) e código de barras decorativo; Stu acima | Lacre |
| Explorar, perfil, configurações, privacidade, segurança, ajuda, entrada, cadastro, recuperar, apresentação, abertura, aceite da IA, compartilhar, prévia recebida, perfil público | Sistema-base mais um toque de papelaria por tela (olho mono, bilhete, marca-texto no título) | Vitrine |
| Novos estados do Stu (bilhete, impressora, marca-texto, carimbo, pilha) | No mesmo kit 3D, com animação curta onde couber | Codex |

## 4. Movimento (foco do Miguel)

Referências: motion.dev (springs, path drawing, layout) e remocn.dev (marcador, typewriter, torn edge, rolling number,
decode). Só os tempos e as ideias entram no código: a web usa CSS e o app usa `Animated` mais `react-native-svg`, sem
biblioteca nova. **Com movimento reduzido, tudo vai direto ao estado final** (web: `prefers-reduced-motion`; app:
`useMovimentoReduzido`).

| # | Momento | Movimento | Valores |
|---|---|---|---|
| M1 | Toque no botão | Face desce até o degrau e a escala volta com mola viva | mola 622/17 (rigidez/amortecimento) ou a atual; 110 ms na web |
| M2 | Aba | A subcápsula ouro desliza até a aba nova | mola 305/33; web 220 ms `cubic-bezier(.2,.8,.3,1)` |
| M3 | Marca-texto | Amarelo varre da esquerda por trás da palavra, na entrada da tela | 420 ms `cubic-bezier(.2,0,0,1)`, 120 ms depois do título |
| M4 | Impressora | O papel desce uma linha por lição (mola 305/33); a lição sendo escrita aparece letra a letra, com ritmo irregular (pausa na pontuação) | 14–28 ms por letra |
| M5 | Fita do mapa | A fita se desenha (`strokeDashoffset`) e as etiquetas entram em sequência | 1,2–1,5 s sem quique; 120 ms entre etiquetas |
| M6 | Pilha | Cartões sobem em sequência e assentam a inclinação; tocar no de trás traz para a frente | entrada 360 ms com 80 ms entre cartões; inclinação de ±6° até ±3° |
| M7 | Carimbo | Cai de 1,6× girado -12° até 1× a -6°, com mola viva e um tremor de 2 px no bilhete | mola 622/17 |
| M8 | Recibo | Sai da fenda de baixo para cima e os números rolam até o valor | 480–560 ms; números em 600 ms |
| M9 | Texto decodificando | Título da lição sendo escrita embaralha e resolve da esquerda para a direita | 600–900 ms, sorteio com semente fixa |
| M10 | Troca de tela | A atual (`troca-de-tela`) continua | |

## 5. Como cada dono trabalha

- **Web e app no mesmo passo.** Telas no celular iguais em 390×844 e 360×800. Toda diferença entra na spec 07 com o motivo.
- **Arquivos.**
  - CSS novo da direção vai em `src/app/fita-<area>.css` (já importados em `estudo.tsx`).
  - Componente novo do app vai em `apps/mobile/src/fita-<area>.tsx`.
  - Nos arquivos grandes compartilhados (`src/app/estudo.tsx`, `apps/mobile/src/estudo.tsx`, `clareza.css`), mexa só na sua seção e releia antes de cada edição.
  - `globals.css`, `interface.tsx` e `tema.ts` são do maestro: peça o que faltar com `maestri ask "Claude Code" "…"`.
- **Textos** vêm de `packages/contratos/src/experiencia.ts` (mensagens). Texto novo entra lá, igual para web e app.
- **Prova:**
  - `npm run typecheck` na raiz e em `apps/mobile`;
  - as suítes rápidas que tocam a sua área (`test:paridade`, `test:movimento`, `test:estudio:interface`…);
  - capturas da web em 390×844 (servidor local em `http://localhost:3000`).
  - Teste que trava medida antiga é atualizado junto, com o motivo no comentário.
