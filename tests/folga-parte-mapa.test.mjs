// X16: no mapa (Fita), a etiqueta da lição atual no fim de uma parte não pode cobrir o "PARTE N" da lição seguinte.
// Medido no Chrome a 360x800 (violão, lição 2 atual, título em três linhas): com 84 px de folga, a sombra da etiqueta passava
// 17 px do fio do "PARTE 2"; cada px de folga é um px de vão. A folga mínima deixa pelo menos 12 px de vão, na web e no app.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { folgaDaLegenda } from '../packages/contratos/src/fita-letreiro.ts';

const ler = (caminho) => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8');
const SOBREPOSICAO_COM_84 = 17;
const VAO_MINIMO = 12;
const folgaMinima = 84 + SOBREPOSICAO_COM_84 + VAO_MINIMO;

test('as legendas crescem pelos dois lados sem invadir a lição vizinha, mesmo com texto ampliado', () => {
  assert.equal(folgaDaLegenda(60, false), 0);
  assert.equal(folgaDaLegenda(140, true), 0);
  // Distância entre centros no mapa compacto, com a etiqueta da lição atual em qualquer lado.
  for (const [atual, proxima, passo] of [[false, false, 116], [false, true, 137], [true, false, 137]]) {
    for (const altura of [60, 140, 223, 518]) {
      for (const outra of [60, 140, 223, 518]) {
        const distancia = passo + folgaDaLegenda(altura, atual) + folgaDaLegenda(outra, proxima);
        assert.ok(distancia - (altura + outra) / 2 >= VAO_MINIMO);
      }
    }
  }
});

test('web: a atual no fim de uma parte reserva folga para a etiqueta de três linhas', () => {
  const regra = /\.caminho-no\[data-fim-trecho\]\[data-estado='atual'\] \{ padding-bottom: (\d+)px !important; \}/.exec(ler('src/app/fita-trilha.css'));
  assert.ok(regra, 'a regra da atual no fim de uma parte existe');
  assert.ok(Number(regra[1]) >= folgaMinima, `folga ${regra[1]} < ${folgaMinima}`);
});

test('app: espacoNaFita dá a mesma folga que a web à atual no fim de uma parte', () => {
  const app = /if \(fimDoTrecho\) espaco = atual \? (\d+) :/.exec(ler('apps/mobile/src/fita-trilha.tsx'));
  const web = /\.caminho-no\[data-fim-trecho\]\[data-estado='atual'\] \{ padding-bottom: (\d+)px/.exec(ler('src/app/fita-trilha.css'));
  assert.ok(app, 'a folga do fim de parte existe no app');
  assert.ok(Number(app[1]) >= folgaMinima, `folga ${app[1]} < ${folgaMinima}`);
  assert.equal(app[1], web[1], 'paridade com a web');
});
