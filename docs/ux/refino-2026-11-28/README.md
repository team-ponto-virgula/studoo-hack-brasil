# Refino de UI e UX: Jornada Azul + onboarding e login (28/11/2026)

Este refino parte do design novo do Miguel (#96 Jornada Azul e #97 onboarding e retenção) e segue a issue #116: ajustes pequenos, um por commit ou por grupo curto de commits, cada um com captura de antes e depois. A prioridade foi o caminho da demo da #118: "Experimentar sem conta" → criar a trilha → primeira lição → exercício → reforço → Explique ao Stu.

- **Branches:** `design/refino-jornada-azul` (Jornada Azul + AR8) e `design/refino-onboarding` (a anterior + #97 + o refino de acesso e primeiro estudo). As branches do Miguel não foram alteradas.
- **Escopo:** só visual e texto. Login, sessão, Google e Apple não mudaram de lógica.
- **Fora daqui:** nenhum PR foi aberto e a main não entrou nestas branches. A integração é do Lead.

## Telas e fluxos: o que melhora em cada um

| Tela ou fluxo | O que melhora | Onde | Ajuste |
| --- | --- | --- | --- |
| Boas-vindas (3 telas) | Mesmo título, corpo e botão do resto do produto (Quicksand, Nunito, botão com degrau). A seta fica junto do rótulo, e "Já tenho conta" passa a parecer ação. Em 360 o título mantém 30/38, sem tamanho especial. | Web e app | A |
| Entrar: e-mail e senha | Campo com borda visível (1,5) e foco com anel azul; botão principal do sistema; "Continuar com Google" com borda de campo; erros no vermelho do sistema. | Web e app | A |
| "Experimentar sem conta" no login | Aparece como ação (azul, peso forte) em vez de texto cinza. É a entrada do júri na demo. | Web e app | C |
| "Experimentar sem conta": recusa por limite | A mensagem de limite deixa de parecer mais um parágrafo e vira erro (vermelho do sistema, peso forte), com a saída no próprio texto. | Web | C |
| Links do acesso no celular | O realce de toque não fica mais preso depois de tocar (o realce só existe com ponteiro). | Web | D |
| Criar conta: e-mail, código e senha | Mesmos campos, botão e tipografia do login. | Web e app | A |
| Primeiro estudo: objetivo | Título, campo e ações na Jornada Azul; a barra de progresso ganha espessura legível; erro de objetivo curto no padrão de erro do sistema. | Web e app | B |
| Primeiro estudo: meta do dia | Opções com o degrau dos cartões da Jornada Azul e a opção escolhida em névoa azul; "Voltar" e "Mais tarde" com hierarquia clara. | Web e app | B |
| Primeira vitória | Título na fonte de título, placa da meta com a borda e o fundo de destaque, botão do sistema com seta junto do rótulo, "Ver meu caminho" e "O que você praticou" com peso de ação. | Web e app | B |
| "Continuar primeiro estudo" e "Meta de hoje" | Mesmo peso e cor das outras ações de texto do app. | App | B |
| Diagnóstico: "Por onde começamos?" | Título, pedido da pessoa e explicação voltam a ter respiro (estavam colados, regressão herdada da Jornada Azul). Vale também para o estado de geração indisponível. | Web | E |
| Aula: aviso "Música de fundo ligada." | O aviso não cobre mais a ação no retorno do Explique: a barra do alto ganha fundo atrás do aviso. Só quando o aviso está sobre a barra parada, não quando ele está no fluxo. | App (a web já fazia) | F |
| Produto inteiro | Um só sistema tipográfico. A Inter sai do site (350 KB a menos) e do app (876 KB a menos). | Web e app | G |

## Ajustes, commits e capturas

Cada grupo vira um PR pequeno. A ordem sugerida é a da tabela. Os commits estão em `design/refino-onboarding`.

| Ajuste | Commits | Depende de | Capturas (`capturas/`, em 390 e 360) |
| --- | --- | --- | --- |
| **F. AR8: aviso da música na aula (app)** | `31655c88`, `8a418c73` | #96 | Sem par visual; ver "O que não foi verificado" |
| **E. Respiro no diagnóstico (web)** | `5edbcb35` | #96 | `web-por-onde-comecamos`, `web-diagnostico-indisponivel` |
| **B. Primeiro estudo, meta e primeira vitória** | `62361bdf` (web), `54d90d95` (app) | #96 e #97 | `web-objetivo`, `web-objetivo-erro`, `web-meta`, `web-primeira-vitoria`, `app-objetivo`, `app-objetivo-erro`, `app-meta`, `app-primeira-vitoria` |
| **A. Acesso e boas-vindas** | `31244113`, `7b43f10a` (web), `ddb4336d` (app) | #96, #97 e B (paleta em `onboarding-visual.ts`) | `web-boas-vindas-1..3`, `web-login-email`, `web-login-email-erro`, `web-login-senha`, `web-login-senha-erro`, `web-cadastro-email`, `web-cadastro-codigo`, `web-cadastro-senha`, e os `app-` de mesmo nome (no app, só `app-cadastro-email` do cadastro) |
| **C. "Experimentar sem conta"** | `6c6ce5df` (web), `c0540d06` (web e app) | A | `web-sem-conta-dialogo`, `web-sem-conta-limite`, `app-sem-conta-aviso`, `app-sem-conta-limite`, e o link nos pares de login |
| **D. Realce de toque (web)** | `9f78c2c4` | A | Não aparece em captura parada |
| **G. Sai a fonte Inter** | `198f862e` | A e B (antes deles as telas ainda pedem Inter) | Os pares de A e B já mostram a troca de fonte |

Três avisos para quem integrar:

1. **Nenhum destes commits chega sozinho à main.** #96 e #97 não estão na main. F e E precisam só do #96. O resto precisa também do #97.
2. **O arquivo `tests/onboarding-jornada-azul.test.mjs` é compartilhado** por B, C, D, G e E. Fora da ordem acima, o conflito aparece só nele e é de juntar blocos.
3. `b9700bd9` é o merge que junta o #97 à Jornada Azul nesta branch. Não é ajuste.

## Tipografia: decisão

O onboarding e o login passam a usar Quicksand nos títulos e Nunito no corpo, com os tokens da Jornada Azul (`packages/contratos/src/jornada-azul.ts`). A Inter sai.

Motivo: a pessoa cruzava duas linguagens no primeiro minuto. As telas de entrada usavam Inter com botão liso, e a primeira lição já vinha em Quicksand e Nunito com botão em degrau. Manter as duas custava uma terceira família de fonte em cada plataforma e fazia o produto parecer dois. A escala de título do onboarding (30/38, peso 700) foi mantida, só a família mudou.

`VISUAL_ONBOARDING` (`packages/contratos/src/onboarding-visual.ts`) continua sendo a fonte das medidas do onboarding nas duas plataformas, agora com as cores da Jornada Azul.

## Telas que mudaram na main e na Jornada Azul: o que fica

A main andou enquanto o design novo estava em rascunho. Para cada tela que mudou dos dois lados, a decisão é manter o **comportamento da main** e aplicar a **aparência da Jornada Azul** (tokens, tipografia e botão do sistema).

| Tela | Na main | Decisão |
| --- | --- | --- |
| Conclusão da lição (#101) | Conquistas e ações fixas no rodapé | Fica a estrutura da main. As ações usam o botão da Jornada Azul. |
| Abertura da lição (#109) | "Abrindo a lição…" quando passa de 2 s | Fica o estado de espera da main. |
| Troca de tela | Entrada com direção; voltar etapa entra pela esquerda | Fica a main, com as durações dos tokens. |
| Rótulos e Perfil | Rótulos unificados; Perfil ligado à retomada | Fica a main. |
| Ensine ao Stu (spec 19, L1) | Tela refeita | Fica a main. |
| Diagnóstico ("Por onde começamos?") | Stu no topo, rótulo "Seu pedido", espera viva | Fica a main. A regra de `5edbcb35` em `pedido.css` é a mesma linha da main, então ali basta ficar com a versão da main. |

Arquivos de conflito tocados aqui, sempre só em estilo: `src/app/pedido.css` (uma regra, igual à da main), `apps/mobile/src/estudo.tsx` (estilos do primeiro passo e da meta) e `apps/mobile/src/cadastro.tsx` (cores e fonte pelo tema).

## Paridade web e app

O refino não cria diferença nova entre o site e o app. Uma divergência que já existia fica registrada como pendência, não como diferença aceita: a confirmação do "Experimentar sem conta" é um diálogo no site e um aviso na própria tela no app.

## Pendências

1. **Boas-vindas sem entrada de visitante (site e app).** Quem chega pela primeira tela precisa ir até o login para achar "Experimentar sem conta". Recomendo um link nas boas-vindas. Precisa de código de navegação, então ficou fora deste refino. Para o júri, o caminho seguro é mandar o link do login.
2. **Limite do visitante.** São 20 por rede a cada 15 minutos e 120 por hora no total. Um júri atrás da mesma rede pode esbarrar nele. Recomendo subir o limite durante a avaliação.
3. **Diagnóstico com IA indisponível.** A mensagem "A geração está indisponível agora" sai como texto comum. A main trata esse caso na demo (PR #147). Fica a main.
4. **Aula, etapa 1.** Sobra uma faixa vazia onde depois aparece "Etapa anterior".
5. **Aviso "Música de fundo ligada."** Nas primeiras telas ele fica por cima do conteúdo e chega a cobrir "Continuar primeiro estudo" no app.
6. **Recuperar senha (site)** usa outra moldura de página. O arquivo é de conflito e ficou como está.
7. **"Por onde começamos?" dentro do primeiro estudo:** o título fica perto do logo.

### Mapa e retomada (proposta, sem código)

No dia seguinte, a pessoa abre o caminho e precisa achar "Começar" no meio do mapa, e a meta do dia está pequena no cabeçalho. Proposta: um cartão único acima do mapa com "Continuar: nome da próxima lição", a meta de hoje no mesmo cartão e um botão do sistema. O mapa continua abaixo, para quem quer explorar.

## Capturas de antes e depois

Cada imagem traz o antes à esquerda e o depois à direita, com a branch, o commit e a plataforma escritos nela. Abaixo aparece a de 390×844; a de 360×800 está no link de cada item.

### A. Acesso e boas-vindas

**Boas-vindas, tela 1 (web)** · [360×800](capturas/web-boas-vindas-1-360.png)

![Boas-vindas, tela 1 (web): antes e depois em 390×844](capturas/web-boas-vindas-1-390.png)

**Boas-vindas, tela 2 (web)** · [360×800](capturas/web-boas-vindas-2-360.png)

![Boas-vindas, tela 2 (web): antes e depois em 390×844](capturas/web-boas-vindas-2-390.png)

**Boas-vindas, tela 3 (web)** · [360×800](capturas/web-boas-vindas-3-360.png)

![Boas-vindas, tela 3 (web): antes e depois em 390×844](capturas/web-boas-vindas-3-390.png)

**Boas-vindas, tela 1 (app, prévia no navegador)** · [360×800](capturas/app-boas-vindas-1-360.png)

![Boas-vindas, tela 1 (app, prévia no navegador): antes e depois em 390×844](capturas/app-boas-vindas-1-390.png)

**Boas-vindas, tela 2 (app, prévia no navegador)** · [360×800](capturas/app-boas-vindas-2-360.png)

![Boas-vindas, tela 2 (app, prévia no navegador): antes e depois em 390×844](capturas/app-boas-vindas-2-390.png)

**Boas-vindas, tela 3 (app, prévia no navegador)** · [360×800](capturas/app-boas-vindas-3-360.png)

![Boas-vindas, tela 3 (app, prévia no navegador): antes e depois em 390×844](capturas/app-boas-vindas-3-390.png)

**Entrar: e-mail (web)** · [360×800](capturas/web-login-email-360.png)

![Entrar: e-mail (web): antes e depois em 390×844](capturas/web-login-email-390.png)

**Entrar: e-mail com erro (web)** · [360×800](capturas/web-login-email-erro-360.png)

![Entrar: e-mail com erro (web): antes e depois em 390×844](capturas/web-login-email-erro-390.png)

**Entrar: senha (web)** · [360×800](capturas/web-login-senha-360.png)

![Entrar: senha (web): antes e depois em 390×844](capturas/web-login-senha-390.png)

**Entrar: senha com erro (web)** · [360×800](capturas/web-login-senha-erro-360.png)

![Entrar: senha com erro (web): antes e depois em 390×844](capturas/web-login-senha-erro-390.png)

**Entrar: e-mail (app, prévia no navegador)** · [360×800](capturas/app-login-email-360.png)

![Entrar: e-mail (app, prévia no navegador): antes e depois em 390×844](capturas/app-login-email-390.png)

**Entrar: e-mail com erro (app, prévia no navegador)** · [360×800](capturas/app-login-email-erro-360.png)

![Entrar: e-mail com erro (app, prévia no navegador): antes e depois em 390×844](capturas/app-login-email-erro-390.png)

**Entrar: senha (app, prévia no navegador)** · [360×800](capturas/app-login-senha-360.png)

![Entrar: senha (app, prévia no navegador): antes e depois em 390×844](capturas/app-login-senha-390.png)

**Entrar: senha com erro (app, prévia no navegador)** · [360×800](capturas/app-login-senha-erro-360.png)

![Entrar: senha com erro (app, prévia no navegador): antes e depois em 390×844](capturas/app-login-senha-erro-390.png)

**Criar conta: e-mail (web)** · [360×800](capturas/web-cadastro-email-360.png)

![Criar conta: e-mail (web): antes e depois em 390×844](capturas/web-cadastro-email-390.png)

**Criar conta: código (web)** · [360×800](capturas/web-cadastro-codigo-360.png)

![Criar conta: código (web): antes e depois em 390×844](capturas/web-cadastro-codigo-390.png)

**Criar conta: senha (web)** · [360×800](capturas/web-cadastro-senha-360.png)

![Criar conta: senha (web): antes e depois em 390×844](capturas/web-cadastro-senha-390.png)

**Criar conta: e-mail (app, prévia no navegador)** · [360×800](capturas/app-cadastro-email-360.png)

![Criar conta: e-mail (app, prévia no navegador): antes e depois em 390×844](capturas/app-cadastro-email-390.png)

### B. Primeiro estudo, meta e primeira vitória

**Primeiro estudo: objetivo (web)** · [360×800](capturas/web-objetivo-360.png)

![Primeiro estudo: objetivo (web): antes e depois em 390×844](capturas/web-objetivo-390.png)

**Primeiro estudo: objetivo curto demais (web)** · [360×800](capturas/web-objetivo-erro-360.png)

![Primeiro estudo: objetivo curto demais (web): antes e depois em 390×844](capturas/web-objetivo-erro-390.png)

**Meta do dia (web)** · [360×800](capturas/web-meta-360.png)

![Meta do dia (web): antes e depois em 390×844](capturas/web-meta-390.png)

**Primeira vitória (web)** · [360×800](capturas/web-primeira-vitoria-360.png)

![Primeira vitória (web): antes e depois em 390×844](capturas/web-primeira-vitoria-390.png)

**Primeiro estudo: objetivo (app, prévia no navegador)** · [360×800](capturas/app-objetivo-360.png)

![Primeiro estudo: objetivo (app, prévia no navegador): antes e depois em 390×844](capturas/app-objetivo-390.png)

**Primeiro estudo: objetivo curto demais (app, prévia no navegador)** · [360×800](capturas/app-objetivo-erro-360.png)

![Primeiro estudo: objetivo curto demais (app, prévia no navegador): antes e depois em 390×844](capturas/app-objetivo-erro-390.png)

**Meta do dia (app, prévia no navegador)** · [360×800](capturas/app-meta-360.png)

![Meta do dia (app, prévia no navegador): antes e depois em 390×844](capturas/app-meta-390.png)

**Primeira vitória (app, prévia no navegador)** · [360×800](capturas/app-primeira-vitoria-360.png)

![Primeira vitória (app, prévia no navegador): antes e depois em 390×844](capturas/app-primeira-vitoria-390.png)

### C. "Experimentar sem conta"

**Confirmação de visitante (web)** · [360×800](capturas/web-sem-conta-dialogo-360.png)

![Confirmação de visitante (web): antes e depois em 390×844](capturas/web-sem-conta-dialogo-390.png)

**Recusa por limite de visitante (web)** · [360×800](capturas/web-sem-conta-limite-360.png)

![Recusa por limite de visitante (web): antes e depois em 390×844](capturas/web-sem-conta-limite-390.png)

**Aviso de visitante (app, prévia no navegador)** · [360×800](capturas/app-sem-conta-aviso-360.png)

![Aviso de visitante (app, prévia no navegador): antes e depois em 390×844](capturas/app-sem-conta-aviso-390.png)

**Recusa por limite de visitante (app, prévia no navegador)** · [360×800](capturas/app-sem-conta-limite-360.png)

![Recusa por limite de visitante (app, prévia no navegador): antes e depois em 390×844](capturas/app-sem-conta-limite-390.png)

### E. Respiro no diagnóstico

**"Por onde começamos?" (web)** · [360×800](capturas/web-por-onde-comecamos-360.png)

!["Por onde começamos?" (web): antes e depois em 390×844](capturas/web-por-onde-comecamos-390.png)

**Diagnóstico com geração indisponível (web)** · [360×800](capturas/web-diagnostico-indisponivel-360.png)

![Diagnóstico com geração indisponível (web): antes e depois em 390×844](capturas/web-diagnostico-indisponivel-390.png)

## Como as capturas foram feitas

- Servidor local com banco local e IA de teste (trilha "Frações: do inteiro à soma"). Nada de produção.
- Mesmo estado e mesmo tamanho dos dois lados: 390×844 e 360×800, densidade 2, movimento reduzido.
- "Antes" é `feat/onboarding-retencao @ 2afd3994`. Nos pares do diagnóstico, "antes" é esta branch em `198f862e`, porque o defeito veio da Jornada Azul.
- Contas de captura com endereço de exemplo (`@example.test`) e código de confirmação lido da caixa de e-mail local.
- A recusa por limite do visitante é uma resposta simulada no navegador de teste (429, `limite_visitante`).
- **App: prévia no navegador (React Native Web). Não é aparelho, simulador nem emulador.** Para abrir a prévia, o roteiro de captura usou três adaptadores que não alteram o produto: o cofre do aparelho virou armazenamento do navegador, o foco de leitor de tela virou chamada sem efeito, e as chamadas ao endereço https de teste foram encaminhadas ao servidor local. As capturas em aparelho que a #116 pede ficam com Mobile & QA.

## Verificação

Rodado em `design/refino-onboarding @ 5edbcb35` (este README e as capturas não mudam código):

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` (raiz) | passou |
| `npx tsc --noEmit` em `apps/mobile` | passou |
| `npm run test:paridade` | 5 de 5 |
| `npm run test:movimento` | 6 de 6 |
| `npm run test:visitante-mobile` | 8 de 8 |
| `npm run test:estudio:interface` | 704 de 704 |
| `tests/onboarding-jornada-azul.test.mjs` (guarda do refino) | 10 de 10 |
| Suíte inteira: `node --env-file=.env --import tsx --test tests/*.test.mjs` | 1407 testes: 1393 passaram, 9 pulados, 5 falharam |

As 5 falhas são testes que chamam um servidor em `127.0.0.1:3000`, que não estava no ar nesta rodada (erro de conexão recusada, não de asserção): "login rejeita corpo inválido, domínio externo e senha errada com a mesma mensagem", "primeiro marco via HTTP com contas sintéticas", "sessão nativa HTTPS de 8 horas e progresso na conta web", "sessão obrigatória, saúde mínima e origem estrangeira recusada" e "trilha gerada ao vivo via HTTP com contas sintéticas". Nenhuma toca arquivo deste refino. Falta rodá-las com o servidor de pé.

## O que não foi verificado

- **App em aparelho.** Fontes carregadas no nativo, área segura, teclado, o botão oficial da Apple e o anel de foco dos campos (feito com sombra) precisam de aparelho ou simulador.
- **AR8** está coberto por teste (`tests/aviso-musica-fundo-mobile.test.mjs`), sem conferência visual em aparelho.
- **Realce de toque (D)** não aparece em captura parada. Conferir tocando num celular.
- **Integração com a main.** As decisões da tabela acima não foram aplicadas num merge.
- **Os 5 testes que precisam de servidor** (ver "Verificação") não rodaram de verdade.
