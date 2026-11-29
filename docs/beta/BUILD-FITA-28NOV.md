# TestFlight 0.1.0 — Fita no Studoo

Roteiro de 28/11/2026 para a conferência no iPhone. Ao instalar a candidata em **TestFlight → Studoo**, confira o número exibido no aparelho com o número retornado pelo EAS.

## Identidade da entrega

| Item | Identificação |
| --- | --- |
| Versão do app | 0.1.0 |
| Número do build | 17 (EAS `7d62ce8c-21b3-432b-af03-d71c4ea76cc9`, concluído em 29/11, com as 120 poses do #163; a 16, `f204173f`, tem 80 e não deve ser enviada). Envio ao TestFlight pendente da chave da API do App Store Connect |
| Origem | `main` em `03c9da7e` (#159, Fita no app inteiro, e #163, 120 poses do Stu por assunto) |
| Perfil EAS | `testflight` |
| Bundle iOS | `com.studoo.mobile.dev` |

## O que conferir no aparelho

Use uma conta de teste no primeiro estudo e, para a pilha, uma conta com ao menos duas trilhas. Na primeira passagem, percorra o fluxo por toque. Depois repita os passos de foco com VoiceOver e amplie o texto do iPhone.

| Tela | O que fazer e o que deve acontecer |
| --- | --- |
| Pedido | Abra “Nova trilha” pelo “+”. Escreva um assunto ou toque numa ideia. A ordem é ingresso com “Tenho um material” no canhoto, fitas de ideias e “Montar minha trilha”. O VoiceOver percorre a mesma ordem e lê a fala do Stu. No rodapé “Outros caminhos”, teste “Adicionar por link” ou “Ver trilhas da comunidade”, quando disponíveis, e volte. “Ver como funciona” é uma ação de texto sublinhada. |
| Diagnóstico | Confira o assunto digitado no ingresso “SEU PEDIDO” e o convite depois do picote. Use “Responder perguntas” e avance. O canhoto de convite só aparece na abertura. Em outra passagem, use “Pular perguntas”. Com a letra ampliada, as ações de texto ficam centradas e quebram de linha. Se a consulta falhar, confira o aviso branco com faixa rosa e a ação de tentar novamente. |
| Criação e prévia | Peça, por exemplo, uma trilha de acordes de violão. Acompanhe os títulos na impressora. Na proposta pronta, cada nó se liga a um bilhete. Leia “LIÇÃO 0X”, título e resumo sem tocar. Para uma lição de violão, confira a miniatura do Stu com o assunto. Quando nenhuma chave nem palavra corresponder, deve aparecer o glifo de livro ou revisão. Aceite a proposta para abrir o mapa. |
| Mapa | Abra a lição atual pela etiqueta e volte. Role até a etiqueta sair da tela e use o bilhete de retomada. Com VoiceOver, confira a fala do Stu, a primeira parte e o andamento, o bloqueio no nome do nó e o estado na ação de compartilhar, quando disponível. Depois de salvar, confira o anúncio do progresso. O desenho segue o protótipo B, sem selo de cadeado. |
| Pilha de trilhas | Em “Minhas trilhas”, abra a carta da frente e uma de trás. No bilhete sob a carta da frente, confira a meta diária e “Próxima” quando houver lição para retomar. Siga o foco pela carta, pelo botão, por “Mudar meta” e por “Meu caminho” quando disponível. Na conta sem trilhas, confira o convite com o Stu da pilha. |
| Aula | Avance do conceito ao exercício. Confira o fio de contas, responda e veja a reação do Stu no painel. Durante a leitura e a resposta, ele fica parado. Confira o retorno de acerto ou o carimbo de erro numa questão de escolha. |
| Conclusão | Termine a lição e confira no recibo o tempo, os acertos e a próxima lição, quando houver. Na primeira vitória, o cabeçalho com o Stu vem acima do recibo, sem espaço vazio antes dos números. Repita com **Reduzir Movimento** ligado. O recibo deve abrir com os números finais. |
| Contas e primeira vez | Passe por boas-vindas e primeiro estudo, escolha a meta diária e confira o valor ao retornar. Em entrar, cadastro e recuperação, o teclado deve deixar os campos e a ação do rodapé acessíveis. Abra Perfil e volte pela barra encostada. Quando aparecer o cartão de erro comum, confira o Stu junto à mensagem e a faixa rosa à esquerda. |

Ao registrar uma falha, anote o número do build, o modelo do iPhone, a versão do iOS, a tela e o passo. Em problemas de foco, indique qual item o VoiceOver anunciou e qual veio depois.

## O que fica aberto

- A chave de assunto da pose ainda não é gravada no banco. As miniaturas por assunto são verificadas na prévia. Levá-las ao mapa da trilha salva fica para depois.
- Registrar a identificação do build EAS e o resultado no iPhone instalado. As capturas pareadas de web e app em 390×844 e 360×800, os tipos e as suítes da revisão integrada estão no plano. A conferência de TalkBack, teclado, fontes e desempenho em Android físico é separada do TestFlight. [Plano e verificações](../ui/PLANO-FITA-2026-11-28.md)
