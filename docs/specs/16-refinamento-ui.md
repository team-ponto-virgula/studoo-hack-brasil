# Refinamento de UI e UX: auditoria do Designer

**Atualização Jornada Azul, 25/11/2026:** o item24 histórico continua documentando a linha compacta em telas acima600px. Até600px, a direção escolhida mantém feedback conciso e coloca o primário em uma linha própria, com largura útil inteira e mínimo52px, nas duas implementações. Isso conserva o Explique opcional e a lógica de correção. A altura do rodapé é medida; a área segura e a rolagem continuam reservadas.



**Estado:** lote 1, de 21/11, sobre o site publicado (`2bab6aa`). Pedido do dono: passar pela UI e UX inteiras e deixar tudo muito refinado, nas três plataformas.

**Fontes:**
- telas nativas do iPhone (simulador, 47 telas) e do Android (8 telas) em `evidencias/nativa-2bab6aa` do Lead;
- capturas da web do Web & API;
- o site publicado em 390 e 1440.

O Mobile & QA faz, em paralelo, a banca de defeitos (bugs, textos crus, paridade). Este documento é o olhar de design: hierarquia, espaço, toque, retorno e o que ainda parece protótipo.

**Regras que valem em todos os itens:**
- web, Android e iPhone iguais na mesma largura; a diferença só entra quando a plataforma obriga, e aí vai para a spec 07;
- nada de janela nativa;
- só o Stu novo;
- o iPhone segue o iOS atual (Liquid Glass, Dynamic Island, áreas seguras).

As mudanças de tela do app congelam na noite de 25/11: P0 e P1 cabem até lá, e P2 fica para depois do build.

## Lote 1: primeiro contato, criação da trilha, aula e exercícios

### P0

**1. A trilha pronta mostra o fim, não a lição 1** (iPhone `92-criacao-pronta` e Android `92-criacao-pronta`; criação, spec 04)
- **Hoje:** quando a proposta fica pronta, a tela fica parada no troféu ("Fim da trilha"), com o Stu ao lado dele, e mostra as últimas lições ("Revisão: explique uma soma de frações"). Enquanto isso, o botão diz "Começar a lição 1". O primeiro contato termina olhando para o lugar errado.
- **Regra:**
  - ao ficar pronta, a tela rola em 600 ms (saída suave) até o nó 1 aparecer inteiro no alto da área livre, com o rótulo à vista. Não entra céu vazio acima dele para centralizá-lo: em tela baixa, isso empurraria o conteúdo útil para baixo, sem mudar o que a pessoa entende (decisão de 21/11, opção A do Lead);
  - o botão de texto "Ver o fim da trilha" leva ao troféu;
  - **Exceção, com o aviso de trilha repetida** ("Você já tem a trilha “…”. Quer continuar nela…?", com "Abrir a que já existe"): a tela não rola sozinha até o nó 1 e abre no topo, com o aviso inteiro à vista. Rolada, ela mostrava só o botão, cortado sob a barra de status e sem o texto que o explica (simulador iPhone, build 4, `92-criacao-pronta`; P1, decisão de 23/11). A pessoa decide primeiro entre abrir a que já existe e seguir com a nova.
    - Na web, o aviso fica logo acima de "Começar a lição 1" e não sofre com a rolagem.
    - Igualar a posição do app à da web fica para depois do hackathon. Até lá, a regra mínima é a de abrir no topo.
  - o Stu (`stu-feliz`) passa para o lado do nó 1;
  - o troféu continua a uma rolagem de distância;
  - com movimento reduzido, a tela vai direto ao nó 1.
- **Onde:** as três plataformas.

**2. Texto sobre a ilustração na entrada larga** (web, 1440, página inicial)
- **Hoje:** "Seu material vira prática. O erro abre outro caminho." e o texto embaixo ficam em cima do telhado laranja e das árvores verdes. O cinza sobre o verde e o laranja não chega a 4,5:1, e a primeira tela do computador parece montada às pressas.
- **Regra:**
  - o título e o texto vão para um cartão no alto à esquerda do painel da ilustração, com fundo `rgba(255, 255, 255, 0.92)`, raio 24, respiro de 24 e largura máxima de 480 px;
  - o título fica em `#0B1B5C` e o texto em `#5E6A85`;
  - a ilustração continua inteira atrás.
  - O Stu da acolhida fica com a base no alto da colina, inteiro na primeira dobra (spec 13: 26cqw). Hoje só a cabeça aparece no pé da tela.
- **Onde:** web a partir de 1024 px. O app não tem essa tela larga.

**3. O cabeçalho do mapa no Android deixa o mapa aparecer por trás do título** (Android `05-depois-de-entrar`)
- **Hoje:** o rótulo "Cumprimentar e se apresentar" passa por trás de "Inglês para viagem". O título fica ilegível na primeira tela depois de entrar.
- **Regra:**
  - no Android, onde não há vidro, o cabeçalho preso do mapa tem fundo `#FFFFFF` a 94% e uma linha de 1 px `#E1E7FA` embaixo quando o mapa rola sob ele;
  - no iPhone continua o Liquid Glass;
  - na web, o fundo branco a 94%, como no Android.
- **Onde:** é uma diferença forçada pela plataforma (sem vidro no Android e na web), registrada na spec 07.

### P1

**4. Exemplo curto com a tela vazia** (iPhone `70-exemplo-curto-etapa-2`; aula)
- **Hoje:** o cartão do exemplo ocupa um terço da tela, e o resto fica em branco até o botão.
- **Regra:** nas etapas Conceito e Exemplo, quando o conteúdo cabe sem rolar e sobram 40% ou mais da área livre:
  - o Stu (`stu-feliz`, 72) entra acima do cartão;
  - o conjunto (Stu e cartão) fica centralizado na vertical, entre o alto da aula e o rodapé;
  - com conteúdo maior, tudo continua alinhado em cima, como hoje.
  - O Stu é decorativo para o leitor de tela.
- **Onde:** as três plataformas.

**5. A dica "use as teclas de A a C" em tela de toque** (web em 390 e app)
- **Regra:** a dica aparece só com teclado e ponteiro fino (`hover: hover` e `pointer: fine`, na web) e nunca no app. Isso vale para todas as lições: é uma mudança global pequena e sem risco.
- **Onde:** as três plataformas.

**6. A letra da opção (A, B, C) apertada com texto ampliado** (iPhone, texto a 200%)
- **Regra:**
  - o quadrinho da letra cresce com o texto: lado de 1,75 × o tamanho da letra, no mínimo 30 px, sempre quadrado;
  - a letra fica centralizada e o raio é de 9 px;
  - o texto da opção ocupa o resto da largura e quebra em linhas, sem nunca passar por baixo do quadrinho.
- **Onde:** as três plataformas.

**7. No gráfico do seno, o ponto P (π, 0) cobre o "π" do eixo** (spec 15)
- **Regra:** vale a regra da seção 12 da spec 15 também para a `funcao`: quando a bolinha de um ponto cobre um número do eixo, só aquele número sai, e o rótulo do ponto ("P (π, 0)") já o diz.
- **Onde:** é do motor, igual nas três plataformas.

**8. A contagem de letras da resposta aberta antes de escrever** (iPhone `35-exercicio-aberta`)
- **Hoje:** "Faltam 40 letras" aparece em laranja no cartão antes de qualquer letra, e repete o "Escreva mais um pouco: faltam 40 letras." do rodapé. Parece bronca antes de começar.
- **Regra:** antes da primeira letra, só o texto do rodapé orienta. A contagem dentro do cartão aparece a partir da primeira letra, em `#5E6A85`, e some quando o mínimo é atingido. O laranja não entra.
- **Onde:** as três plataformas.

**9. "Demonstração" no Explorar** (iPhone `40-explorar`)
- **Hoje:** o selo "Demonstração" aparece em todo cartão, e um parágrafo no alto explica o que ele é. A vitrine parece um protótipo.
- **Regra:**
  - o selo passa a "Exemplo", no selo neutro da spec 10;
  - o parágrafo do alto sai;
  - o nome do selo para o leitor de tela fica "Exemplo criado pelo Studoo para mostrar o app";
  - o texto muda no contrato (`comunidade`), para web e app;
  - a mesma chave vale na imagem do Código Studoo, também "Exemplo", sem chave à parte;
  - na apresentação, o selo não aparece (spec 04, banca §2: "Sem o selo 'Modo demonstração' na arte do tour").
  - A honestidade continua, porque o conteúdo sintético segue marcado.
- **Onde:** as três plataformas.

**10. A entrada no celular sem o Stu** (web em 390 e app `01-entrada-em-repouso`)
- **Hoje:** a spec 13 pede o `stu-acolhida` na faixa da entrada no celular, mas as duas plataformas abrem sem nenhum Stu. O primeiro contato fica sem o mascote.
- **Regra:**
  - o `stu-acolhida` de 72, acenando (spec 13), fica à direita do título "Aprenda qualquer coisa, um passo de cada vez.", alinhado ao topo do título;
  - o título encolhe para dar lugar a ele, sem passar de 3 linhas em 360;
  - com movimento reduzido, o Stu fica parado.
- **Onde:** web até 767 px e app.

### P2 (depois do build)

**11. O retorno de erro denso** (iPhone `96-resposta-errada`)
- **Hoje:** "Se pular, este exercício volta no fim da lição." vem em negrito centralizado, antes dos botões, e disputa com o título.
- **Regra:** a frase passa para baixo da fileira de botões, em 13/18 regular `#5E6A85`, alinhada com "Pular por agora".

**12. O nome da trilha no alto da criação** (iPhone e Android `91` e `92`): substituído pelo item 34, que sobe para P1.

## O que já está refinado (mantém)

- o envelope da aula: X, andamento, etapa, som, "Etapa anterior", selo, cartão e rodapé com o estado — igual em todos os tipos de exercício;
- o Minhas trilhas, com o cartão em destaque, "Seu próximo passo" e o menu de quatro itens;
- as confirmações vermelhas (apagar, bloquear, excluir conta com "EXCLUIR");
- o retorno de acerto verde com o Stu;
- o pedido com "Tenho um material" e a fileira de ideias;
- Perfil, Privacidade e Configurações da trilha.

## Lote 2 (parcial): Explorar, Perfil e mapa na web; matemática no aparelho

**Fontes:**
- iPhone nativo (`40`, `41`, `50` a `63`);
- o site publicado em 390 e 1440, entrando como visitante;
- as capturas do mapa na web do Web & API, com servidor local.

Os quatro momentos da demo ficam para o lote 3, com as capturas do Mobile & QA.

### P0

**13. Cenário gigante atrás do caminho no mapa da web em 390** (capturas do Web & API, `explorar-1` e `explorar-2`, servidor local)
- **Hoje:** uma árvore enorme e círculos vermelhos e brancos ocupam a coluna inteira atrás dos nós. No app, os enfeites são árvores pequenas dos lados do caminho (iPhone `10`).
- **Regra:** os enfeites do mapa na web têm o tamanho e o lugar do app (spec 04, `--tam-enfeite` e `--tam-miudo`), sempre dos lados do caminho e nunca atrás dos nós. O fundo da região continua só a cor dela.
- **Confirmar no site publicado**, porque a captura é do servidor local. O lote 3 mostrou o mesmo na web em 390 (`a4`, `a5`, `d2` e `51`: a casa e a árvore gigantes), sempre no servidor local.
- **Onde:** web, para igualar o app.

### P1

**14. O aviso de música cobre o botão do balão no mapa** (web `explorar-2`)
- **Regra:** o aviso "Música de fundo ligada." da primeira vez fica sempre no alto, 8 px abaixo do cabeçalho ou da barra da marca, em todas as telas, como já fica na entrada (spec 12). Ele nunca cobre o balão, os botões do rodapé ou a barra de abas.
- O lote 3 mostrou o aviso cobrindo também "Prefiro escrever o assunto" (`a2`) e o balão do mapa (`d2` e `50`).
- **Em tela baixa** (320 × 568), o aviso pode passar por cima do nó atual nos poucos segundos em que fica (decisão de 21/11: aceito, porque aparece uma vez por aparelho e some sozinho), com duas condições:
  1. se a pessoa toca no nó e o balão abre enquanto o aviso está à vista, o aviso fecha na hora, sem animação;
  2. o aviso nunca bloqueia o toque fora dele (spec 12), e só o "Desligar" responde dentro dele.
  Não entra regra de altura nem posição diferente por tela, e nada muda na spec 07.
- **Espaço reservado para o aviso** (conferido em `fbf05eb`, 23/11): enquanto o aviso está à vista, o conteúdo logo depois do cabeçalho desce a altura dele mais 8 px (56 px), e o aviso nunca cobre título, mascote, campo ou botão. Aceito, com uma regra para a saída:
  - **ao entrar**, o conteúdo desce em 220 ms; com movimento reduzido, na hora;
  - **ao sair** (7 s, "Desligar" ou o balão do nó), o aviso some, mas o espaço continua até a pessoa trocar de tela;
  - o conteúdo não sobe de volta na mesma tela. Um salto de 56 px para cima, 7 s depois, mudaria de lugar o botão que a pessoa ia tocar;
  - na tela seguinte, o espaço não existe mais;
  - como o aviso aparece uma vez por aparelho, o vão vazio aparece no máximo uma vez.
  - Não troquei por "aviso menor" nem por "só sobre área vazia": o menor continuaria cobrindo o título em 768, e a área vazia muda de lugar a cada tela.
  - **Etapas da lição** (conferido em `84eda5d`): avançar de etapa conta como troca de contexto, e a etapa nova vem sem o vão. O toque em "Avançar" troca o conteúdo inteiro, então não há botão que mude de lugar debaixo do dedo. Não precisa religar o espaço ao miolo novo.
  - **Mapa a partir de 768**, aberto já rolado até o nó, sem cabeçalho à vista: nada é reservado. O aviso fica sobre o céu do mapa, longe do nó e do balão. Está certo.
  - **Barra parada da aula** (AR8 da Jornada Azul, 28/11): na aula o conteúdo rola por baixo da barra do alto, e o aviso ficava sobre o que passava ali (no retorno do Explique, sobre parte de "Enviar minha explicação"). Enquanto o aviso está à vista, a barra ganha atrás dele um fundo da mesma cor, até 8 px abaixo do aviso: o que rola some inteiro sob a barra, como sob qualquer cabeçalho preso. Nada desce nem sobe no conteúdo, e a música e as preferências não mudam. Na web é a faixa do cabeçalho preso (`data-aviso-musica-faixa`); no app, o `FundoDoAvisoNoAlto` da `Tela` com `topo`. O toque no fundo não chega ao que está escondido.
- **Onde:** as três plataformas.

**15. Dois cabeçalhos empilhados no mapa da web em 390** (web `explorar-1`)
- **Hoje:** a barra da marca, com "Progresso salvo agora", vem em cima do cabeçalho da trilha, e os dois somam quase 30% da tela. O app não tem a barra da marca no mapa (iPhone `10`).
- **Regra:** no mapa, até 767 px, a barra da marca não aparece, e o selo de sincronia entra no cabeçalho da trilha, na linha do rótulo "Sua trilha", à direita dele. Em 320, quando não cabe, ele desce para a linha de baixo do rótulo. Não fica ao lado do anel, porque a pílula com texto não cabe ali nos celulares (leitura do Web & API, confirmada em 23/11).
- **Onde:** web, para igualar o app.

**16. Os números gigantes nas capas do "Em alta"** (web e iPhone `40` e `41`)
- **Hoje:** um "1", "2", "3" ou "4" enorme, branco com contorno, fica na capa e esbarra nos selos. Ninguém lê aquilo como posição.
- **Regra:** a posição vira uma pílula pequena no canto superior direito da capa: "1º", em 13 px 800 `#0B1B5C` sobre branco, com 24 de altura e raio 12. O leitor de tela lê "1º em alta".
- **Onde:** as três plataformas.

**17. Selos empilhados na capa** (web e iPhone `40`)
- **Regra:**
  - a capa leva só o selo do tema;
  - o selo "Exemplo" (item 9) sai da capa e vai para a linha de informações do cartão: "6 lições · 3 partes · Exemplo", no selo neutro;
  - o leitor de tela continua com o nome do item 9.
- **Onde:** as três plataformas.

**18. A navegação lateral da web, com quatro estilos** (web 1440, Explorar e Perfil)
- **Hoje:**
  - "Minhas trilhas" é um link sem ícone;
  - "Nova trilha" é um botão com borda;
  - "Explorar" selecionado é uma pílula branca com sombra;
  - "Perfil" selecionado tem borda azul.
  São dois jeitos diferentes de mostrar o item selecionado.
- **Regra:**
  - os quatro itens são iguais: 48 px de altura, ícone de 20 (os da cápsula do app: livro, lâmpada, bússola e pessoa), rótulo 16 800 e raio 14;
  - fora da seleção, sem fundo e com o texto em `#0B1B5C`;
  - selecionado, com fundo `#E9E7FF` e texto e ícone em `#1D4ED8` (5,53:1), a mesma subcápsula da barra de abas da spec 05. O `#2563FF` sobre `#E9E7FF` dá 4,03:1 e não passa;
  - o item "Perfil" tem só o ícone e "Perfil", sem avatar nem nome, igual aos outros três;
  - "Perfil" continua embaixo.
- **Onde:** web a partir de 1024 px.

**19. A política de privacidade aparece duas vezes no Perfil** (web 390 e 1440, iPhone `55` e `63`)
- **Regra:** "Política de privacidade do Studoo" sai da seção "Privacidade e dados" e fica só em "Ajuda". Na seção sobram "Ver quem recebe" (secundário) e "Permitir o uso de IA" ou a chave, conforme o estado.
  - "Ver quem recebe" continua com o link da política de cada provedor (por exemplo, a da OpenAI): é outra política, não repetição;
  - o cartão de aceite da IA continua com o link da política do Studoo, porque faz parte do aceite.
- **Onde:** as três plataformas.

**20. "Excluir conta" diferente na web e no app**
- **Hoje:** na web é um texto vermelho solto; no app (iPhone `55`), um botão secundário com borda vermelha.
- **Regra:** nas três plataformas, o botão secundário de 44 px com borda e texto `#C23B4E` (spec 11, ação destrutiva de baixa ênfase), depois de "Sair".
- **Onde:** as três plataformas.

### P2

**21. A coluna do Perfil larga demais na web** (web 1440)
- **Regra:** a coluna de configurações vai até 680 px, como a da aula, para a chave não ficar longe do rótulo.

**22. O cartão do visitante no Perfil sem saída** (web e app)
- **Regra:** o cartão "Conta temporária…" ganha o botão "Entrar com uma conta", que abre a entrada.
- Isso só vale se a entrada guardar o progresso do visitante. Se não guardar, o cartão fica como está, porque uma saída que perde o que a pessoa fez é pior que nenhuma.

### Matemática no aparelho

Ainda não há captura nativa (iPhone nem Android) dos visuais, do "Resolva comigo" e do gráfico de função. A revisão sobre a prévia web do app está nas seções 13, 17 e 18 da spec 15. O que só o aparelho prova:
- o texto grande do sistema;
- o VoiceOver e o TalkBack nos roteiros da spec 15;
- o desenho em `react-native-svg` no tamanho real.
Isso fica para a rodada nativa.

## Lote 3: os quatro momentos da demo

**Fontes:** as capturas do Mobile & QA em 390 × 844 (`banca-21-11/momentos`, base `b0fa9ad`, servidor local com IA de demonstração e contas sintéticas). `web-390` é o navegador e `app-390` é a prévia web do app. Não é o site publicado nem o aparelho.

**Momento a, material e citação (`a1` a `a7`):** está de acordo:
- a prévia "Confira o conteúdo antes de gerar";
- "Baseado no seu material [1]" no balão do Stu;
- o cartão "[1] Fonte do seu material", com página e trecho, já aberto ao entrar na lição;
- "Do seu material · Página 1" na figura.
A demo mostra a citação sem procurar. Os problemas deste momento são os itens 1 (a trilha pronta mostra o fim), 13 (cenário gigante na web) e 14 (aviso de música).

**Momento b, erro e ponte (`b1` a `b6`):** a ponte bate com a spec 05 nos dois lados (indicador, passos, rodapé e vencida).

**Momento c, "Ensine ao Stu" (`c1` a `c6`):** o fluxo está certo. Os ajustes são os itens 24 e 25. O "Faltou só um exemplo seu", mesmo com o exemplo da pizza, é o retorno da IA de demonstração e fica com o Lead.

**Momento d, sincronia (`d1`, `d2` e a prova cruzada `50` e `51`):** está de acordo:
- a conclusão com os três números e "Ponte construída";
- o mapa com "Ponte construída" e "Vale rever" no nó;
- o "Progresso salvo agora";
- a mesma trilha aberta do outro lado com o mesmo progresso.

### P1

**23. A ordem das opções muda entre a web e o app** (achado do Mobile & QA, no mesmo exercício: A 3, B 8, C 11 na web e A 11, B 3, C 8 no app)
- **Regra:**
  - a ordem das opções sai de uma semente compartilhada pela web e pelo app (proposta do Web & API): a mesma tentativa mostra a mesma ordem nas duas plataformas;
  - a revisão pode embaralhar de novo, com uma semente nova também compartilhada, para a pessoa não decorar a posição da resposta;
  - a letra (A, B, C) é a mesma para a mesma opção nas duas plataformas, porque a demo pode mostrar as duas lado a lado.
- **Onde:** as três plataformas, com o Web & API no servidor.

**24. O rodapé do acerto ocupa a tela durante o "Explique com suas palavras"** (`c2` a `c5`, web e app)
- **Hoje:** o painel verde "Isso aí!" com "Continuar" fica preso embaixo, com uns 150 px, e cobre o fim da explicação e do retorno.
- **Regra:**
  - enquanto o "Explique com suas palavras" está aberto, o rodapé do acerto encolhe para uma linha de 64 px: o visto e o mesmo título do acerto de sempre ("Isso aí!", "Mandou bem!"…) à esquerda (16 800, `#1F7A5A`) e "Continuar" à direita, compacto, no mesmo fundo verde claro;
  - o texto do retorno do exercício sai do rodapé, porque já foi lido antes;
  - ao fechar o "Explique", o rodapé volta ao normal;
  - a ação do "Explique" ("Enviar minha explicação") continua no fluxo da página.
- **Onde:** as três plataformas.

**25. Os passos do "Explique" parecem botões** (`c2` e `c3`)
- **Hoje:** "1. Gravar ou escrever", "2. Revisar texto" e "3. Ver retorno do Stu" são pílulas com borda, iguais a filtros, e convidam ao toque.
- **Regra:**
  - vira uma linha só de indicador, como a da ponte: "Passo 1 de 3 · Gravar ou escrever", em 14/20 800 `#5E6A85`, com os traços da spec 05;
  - não é tocável;
  - o leitor de tela lê "Passo 1 de 3: Gravar ou escrever".
- **Onde:** as três plataformas.

**26. O alto do mapa: "•••" na web e botões no app** (web `d2` e `51`; app `d2` e `51`)
- **Regra:** nas três plataformas, como o app já faz:
  - "Compartilhar" (secundário, com ícone) e a engrenagem de 48 px abaixo do título, com os 48 px da decisão do dono de 19/11, como no app;
  - "Compartilhada" quando a trilha já tem link;
  - o "•••" sozinho no alto do mapa da web sai, porque esconde as duas ações mais usadas;
  - "Postar no meu perfil" sai do alto do mapa e fica nos cartões de Minhas trilhas e na folha de Compartilhar; "Apagar" fica nas configurações (a engrenagem), como no app;
  - com o texto a 150%, o botão e a engrenagem podem quebrar para duas linhas, e o cabeçalho cresce. Nada é cortado nem fica com reticências.
- **Onde:** web, para igualar o app.

**27. "De onde veio esta ideia" só no app, na ponte** (app `b3` e `b6`; web `b3` e `b6`)
- **Regra:** nas lições feitas de material, a ponte mostra o recolhível "De onde veio esta ideia" (a citação do material) depois do cartão do passo e antes de "Voltar ao exercício", fechado, nas três plataformas. Ele reforça o momento a da demo. Lição sem material não o mostra.
- **Onde:** web, para igualar o app.

### P2

**28. Os botões tracejados do material** (`a2`)
- **Hoje:** "Escolher arquivo" e "Usar a câmera" são tracejados, o desenho de área de soltar, que não existe no celular e parece rascunho.
- **Regra:** até 767 px, os dois viram botões secundários comuns. A área tracejada de soltar arquivo fica só na web a partir de 768 px.

**29. Texto do convite do "Explique"**
- **Regra:** "Explique a ideia desta lição como se ensinasse um amigo e dê um exemplo seu. O Stu aponta o que fez sentido e propõe uma situação nova." Sai "o mascote do Studoo", que a pessoa já conhece. É um texto do contrato.

**Próximo:** o Android completo da rodada nova (run 44920181903) e a matemática no aparelho, quando houver captura nativa.

## Decisões sobre a banca do Mobile & QA (lote 1, 21/11)

**30. Legenda com um símbolo que não está no desenho** (P1-4; exercício "Em qual ponto a reta corta o eixo y?", web e app)
- **Regra:**
  - a legenda só lista os símbolos que aparecem na figura;
  - no enunciado, o procurado não é desenhado, então a legenda não tem o item "procurado" com o círculo tracejado e fica só com a linha "C = ?", em `#9A5B00`, sem símbolo antes;
  - no retorno, entra "resposta", com o ponto verde;
  - vale para o plano, a reta numérica e a função (spec 15).
- **Onde:** é do motor, igual nas três plataformas.

**31. O estado do compartilhamento diferente no mapa e no Perfil** (P1-5; iPhone `05` e `51`)
- **Regra:** um estado só, curto, no botão do alto do mapa (item 26) e no selo do cartão de Minhas trilhas:
  - sem link: "Compartilhar";
  - link criado e aprovado: "Compartilhada";
  - à espera da revisão da equipe: "Em revisão", no selo neutro da spec 14;
  - recusada: "Não publicada", no selo âmbar da spec 14.
  O texto longo ("Em revisão pela equipe do Studoo. Por enquanto, só você vê.") fica só no Perfil e na folha de compartilhar.
- **Onde:** as três plataformas.

**32. "Compartilhar" e "postar" se confundem no Perfil** (P1-6; iPhone `51` e `55`)
- **Regra:** os dois termos ficam, cada um com um sentido:
  - **compartilhar** é ter um link: só quem recebe o link abre;
  - **postar** é aparecer no perfil.
- **Textos novos** (contrato `perfil`):
  - o título da seção "Trilhas que você compartilha (N)" passa a "Trilhas com link (N)", com a linha "Só quem tem o link abre. Para aparecer no seu perfil, use “Postar trilha no perfil”.";
  - "Seu perfil público", quando vazio, passa a "Privado: nenhuma trilha está postada no seu perfil. Para aparecer nele, use “Postar trilha no perfil”.".
- **Onde:** as três plataformas.

**33. O visitante sem a navegação no site** (P1-3; site publicado, 390 e 768)
- **Regra:**
  - o visitante tem a mesma navegação da conta: a cápsula de abas embaixo até 1023 px (Minhas trilhas, Nova trilha, Explorar quando a comunidade está ligada, Perfil) e a lateral a partir de 1024 px;
  - entre 768 e 1023 px, a web usa a cápsula embaixo, como no celular, e não os links no alto;
  - o Perfil do visitante é a versão de conta temporária, já existente.
  - **Foco na primeira tela sem trilha** (decisão de 23/11, conferida em `90c7f79`):
    - até 1023 px, o pedido não pega o foco sozinho, e o foco vai para o título, como nas outras telas. Assim a cápsula aparece, e a primeira tela fica igual ao app, que não tem autofoco;
    - no celular, o foco automático nem abria o teclado (o navegador só abre com um toque), então não se perde nenhum passo;
    - a partir de 1024 px, e com rascunho salvo, o foco continua no campo;
  - **No tablet**, o cartão "Próxima lição" do mapa e a barra de salvar do Perfil ficam 12 px acima da cápsula, como no celular.
- **Onde:** web, para igualar o app.

**34. O cabeçalho da proposta da trilha** (P2-9; app `01-aprender-funcoes-trilha-pronta` × web; sobe para P1, porque é a tela do primeiro contato)
- **Regra:** nas três plataformas, como a web:
  - o botão de voltar ao pedido, de 44 px, à esquerda;
  - o nome da trilha em 17/22 800 `#0B1B5C`, até 2 linhas e sem reticências (com 3 linhas ou mais, o tamanho cai para 15/20);
  - embaixo, a faixa "Proposta pronta: N lições em M partes".
  O objetivo do pedido não aparece no alto.
- **Onde:** o app, para igualar a web. Substitui o item 12.

A captura da web da proposta (`01-aprender-funcoes-trilha-pronta`) confirma de novo os itens 1 (a tela no troféu) e 13 (cenário gigante na web).

## Conferência do lote 2 na web (Web & API, `34f542d`, 23/11)

Capturas antes e depois no Chromium, com servidor local e IA falsa (não é o site publicado).
- **Itens 13 a 21 conferidos e aprovados:**
  - enfeites do mapa pequenos e dos lados;
  - sem a barra da marca no mapa até 767 px, com o selo na linha de "Sua trilha";
  - a pílula "1º";
  - só o tema na capa e "Exemplo" na linha de informações;
  - a navegação lateral com um estilo só e a seleção em `#E9E7FF` com `#1D4ED8`;
  - a política do Studoo só em "Ajuda";
  - "Excluir conta" depois de "Sair", com borda vermelha;
  - a coluna do Perfil estreita.
- **O item 22** não foi feito, e está certo: depende de a entrada levar o progresso do visitante (spec 17, mudança 3, adiada).
- **Ainda falta:** o "•••" sozinho no alto do mapa. Ele é do item 26 (lote 3), que não estava neste lote.
- **Nota da conferência:** na lateral, a lista de trilhas sob "Minhas trilhas" repete nomes iguais nas capturas. São dados sintéticos com trilhas duplicadas, não defeito da tela.

## Conferência do lote 3 na web (Web & API, `54c8b76`, 23/11)

Capturas antes e depois no Chromium, com servidor local e IA falsa (não é o site publicado), a 390, 320, 768, 1280 e 390 com 150%. Os itens 24 a 28 estão aprovados:
- **24:** o rodapé do acerto fica numa linha de 64 px com o "Explique" aberto (era 157), e volta inteiro quando ele fecha;
- **25:** "Passo 1 de 3 · Gravar ou escrever" numa linha, sem nada tocável;
- **26:** no alto do mapa, "Em revisão" (o estado curto do item 31) e a engrenagem, sem o "•••";
- **27:** "De onde veio esta ideia" fechado, antes de "Voltar ao exercício", e ausente na lição sem material;
- **28:** botões secundários comuns até 767 px e a área tracejada a partir de 768.

O item 29 (o texto do convite do "Explique", sem "o mascote do Studoo") ainda aparece com o texto antigo nas capturas. Ele é do contrato.

## Item 35 (P1, para o build depois da página): a ação principal da tela do material escondida (24/11)

**Achado do Mobile & QA:** na tela do material do app (APK do build 4, Android 1080 × 2400), "Criar trilha deste material" fica inteiro atrás da barra de baixo, que é opaca, na primeira vista. O botão está em [106, 2152]–[976, 2289], e a barra em [42, 2153]–[1038, 2316]. Ele só aparece rolando até o fim, sem nenhuma pista. Antes de escolher o material, "Experimentar com frações" tem o mesmo caso. Na web em 390, "Criar trilha deste material" também só aparece depois das três páginas da prévia, sem pista. Ele não fica atrás da cápsula, porque a web tem a reserva do fim da rolagem. Antes de escolher, a web mostra as três opções na primeira vista.

**Regra geral** (vale para todas as telas, nas três plataformas): nenhum elemento tocável fica inteiro atrás da cápsula ou da barra de baixo na primeira vista. Quando a ação principal de uma tela fica abaixo da dobra, ou ela vira ação presa (spec 05, "Ações presas das telas de topo"), ou aparece a pílula "Ver mais abaixo", que já existe na aula.

**Na tela do material:**
- **Com o material lido (a prévia):** "Criar trilha deste material" é a ação presa da tela.
  - Ela fica 12 px acima da cápsula, com as margens de 16, até 480 px de largura, e sempre à vista enquanto a prévia está na tela.
  - "Remover material" continua no fim do conteúdo, no fluxo.
  - O fim da rolagem reserva a altura da ação presa mais 12, para a última página da prévia não ficar atrás dela.
  - Com o teclado aberto (quando houver campo), a ação volta ao fluxo, como nas outras telas.
- **Antes de escolher o material:** "Escolher arquivo", "Usar a câmera" e "Experimentar com frações" cabem na primeira vista em 390 × 844.
  - O alto da tela fica mais compacto: o Stu com 56, o título em 24/30 e o subtítulo em 15/22.
  - O aviso "Uma IA vai ler seu material…" fica numa linha, com "Saiba mais".
  - Em telas mais baixas (360 × 640), se a última opção ficar abaixo da dobra, entra a pílula "Ver mais abaixo".
- **Onde:** app e web, iguais (a web ganha a ação presa na prévia); nada muda na spec 07.
- **Aceite:** em 390 × 844, no Android, no iPhone e na web:
  - antes de escolher, as três opções à vista;
  - com a prévia, "Criar trilha deste material" à vista sem rolar, acima da barra;
  - em 360 × 640, a pílula aparece quando algo tocável fica abaixo da dobra.
