// Poses do Stu por assunto (28/11): catálogo fixo em vez de uma pose gerada por lição. A IA manda a chave na linha da lição;
// sem ela, a chave sai das palavras da lição e, depois, das da trilha.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ASSUNTOS_DO_STU, CATALOGO_STU, assuntoDaLicao, assuntoPorPalavras, assuntoValido, interpretarEventoGeracao } from '@studoo/contratos';
import { lerLinha } from '../src/servidor/ia/comum.ts';

test('cada chave do catálogo tem a pose gerada no kit do mascote', () => {
  const nomes = new Set(Object.keys(CATALOGO_STU));
  assert.ok(ASSUNTOS_DO_STU.length >= 10);
  for (const { chave } of ASSUNTOS_DO_STU) assert.ok(nomes.has(`assunto-${chave}`), chave);
});

test('a chave da IA vale só se estiver no catálogo; sem ela, as palavras decidem', () => {
  assert.equal(assuntoValido('violao'), true);
  assert.equal(assuntoValido('inventada'), false);
  assert.equal(assuntoPorPalavras('Montar o acorde Lá menor no violão'), 'violao');
  assert.equal(assuntoPorPalavras('Somar frações com o mesmo denominador'), 'fracoes');
  // "leis" e "saque" são genéricas: Newton é física (não justiça) e o saque do vôlei não empata com o tênis.
  assert.equal(assuntoPorPalavras('Leis de Newton'), 'fisica');
  assert.equal(assuntoPorPalavras('Saque no vôlei'), 'voleibol');
  assert.equal(assuntoPorPalavras('Algo sem assunto nenhum'), undefined);
  assert.equal(assuntoDaLicao({ titulo: 'Qualquer', assunto: 'quimica' }), 'quimica');
  assert.equal(assuntoDaLicao({ titulo: 'Ritmo: batida para baixo', assunto: 'inventada' }), 'violao');
  assert.equal(assuntoDaLicao({ titulo: 'Primeiros passos' }, 'Violão do zero: primeiros acordes'), 'violao');
});

test('a linha da lição carrega o assunto do modelo até o cliente, e descarta chave fora do catálogo', () => {
  assert.equal(lerLinha('{"tipo":"licao","titulo":"Acordes","assunto":"violao"}')?.assunto, 'violao');
  assert.equal(lerLinha('{"tipo":"licao","titulo":"Acordes","assunto":"xyz"}')?.assunto, undefined);
  assert.equal(interpretarEventoGeracao('{"tipo":"licao","fluxo":0,"licao":0,"titulo":"A","assunto":"fracoes"}')?.assunto, 'fracoes');
  assert.equal('assunto' in (interpretarEventoGeracao('{"tipo":"licao","fluxo":0,"licao":0,"titulo":"A","assunto":"xyz"}') ?? {}), false);
});
