// #183: "R$ 50,00" não pode quebrar entre o símbolo e o valor. A IA escreve um espaço comum depois de "R$", e em 390 px o título
// "Calcule 18% de R$ 50,00." saía "Calcule 18% de R$ / 50,00.". Quem desenha o texto (web e app) troca esse espaço por um inseparável
// (U+00A0, `dinheiroSemQuebra`); as partes do texto e o que o leitor de tela lê continuam com o espaço comum.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { join, resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { dinheiroSemQuebra, falarTextoComFormulas, partirTextoComFormulas } from '@studoo/contratos';

register('data:text/javascript,' + encodeURIComponent(`export async function load(url, contexto, proximo) {
  if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
  return proximo(url, contexto);
}`));

const raiz = resolve(import.meta.dirname, '..');
const { TextoComFormulas } = await import('../src/app/texto-com-formulas.tsx');
const NBSP = ' ';
const html = (elemento) => renderToStaticMarkup(elemento);

test('o título e o "Sua vez" da prova real: "R$" e o valor ficam juntos', () => {
  assert.equal(dinheiroSemQuebra('Calcule 18% de R$ 50,00.'), `Calcule 18% de R$${NBSP}50,00.`);
  assert.equal(dinheiroSemQuebra('Qual é o valor, em reais, de 18% de R$ 50,00?'), `Qual é o valor, em reais, de 18% de R$${NBSP}50,00?`);
});

test('todo valor da frase, US$ também', () => {
  assert.equal(dinheiroSemQuebra('Gastei R$ 5,00 e depois R$ 10,00 (US$ 2).'), `Gastei R$${NBSP}5,00 e depois R$${NBSP}10,00 (US$${NBSP}2).`);
  assert.equal(dinheiroSemQuebra('Total: R$ 1.250,50.'), `Total: R$${NBSP}1.250,50.`);
});

test('só dinheiro: sem número depois, colado, ou "R" no fim de uma palavra, nada muda', () => {
  for (const texto of ['O símbolo R$ e o real.', 'Custa R$50.', 'Use $HOME e $PATH.', 'BR$ 5 não é moeda daqui.']) {
    assert.equal(dinheiroSemQuebra(texto), texto);
  }
});

test('na web: com e sem fórmula, o texto da tela leva o espaço inseparável; o do leitor de tela, não', () => {
  assert.equal(html(createElement(TextoComFormulas, { como: 'h2', texto: 'Calcule 18% de R$ 50,00.' })), `<h2>Calcule 18% de R$${NBSP}50,00.</h2>`);
  assert.equal(html(createElement(TextoComFormulas, { texto: 'R$ 5,00 e mais $3$' })), `<span>R$${NBSP}5,00 e mais 3</span>`, 'antes da medida, o texto linear');
  const medido = html(createElement(TextoComFormulas, { como: 'p', texto: 'Se $x = 3$, o total é R$ 50,00.', medidas: { largura: 358, tamanho: 16, peso: 400 } }));
  assert.match(medido, new RegExp(`o total é R\\$${NBSP}50,00\\.`), 'o texto ao lado da fórmula desenhada');
  assert.match(medido, /<span class="somente-leitor">[^<]*R\$ 50,00/, 'o leitor de tela lê o espaço comum');
  assert.equal(falarTextoComFormulas('Calcule 18% de R$ 50,00.'), 'Calcule 18% de R$ 50,00.');
  assert.equal(partirTextoComFormulas('Calcule 18% de R$ 50,00.')[0].texto, 'Calcule 18% de R$ 50,00.', 'as partes não mudam');
});

test('no app: os três lugares onde o texto vai para a tela passam por dinheiroSemQuebra (paridade)', () => {
  const fonte = readFileSync(join(raiz, 'apps/mobile/src/texto-com-formulas.tsx'), 'utf8');
  assert.match(fonte, /let texto = dinheiroSemQuebra\(item\.texto\);/, 'o texto entre fórmulas');
  assert.match(fonte, /const resto = dinheiroSemQuebra\(/, 'o texto depois da pontuação colada na fórmula');
  assert.match(fonte, /\{dinheiroSemQuebra\(trechos\.map\(/, 'o texto sem fórmula');
});
