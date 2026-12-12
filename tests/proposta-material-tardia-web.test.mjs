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

test('#212 e #321: modo, objetivo e material identificam cada edição nas duas plataformas', () => {
  for (const caminho of ['src/app/estudio.tsx', 'apps/mobile/src/estudio-adaptativo.tsx']) {
    const fonte = ler(caminho);
    assert.match(fonte, /const pedido = useMemo\([\s\S]*?, \[ativo, objetivo, material\]\);/);
    assert.match(fonte, /pedidoAtual\.current = pedido;/, 'o ref acompanha cada edição');
    assert.match(fonte, /const aindaAtual = \(\) => vivo\.current && pedidoAtual\.current === pedido;/);
    assert.match(fonte, /const proposta = await cliente\.proporMaterial\(material\.id, pedido\.objetivo\);\s*if \(aindaAtual\(\)\) onProposta\(proposta\);/);
    assert.doesNotMatch(fonte, /if \(vivo\.current\) onProposta\(/, 'estar montada é insuficiente para a resposta assumir a tela');
  }
  assert.match(ler('apps/mobile/src/estudo.tsx'), /<MaterialParaTrilha[\s\S]*?ativo=\{modo === 'material'\}/);
});
