// O fluxograma da arquitetura no README (mermaid) precisa renderizar também em visualizadores com mermaid 9, que não
// conhecem a ligação invisível `~~~` e mostram "falha ao renderizar". Os módulos do servidor ficam lado a lado com
// ligações comuns (`---`) escondidas por `linkStyle`, que conta as ligações pela ordem: a corrente tem de ser a primeira.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const readme = readFileSync(resolve(import.meta.dirname, '..', 'README.md'), 'utf8').replace(/\r/g, '');
const blocos = [...readme.matchAll(/```mermaid\n([\s\S]*?)```/g)].map((m) => m[1]);

test('o README tem o fluxograma e nenhum bloco mermaid usa a ligação invisível ~~~', () => {
  assert.ok(blocos.length >= 1);
  for (const bloco of blocos) assert.doesNotMatch(bloco, /~~~/);
});

test('as ligações escondidas pelo linkStyle são exatamente a corrente que alinha os módulos', () => {
  const linhas = blocos[0].split('\n').map((l) => l.trim());
  const primeiraLigacao = linhas.find((l) => !l.startsWith('%%') && /--|-\./.test(l));
  assert.match(primeiraLigacao, /^\w+( --- \w+)+$/);
  const segmentos = primeiraLigacao.split(' --- ').length - 1;
  const escondidas = linhas.find((l) => l.startsWith('linkStyle'))?.match(/^linkStyle ([\d,]+) stroke:transparent$/)?.[1];
  assert.equal(escondidas, Array.from({ length: segmentos }, (_, i) => i).join(','));
});
