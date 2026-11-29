import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCOS, JANELA_DECODIFICANDO, ritmoDaLetra, trechoDecodificando } from '../packages/contratos/src/impressora.ts';

// Fita (docs/ui/DIRECAO-FITA.md §4): a impressora da criação ao vivo, igual na web (src/app/impressora.tsx) e no app (fita-criacao.tsx).
test('M4: de 14 a 28 ms por letra, pausa depois da pontuação e respiro no espaço, sempre igual para o mesmo texto', () => {
  const texto = 'Frações: do inteiro à soma';
  for (let i = 1; i < texto.length; i += 1) {
    const ms = ritmoDaLetra(texto, i);
    if (texto[i - 1] === ':') assert.equal(ms, 180);
    else if (texto[i - 1] === ' ') assert.equal(ms, 36);
    else assert.ok(ms >= 14 && ms <= 28, `${i}: ${ms}`);
    assert.equal(ms, ritmoDaLetra(texto, i));
  }
});

test('M9: só letras dentro da janela embaralham, nunca espaços, e a lição inteira sai limpa', () => {
  const texto = 'Comparar frações com o mesmo denominador e somar as partes';
  const meio = trechoDecodificando(texto, 50);
  assert.equal(meio.map((p) => (p.bloco ? 'x' : p.texto)).join('').length, 50, 'cada bloco ocupa uma letra');
  assert.ok(meio.some((p) => p.bloco), 'há trecho decodificando');
  let posicao = 0;
  for (const pedaco of meio) {
    if (pedaco.bloco) {
      assert.ok(BLOCOS.includes(pedaco.texto));
      assert.notEqual(texto[posicao], ' ');
      assert.ok(50 - posicao <= JANELA_DECODIFICANDO, 'fora da janela já resolveu');
    }
    posicao += pedaco.bloco ? 1 : pedaco.texto.length;
  }
  assert.deepEqual(trechoDecodificando(texto, texto.length), [{ texto }]);
});
