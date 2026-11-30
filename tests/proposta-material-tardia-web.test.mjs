// Issue #212: a proposta de material pedida antes de trocar para "Prefiro escrever o assunto" (ou de mudar o objetivo)
// chegava depois e abria sozinha a prévia antiga. A web passa a conferir modo e objetivo atuais, como o app já fazia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const raiz = resolve(import.meta.dirname, '..');
const ler = (caminho) => readFileSync(join(raiz, caminho), 'utf8');

test('#212: o pedido diz ao material se o modo material está à vista', () => {
  assert.match(ler('src/app/pedido.tsx'), /<MaterialParaTrilha[^>]*ativo=\{modo === 'material'\}/);
});

test('#212: na web, a proposta só navega se o modo e o objetivo ainda são os do pedido', () => {
  const fonte = ler('src/app/estudio.tsx');
  assert.match(fonte, /pedidoAtual\.current = \{ objetivoDoMaterial, ativo \};/, 'o ref acompanha o render atual');
  assert.match(fonte, /const pedido = objetivoDoMaterial;\s*const p = await cliente\.proporMaterial\(material\.id, pedido\);\s*if \(vivo\.current && pedidoAtual\.current\.ativo && pedidoAtual\.current\.objetivoDoMaterial === pedido\) onProposta\(p\);/);
  assert.doesNotMatch(fonte, /if \(vivo\.current\) onProposta\(p\);/, 'nenhuma proposta navega só por estar montada');
});

test('#212: paridade, o app confere as mesmas duas condições', () => {
  const app = ler('apps/mobile/src/estudio-adaptativo.tsx');
  assert.match(app, /if \(vivo\.current && pedidoAtual\.current\.ativo && pedidoAtual\.current\.objetivoDoMaterial === objetivoDoMaterial\) onProposta\(p\);/);
  assert.match(ler('apps/mobile/src/estudo.tsx'), /<MaterialParaTrilha[\s\S]*?ativo=\{modo === 'material'\}/);
});
