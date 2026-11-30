// #266: o andamento das lições (`studoo.aula.<id>`) e o "Continuar" das trilhas (`studoo.plano.<id>`) vencidos saem do
// navegador ao abrir o Studoo, e os válidos ficam. Antes, a chave vencida só saía quando a mesma lição era aberta de novo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

/** Como no navegador, Object.keys(localStorage) lista as chaves guardadas (os métodos não são enumeráveis). */
function armazenamentoFalso() {
  const itens = {};
  Object.defineProperties(itens, {
    getItem: { value: (chave) => (Object.hasOwn(itens, chave) ? itens[chave] : null) },
    setItem: { value: (chave, valor) => { itens[chave] = String(valor); } },
    removeItem: { value: (chave) => { delete itens[chave]; } },
  });
  return itens;
}

test('apaga só os andamentos vencidos ou ilegíveis e deixa os válidos e as outras chaves', async (t) => {
  const armazenamento = armazenamentoFalso();
  const anterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: armazenamento });
  t.after(() => anterior ? Object.defineProperty(globalThis, 'localStorage', anterior) : Reflect.deleteProperty(globalThis, 'localStorage'));
  const { apagarAndamentosVencidos, VALIDADE_ANDAMENTO_MS } = await import('../src/app/dados-da-sessao.ts');
  const agora = 1_800_000_000_000;
  const hora = 3_600_000;
  const chaves = {
    'studoo.aula.valida': JSON.stringify({ passo: 2, rascunhoEnsino: 'meu texto', salvoEm: agora - hora }),
    'studoo.aula.vencida': JSON.stringify({ passo: 2, rascunhoEnsino: 'texto velho', salvoEm: agora - VALIDADE_ANDAMENTO_MS }),
    'studoo.aula.sem-data': JSON.stringify({ passo: 1 }),
    'studoo.aula.ilegivel': '{quebrado',
    'studoo.plano.valido': String(agora - hora),
    'studoo.plano.vencido': String(agora - 2 * VALIDADE_ANDAMENTO_MS),
    'studoo.plano.ilegivel': 'abc',
    'studoo.sons.fundo': '0',
    'outra.coisa': 'fica',
  };
  for (const [chave, valor] of Object.entries(chaves)) armazenamento.setItem(chave, valor);

  apagarAndamentosVencidos(agora);

  assert.deepEqual(Object.keys(armazenamento).sort(), ['outra.coisa', 'studoo.aula.valida', 'studoo.plano.valido', 'studoo.sons.fundo']);
  assert.equal(armazenamento.getItem('studoo.aula.valida'), chaves['studoo.aula.valida'], 'o válido não muda');
});

test('o Studoo varre ao abrir, com a mesma validade que a aula usa ao ler', async () => {
  const estudo = readFileSync(new URL('../src/app/estudo.tsx', import.meta.url), 'utf8');
  assert.match(estudo, /useEffect\(\(\) => \{ apagarAndamentosVencidos\(\); \}, \[\]\);/);
  const { VALIDADE_ANDAMENTO_MS } = await import('../src/app/dados-da-sessao.ts');
  const aula = readFileSync(new URL('../src/app/aula.tsx', import.meta.url), 'utf8');
  for (const leitura of [/Date\.now\(\) - salvo\.salvoEm >= (\d[\d_]*)\)/, /Date\.now\(\) - salvo < (\d[\d_]*)\) return true/]) {
    assert.equal(Number(leitura.exec(aula)?.[1].replaceAll('_', '')), VALIDADE_ANDAMENTO_MS);
  }
});
