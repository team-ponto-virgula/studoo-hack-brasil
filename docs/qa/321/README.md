# Criação e retomada de trilhas · #321

Ensaio de 12/12/2026 para a [issue #321](https://github.com/team-ponto-virgula/studoo-hack-brasil/issues/321). A referência é a cópia local sobre `80dcd983` com as alterações de produto em andamento antes da #321. A versão corrigida é `faa631b9`. As medidas estão em pixels CSS, com zoom padrão e teclado fechado.

Usamos Chromium no Linux, web em modo de produção, PostgreSQL local, contas sintéticas, IA e e-mail simulados. A prévia React Native Web usa sessão e armazenamento simulados com a API local. O [roteiro de navegador](../../../scripts/qa/percurso-estudo.mjs) e as [instruções de execução](../../../scripts/qa/LEIA-ME.md) permitem repetir os testes web.

## Ajustar o pedido

Em 360 × 800, a versão anterior [voltava ao pedido vazio](ajuste-antes-360x800.png). Na versão corrigida, compare o [objetivo antes da segunda proposta](exemplo-antes-1-360x800.png) com o [objetivo e a leitura depois de ajustar](exemplo-ajuste-1-360x800.png).

O teste conferiu endereço, objetivo enviado, nome e conteúdo das páginas nas duas voltas. Cada caso teve **uma leitura e duas propostas com o mesmo identificador**. O ensaio usou o exemplo, um PDF e uma foto em 360 × 800 e um CSV com conta de teste em 1366 × 768. Para a foto, a leitura foi simulada. O teste também removeu uma leitura no servidor e conferiu que o objetivo permaneceu editável.

## Retomar e concluir

Antes, a aula conservava `/?tela=nova` e a conclusão [voltava à criação](conclusao-antes-360x800.png). Agora, `/?trilha={id}&licao={id}` reabre a mesma aula. O teste recarrega cada uma das quatro etapas em sessões separadas, aguarda os eventos do histórico e verifica um único envio de conclusão e uma lição concluída na API.

| Web em 360 × 800 | Exercício | Resumo após a espera | Progresso |
| --- | --- | --- | --- |
| Sem recarregar | [Etapa 3](percurso-0-aula-360x800.png) | [Escolha da próxima ação](percurso-0-resumo-360x800.png) | [Mapa com 1 de 3](percurso-0-mapa-360x800.png) |
| Recarga na etapa 3 | [Etapa retomada](percurso-3-aula-360x800.png) | [Escolha da próxima ação](percurso-3-resumo-360x800.png) | [Mapa com 1 de 3](percurso-3-mapa-360x800.png) |

Também conferimos nova aba, lição indisponível, saída pelo X, Voltar, Cancelar, Avançar, retomada pelo mapa e [encerramento com 3 de 3 em 390 × 844](encerramento-390x844.png).

## Montar minha trilha

Cada medida abre a captura correspondente. A tabela mostra a altura visível acima da barra inferior sobre a altura total do botão. O campo contém “Função quadrática para Enem”. A medição foi feita sem rolar, antes do toque. Conferimos o centro e quatro bordas internas com `elementFromPoint` e tocamos no centro para abrir o diagnóstico. A caixa da prévia inclui 4 px da sombra.

| Janela | Web antes | Web depois | Prévia do app antes | Prévia do app depois |
| --- | --- | --- | --- | --- |
| 360 × 640 | [0/56](web-360x640-antes.png) | [56/56](web-360x640-depois.png) | [22/56](app-360x640-antes.png) | [60/60](app-360x640-depois.png) |
| 375 × 667 | [8/56](web-375x667-antes.png) | [56/56](web-375x667-depois.png) | [49/56](app-375x667-antes.png) | [60/60](app-375x667-depois.png) |
| 360 × 800 | [56/56](web-360x800-antes.png) | [56/56](web-360x800-depois.png) | [56/56](app-360x800-antes.png) | [60/60](app-360x800-depois.png) |
| 390 × 844 | [56/56](web-390x844-antes.png) | [56/56](web-390x844-depois.png) | [56/56](app-390x844-antes.png) | [60/60](app-390x844-depois.png) |

## Ensine ao Stu

O envio aparece antes da opção de pular [após reforço em 360 × 800](percurso-2-ensino-360x800.png), [com material em 390 × 844](percurso-4-ensino-390x844.png) e [sem material em 390 × 844](ensino-sem-material-390x844.png). Conferimos o limite de 19 e 20 caracteres úteis e a recuperação do texto após uma falha HTTP 503 seguida de nova tentativa.

## Login e teclado

Com visitante ativo e Google desligado, o botão Entrar passou de 795–843 px para 636–684 px nas duas janelas. Com ambos ativos, termina em 744 px. Também verificamos a disposição com cada opção isolada, as duas desligadas e o acesso ao suporte com ampliação de 150%.

| Janela | Versão anterior | Versão corrigida |
| --- | --- | --- |
| 1366 × 768 | [Botão fora da área visível](login-1366x768-antes.png) | [Campos e botão juntos](login-1366x768-depois.png) |
| 1440 × 900 | [Layout anterior](login-1440x900-antes.png) | [Layout compacto](login-1440x900-depois.png) |

No pedido, Ctrl ou Meta com Enter abriu o diagnóstico uma vez. Enter sozinho inseriu uma quebra de linha. Tab passou pelo seletor de material, pela ação principal e por cada sugestão uma vez. Shift + Tab voltou ao assunto.

## Limites da validação

A prévia web do app e a exportação Android não comprovam o comportamento em aparelho. Faltam os gestos, as áreas seguras, o teclado nativo, TalkBack e VoiceOver em Android e iOS. Meta foi simulado no Chromium em Linux. O ensaio não usou macOS, login externo, câmera, OCR real nem provedores externos de IA.
