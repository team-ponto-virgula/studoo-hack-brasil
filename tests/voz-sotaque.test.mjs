import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// Voz ao vivo (30/11): a pedido do dono, o Stu fala com sotaque brasileiro, e não americano.
const realtime = readFileSync(new URL('../src/servidor/ia/realtime.ts', import.meta.url), 'utf8');

test('a voz ao vivo pede pronúncia e sotaque brasileiros, antes das outras regras', () => {
  const regras = realtime.indexOf('"Regras obrigatórias de condução:"');
  const sotaque = realtime.indexOf('sotaque brasileiro natural');
  assert.ok(regras > 0 && sotaque > regras, 'a regra do sotaque vem logo depois do título das regras');
  assert.match(realtime, /nunca americano nem de Portugal/);
  assert.match(realtime, /language: "pt"/, 'a transcrição continua em português');
});
