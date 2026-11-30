# Direção Fita (B) no Studoo

Em 28/11/2026, Miguel escolheu a direção B para a web e o app. A Fita é a camada de pele sobre a base de tokens da Jornada Azul (#153, de 25/11). O pedido lembra um ingresso, a criação imprime as lições, o mapa mostra a fita que as une e a conclusão entrega um recibo. A estrutura da Clareza ainda organiza as telas de estudo.

**Regra vigente de Miguel em 28/11/2026.** O protótipo B vem primeiro e a WCAG 2.2 AA é obrigatória. Se um nome acessível, texto só para leitor de tela, uma região viva ou o DOM em ordem visual atender ao requisito, o elemento visual que diverge do protótipo sai, mesmo que isso exija refatoração. Permanecem as correções necessárias de contraste, foco, tamanho do alvo e visibilidade da ação.

## 1. Tokens

`packages/contratos/src/jornada-azul.ts` é a fonte única de `papel`, `tinta` e `tintaSuave`. Na web, `scripts/gerar-tokens-interface.mjs` lê essas três cores e grava `--papel`, `--tinta` e `--tinta2`, respectivamente, em `src/ui/jornada-tokens.css`. O arquivo `src/app/globals.css` importa o CSS gerado e define `--marca` e `--mono`. No app, `apps/mobile/src/tema.ts` exporta `jornadaAzul.cores` como `cores`.

| Uso | Web | App | Valor |
|---|---|---|---|
| Papel da página e dos furos | `--papel` | `cores.papel` | `#F6F4FF` |
| Face branca do bilhete | `--fundo` | `cores.fundo` | `#FFFFFF` |
| Tinta dos contornos, títulos e degraus | `--tinta` | `cores.tinta` | `#0B1B5C` |
| Tinta suave dos rótulos | `--tinta2` | `cores.tintaSuave` | `#3A4472` |
| Marca-texto, conta atual e aba selecionada | `--marca` aponta para `--ouro` | `cores.ouro` | `#FBBF24` |
| Ação principal e fita do mapa | `--acao` | `cores.acao` | `#2457DD` |
| Lavanda | `--lavanda`, `--ceu` | `cores.ceu` | `#E9E7FF` |
| Texto e texto secundário | `--texto`, `--texto2` | `cores.texto`, `cores.textoSecundario` | `#15275B`, `#50607A` |
| Sucesso, alerta e erro | `--sucesso`, `--alerta`, `--erro` | `cores.sucesso`, `cores.alerta`, `cores.erro` | `#1F7A5A`, `#9A5B00`, `#C23B4E` |
| Botão desativado | `--nevoa`, `--gelo` | `cores.nevoa`, `cores.gelo` | Face `#EDF3FF`, borda `#DFE7F2` |
| Título e corpo | Quicksand 700 e Nunito | `fontes.titulo` e `fontes.corpo` | Referência de título no celular de 34/37, com letras próximas. O título-base da web chega a 48 px. |
| Olho (rótulo curto) | `--mono` começa em `ui-monospace` | `fontes.mono` usa Menlo no iOS e monospace no Android | Caixa alta, 700, 11/14 e espaçamento de 0,14 em. Rótulos de seção usam 12/16. |

Valem os alvos de toque de pelo menos 44 px, 48 px nas ações principais, contraste AA e leitura a 360 px sem rolagem lateral. O Stu aparece uma vez por tela e fica fora do azul de ação. A conclusão mostra o que a pessoa estudou. XP, sequência, moedas, medalhas e ranking ficam fora da experiência.

## 2. Primitivas

Nos caminhos abreviados da tabela, a web parte de `src/app/` e o app de `apps/mobile/src/`.

| Peça | Web | App | Desenho ou comportamento |
|---|---|---|---|
| Título, olho e marca-texto | `h1`, `.olho`, `.marca-texto` em `globals.css`. `Marcado` em `fita-contas.tsx`. | `Titulo` em `interface.tsx`, `Olho` e `MarcaTexto` em `fita.tsx`, `Marcado` em `fita-contas.tsx`. | `Marcado` usa a palavra encontrada por `partirMarca` no contrato de textos. O pedido marca a última palavra. **Decisão de 28/11** — na web, o amarelo ocupa de 58% a 92% da altura. No app, o fundo cobre a palavra inteira. |
| Bilhete e picote | `.bilhete`, `.picote` em `globals.css` | `Bilhete`, `Picote` em `fita.tsx` | Face branca, contorno de 2, raio 22 e degrau de 5 na tinta. O picote tem 2 de altura, traço de 6, vão de 5 e duas meias-luas de 26 de diâmetro na cor do papel. |
| Ação de texto · 28/11 | `.botao--texto` e `.acoes-texto` em `globals.css` | `Botao` com variante `texto` e `estilos.acoesTexto` em `interface.tsx` | Texto na tinta e sublinhado de 2 px na web. Com ponteiro em hover, o próprio sublinhado engrossa em ouro sob as letras e acompanha a quebra do texto. No app, a ação tem sublinhado nativo na tinta. Duas ou mais ações ficam numa linha centrada que quebra quando falta espaço. |
| Erro no fluxo e cartão de erro · 28/11 | `.aviso-erro` e `.estado-erro` em `globals.css` | `avisoErro` em `diagnostico.tsx` e `EstadoErro` em `interface.tsx` | O aviso no fluxo é um bilhete branco, com contorno e degrau na tinta e faixa rosa à esquerda. O cartão de erro comum usa o mesmo desenho e traz o Stu junto à mensagem. |
| Botão e campo | `Botao` em `src/ui/componentes.tsx`, `.botao`, `.campo input` e `.campo textarea` em `globals.css`, tamanhos de estudo em `clareza.css` | `Botao`, `degrauFora`, `Campo`, `CaixaDoCampo` em `interface.tsx` | Botões primário e secundário têm contorno de 2 e degrau de 4 na tinta. O botão de texto é plano. Nos botões com a variante `plano` do app, a ação principal mede pelo menos 52 e a secundária 44. O campo tem raio 16, contorno de 2 e foco azul. |
| Barra de abas | `.navegacao-mobile` em `estudo.tsx` e `globals.css` | `NavegacaoInferior`, `IndicadorNavegacao` e `FITA_SEM_VIDRO` em `interface.tsx` | **Decisão de 28/11** — a barra encostada do protótipo B substituiu a cápsula flutuante. Vai de ponta a ponta, branca, com fio superior de 2,5 na tinta e área segura dentro. As abas visíveis dividem a largura igualmente. Só o ícone da atual recebe a caixa ouro de 44 × 30, raio 10 e contorno de 2. **Nova trilha usa “+”**. |
| Avisos, confirmações, menus e estados | `.selo-sincronia` e superfícies de `globals.css`, `EstadoErro`, `EstadoVazio`, `Skeleton` em `src/ui/componentes.tsx` | `SeloSincronia`, `AvisoDoApp`, `CartaoConfirmacao`, `FolhaDeAcoes`, `MenuDeAcoes`, `EstadoErro`, `Skeleton` em `interface.tsx` | Confirmação e menu têm contorno e relevo. O aviso tem fundo escuro e texto branco. O cabeçalho do mapa mostra a atualização ou a falta de rede em texto mono. Ao terminar a sincronia, a região viva anuncia o salvamento só ao leitor de tela. |
| Fitas de ideias e impressora | `Pedido` em `pedido.tsx`, `Impressora` em `impressora.tsx`, aparência em `fita-pedido.css` | `FitasDeIdeias` em `fita-pedido.tsx`, `ImpressoraDaCriacao` em `fita-criacao.tsx` | Ideias tocáveis. A impressora usa `ritmoDaLetra` e `trechoDecodificando` de `packages/contratos/src/impressora.ts` nas duas plataformas. |
| Mapa e pilha | `Caminho` e `tracadoDaFita` em `src/ui/caminho.tsx`, `PreviaTrilha` em `previa-trilha.tsx`, `.fita-pilha` em `estudo.tsx` e `fita-trilha.css` | `FitaDoMapa`, `LenteDaFita`, `LegendaDaFita`, `EtiquetaDaFita`, `PlacarDaTrilha`, `PilhaDeTrilhas`, `CartaDaFrente`, `CartaDeTras`, `NovaTrilhaTracejada` em `fita-trilha.tsx` | A faixa SVG passa pelos nós. A etiqueta da lição atual e a carta da frente de Minhas trilhas levam à próxima ação. |
| Fio de contas, carimbo e recibo | `.aula-fio`, `.aula-carimbo` em `aula.tsx`, `.conclusao-recibo` e `Contador` em `estudo.tsx`, aparência em `fita-aula.css` | `FioDeContas`, `Carimbo`, `useTremorDoCarimbo`, `BilheteDoRetorno`, `ReciboDaConclusao`, `Recibo`, `LinhaDoRecibo`, `NumeroRolando`, `CodigoDeBarras` em `fita-aula.tsx` | Cada conta vale uma etapa. O painel explica a resposta. No recibo, só tempo e acertos contam até o valor final. |
| Seções de conta e comunidade | `fita-subir` e `fita-assentar` em `fita-contas.css` | `Sobe`, `Tracejado` e `estilosContas` em `fita-contas.tsx` | Bilhetes em sequência, 360 ms por peça e 80 ms entre entradas. Nas listas, a inclinação alterna antes de assentar. O atraso máximo da sequência é 560 ms. |

Na navegação de topo, a ordem é Minhas trilhas, Nova trilha, Explorar (com a comunidade ligada) e Perfil. A barra some com o teclado e fica fora da aula, da apresentação e da geração. A web usa a lateral a partir de 1024 px. A reserva de rolagem parte da altura medida da barra, já com a área segura.

## 3. Assinaturas por tela

As quatro telas da Jornada Azul (#153) usam a Fita na web e no app. O [plano da rodada](PLANO-FITA-2026-11-28.md) registra as entregas e as verificações visuais.

| Tela ou estado | O que a pessoa vê |
|---|---|
| Nova trilha · 28/11 | Vale a ordem do `s1-b` na web e no app. Sob o título marcado vem o ingresso, com o assunto em cima e “Tenho um material” no canhoto, depois do picote. Em seguida vêm as fitas de ideias tocáveis, azul a −6° e amarela a +4°, com o Stu apoiado na amarela. “Montar minha trilha” fica abaixo das fitas. O DOM e o foco seguem a ordem visual. A fala do Stu fica só para o leitor de tela. No rodapé “Outros caminhos”, “Adicionar por link” e “Ver trilhas da comunidade” aparecem em bilhetes quando disponíveis. “Ver como funciona” usa a ação de texto sublinhada. |
| Material e recorte | O material fica em um cartão-bilhete com prévia e seleção do trecho. “Prefiro escrever o assunto” volta ao campo do pedido. |
| Diagnóstico | O ingresso já vem preenchido com o objetivo, sob o olho mono “SEU PEDIDO”. Na abertura, o picote separa o canhoto com o convite para responder às perguntas. |
| Criação ao vivo | Fenda na tinta, luz verde, papel branco serrilhado e picote entre partes. Cada título se escreve em mono e ganha um visto ao terminar. “Lições prontas” conta as linhas já impressas. O Stu fica junto do contador. |
| Prévia da proposta · 28/11 | A impressora dá lugar ao mapa em fita. Cada nó se liga por um fio a um bilhete com miniatura, olho “LIÇÃO 0X”, título e resumo. A pessoa lê o resumo direto no bilhete, sem tocar para abrir. A miniatura usa a pose do assunto ou, sem chave, o glifo de livro ou revisão. Na web, `PreviaTrilha` monta o bilhete em `previa-trilha.tsx`. No app, `BilheteDaFita` fica em `fita-trilha.tsx`. O caminho termina no troféu. |
| Criações em curso e retomada da criação | O bilhete tem faixa à esquerda com os mesmos tons na web e no app. Verde indica criação pronta, ouro acompanha a espera ou a consulta e rosa indica erro. O texto e a ação permitem acompanhar, abrir ou tentar de novo. |
| Preparo interrompido no mapa | O aviso aparece uma vez, junto a “Retomar preparo”. Quando o Stu tem outra orientação para dar, seu balão fica à frente da fita. |
| Mapa da trilha e retomada da lição | O assunto acompanha a fita azul em zigue-zague pela metade esquerda. À direita ficam “LIÇÃO 0X”, o título e as mudanças de parte previstas no B. A lição atual tem anel duplo, etiqueta inclinada 2° presa por cordão e ação visível. Ficam só para o leitor de tela a fala do Stu junto à lição atual, “Parte 1” e o andamento de cada parte. O nome acessível do controle de compartilhamento informa o estado e o do nó bloqueado informa o bloqueio, sem selo de cadeado. A região viva anuncia “Progresso salvo agora” ou “Progresso salvo há N min” após a sincronia. No celular, o cabeçalho traz a contagem de lições e a próxima ação aparece em bilhete quando a lição atual sai de vista. |
| Minhas trilhas | A carta azul da frente traz o próximo passo, a contagem e os segmentos de progresso. Logo abaixo, um bilhete branco reúne a meta diária e, quando disponíveis, a linha “Próxima” e a ação “Meu caminho”. O contraste do texto no bilhete é de pelo menos 6,03:1. Na web e no app, o foco percorre a carta da frente, o botão da carta, “Mudar meta” e “Meu caminho”, nessa ordem. As cartas de trás alternam ouro e lavanda e abrem a trilha ao toque. “Nova trilha” tem borda tracejada. O menu pede confirmação para apagar. |
| Minhas trilhas vazia | O convite para criar a primeira trilha é um bilhete branco com `stu-pilha` acima do picote. Abaixo ficam o título, o texto e o botão de criar. |
| Aula, explicação e exemplos | Olho “ETAPA … DE …”, fio de contas e pergunta grande. A explicação vem em balão, os exemplos em bilhete e o código em moldura de editor. |
| Exercícios · 28/11 | Múltipla escolha e V/F usam opções em relevo com letra mono. Na web, só o leitor de tela recebe a dica de teclado. Os atalhos de uma letra ou número só selecionam uma alternativa com o foco dentro do exercício (WCAG 2.1.4). Lacuna e aberta usam campo contornado. Associar conserva as cores dos pares, e ordenar usa linhas que podem mudar de posição. |
| Resposta certa e errada | Painel branco, com faixa verde no acerto e ouro no erro. O erro em múltipla escolha, V/F e lacuna pode levar o carimbo sobre a resposta. O texto do painel explica o resultado. |
| Ponte de reforço | O indicador em mono e as tábuas distinguem as etapas feitas e a atual. Um tracejado separa as ações no rodapé. |
| Ensine ao Stu e voz ao vivo | Etapa e estado em mono. O caderno recebe os trechos da explicação e a onda de voz usa a tinta. |
| Resolva comigo | Os passos alternam explicação e “Sua vez”, marcada em ouro. O picote separa o passo feito. |
| Conclusão da lição | Recibo inclinado 1,2°, Stu acima, bordas serrilhadas, linhas pontilhadas e código de barras decorativo. Mostra tempo, acertos, etapas e, quando houver, prática e ponte. Depois do picote vem a próxima lição. |
| Conclusão da trilha | O mesmo recibo mostra os números da última lição e fecha com o resumo da trilha. |
| Explorar, busca e novidades | Cartões com capa, etiqueta de tema em mono e listas que assentam em sequência. O seletor interno “Todos” e “Seguindo” marca a opção em ouro. O vazio tem contorno tracejado. |
| Prévia recebida e perfil público | Na prévia por link, o bilhete “Quem compartilhou” identifica a origem. No perfil público, o cabeçalho com avatar e as trilhas publicadas usam os mesmos cartões de Explorar. |
| Compartilhar, postar e seguir | A folha agrupa link, visibilidade e ações. A opção marcada recebe ouro claro. Na lista para postar, o tracejado separa as trilhas. Seguir e Seguindo ficam no cabeçalho do perfil público. |
| Perfil e editor | Retrato e dados em bilhetes, seções com olho mono e links em pilha leve. O editor agrupa os campos e oferece salvar quando há alteração. |
| Configurações e som | Cada grupo de configurações ocupa um bilhete. No som, o tracejado separa as linhas de controle. |
| Privacidade e exclusão | A seção do perfil reúne preferências e provedores. A exclusão passa pelo cartão de confirmação. A política pública destaca “privacidade” no título. |
| Segurança, bloqueio e denúncia | Pessoas bloqueadas em lista com divisórias. Na denúncia, a pessoa escolhe o motivo em pequenos bilhetes com realce na seleção. |
| Ajuda, suporte e feedback | A seção Ajuda do perfil leva ao suporte. A página pública apresenta formulário e seções em bilhetes e o protocolo como etiqueta mono. No app, os links de ajuda abrem no navegador do sistema. |
| Abertura | A marca e os óculos aparecem sobre o papel. A coreografia “Óculos em foco” vem de `packages/contratos/src/abertura-motion.json`. |
| Boas-vindas | Três quadros apresentam o estudo com um exemplo em bilhete. A segunda linha do título recebe marca-texto e o indicador do quadro atual fica alongado em ouro. |
| Onboarding do primeiro estudo | O olho mono e os dois segmentos em ouro indicam as etapas de objetivo e meta. O título leva marca-texto e as opções de meta entram como bilhetes em sequência. |
| Meta diária | A meta escolhida recebe fundo ouro claro e número sobre ouro. A barra de progresso do dia tem contorno na tinta e preenchimento ouro. Em Minhas trilhas, fica no bilhete abaixo da carta da frente. |
| Primeira vitória | Na web e no app, a cena do Stu celebrando, o título marcado e a frase formam um cabeçalho acima do recibo. Como o Stu fica no cabeçalho, o recuo superior do recibo passa de 62 para 6 e os números da primeira lição começam logo abaixo. |
| Página pública `/conheca` · 29/11 | A pele fica em `conheca-fita.css`, depois da folha da página. O cenário do mundo sai e fica o papel. O título leva marca-texto, as duas fitas adesivas do pedido cruzam o alto paradas e fora da leitura de tela, o picote separa as paradas e a fita azul chega a cada marco. Demonstrações em bilhetes, rótulos em olho mono, parada atual e aba escolhida em ouro. A chegada e o rodapé usam a tinta de fundo. Só na web (P34). |
| Apresentação | Cada passo tem uma ilustração em bilhete levemente inclinado. O indicador usa contas com contorno e alonga a conta ouro do passo atual. |
| Entrar, cadastro com código e recuperar senha | Formulários em ingresso. O divisor de e-mail usa olho mono entre tracejados. O picote separa os links do canhoto. Na web fica após a ação principal do formulário. No app fica após os campos e a ação principal ocupa o rodapé (P39). |
| Aceite da IA | A folha lista os provedores em bilhetes pequenos e separa o rodapé por tracejado. |
| Visitante e demonstração | O acesso de visitante tem destaque próprio. O selo e os avisos de demonstração identificam o estado dentro da tela. |

**Histórico de 28/11/2026.** Na primeira decisão, Miguel colocou “Montar minha trilha” antes das fitas para antecipar o foco e deixou a fala do Stu visível acima do ingresso. No mapa, pediu que voltassem à tela a confirmação de salvamento, a fala do Stu, “Parte N” e o andamento desde a primeira parte, o estado do compartilhamento em texto e o selo de cadeado. No mesmo dia, a regra de priorizar o protótipo com acessibilidade WCAG 2.2 AA substituiu essas duas decisões.

**Os cinco Stus de 28/11.** `stu-bilhete` acompanha a entrada, `stu-impressora` a montagem e `stu-pilha` a lista de trilhas. Na aula, **o Stu fica parado durante a leitura e a resposta**. `stu-marca-texto` acompanha a explicação. Só o painel reage ao resultado e usa `stu-carimbo` no erro carimbado. As cinco poses pertencem ao kit oficial em `packages/contratos/src/catalogo-mascote.ts`.

**Poses por assunto · decisão de Miguel em 28/11/2026.** Para evitar o custo de gerar uma imagem por lição em produção, a prévia usa um catálogo fixo de poses `assunto-<chave>`. A IA escolhe uma chave no campo opcional `assunto` da linha de cada lição. Sem chave válida, `assuntoDaLicao` consulta primeiro as palavras do título e do resumo da lição, depois as do título e do objetivo da trilha. Sem correspondência, a miniatura mostra o glifo. A chave é gravada com a lição (coluna `assunto` de `Licao`, nula nas trilhas antigas e nas demos) e volta no `PlanoDetalhe`; chave que sai do catálogo não volta. No mapa da trilha salva, a etiqueta da lição atual mostra a pose no alto, com a mesma regra da prévia (sem chave, as palavras; revisão ou sem correspondência, nada). As outras lições do mapa seguem só com o texto, como no B.

## 4. Movimento M1–M10

Na web, a Fita usa CSS, a preferência `prefers-reduced-motion` e, na troca de tela, a API de View Transitions. O app usa `Animated`, `react-native-svg` e `useMovimentoReduzido`. Os pares de valores de mola abaixo indicam rigidez e amortecimento. A duração da mola depende do assentamento.

| Movimento | Web | App |
|---|---|---|
| M1 · Toque no botão | A face desce 3 px e sobra 1 px de degrau. Transformação e sombra levam 110 ms. | O degrau também passa de 4 para 1. O conteúdo vai a 0,97× e volta a 1× com `speed: 36` e `bounciness: 2`. |
| M2 · Troca de aba | O ouro acende no ícone da nova aba. O ícone cresce de 0,85× a 1× em 260 ms. No toque, escala de 0,9× e transição de 180 ms. | A caixa ouro aparece na aba selecionada. O ícone vai de 0,85× a 1× com `speed: 24` e `bounciness: 5`. Enquanto pressionado, fica a 0,9×. |
| M3 · Marca-texto | A faixa de 58% a 92% da altura varre a palavra da esquerda para a direita por 420 ms, após 120 ms. | O fundo ouro da palavra inteira aparece por opacidade. Mesmos 420 ms, espera de 120 ms e curva `(0.2, 0, 0, 1)`. |
| M4 · Impressora | A linha abre em 420 ms. Enquanto as lições chegam aos poucos, a escrita começa após 120 ms, anda de 14 a 28 ms por letra, espera 36 ms após espaço e 180 ms após pontuação, e o visto entra após uma pausa final de 160 ms. Com a proposta inteira já disponível (como chega da IA real), a impressora não segura a prévia: cada linha sai em até 6 passos de 25 ms, várias letras por passo, e o visto entra 50 ms depois, no máximo 200 ms por linha (30/11, L3: 8 lições levavam 10,6 s e passam a 1,6 s). Se a proposta completa no meio de uma linha, ela segue dali. | A linha desce 20 unidades com mola 305/33. O relógio das letras e as pausas são os mesmos da web, com a mesma regra para a proposta inteira (`agendaDaLinha` em `packages/contratos/src/impressora.ts`). |
| M5 · Desenho do mapa | A fita se desenha em 1.300 ms, após 80 ms. Os nós entram em 360 ms a partir de 140 ms, as legendas em 380 ms a partir de 240 ms e a etiqueta em 520 ms a partir de 320 ms. O intervalo é de 120 ms por posição. | O traçado tem os mesmos 1.300 ms e a mesma espera. Na entrada do mapa, nós e legendas aparecem em 520 ms, com a mesma cadência de 120 ms. A etiqueta assenta com mola 305/22. |
| M6 · Pilha | As cartas sobem 28 px em 360 ms cada, com 80 ms entre partidas. As de trás assentam de ±6° a ±3°. A da frente fica reta. | A mesma sequência começa pelas cartas de trás. A carta da frente entra por último entre as cartas. |
| M7 · Carimbo | Queda de 1,6× a −12° até 1× a −6° em 540 ms. Após 170 ms, o bilhete treme até 2 px por 260 ms. | Mesmas posições com mola 622/17. O tremor começa após 170 ms e percorre −2, +2, −1 e 0 em quatro passos de 60 ms nas opções carimbadas. Na lacuna, o app mostra o carimbo sobre o campo sem o tremor. |
| M8 · Recibo | Sobe da fenda em 540 ms após 80 ms. Tempo e acertos contam por 600 ms cada, com atrasos de 360 e 440 ms, respectivamente. | O recibo sai em 520 ms após 80 ms. As duas contagens usam os mesmos 600 ms e atrasos. |
| M9 · Texto decodificando | Durante M4, uma posição em cada cinco pode virar bloco entre as últimas 32 letras. A janela corresponde a cerca de 600–900 ms no ritmo usual e varia com as pausas e o título; com a proposta inteira, os blocos aparecem nos mesmos passos, por menos de 200 ms. Espaços ficam legíveis. | A mesma sequência determinística resolve da esquerda para a direita. Ao terminar a linha, o título aparece integralmente. |
| M10 · Troca de tela | Avançar ou voltar desloca o conteúdo 28 px, com 180 ms na saída e 300 ms na entrada. Na troca neutra, a saída leva 160 ms e a entrada 300 ms. A barra fica no lugar. | `Entrada` em `interface.tsx` anima o conteúdo que chega. São 28 unidades e 300 ms na troca lateral, ou subida de 10 e 340 ms na entrada neutra. A direção vem de `packages/contratos/src/transicao-de-tela.ts`. |

**Movimento reduzido.** Mostrar o estado final sem esperar pela animação. A marca já vem acesa, a lição chega impressa, a fita e as cartas aparecem no lugar, o carimbo já está assentado e o recibo traz os valores finais. O ícone selecionado conserva o ouro e a troca de tela é imediata. A pessoa continua podendo escolher ideias por rolagem manual.

Com movimento ligado, as fitas do pedido fazem voltas de 40 s (amarela) e 48 s (azul, ao contrário) na web. Elas pausam com ponteiro, foco ou pressão. No app, o letreiro anda a 28 unidades por segundo, para ao toque e retoma 1,5 s depois. As diferenças registradas e as provas ainda abertas estão na [tabela de paridade](../specs/07-paridade-web-mobile.md) e no [plano da Fita](PLANO-FITA-2026-11-28.md).
