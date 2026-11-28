// Issues #119 e #120 (web, com o app igual pela regra de paridade).
// #120: o trecho de código da lição aparece como num editor: fonte monoespaçada, cores por tipo (contrato `codigo-realce`,
// as mesmas na web e no app), recuo e quebras de linha preservados, e a linha longa quebra dentro do bloco alinhada ao recuo.
// #119: a faixa de retorno encosta na borda de baixo: o confete do acerto não estica mais a página abaixo do rodapé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { join, resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CORES_DO_CODIGO, linhasDoCodigo, partesSemRecuo } from '@studoo/contratos';

register('data:text/javascript,' + encodeURIComponent(`export async function load(url, contexto, proximo) {
  if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
  return proximo(url, contexto);
}`));
const raiz = resolve(import.meta.dirname, '..');
const ler = (caminho) => readFileSync(join(raiz, caminho), 'utf8');
const { EtapaExercicio } = await import('../src/app/aula.tsx');

/** O exemplo da issue #120: a chamada Python com a lacuna em `max_tokens=`. */
const CHAMADA = [
  'resposta = cliente.chat.completions.create(',
  '    model="gpt-4o-mini",',
  '    messages=[{"role": "user", "content": "Explique o que é uma API em uma frase."}],',
  '    max_tokens=____',
  ')',
].join('\n');

const plano = (valor) => JSON.parse(JSON.stringify(valor));
const tipos = (linha) => linha.partes.map(({ tipo, texto }) => `${tipo}:${texto}`);
const entidades = (html) => html.replaceAll('&quot;', '"').replaceAll('&amp;', '&').replaceAll('&#x27;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>');
const etapa = (exercicio, props = {}) => renderToStaticMarkup(createElement(EtapaExercicio, {
  exercicio, indice: 0, total: 1, resposta: '', inicial: '', mudar() {}, ocupado: false, responder() {}, formulario: null, titulo: null, avaliacao: null, ...props,
}));

test('contrato: cada linha guarda o recuo, e as partes saem por tipo (função, texto entre aspas, lacuna)', () => {
  const linhas = linhasDoCodigo(CHAMADA);
  assert.deepEqual(linhas.map(({ recuo }) => recuo), [0, 4, 4, 4, 0]);
  assert.deepEqual(tipos(linhas[0]), ['texto:resposta = cliente.chat.completions.', 'funcao:create', 'texto:(']);
  assert.deepEqual(tipos(linhas[1]), ['texto:    model=', 'aspas:"gpt-4o-mini"', 'texto:,']);
  assert.ok(tipos(linhas[2]).includes('aspas:"Explique o que é uma API em uma frase."'), 'o texto entre aspas inteiro, sem quebrar no espaço');
  assert.deepEqual(tipos(linhas[3]), ['texto:    max_tokens=', 'lacuna:']);
  // Juntas, as partes refazem a linha (menos a lacuna, que vira o espaço da resposta).
  assert.equal(linhas.map((linha) => linha.partes.map(({ texto }) => texto).join('')).join('\n'), CHAMADA.replace('____', ''));
});

test('contrato: palavras, números e comentários de Python, JavaScript, SQL e shell; o que parece mas não é fica como texto', () => {
  const [sql, shell, js, py, css, url] = linhasDoCodigo([
    'SELECT nome FROM alunos WHERE nota >= 7.5; -- aprovados',
    'echo "$HOME" ___ && echo $PATH',
    'const total = 0x1F; // em hexadecimal',
    'def media(notas):  # devolve a média',
    'cor: #fff;',
    'abra "https://x.com" ou https://y.com',
  ].join('\n'));
  assert.deepEqual(tipos(sql), ['palavra:SELECT', 'texto: nome ', 'palavra:FROM', 'texto: alunos ', 'palavra:WHERE', 'texto: nota >= ', 'numero:7.5', 'texto:; ', 'comentario:-- aprovados']);
  assert.deepEqual(tipos(shell), ['palavra:echo', 'texto: ', 'aspas:"$HOME"', 'texto: ', 'lacuna:', 'texto: && ', 'palavra:echo', 'texto: $PATH']);
  assert.deepEqual(tipos(js), ['palavra:const', 'texto: total = ', 'numero:0x1F', 'texto:; ', 'comentario:// em hexadecimal']);
  assert.deepEqual(tipos(py), ['palavra:def', 'texto: ', 'funcao:media', 'texto:(notas):  ', 'comentario:# devolve a média']);
  assert.deepEqual(tipos(css), ['texto:cor: #fff;'], '#fff não é comentário');
  assert.ok(!tipos(url).some((parte) => parte.startsWith('comentario')), 'o // de um endereço não é comentário');
});

test('contrato: a lacuna dentro das aspas ou colada num nome continua lacuna; tabulação vale 4 espaços; linha vazia fica', () => {
  const [aspas, colada, tab, vazia] = linhasDoCodigo('model="___"\nmax____\n\tx = 1\n\n');
  assert.deepEqual(tipos(aspas), ['texto:model=', 'aspas:"', 'lacuna:', 'aspas:"']);
  assert.deepEqual(tipos(colada), ['texto:max', 'lacuna:']);
  assert.equal(tab.recuo, 4);
  assert.deepEqual(plano(partesSemRecuo(tab)), [{ tipo: 'texto', texto: 'x = ' }, { tipo: 'numero', texto: '1' }], 'o app tira o recuo das partes e desenha com margem');
  assert.deepEqual(plano(vazia), { recuo: 0, partes: [] });
});

test('contrato: todas as cores passam de 7:1 sobre o fundo do bloco', () => {
  const luminancia = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const fundo = luminancia(CORES_DO_CODIGO.fundo);
  for (const [nome, cor] of Object.entries(CORES_DO_CODIGO)) {
    if (nome === 'fundo') continue;
    const contraste = (luminancia(cor) + 0.05) / (fundo + 0.05);
    assert.ok(contraste >= 7, `${nome} (${cor}): ${contraste.toFixed(2)}:1`);
  }
});

test('web: o bloco numera as linhas, guarda o recuo de cada uma e pinta as partes; o número fica fora do leitor e da cópia', () => {
  const html = etapa({ tipo: 'lacuna', enunciado: 'Complete o pedido.', trecho: CHAMADA, trechoTipo: 'codigo' });
  const bloco = entidades(html.slice(html.indexOf('<pre'), html.indexOf('</pre>')));
  assert.match(bloco, /<pre class="licao-codigo" data-numerada="true" style="--digitos:1">/);
  assert.deepEqual([...bloco.matchAll(/--recuo:(\d+)/g)].map(([, recuo]) => Number(recuo)), [0, 4, 4, 4, 0]);
  assert.deepEqual([...bloco.matchAll(/<span class="licao-codigo__numero" aria-hidden="true">(\d+)<\/span>/g)].map(([, n]) => n), ['1', '2', '3', '4', '5']);
  assert.match(bloco, /<span class="codigo-funcao">create<\/span>/);
  assert.match(bloco, /<span class="codigo-aspas">"Explique o que é uma API em uma frase."<\/span>/);
  assert.match(bloco, /max_tokens=<span class="trecho-lacuna" aria-label="lacuna">/);
  // Sem os números, o texto de cada linha é o do código, com os espaços do recuo (copiar o bloco dá o código de volta).
  const linhas = [...bloco.matchAll(/<span class="licao-codigo__texto">(.*?)<\/span><\/span>(?=<span class="licao-codigo__linha"|<\/code>)/g)]
    .map(([, texto]) => texto.replace(/<[^>]*>/g, ''));
  assert.deepEqual(linhas, CHAMADA.replace('____', '  ').split('\n'));
});

test('web: enquanto a pessoa digita, a lacuna do código mostra a resposta; uma linha só não ganha número', () => {
  const html = etapa({ tipo: 'lacuna', enunciado: 'Complete.', trecho: 'print(___)', trechoTipo: 'codigo' }, { resposta: '42' });
  assert.match(html, /<pre class="licao-codigo" style="--digitos:1">/);
  assert.doesNotMatch(html, /licao-codigo__numero/);
  assert.match(html, /<span class="trecho-lacuna" data-preenchida="true">42<\/span>/);
});

test('web: o CSS do bloco é o de um editor (monoespaçada, cores do contrato, quebra alinhada ao recuo, sem alargar a página)', () => {
  const css = ler('src/app/globals.css');
  const regra = (seletor) => css.match(new RegExp(`(?:^|\\n)${seletor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`))?.[1] ?? '';
  assert.match(regra('.licao-codigo'), /font-family: ui-monospace,[^;]*monospace;/);
  assert.match(regra('.licao-codigo'), new RegExp(`background: ${CORES_DO_CODIGO.fundo.toLowerCase()};`));
  const texto = regra('.licao-codigo__texto');
  assert.match(texto, /white-space: pre-wrap;/, 'quebras de linha e recuo preservados');
  assert.match(texto, /padding-inline-start: calc\(var\(--recuo, 0\) \* 1ch\);/);
  assert.match(texto, /text-indent: calc\(var\(--recuo, 0\) \* -1ch\);/, 'a continuação da linha longa fica alinhada ao recuo');
  assert.match(texto, /overflow-wrap: break-word;/, 'quebra nos espaços antes de partir uma palavra');
  assert.match(texto, /min-width: 0;/, 'a linha longa não alarga a página');
  assert.doesNotMatch(regra('.licao-codigo') + texto, /anywhere/, 'o corte em qualquer letra (que partia o texto entre aspas) saiu do bloco');
  for (const tipo of ['palavra', 'aspas', 'numero', 'funcao', 'comentario']) {
    assert.match(regra(`.codigo-${tipo}`), new RegExp(`color: ${CORES_DO_CODIGO[tipo].toLowerCase()};`), tipo);
  }
});

test('app: o mesmo bloco, com o contrato, as mesmas cores, recuo por margem, números fora do leitor e Menlo no iPhone', () => {
  const app = ler('apps/mobile/src/aula-formatos.tsx');
  assert.match(app, /case 'codigo':\n\s+return <BlocoDeCodigo texto=\{texto\} preenchimento=\{preenchimento\} \/>;/);
  assert.match(app, /const linhas = linhasDoCodigo\(texto\);/);
  assert.match(app, /partesSemRecuo\(linha\)/);
  assert.match(app, /paddingLeft: linha\.recuo \* CARACTERE_DO_CODIGO/);
  assert.match(app, /importantForAccessibility="no" accessibilityElementsHidden>\{posicao \+ 1\}/);
  assert.match(app, /accessibilityLabel="lacuna" style=\{formatos\.codigoLacuna\}/);
  assert.match(app, /fontFamily: Platform\.select\(\{ ios: 'Menlo', default: 'monospace' \}\)/);
  for (const tipo of ['palavra', 'aspas', 'numero', 'funcao', 'comentario']) assert.match(app, new RegExp(`${tipo}: \\{ color: CORES_DO_CODIGO\\.${tipo}`));
});

test('#119: o confete do acerto não fica parado fora do rodapé, e nada passa da borda de baixo da aula', () => {
  const festa = ler('src/ui/festa.css');
  assert.match(festa, /animation: confete-estouro 900ms cubic-bezier\(0\.15, 0\.7, 0\.3, 1\) var\(--atraso\);/, 'sem forwards: a peça transparente volta ao centro');
  assert.match(ler('src/app/aula.css'), /\n\.estudo:has\(\.painel--aula\) \{ overflow: clip; \}/, 'o corte não cria rolagem: o topo e o rodapé continuam presos');
});
