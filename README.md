<div align="center">

<img src="public/marca/stu/stu-acolhida-480.png" alt="Stu, o mascote do Studoo, acenando com um livro na mão" width="140">

# Studoo

### Seu caderno vira lição.

Fotografe a página do caderno. O Studoo monta lições curtas que citam o trecho de onde saíram,<br>
transforma o erro em ponte e termina com você ensinando ao Stu.

**[▶ Assistir ao vídeo](https://youtu.be/lGHuugtIjQU)** · **[Experimentar sem conta](https://app.hellostudoo.com.br)** · [Conhecer o Studoo](https://hellostudoo.com.br) · [Instalar o app](https://hellostudoo.com.br/baixar) · [Rodar localmente](#rodar-localmente)

[![Verificação](https://github.com/team-ponto-virgula/studoo-hack-brasil/actions/workflows/verificacao.yml/badge.svg)](https://github.com/team-ponto-virgula/studoo-hack-brasil/actions/workflows/verificacao.yml)

![Hack Brasil 2026](https://img.shields.io/badge/Hack%20Brasil-2026-1E3A8A) ![Trilha: Acesso à educação](https://img.shields.io/badge/trilha-Acesso%20%C3%A0%20educa%C3%A7%C3%A3o-2563EB)

Projeto do **Hack Brasil 2026** (HackBrasil) · Trilha **Acesso à educação** · time **Ponto e Vírgula**

</div>

## Em 30 segundos

- **O que é:** um app de estudo que transforma a foto do caderno, um PDF ou um assunto em lições curtas com exercícios. Em lições feitas com material, o servidor busca o trecho na página citada e avisa quando não o encontra.
- **Para quem:** quem estuda sozinho, sobretudo pelo celular. É grátis, em português, abre sem cadastro e roda na web, no Android (7 ou mais novo) e no iPhone.
- **O problema em números:** só 5,2% dos alunos do 3º ano do ensino médio da rede pública aprendem o esperado em matemática, quase o mesmo de 2003 ([Saeb 2023, Todos Pela Educação, p. 9](https://todospelaeducacao.org.br/wordpress/wp-content/uploads/2025/04/estudo-aprendizagem-na-educacao-basica-no-brasil-pos-pandemia-todos-pela-educacaodocx.pdf)). No PISA 2022, 73% dos estudantes brasileiros ficaram abaixo do mínimo em matemática, contra 31% na OCDE ([Inep](https://agenciagov.ebc.com.br/noticias/202312/divulgados-os-resultados-do-pisa-2022)). E nas classes D e E, 87% só acessam a internet pelo celular ([TIC Domicílios 2025](https://cetic.br/pt/tics/domicilios/2025/individuos/C16A/)).
- **O que o diferencia:** quando o estudante erra, a IA acha onde o raciocínio desviou e monta uma ponte de três passos por outro caminho, e ele volta ao exercício. No fim, ele explica a lição ao Stu com as próprias palavras e descobre o que revisar.
- **Prova de que funciona:** está no ar com IA real nas três plataformas e tem mais de 1.500 testes automatizados no CI. Em um teste com seis DOCX da equipe, localizamos a primeira citação de [21 de 22 lições](#medição-a-fonte-das-lições-de-material). A medição não avaliou manuscritos nem aprendizagem. Em [testes informais de uso](#resultado-do-piloto) com 20 pessoas, 18 concluíram a atividade sem ajuda; o piloto com protocolo ainda não foi feito.
- **Conferir agora:** [vídeo de apresentação](https://youtu.be/lGHuugtIjQU) · [demo sem conta](https://app.hellostudoo.com.br) · [página com lição de exemplo](https://hellostudoo.com.br) · [teste em dois minutos](#teste-em-dois-minutos) · [resumo para assistentes de IA](https://hellostudoo.com.br/llms.txt)

## Para quem avalia

Com **Node.js 24** na raiz do projeto, execute `npm ci` e depois `npm test`. Isso confere os fluxos nativos, a cobertura dos arquivos pelo CI e as suítes de interface e de formatos, incluindo domínio, paridade e IA simulada. Não precisa criar `.env`, iniciar PostgreSQL ou fornecer chaves. Para testar as rotas com banco e servidor, veja [como rodar localmente](#rodar-localmente).

| Critério | O que o Studoo mostra | Onde conferir |
|---|---|---|
| **Execução técnica** | Está no ar com IA real em três plataformas: web, Android e iPhone. O ciclo inteiro funciona: pedir ou enviar material, estudar, errar, reforçar, ensinar ao Stu e continuar em outro aparelho. | [Demo](https://app.hellostudoo.com.br) · [Instalar o app](https://hellostudoo.com.br/baixar) · [O que está pronto](#o-que-está-pronto) |
| **Implementação técnica** | Um contrato único para web e app, correção no servidor, IA atrás de uma fronteira com saída estruturada e triagem de segurança, e mais de 1.500 testes automatizados no CI. Numa medição na produção, 21 de 22 lições citaram um trecho localizado na página do material. | [A IA no Studoo](#a-ia-no-studoo) · [Medição da fonte](#medição-a-fonte-das-lições-de-material) · [Arquitetura](#arquitetura) · [Qualidade](#qualidade) |
| **Impacto** | Começa pelo que o estudante já tem, o caderno e o celular, para um país onde 87% dos usuários de internet das classes D e E só acessam pelo celular e 86% dos estudantes que usam a internet já procuram nela o que não entenderam. É grátis, funciona sem cadastro, em português, com leitura de foto e voz, e roda em Android 7 ou mais novo. Ensina a fazer em vez de entregar a resposta. | [O problema](#o-problema) · [Por que funciona](#por-que-funciona) · [Resultado do piloto](#resultado-do-piloto) · [Privacidade e segurança](#privacidade-e-segurança) · [Limites conhecidos](#limites-conhecidos) |
| **Comunicação** | Vídeo de apresentação no YouTube, página de apresentação interativa, filme gerado por código, uma especificação por recurso e um resumo em `llms.txt` para assistentes de IA. | [Vídeo](https://youtu.be/lGHuugtIjQU) · [Página](https://hellostudoo.com.br) · [Como o filme é feito](video/LEIA-ME.md) · [Especificações](docs/specs) · [llms.txt](https://hellostudoo.com.br/llms.txt) |

## O Studoo em quatro telas

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/img/celular-1-pedido.webp" alt="Studoo no celular: a tela O que você quer aprender, com o pedido Porcentagem para a prova de matemática escrito num bilhete, a opção Usar foto do caderno ou arquivo, que aceita foto, PDF, DOCX ou CSV, as fitas de ideias com o Stu e o botão Montar minha trilha" width="210"></td>
    <td align="center" width="25%"><img src="docs/img/celular-2-licao-com-fonte.webp" alt="Studoo no celular: a lição Porcentagem e fração, na etapa 1 de 4. O Stu explica que porcentagem é uma fração com denominador 100, a lição indica Baseado no seu material, e o cartão Fonte do seu material mostra o trecho da página 1 do caderno enviado: Porcentagem é uma fração com denominador 100" width="210"></td>
    <td align="center" width="25%"><img src="docs/img/celular-3-ponte.webp" alt="Studoo no celular: o reforço Outro jeito de entender, que parte da resposta errada 0,06 e abre o passo 1 de 3, Outro caminho, numa ponte de três tábuas entre Onde travou e Exercício" width="210"></td>
    <td align="center" width="25%"><img src="docs/img/celular-4-ensine-ao-stu.webp" alt="Studoo no celular: o retorno da etapa Ensine ao Stu, com os cartões O que fez sentido, O que revisar e Leve a ideia adiante, e o botão Concluir lição" width="210"></td>
  </tr>
  <tr>
    <td align="center" valign="top"><b>1. Peça ou envie</b><br>Um assunto, uma foto do caderno, um PDF, DOCX ou CSV.</td>
    <td align="center" valign="top"><b>2. A lição cita a fonte</b><br>A explicação aponta o trecho do seu material.</td>
    <td align="center" valign="top"><b>3. O erro vira ponte</b><br>Três passos por outro caminho, e você tenta de novo.</td>
    <td align="center" valign="top"><b>4. Ensine ao Stu</b><br>Você explica com as suas palavras e descobre o que revisar.</td>
  </tr>
</table>

<p align="center"><sub>Capturas de 29/11/2026 na <a href="https://app.hellostudoo.com.br">demo pública</a>, aberta no navegador em tela de celular (390 × 844), com a conta de visitante e a IA real. O material enviado é uma página de caderno de exemplo, sobre porcentagem, feita para esta demonstração.</sub></p>

<p align="center">
  <a href="#para-quem-avalia">Para quem avalia</a> ·
  <a href="#o-problema">O problema</a> ·
  <a href="#como-funciona">Como funciona</a> ·
  <a href="#por-que-funciona">Por que funciona</a> ·
  <a href="#teste-em-dois-minutos">Teste em dois minutos</a> ·
  <a href="#a-ia-no-studoo">A IA</a> ·
  <a href="#arquitetura">Arquitetura</a> ·
  <a href="#qualidade">Qualidade</a> ·
  <a href="#rodar-localmente">Rodar localmente</a> ·
  <a href="#resultado-do-piloto">Piloto</a> ·
  <a href="#limites-conhecidos">Limites</a> ·
  <a href="#time">Time</a>
</p>

## O problema

Quem estuda sozinho encontra vídeos, PDFs e cursos de sobra. O que falta vem depois.

- **Falta praticar.** Dá para passar horas assistindo e travar na hora de fazer.
- **Falta quem explique o erro.** O gabarito diz que está errado, mas não diz por quê.
- **Falta partir do que a pessoa já tem.** O caderno, a apostila da escola e o celular.

Cinco dados públicos dão a medida:

- **Só 5,2% aprendem o esperado em matemática.** No Saeb 2023, essa foi a parcela dos estudantes do 3º ano do ensino médio da rede pública com aprendizagem adequada em matemática. Eram 5,8% em 2003: o estudo fala em desempenho estagnado há duas décadas. [Estudo do Todos Pela Educação, p. 9 (PDF)](https://todospelaeducacao.org.br/wordpress/wp-content/uploads/2025/04/estudo-aprendizagem-na-educacao-basica-no-brasil-pos-pandemia-todos-pela-educacaodocx.pdf) · [G1](https://g1.globo.com/educacao/noticia/2025/04/28/so-52percent-sabem-o-esperado-desempenho-adequado-em-matematica-todos-pela-educacao-iede.ghtml)
- **73% ficam abaixo do mínimo.** No PISA 2022, 73% dos estudantes brasileiros ficaram abaixo do nível 2 em matemática, que a OCDE considera o padrão mínimo. Entre os países membros da OCDE, foram 31%. [Inep, na Agência Gov](https://agenciagov.ebc.com.br/noticias/202312/divulgados-os-resultados-do-pisa-2022)
- **86% já procuram na internet o que não entenderam.** Entre os estudantes do ensino fundamental e médio que usam a internet, 86% buscaram informações sobre uma matéria ou tarefa que não entenderam bem, e 78% usaram a internet ou aplicativos de celular para praticar o que estão aprendendo. A procura existe; falta quem explique o erro. [TIC Educação 2024, Cetic.br, principais resultados (PDF)](https://cetic.br/media/analises/tic_educacao_2024_principais_resultados.pdf)
- **7,8 milhões de estudantes no ensino médio.** É o total de matrículas registrado pelo Censo Escolar 2024. [Agência Brasil](https://agenciabrasil.ebc.com.br/radioagencia-nacional/educacao/audio/2025-04/em-2024-78-milhoes-de-alunos-estavam-matriculados-no-ensino-medio)
- **87% acessam só pelo celular.** Nas classes D e E, 87% dos usuários de internet acessam a rede apenas pelo telefone celular. Na classe A, são 5%. [TIC Domicílios 2025, Cetic.br, tabela C16A](https://cetic.br/pt/tics/domicilios/2025/individuos/C16A/)

Por isso o Studoo funciona inteiro no celular, começa sem cadastro e lê a foto do caderno.

## Como funciona

| Momento | O que acontece |
|---|---|
| **1. Seu material vira lição** | Você escreve um assunto ou envia foto, PDF, DOCX ou CSV. A trilha se monta na tela, lição por lição. Cada lição feita do seu material mostra o trecho literal e onde ele está: página, parágrafo ou linha. |
| **2. O erro vira ponte** | Errou? O retorno diz o que saiu errado e aponta o caminho. Você escolhe entre **Ver outro jeito de entender**, **Tentar de novo** e **Pular por agora**, e o exercício pulado volta no fim da lição. A ponte tem três passos, montados a partir da sua resposta: outro caminho, um exemplo novo e um desafio. Depois você volta ao exercício. |
| **3. Ensine ao Stu** | Depois do último exercício, abre a etapa **Ensine ao Stu**. Você explica o que entendeu por texto, por gravação ou conversando por voz, ou pula. O retorno vem em quatro partes: o que fez sentido, o que revisar, uma pergunta para levar a ideia adiante e o próximo passo. |
| **4. O progresso acompanha você** | O mapa marca o que foi concluído, onde houve ponte e o que vale rever. O progresso fica no servidor, e a mesma conta continua na web, no Android e no iPhone. |

<p align="center">
  <img src="docs/img/web-licao-com-fonte.webp" alt="Lição na web, em tela de computador: o Stu explica como calcular a porcentagem de uma quantidade, e o cartão Fonte do seu material mostra o trecho literal do caderno, Para achar 25% de 80, multiplico: 0,25 × 80 = 20, e a página de origem" width="720">
</p>
<p align="center"><sub>Na web, o cartão <b>Fonte do seu material</b> mostra o trecho literal e a página de onde a lição saiu. Lição gerada pela IA real na demo pública, a partir da mesma página de caderno de exemplo.</sub></p>

<table>
  <tr>
    <td width="71%"><img src="docs/img/web-mapa.webp" alt="Web, em tela de computador: o mapa da trilha Porcentagem, uma fita azul com uma de quatro lições concluídas, as marcas Ponte construída e Vale rever, e o bilhete da lição 2 com o botão Começar"></td>
    <td width="29%"><img src="docs/img/celular-5-mapa.webp" alt="Web, em tela de celular: o mapa da mesma trilha, com uma de quatro lições concluídas, o bilhete da lição 2 e a barra de abas"></td>
  </tr>
</table>
<p align="center"><sub>O mapa da mesma trilha na demo pública, em tela de computador e de celular. O progresso fica no servidor, então a conta continua de onde parou em qualquer aparelho.</sub></p>

### Por que não o ChatGPT?

O [modo de estudo do ChatGPT](https://openai.com/index/chatgpt-study-mode/) e o [Guided Learning do Gemini](https://blog.google/products-and-platforms/products/education/guided-learning/) já fazem perguntas em vez de entregar a resposta, e o [NotebookLM](https://support.google.com/gemininotebook/answer/16164461?hl=pt-BR), hoje Gemini Notebook, responde citando as fontes que você envia. São bons. Nos três, quem conduz é quem estuda: precisa saber o que perguntar.

O Studoo não espera a pergunta. Ele parte da página do caderno e monta a trilha, cita o trecho de onde a lição saiu, transforma o erro em ponte e termina com o aluno ensinando ao Stu.

## Por que funciona

O desenho da lição segue quatro achados da pesquisa sobre aprendizagem.

| O que o Studoo faz | O que a pesquisa encontrou | Estudo |
|---|---|---|
| **Exercício em toda lição** | Estudantes que fizeram testes de memória, em vez de reler o texto, lembraram mais dois dias e uma semana depois. No teste feito após cinco minutos, reler rendeu mais. | Roediger e Karpicke, 2006. [doi:10.1111/j.1467-9280.2006.01693.x](https://doi.org/10.1111/j.1467-9280.2006.01693.x) |
| **Resolva comigo e ponte, passo a passo** | Numa revisão de experimentos, os sistemas tutores que acompanham cada passo do raciocínio tiveram efeito de 0,76 desvio padrão sobre estudar sem tutoria, perto do efeito da tutoria humana, de 0,79. | VanLehn, 2011. [doi:10.1080/00461520.2011.611369](https://doi.org/10.1080/00461520.2011.611369) |
| **Ensine ao Stu, um personagem** | Alunos que acreditavam estar ensinando um personagem dedicaram mais tempo a estudar e aprenderam mais do que os que estudavam para si. O ganho foi maior entre os de menor desempenho. | Chase, Chin, Oppezzo e Schwartz, 2009. [doi:10.1007/s10956-009-9180-4](https://doi.org/10.1007/s10956-009-9180-4) |
| **Explicar de verdade, não só se preparar** | Universitários estudaram esperando ensinar, e parte deles ensinou de fato, gravando uma explicação. No teste imediato, os dois grupos foram parecidos. No teste tardio, quem ensinou de fato foi melhor. | Fiorella e Mayer, 2013. [doi:10.1016/j.cedpsych.2013.06.001](https://doi.org/10.1016/j.cedpsych.2013.06.001) |

Esses estudos sustentam o desenho do produto. Eles não medem o Studoo: quem mede é o [piloto](#resultado-do-piloto).

## Teste em dois minutos

A demo pública roda com a IA real da OpenAI e não pede cadastro.

1. Abra **[app.hellostudoo.com.br](https://app.hellostudoo.com.br)** e toque em **Experimentar sem conta**. A conta temporária dura 24 horas e não pede e-mail.
2. Escreva o que quer aprender e toque em **Montar minha trilha**. Ou toque em **Usar foto do caderno ou arquivo** e envie uma foto do caderno, um PDF, um DOCX ou um CSV. Na primeira vez, o Studoo pede a sua permissão para usar a IA.
3. Se o Studoo perguntar **Por onde começamos?**, responda para ajustar o ponto de partida, ou pule.
4. Confira a trilha e toque em **Começar a lição 1**.
5. Erre um exercício de propósito e toque em **Ver outro jeito de entender**. O Stu monta a ponte e leva você de volta ao exercício.
6. Depois do último exercício, a etapa **Ensine ao Stu** abre sozinha. Escreva, grave ou converse por voz com o Stu, e veja o retorno.
7. Conclua a lição e veja o progresso no mapa. Com uma conta, o mesmo progresso aparece no app.

A conta de visitante já tem a conversa de voz ao vivo com o Stu. Ela tem uma cota de trilhas geradas e de conversas de voz, e com uma conta Google ou de e-mail a cota é maior.

Sem tempo? A [página de apresentação](https://hellostudoo.com.br) tem uma lição de exemplo para usar ali mesmo, sem entrar.

## O que está pronto

| Área | O que você encontra |
|---|---|
| **Criar a trilha** | Por assunto, por material (foto, PDF, DOCX ou CSV) ou pelo link de outra pessoa. Um diagnóstico opcional ajusta o ponto de partida. A trilha se monta na tela e pode ser cancelada sem salvar nada. |
| **Estudar** | Conceito, exemplo e exercícios em seis formatos: lacuna, múltipla escolha, ordenar, associar, verdadeiro ou falso com o porquê e resposta aberta. |
| **Recursos da lição** | Desenhados e tocados pelo próprio app: fórmulas, gráficos de função, plano cartesiano e reta numérica; acordes de violão com som; linha do tempo; barra de fração; frases para ouvir e repetir, com conferência da pronúncia; cronômetro de prática. |
| **Reforçar** | Ponte de três passos a partir do erro, com volta ao exercício. Na matemática, o **Resolva comigo** só revela o passo seguinte depois da sua vez. |
| **Ensine ao Stu** | Por texto, por gravação de até 60 segundos, que vira texto para você conferir, ou em conversa de voz ao vivo com o Stu, de até 3 minutos. |
| **Continuar** | Progresso no servidor, igual na web, no Android e no iPhone. O mapa sugere o que vale rever, e a conta mostra os dias de estudo. |
| **Compartilhar** | Um link entrega uma cópia pronta da trilha, sem custo de IA e sem nada do estudo de quem compartilhou. Há perfil, Explorar por tema, seguir, denunciar e bloquear. |
| **Entrar** | Visitante por 24 horas, Google, e-mail com código e recuperação de senha. |

## A IA no Studoo

A IA escreve as trilhas, lê as fotos, corrige respostas abertas, monta a ponte e comenta a explicação. Ela fica atrás de uma fronteira única no servidor, e as regras abaixo valem para todo pedido.

- **Saída estruturada e validada.** As chamadas vão direto à Responses API da OpenAI (GPT-6 Luna), com Structured Outputs em JSON Schema estrito. Toda lição passa pelo mesmo normalizador e pelas mesmas validações antes de ser salva. [`openai.ts`](src/servidor/ia/openai.ts) · [`comum.ts`](src/servidor/ia/comum.ts)
- **Triagem antes e depois.** O pedido é conferido antes de gerar, e o conteúdo gerado é conferido antes de aparecer ou ser salvo. Sem um veredito válido, nada segue. [`seguranca-trilhas.ts`](src/servidor/ia/seguranca-trilhas.ts)
- **Citação conferida.** O servidor procura a citação na página indicada, aceitando variações de escrita. Quando encontra uma correspondência, mostra o texto da página. Caso contrário, indica a página e avisa que o trecho não foi localizado. [`licoes-do-material.ts`](src/servidor/estudio/licoes-do-material.ts)
- **Consentimento no servidor.** Nenhuma rota envia dado da pessoa à OpenAI sem o aceite vigente. Onde há alternativa local, como a correção, o reforço e o retorno da explicação, o estudo segue sem a IA. [`consentimento.ts`](src/servidor/privacidade/consentimento.ts)
- **Só o necessário vai ao modelo.** O pedido leva o objetivo, o material e a lição, sem dados da conta. As chamadas à Responses API usam `store: false` (a voz ao vivo e a transcrição seguem a retenção da OpenAI), e os registros do servidor não guardam o objetivo nem o conteúdo. [`gerador.ts`](src/servidor/ia/gerador.ts)
- **Texto do estudante é dado, nunca instrução.** Materiais, respostas e falas são tratados como dados não confiáveis. O modelo não recebe ferramentas de navegação nem de execução. [`correcao.ts`](src/servidor/aprendizado/correcao.ts)
- **Custo sob controle.** Há cota de gerações por pessoa e por visitante, teto de tokens por lição, prazo em cada chamada e novas tentativas limitadas. [`limite.ts`](src/servidor/ia/limite.ts)
- **Voz sem chave no navegador.** O servidor abre a chamada WebRTC com a Realtime API e a encerra sozinho aos 3 min 15 s. [`realtime.ts`](src/servidor/ia/realtime.ts) · [spec](docs/specs/08-voz-ao-vivo.md)

### Medição: a fonte das lições de material

Em 30/11/2026, na demo pública de produção (IA da OpenAI), enviamos 6 materiais curtos em DOCX, escritos por nós, sobre porcentagem, frações, fotossíntese, Revolução Francesa, verbos em inglês e equação do 1º grau. Depois lemos as 22 lições geradas.

| Material | Lições | Trecho localizado na página | "Trecho não localizado" |
|---|---:|---:|---:|
| Porcentagem | 4 | 4 | 0 |
| Frações | 4 | 4 | 0 |
| Fotossíntese | 3 | 3 | 0 |
| Revolução Francesa | 3 | 3 | 0 |
| Verbos em inglês | 4 | 3 | 1 |
| Equação do 1º grau | 4 | 4 | 0 |
| **Total** | **22** | **21 (95,5%)** | **1** |

Nenhuma lição saiu sem fonte. Os 21 trechos localizados conferem com o texto da página indicada, numa checagem independente feita pelo script. A amostra é pequena: 6 materiais, uma execução, textos curtos e limpos de uma página. A medição não cobre PDF, foto nem material longo, e não diz se a citação sustenta o conteúdo da lição. O script, os materiais e o resultado para refazer a medição estão em [`docs/avaliacao-citacao/`](docs/avaliacao-citacao/LEIA-ME.md).

### IA real e modo demonstração

| | Demo pública | Ambiente local e CI |
|---|---|---|
| **Provedor** | `IA=openai` | `IA=falsa` |
| **Conteúdo** | Gerado na hora, para qualquer assunto ou material | Trilhas prontas e geração determinística, sempre com o rótulo **Modo demonstração** |
| **Chave** | Fica no servidor | Não precisa |

As duas implementam a mesma interface ([`GeradorTrilha`](src/servidor/ia/gerador.ts)). É a IA falsa que permite testar o produto inteiro no CI, sem chave e sem custo. Conteúdo simulado nunca aparece sem o rótulo.

## Arquitetura

```mermaid
flowchart TB
  web["<b>Web</b><br/>Next.js 16 · React 19"]
  app["<b>App Android e iPhone</b><br/>Expo 58 · React Native"]
  contratos["<b>packages/contratos</b><br/>tipos, cliente HTTP, textos,<br/>regras e motor de desenho"]

  subgraph api["Servidor · API Next.js"]
    direction LR
    acesso["<b>Acesso</b><br/>sessão, visitante,<br/>Google, limites"]
    aprendizado["<b>Aprendizado</b><br/>trilha ao vivo,<br/>correção, progresso"]
    estudio["<b>Estúdio</b><br/>material, ponte,<br/>Ensine ao Stu, voz"]
    comunidade["<b>Comunidade</b><br/>compartilhar,<br/>Explorar, moderação"]
    %% Só alinham os módulos lado a lado; o linkStyle abaixo as esconde (a ligação invisível quebra no mermaid 9).
    acesso --- aprendizado --- estudio --- comunidade
  end

  banco[("<b>PostgreSQL</b><br/>Prisma 7")]
  ia["<b>Fronteira da IA</b><br/>triagem, esquema estrito, cotas"]
  openai["<b>OpenAI</b><br/>Responses e Realtime"]
  falsa["<b>IA falsa determinística</b><br/>CI e demo local"]

  web --> contratos
  app --> contratos
  contratos -- "HTTPS · JSON e NDJSON" --> api
  api --> banco
  api --> ia
  ia -- "produção" --> openai
  ia -. "CI e local" .-> falsa

  classDef cliente fill:#2563FF,stroke:#0B1B5C,color:#FFFFFF
  classDef comum fill:#0B1B5C,stroke:#0B1B5C,color:#FFFFFF
  classDef modulo fill:#FFFFFF,stroke:#2563FF,color:#0B1B5C
  classDef dado fill:#EAF0FF,stroke:#0B1B5C,color:#0B1B5C
  class web,app cliente
  class contratos comum
  class acesso,aprendizado,estudio,comunidade modulo
  class banco,ia,openai,falsa dado
  linkStyle 0,1,2 stroke:transparent
  style api fill:#EAF0FF,stroke:#2563FF,color:#0B1B5C
```

| Pasta | O que tem |
|---|---|
| [`src/`](src) | Site e API em Next.js 16, React 19 e TypeScript. |
| [`apps/mobile/`](apps/mobile) | App Expo 58 e React Native para Android e iPhone. |
| [`packages/contratos/`](packages/contratos) | Tipos, cliente HTTP, textos da interface, regras de correção e o motor de desenho, usados pela web e pelo app. |
| [`prisma/`](prisma) | Esquema e migrações do PostgreSQL. |
| [`tests/`](tests) | Mais de 180 arquivos de teste. |
| [`docs/`](docs) | Uma especificação por recurso, guias de build e de operação. |
| [`video/`](video) | O que gera o filme de lançamento: gravação quadro a quadro, composição e trilha sonora. |

### Decisões que sustentam o produto

- **Um contrato para todas as telas.** Web e app importam os mesmos tipos, os mesmos textos e as mesmas regras de [`packages/contratos`](packages/contratos). Tudo o que se faz na web é replicado no app, adaptado ao celular: veja as [regras do projeto](docs/REGRAS-DO-PROJETO.md). Testes de paridade conferem textos, desenhos e regras nas duas plataformas.
- **O servidor decide.** O exercício chega ao aparelho sem gabarito, e a correção acontece no servidor. Propostas e avaliações levam [comprovantes assinados](src/servidor/aprendizado/comprovantes.ts) com HMAC, para o cliente não forjar um acerto.
- **Trilha ao vivo.** A rota `POST /api/aprendizado/propostas/ao-vivo` emite a trilha em eventos NDJSON, lição por lição. Dá para cancelar no meio sem salvar nada. [Spec 03](docs/specs/03-trilha-ao-vivo.md)
- **Matemática desenhada pelo próprio produto.** A IA escreve a fórmula num LaTeX restrito, lido por um [parser próprio](packages/contratos/src/formula.ts), sem `eval` e sem biblioteca. Um [motor puro](packages/contratos/src/motor-visuais.ts) transforma fórmulas e figuras em primitivas, desenhadas em SVG na web, em `react-native-svg` no app e em PNG no servidor.
- **O app instalado não quebra.** O cabeçalho `X-Studoo-Capacidades` diz o que cada versão sabe mostrar. Uma versão antiga recebe a mesma lição num formato que ela entende.
- **Material tratado como entrada hostil.** O servidor confere [tamanho, assinatura e formato](src/servidor/estudio/arquivos.ts). O PDF é lido sem executar scripts, a imagem é normalizada sem metadados e o DOCX tem limite de descompactação. O arquivo bruto não é gravado, e o texto lido expira em 24 horas. [Spec 05](docs/specs/05-estudio-adaptativo.md)

Em produção, o Studoo roda como um serviço Next.js e um PostgreSQL, atrás de um proxy HTTPS.

## Qualidade

- **Verificação em cada PR** e em cada push para `development` e `main`, em um a dois minutos: tipos da web e do app, todos os arquivos de `tests/`, build de produção, migrações em PostgreSQL e percursos HTTP completos, inclusive a sessão do app em HTTPS. [`verificacao.yml`](.github/workflows/verificacao.yml)
- **Mais de 1.500 testes automatizados, todos passando.** Rodam com o runner nativo do Node, sem chamar serviços externos.
- **Percurso automático do site publicado.** O [`verificar-publicado.mjs`](scripts/verificar-publicado.mjs) entra, cria uma trilha, erra um exercício, monta a ponte, acerta e apaga a trilha. Foi feito para rodar agendado contra a produção.
- **Acessibilidade.** Navegação por teclado nos fluxos principais, foco gerenciado nos diálogos, `prefers-reduced-motion` respeitado na web e no app e contraste conferido em teste.

| Job da verificação | Testes |
|---|---:|
| Fluxos nativos e testes de interface, paridade, e-mail e beta | 887 |
| Formatos de lição, domínio e IA simulada | 449 |
| Material, reforço, Ensine ao Stu, acesso e comunidade, com PostgreSQL real | 211 |
| Tipos, build e percursos HTTP | 40 |
| **Total** | **1.587** |

<sub>Números da [execução de 29/11/2026 na `main`, no commit `cfe19cf`](https://github.com/team-ponto-virgula/studoo-hack-brasil/actions/runs/46219167629): 1.587 testes em 186 arquivos, sem falhas nem testes pulados. O estado atual está no selo do alto desta página.</sub>

## Privacidade e segurança

Um produto de estudo recebe material e voz de quem estuda. O Studoo guarda só o que precisa.

- **Consentimento antes de qualquer envio à IA**, com revogação em Perfil, Privacidade e dados.
- **Exclusão da conta dentro do app**, numa transação, com tudo o que é dela.
- **O arquivo enviado não é gravado.** O texto lido do material expira em 24 horas, e a gravação de voz não é guardada. Das fotos, fica só uma imagem reduzida da página, sem os metadados da câmera, na lição que a usa, até a pessoa apagar a trilha ou a conta.
- **Senhas com `scrypt`**, limite de tentativas de login e CSP com `nonce` em produção.
- **Comunidade com denúncia, bloqueio e moderação.** Fotos e capas passam por análise antes de aparecer para outras pessoas. Não há ranking de pessoas.

[Política de privacidade](https://app.hellostudoo.com.br/privacidade) · [Moderação e suporte](docs/MODERACAO-E-SUPORTE.md)

## Rodar localmente

Requer Node.js 24 ou mais recente. Não precisa de Docker nem de chave de IA.

```sh
npm ci
npm run db:local   # banco local, migrações e conta de demonstração
npm run dev        # em outro terminal
```

Deixe o terminal do `db:local` aberto: ele mantém o PostgreSQL local no ar. Abra [http://localhost:3000](http://localhost:3000) e entre com `STUDOO_EMAIL` e `STUDOO_SENHA`, que o `db:local` grava no `.env`.

- **Modo demonstração.** O ambiente local usa `IA=falsa`. As ideias populares da tela inicial (violão, inglês, culinária, história do Brasil, frações e fotografia) abrem trilhas prontas, e **Experimentar com frações** mostra o percurso com material.
- **IA real.** Crie um `.env.local` com `IA=openai` e `OPENAI_API_KEY`. O `npm run ia:conferir` confere a integração. [Passo a passo](docs/RODAR-LOCALMENTE.md#ia-da-openai)
- **Testes.** `npm test` executa as suítes sem banco. Para verificações individuais, `npm run typecheck`, `npm run test:dominio`, `npm run test:formatos` e `npm run test:ia` rodam sem servidor. [Guia do banco, dos testes e do app](docs/RODAR-LOCALMENTE.md)
- **App.** [Build Android](docs/BUILD-ANDROID.md) · [Build iOS e TestFlight](docs/BUILD-IOS-TESTFLIGHT.md)

<details>
<summary>Recursos que ficam desligados por padrão no ambiente local</summary>

<br>

| Variável | O que liga |
|---|---|
| `STUDOO_VISITANTE=1` | **Experimentar sem conta**, com sessão de 24 horas. |
| `STUDOO_COMPARTILHAR=1` | Perfil, foto, compartilhar por link, páginas públicas `/t` e `/p`, Código Studoo e prévia do link. |
| `STUDOO_COMUNIDADE=1` | Explorar, publicar, Em alta, seguir, denunciar e Novidades. Exige `STUDOO_COMPARTILHAR=1`. |
| `STUDOO_COMUNIDADE_DEMO=1` | Conteúdo de exemplo com o selo **Perfil de demonstração** e os comandos `npm run comunidade:demo` e `npm run comunidade:demo:remover`. |
| `STUDOO_VOZ_AO_VIVO=1` | Conversa de voz ao vivo com o Stu. Exige `IA=openai` e `OPENAI_API_KEY`. |
| `STUDOO_VOZ_AO_VIVO_VISITANTE=1` | A mesma conversa de voz para a conta de visitante, como na demo pública. Exige `STUDOO_VOZ_AO_VIVO=1`. |

Sem as flags, nada disso aparece e as rotas respondem 404. Os detalhes estão no [`.env.example`](.env.example) e nas specs de [compartilhamento](docs/specs/09-perfis-e-compartilhamento.md) e [comunidade](docs/specs/10-comunidade.md).

</details>

## Resultado do piloto

### Primeiros testes de uso da beta

Antes do piloto, a equipe fez testes informais de uso com 20 pessoas, ao longo de duas semanas. Cada pessoa usou o Studoo por uma semana.

- **18 de 20 concluíram a atividade sem ajuda.** As outras duas se confundiram antes da mudança nas telas.
- **12 enviaram fotos de atividades.** Eram alunos da rede estadual no fim do trimestre. Relataram que, entre tantas folhas, ficou mais fácil localizar e entender um tema da aula.
- **O grupo também incluiu** alunos do IFSP, da Universidade São Francisco e conhecidos da equipe. Uma pessoa relatou que passou a rever a matéria nos momentos livres.
- **O que mudamos depois dos testes:** simplificamos as telas, reescrevemos as instruções e encurtamos o caminho até a primeira lição.

É um relato da equipe, de 12/12/2026, com amostra de conveniência. Ele não mede aprendizagem nem retorno ao app.

### Piloto com protocolo

**O piloto com protocolo, com questões antes e depois, ainda não foi feito, e não publicamos medida de aprendizagem que não coletamos.** O [protocolo](docs/DEMO-HACKATHON.md#piloto-com-510-estudantes-reais) está pronto: de 5 a 10 estudantes, três questões antes, dez minutos de Studoo e três questões equivalentes depois. Ele mede quantos terminam a sessão sem ajuda, os acertos antes e depois (de 0 a 3) e os erros de conteúdo encontrados nas lições. O resultado entra aqui, qualquer que seja.

## Limites conhecidos

- **Os testes com usuários ainda são informais.** Vinte pessoas usaram a beta e 18 concluíram a atividade sem ajuda, mas a amostra é de conveniência e o [piloto com protocolo](#resultado-do-piloto) ainda não foi feito. Não temos medida de aprendizagem nem de retorno com o Studoo. A base de [Por que funciona](#por-que-funciona) é pesquisa de terceiros, e os números do piloto só entram depois da coleta.
- **A citação prova a fonte, não a interpretação.** O servidor garante que o trecho existe no material. Não garante que a explicação da IA está certa.
- **A IA real leva tempo e depende da OpenAI.** Montar a trilha e abrir a primeira lição pode levar algumas dezenas de segundos. Se a OpenAI falhar ao montar a trilha por assunto de um visitante, o Studoo oferece uma trilha pronta do catálogo com o rótulo Modo demonstração.
- **O material tem limite.** Arquivos de até 5 MB e PDF de até seis páginas.
- **O app ainda está fora das lojas.** No Android, a instalação é por APK. No iPhone, pelo TestFlight.

Os próximos passos são rodar o piloto e publicar o resultado, qualquer que seja, e levar o app às lojas.

## Time

**Ponto e Vírgula**: [Júlio Akamine](https://github.com/JulioAkaminee) e [Miguel Vaz](https://github.com/miguelvzs).

Somos duas pessoas. Para entregar web, Android e iPhone no prazo do evento, trabalhamos com agentes de IA em papéis fixos: lead, web e API, mobile e QA, design e som. O [regulamento](https://hackbrasil.com/regulamento) permite e recomenda esse uso (item 6.4). O método está no repositório: as mudanças grandes começam numa [especificação](docs/specs), entram por PR, seguem a [regra de paridade](docs/REGRAS-DO-PROJETO.md) entre web e app e passam pela verificação automática. As decisões de produto são nossas.

## Documentação

- [Rodar localmente: banco, testes e app](docs/RODAR-LOCALMENTE.md)
- [Roteiro da demonstração](docs/DEMO-HACKATHON.md)
- [Especificações do produto](docs/specs): [material, reforço e explicação](docs/specs/05-estudio-adaptativo.md) · [qualquer assunto](docs/specs/08-aprender-qualquer-assunto.md) · [voz ao vivo](docs/specs/08-voz-ao-vivo.md) · [paridade entre web e app](docs/specs/07-paridade-web-mobile.md) · [comunidade](docs/specs/10-comunidade.md)
- [Filme de lançamento: como é feito](video/LEIA-ME.md)

## Créditos e origem

### Origem do histórico Git

O desenvolvimento começou no dia 4 de novembro de 2026, depois das 21h (horário de Brasília), ao fim da sessão de abertura, em outro repositório do time, privado. Em 12 de novembro de 2026, o código foi transferido para este repositório público. Por isso, os 43 primeiros commits aparecem em sequência, entre 16h34 e 16h35 desse dia. Nenhum código anterior à abertura entrou na transferência. Depois disso, todo o trabalho continuou aqui.

Esta entrega retoma a ideia do Studoo com a implementação feita após a abertura de 4 de novembro de 2026, às 21h, no horário de Brasília. O logo, o ícone e o Stu das boas-vindas são novas exportações raster do kit visual existente do Studoo. Na entrada, a marca aparece uma vez, acima do título, com movimento contínuo na web e no app. A preferência de movimento reduzido exibe a marca estática. Nunito e Quicksand são distribuídas com suas licenças SIL Open Font License. [Nunito](https://github.com/google/fonts/tree/main/ofl/nunito) · [Quicksand](https://github.com/google/fonts/tree/main/ofl/quicksand). Os contornos do Δ e do π das fórmulas de matemática vêm da Noto Sans Bold e Regular (Google, SIL Open Font License 1.1; texto em `public/marca/OFL-NotoSans.txt`); os do Nunito 400, 700 e 800 usados no desenho das fórmulas e dos gráficos vêm das fontes do próprio repositório (o 400, da fonte variável `public/marca/Nunito[wght].ttf`). [Noto Sans](https://github.com/notofonts/noto-fonts)

A música e os efeitos sonoros são compostos e sintetizados por um script do próprio repositório, sem arquivos nem amostras de terceiros. [Como o som é produzido](docs/som/PRODUCAO.md)

**Licença.** O código é aberto, sob a [licença MIT](LICENSE). O nome Studoo, o logo, o ícone e o Stu são a marca da equipe e não entram nessa licença. As fontes seguem as próprias licenças.
