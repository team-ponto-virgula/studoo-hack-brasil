# Plano da Fita — situação em 28/11/2026

A base da Fita está nos commits de `design/fita-app`. Use `git diff origin/main HEAD` para ver as mudanças já commitadas sobre a main. A Fita também chegou às quatro telas da Jornada Azul (#153, de 25/11) na web e no app. O aceite de paridade exige os pares de captura em 390×844 e 360×800. [Contrato visual e de movimento](DIRECAO-FITA.md) · [Regras do projeto](../REGRAS-DO-PROJETO.md)

## Jornada de estudo

**Decisão vigente de Miguel em 28/11/2026.** O pedido e o mapa seguem o protótipo B. A WCAG 2.2 AA é obrigatória. Quando o DOM em ordem visual, um nome acessível, texto para leitor de tela ou uma região viva bastam, o ajuste é feito nesses recursos, mesmo que exija refatoração. Permanecem as correções de contraste, foco, tamanho do alvo e visibilidade da ação.

| Tela | Web | App | Entrega ou pendência da tela |
|---|---|---|---|
| Nova trilha | Feita | Feita | Em 28/11 entrou a ordem do `s1-b` para a tela e o foco. Primeiro vem o ingresso com “Tenho um material” no canhoto, depois as fitas e “Montar minha trilha”. A fala do Stu fica só para o leitor de tela. O rodapé “Outros caminhos” reúne as entradas por link e pela comunidade, quando disponíveis, e a ação sublinhada “Ver como funciona”. A P38 registra as diferenças do marca-texto e do letreiro. |
| Material e recorte | Feita | Feita | Foto ou arquivo em bilhete, com prévia e escolha do trecho. |
| Diagnóstico | Feita | Feita | Ingresso preenchido com o objetivo sob o olho “SEU PEDIDO”. Na abertura, o convite para responder fica no canhoto, depois do picote. |
| Criação ao vivo | Feita | Feita | Impressora, lições saindo linha por linha, contador e Stu. |
| Prévia da proposta | Bilhetes feitos | Bilhetes feitos | Em 28/11, cada lição ganhou um bilhete ligado ao nó, com miniatura, olho “LIÇÃO 0X”, título e resumo sempre à vista. A leitura dispensa toque. O aceite das poses da miniatura está em aberto. |
| Criações em curso e retomada | Feita | Feita | A faixa do bilhete segue o tom do aviso nas duas plataformas. Verde para pronta, ouro para neutro e rosa para erro. |
| Mapa e próxima lição | Base feita | Base feita | Fita com assunto impresso, etiqueta da lição atual, cabeçalho com contagem e bilhete de retomada. Só o leitor de tela recebe a confirmação “Progresso salvo”, a fala do Stu, “Parte 1”, o andamento de cada parte, o estado do compartilhamento e o bloqueio do nó. A região viva anuncia o salvamento. Os nomes acessíveis identificam o estado do compartilhamento e os nós bloqueados. O desenho segue o B, sem cadeado. |
| Minhas trilhas com trilhas | Feita | Feita | Pilha tocável, carta azul do próximo passo e bilhete abaixo dela com a meta diária, “Próxima” e “Meu caminho” quando disponíveis. “Nova trilha” tem borda tracejada e apagar exige confirmação. |
| Minhas trilhas vazia | Feita | Feita | Convite em bilhete branco com `stu-pilha`, picote e botão para criar a primeira trilha. |
| Aula, explicação e exemplos | Feita | Feita | Fio de contas, pergunta grande, bilhetes e editor de código nos exemplos. Stu parado durante a leitura. |
| Múltipla escolha e V/F | Feita | Feita | Opções em relevo, letra mono, seleção e retorno. Desde 28/11, a dica de teclado da aula web fica só para o leitor de tela. Atalhos de um caractere só respondem com foco no exercício de escolha (WCAG 2.1.4). |
| Lacuna e resposta aberta | Feita | Feita | Campo na tinta e cor de retorno. Lacuna admite carimbo. A aberta recebe a correção em texto. |
| Associar e ordenar | Feita | Feita | Pares identificados por cor e linhas reordenáveis com relevo. |
| Resposta certa e errada | Feita | Feita | Bilhete com faixa verde ou ouro, reação do Stu no painel e carimbo nos formatos previstos. |
| Ponte de reforço | Feita | Feita | Tábuas, etapa em mono e rodapé tracejado. |
| Ensine ao Stu e voz ao vivo | Feita | Feita | Etapas do ensino, caderno e onda de voz na tinta. |
| Resolva comigo | Feita | Feita | Selos de turno, realce de “Sua vez” e picote no passo feito. |
| Conclusão da lição | Feita | Feita | Recibo com números, picote, próxima lição e código de barras. |
| Conclusão da trilha | Feita | Feita | Recibo com dados da última lição e resumo da trilha. |

**Histórico de 28/11/2026.** A decisão anterior punha o botão antes das fitas e a fala do Stu acima do ingresso. Dela vinha a pendência de exibir a fala também nas janelas do app de até 700 dp. No mapa, o plano previa conferir visualmente o salvamento, a fala, a numeração e o andamento desde a primeira parte, o estado do compartilhamento e o cadeado. Miguel substituiu essas duas decisões no mesmo dia. Os critérios de aceite vigentes estão abaixo.

## Comunidade, perfil e conta

| Tela | Web | App | Entrega |
|---|---|---|---|
| Explorar, busca e novidades | Feita | Feita | Cartões com etiqueta mono, seletor em ouro, entrada da lista em sequência e vazio tracejado. |
| Prévia de trilha recebida | Feita | Feita | Cartão de quem compartilhou, lições e ação para estudar. |
| Perfil público e seguir | Feita | Feita | Cabeçalho em bilhete com avatar, ação de seguir e grade de trilhas. |
| Compartilhar e postar no perfil | Feita | Feita | Folha com link contornado, escolhas de visibilidade e divisórias entre as trilhas. |
| Perfil e editor | Feita | Feita | Seções em bilhete, links em pilha leve e formulário com ação de salvar. |
| Privacidade e excluir conta | Feita | Feita | Preferências no perfil e confirmação de exclusão. A política pública abre como página web. |
| Configurações da trilha e som | Feita | Feita | Seções contornadas e linhas do som separadas por tracejado. |
| Bloquear e denunciar | Feita | Feita | Lista de pessoas bloqueadas e bilhetes de seleção de motivo. |
| Ajuda, suporte e feedback | Feita | Feita | Links no perfil. O suporte público reúne formulário, aviso e protocolo. O app abre o atendimento no navegador. |

## Acesso e primeira vez

| Tela | Web | App | Entrega |
|---|---|---|---|
| Abertura | Feita | Feita | “Óculos em foco” sobre o fundo de papel. |
| Boas-vindas | Feita | Feita | Três quadros, marca-texto na segunda linha do título, exemplo em bilhete com olho mono e indicador ouro no quadro atual. |
| Onboarding do primeiro estudo | Feita | Feita | Objetivo e meta em dois passos, com olho mono, título marcado e segmentos de avanço em ouro. As opções entram como bilhetes em sequência. |
| Meta diária | Feita | Feita | A opção escolhida destaca o número em ouro. O progresso do dia tem barra ouro contornada e acompanha “Próxima” no bilhete abaixo da carta da frente. |
| Primeira vitória | Feita | Feita | Cabeçalho próprio com Stu, título e frase acima do recibo nas duas plataformas. O recibo dispensa o espaço reservado ao Stu e traz os números da primeira lição. |
| Apresentação | Feita | Feita | Passos ilustrados em bilhetes e conta ouro no passo atual. |
| Entrar e provedores disponíveis | Feita | Feita | Ingresso com `stu-bilhete`, divisor de e-mail e canhoto de links. |
| Cadastro com código | Feita | Feita | Ingresso nas etapas de e-mail e confirmação. |
| Recuperar senha | Feita | Feita | Ingresso de recuperação, aviso do código e ação da etapa. O picote dos formulários de acesso segue a P39. |
| Aceite da IA | Feita | Feita | Provedores em bilhetes e rodapé com divisória tracejada. |
| Visitante e demonstração | Base aplicada | Base aplicada | Acesso de visitante destacado e avisos com os componentes comuns. |

## Sistema e escopo

| Frente | Responsável da rodada | Entrega |
|---|---|---|
| Sistema e integração | Claude Code | Tokens, título, olho, marca-texto, botão e campo. Barra encostada do protótipo B com “+” em Nova trilha, ações presas, avisos, confirmações, menus e estados comuns. |
| Pedido e criação | Prensa | Ingresso, fitas de ideias, impressora e prévia. |
| Trilha | Rumo | Mapa, retomada e pilha. |
| Aula | Lacre | Fio de contas, carimbo, painel e recibo. |
| Conta e comunidade | Vitrine | Acesso, apresentação, perfis, Explorar, suporte e configurações. |
| Mascote | Codex | Cinco poses oficiais disponíveis na web e no app — bilhete, impressora, marca-texto, carimbo e pilha. |

**Fechamento de 28/11/2026.**

- **Ações de texto.** A Fita usa tinta e sublinhado de 2 px na web. No hover, o traço engrossa em ouro sob as letras. Duas ou mais ações ficam numa linha centrada que quebra quando falta espaço (`.acoes-texto` na web e `estilos.acoesTexto` no app).
- **Erros.** O aviso no fluxo (`.aviso-erro`) é um bilhete branco com contorno e degrau na tinta e faixa rosa à esquerda. O cartão comum (`.estado-erro`) usa o mesmo desenho e acrescenta o Stu.
- **Poses da prévia.** Miguel escolheu o catálogo fixo `assunto-<chave>` pelo custo de gerar poses por lição em produção. A IA escolhe a chave opcional `assunto` na linha da lição. Sem chave válida, `assuntoDaLicao` procura palavras da lição e depois da trilha. Se nenhuma corresponder, entra o glifo.

A página pública `/conheca` recebeu a pele Fita em 29/11 (`src/app/conheca/conheca-fita.css`): só cor, contorno, sombra e letra, sem mudar textos, ordem nem demonstrações. As capturas do app dentro dos celulares da página ainda são as do build 4, anteriores à Fita, e esperam uma rodada nova de capturas nativas. Os e-mails ficam fora desta rodada. A moderação da equipe recebe somente o sistema-base.

## Verificação e entrega em aberto

- **Mapa da trilha salva.** A chave `assunto` ainda não é persistida no banco. A persistência e o uso das poses ao reabrir uma trilha ficam para depois.
- **Miniaturas da prévia.** Na leitura de 28/11, os bilhetes web e app ainda desenhavam diretamente o glifo de livro ou revisão. A ligação ao catálogo precisa ser conferida na candidata com uma lição de assunto reconhecido e outra sem correspondência. As quatro verificações de `assuntoDaLicao` passaram para chave válida, palavras da lição, palavras da trilha e ausência de correspondência.
- **Pedido e mapa.** Comparar a ordem do pedido com o `s1-b` e percorrê-la pelo teclado e pelo leitor de tela. No mapa, conferir o anúncio de salvamento após a sincronia, a leitura da fala do Stu e das partes, o estado do compartilhamento e o bloqueio no nome do nó. Conferir também o contraste, o foco, os alvos de toque e a ação visível na web e no app.
- **Paridade de tela.** Conferir nas capturas pareadas o convite de Minhas trilhas vazia, o bilhete de retomada sob a carta da frente e a distância entre o cabeçalho da primeira vitória e os números do recibo.
- **Capturas.** A spec 07 registra capturas web de navegação, contas, aula e conclusão. Para fechar a rodada, confrontar os pares web/app em 390×844 e 360×800, incluindo os estados vazios, o teclado, o mapa rolado e o movimento reduzido. Obter as capturas nativas pelo fluxo “Capturas nativas”. [Registros P38–P40](../specs/07-paridade-web-mobile.md)
- **Integração.** Na conferência focada de 28/11, passaram 17 de 18 casos de pedido, diagnóstico, impressora e aula. O teste do recuo do campo procurou LF literal no CSS com CRLF no Windows. A mesma asserção passou no CSS do Git com LF. Falta registrar o resultado consolidado dos tipos e das suítes rápidas para a revisão integrada.
- **Aparelho.** A conferência em Android físico de teclado, TalkBack, fontes e desempenho continua aberta conforme as regras do projeto.
- **Publicação em 28/11.** Miguel delegou o fechamento da entrega. O número do build e o resultado da conferência em iPhone entram após o EAS e a instalação pelo TestFlight. [Roteiro do build Fita](../beta/BUILD-FITA-28NOV.md)
