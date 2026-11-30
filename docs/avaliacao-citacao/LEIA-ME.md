# Avaliação: citações localizadas nas trilhas geradas de material

Medição feita em **30/11/2026, entre 12:15 e 12:20 (Brasília)**, na demo pública de produção
(`https://app.hellostudoo.com.br`, IA de produção: OpenAI), como visitante, só por HTTP.

## O que foi medido

Para cada material: envio do arquivo → proposta de trilha (1 geração) → aceite → leitura de cada lição gerada
(`GET /api/aprendizado/licoes/:id`). Em cada lição, olhei a primeira fonte (`referencias[0]`):

- **Localizada:** o servidor devolveu um `trecho` (o literal da página que ele achou para a citação da IA).
- **Não localizada:** `trecho` vazio. É o caso em que web e app mostram "Trecho não localizado nesta página."
- **Trecho na página:** conferência independente do script: o `trecho` aparece no texto da página indicada
  (`pagina`), como o servidor a leu no envio (espaços normalizados).

## Resultado

| Material (DOCX, texto próprio) | Lições | Citação localizada | Trecho não localizado | Trecho confere com a página |
|---|---:|---:|---:|---:|
| porcentagem | 4 | 4 | 0 | 4 |
| frações | 4 | 4 | 0 | 4 |
| fotossíntese | 3 | 3 | 0 | 3 |
| Revolução Francesa | 3 | 3 | 0 | 3 |
| verbos em inglês | 4 | 3 | 1 | 3 |
| equação do 1º grau | 4 | 4 | 0 | 4 |
| **Total** | **22** | **21 (95,5%)** | **1 (4,5%)** | **21 de 21** |

Gerações gastas: **6** (uma por material). Nenhuma lição veio sem fonte. A lição sem trecho foi
"A terminação na terceira pessoa" (verbos em inglês). Os dados brutos, com o trecho de cada lição, estão em `resultado.json`
(e as duas execuções em `resultado-*.json`).

## Limites (leia antes de citar o número)

- **Amostra pequena:** 6 materiais, 22 lições, uma execução só, sem repetição. Não é uma taxa estável.
- **Materiais fáceis:** textos curtos (600 a 900 caracteres), escritos por nós, em DOCX com texto limpo. Cada um vira
  uma única "página" no Studoo, então acertar a página indicada é trivial aqui. Não mede PDF, foto/OCR, tabela, material longo
  nem material de outras pessoas.
- **Não separa como a citação casou.** A API não expõe se o trecho veio literal, normalizado (caixa, aspas, espaços, acento)
  ou pela melhor janela de linhas. "Localizada" quer dizer que o servidor achou um trecho real da página, não que a IA copiou
  a frase letra por letra.
- **Não avalia se a citação sustenta a lição.** Mede só se a fonte aponta para um trecho que existe no material.
- Versão da produção no momento: a que estava publicada em 30/11/2026 ao meio-dia (não conferi o commit).

## Como reproduzir

Requisitos: Node 22+ e o pacote `fflate` (o script usa o `node_modules` do repositório do Studoo; aponte com `STUDOO_REPO`).

```bash
cd docs/avaliacao-citacao
STUDOO_REPO=../.. node medir.mjs                 # os 6 materiais (6 gerações)
node medir.mjs --de 0 --max 1                                 # só o primeiro, para testar (1 geração)
node medir.mjs --base http://localhost:3000                   # contra um servidor local
```

O script cria um visitante, aceita o uso de IA de terceiro quando o servidor pede, monta o DOCX de cada `materiais/*.txt`
(o DOCX também fica salvo em `materiais/`), envia, gera e aceita a trilha e lê as lições. Cada execução grava
`resultado-<data>.json`. Atenção: cada material gasta uma geração da cota da demo.

## Parágrafo para o README

> **Fontes das trilhas de material (medição de 30/11/2026).** Na demo pública de produção (IA da OpenAI), enviamos 6 materiais
> curtos em DOCX, escritos por nós (porcentagem, frações, fotossíntese, Revolução Francesa, verbos em inglês e equação do 1º grau),
> e lemos as 22 lições geradas. Em 21 delas (95,5%) o servidor localizou na página indicada o trecho do material citado pela
> lição, e o trecho conferiu com o texto da página. Em 1 lição a fonte apareceu com o aviso "Trecho não localizado nesta página".
> É uma amostra pequena (6 materiais, uma execução), com textos curtos e limpos de uma página. Não mede PDF, foto, material longo
> nem se a citação sustenta o conteúdo da lição. O script e os materiais para refazer a medição estão em `avaliacao-citacao/`.
