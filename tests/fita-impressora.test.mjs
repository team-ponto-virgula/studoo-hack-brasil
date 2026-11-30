import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCOS, JANELA_DECODIFICANDO, LINHA_PRONTA_MS, agendaDaLinha, ritmoDaLetra, trechoDecodificando } from '../packages/contratos/src/impressora.ts';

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

// L3 (nota studoo-problemas, 30/11): com a IA real, a proposta chega inteira de uma vez, e a impressora letra a letra levava ~1 s
// por lição (a prévia completa em 12,5 s a 1280 e 20,4 s no 4G). Com as linhas todas disponíveis, cada uma sai em até ~200 ms.
const TITULOS = [
  'Regra de três: o que é uma grandeza proporcional',
  'Montando a proporção a partir da receita',
  'Dobrar e reduzir porções sem errar a conta',
  'Quando a regra de três é inversa',
  'Conversões de medidas na cozinha: xícara, colher e grama',
  'Desafio: adaptar uma receita para 7 pessoas',
  'Revisão: proporções no dia a dia',
  'Erros comuns e como conferir o resultado',
];
const duracao = ({ passos, fim }) => passos.reduce((soma, passo) => soma + passo.espera, 0) + fim;

test('M4 com a proposta inteira: N linhas prontas terminam em até N × 250 ms (antes, letra a letra, ~1 s cada)', () => {
  const pronta = TITULOS.reduce((soma, titulo) => soma + duracao(agendaDaLinha(titulo, true)), 0);
  const letraALetra = TITULOS.reduce((soma, titulo) => soma + duracao(agendaDaLinha(titulo, false)), 0);
  assert.ok(pronta <= TITULOS.length * 250, `${TITULOS.length} linhas prontas em ${pronta} ms`);
  for (const titulo of TITULOS) assert.ok(duracao(agendaDaLinha(titulo, true)) <= LINHA_PRONTA_MS, titulo);
  assert.ok(letraALetra > TITULOS.length * 700, `letra a letra: ${letraALetra} ms`);
});

test('M4 com a proposta inteira: poucos passos largos, sempre avançando, até o título inteiro; o M9 ainda decodifica no meio', () => {
  for (const titulo of TITULOS) {
    const { passos } = agendaDaLinha(titulo, true);
    assert.ok(passos.length <= 6, titulo);
    assert.equal(passos.at(-1).letras, titulo.length, titulo);
    passos.forEach((passo, i) => assert.ok(passo.letras > (passos[i - 1]?.letras ?? 0), `${titulo}: passo ${i}`));
  }
  const titulo = TITULOS[4];
  const meio = agendaDaLinha(titulo, true).passos[2].letras;
  assert.ok(trechoDecodificando(titulo, meio).some((pedaco) => pedaco.bloco), 'os blocos da Fita aparecem, só por menos tempo');
});

test('M4 com as linhas chegando aos poucos: a agenda de sempre, 120 ms, uma letra no ritmoDaLetra e 160 ms antes do visto', () => {
  const titulo = 'Frações: do inteiro à soma';
  const { passos, fim } = agendaDaLinha(titulo, false);
  assert.equal(fim, 160);
  assert.deepEqual(passos.map((passo) => passo.letras), Array.from({ length: titulo.length }, (_, i) => i + 1));
  assert.deepEqual(passos.map((passo) => passo.espera), [120, ...Array.from({ length: titulo.length - 1 }, (_, i) => ritmoDaLetra(titulo, i + 1))]);
});

test('a proposta completa no meio de uma linha: ela segue de onde estava, sem recomeçar', () => {
  const titulo = TITULOS[0];
  const { passos } = agendaDaLinha(titulo, true, 20);
  assert.ok(passos[0].letras > 20);
  assert.equal(passos.at(-1).letras, titulo.length);
  assert.deepEqual(agendaDaLinha(titulo, true, titulo.length).passos, [], 'linha já inteira: só a pausa antes do visto');
});
