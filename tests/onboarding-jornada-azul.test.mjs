import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
const ler = (caminho) => readFile(new URL(`../${caminho}`, import.meta.url), 'utf8');

test('web: o diagnóstico ("Por onde começamos?") tem respiro entre o título, o pedido e a explicação', async () => {
  // O diagnóstico usa .painel--pedido sem .pedido-novo: a regra geral precisa existir, igual à da main.
  assert.match(await ler('src/app/pedido.css'), /^\.painel--pedido \{ display: grid; gap: 24px; width: min\(100%, 44rem\); \}$/m);
  assert.match(await ler('src/app/diagnostico.tsx'), /<section className="painel painel--pedido" aria-labelledby="diagnostico-titulo"/);
});
