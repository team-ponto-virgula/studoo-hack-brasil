// Controle de som na web (spec 12): a folha "Som", o botão da aula e a seção do Perfil; textos e estados pelo contrato.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { join, resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { mensagens } from '@studoo/contratos/experiencia';
import { fundoUnicoDaPreferencia, PADRAO_PREFERENCIAS_SOM } from '../packages/contratos/src/catalogo-sons.ts';

const raiz = resolve(import.meta.dirname, '..');
const t = mensagens.som;
// Os componentes importam CSS (pelo ../ui e pelo compartilhar): no Node, cada .css vira um módulo vazio.
register('data:text/javascript,' + encodeURIComponent(`export async function load(url, contexto, proximo) {
  if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
  return proximo(url, contexto);
}`));
const { BotaoSom, FolhaSom, SecaoSomPerfil, ChaveStudoo } = await import('../src/app/som.tsx');

test('folha e perfil expõem as duas chaves independentes e identificam a faixa única', () => {
  for (const [Componente, props] of [[FolhaSom, { aoFechar() {} }], [SecaoSomPerfil, {}]]) {
    const html = renderToStaticMarkup(createElement(Componente, props));
    assert.equal((html.match(/role="switch" aria-checked="true"/g) ?? []).length, 1);
    assert.match(html, /Música de fundo/);
    assert.match(html, /Lo-fi de Estudo, em laço/);
    assert.match(html, /Efeitos sonoros/);
    assert.doesNotMatch(html, /role="radio|type="checkbox"|novidade|Chuva Suave/);
    assert.match(html, /role="status"/);
  }
  const folha = renderToStaticMarkup(createElement(FolhaSom, { aoFechar() {} }));
  assert.match(folha, /role="dialog" aria-modal="true"/);
  assert.ok(folha.includes(t.rodapeMusica));
  assert.match(folha, /acessorio-fone/);
  assert.match(renderToStaticMarkup(createElement(ChaveStudoo, { ligada: false, aoMudar() {}, rotuloId: 'x' })),
    /role="switch" aria-checked="false" aria-labelledby="x"/);
});

test('o primeiro acesso é silencioso e os fundos antigos ligados recebem o Lo-fi', () => {
  assert.deepEqual(PADRAO_PREFERENCIAS_SOM, { efeitosAtivos: true, fundo: 'mudo' });
  for (const anterior of ['foco_calmo', 'chuva_suave', 'lofi_estudo', 'biblioteca', 'brisa_natural']) {
    assert.equal(fundoUnicoDaPreferencia(anterior), 'lofi_estudo');
  }
  for (const valor of [null, undefined, 'mudo', 'desconhecido']) assert.equal(fundoUnicoDaPreferencia(valor), 'mudo');
});

test('o botão da aula anuncia o estado das duas chaves e abre a folha', () => {
  const html = renderToStaticMarkup(createElement(BotaoSom));
  assert.match(html, /aria-haspopup="dialog"/);
  assert.match(html, /aria-label="Som: música desligada, efeitos ligados"/);
  assert.equal(t.botaoMusicaRotulo(true, false), 'Som: música ligada, efeitos desligados');
  assert.equal(t.botaoMusicaRotulo(false, true), 'Som: música desligada, efeitos ligados');
  assert.equal(t.botaoMusicaRotulo(true, true, 'gravando'), 'Som: música pausada enquanto você grava');
});

test('o layout conserva o áudio na entrada, na aula e nos links de trilha e perfil públicos', () => {
  const fonte = arq => readFileSync(join(raiz, 'src/app', arq), 'utf8');
  assert.match(fonte('layout.tsx'), /<AmbienteSom \/>/);
  assert.doesNotMatch(fonte('ambiente-som.tsx'), /definirAreaDaMusica|definirAreaPermitida/);
  assert.match(fonte('publico.tsx'), /<Link href="\/"/);
  assert.doesNotMatch(fonte('login/entrada.tsx'), /window\.location\.replace/);
  assert.doesNotMatch(fonte('estudo.tsx'), /useAreaDoSom|window\.location\.replace/);
  assert.match(fonte('aula.tsx'), /<BotaoSom \/>/);
  assert.ok(fonte('perfil.tsx').indexOf('<SecaoSomPerfil />') < fonte('perfil.tsx').indexOf('aria-labelledby="perfil-conta"'));
});

test('X17: a chave desligada tem trilho de 3:1 ou mais contra o fundo (WCAG 1.4.11), no token dos campos, como no app', () => {
  const css = readFileSync(join(raiz, 'src/app/som.css'), 'utf8');
  const chave = css.slice(css.indexOf('.chave-studoo {'), css.indexOf('}', css.indexOf('.chave-studoo {')));
  assert.match(chave, /background: var\(--borda-campo\);/);
  assert.doesNotMatch(css, /#c9d1ea/i, 'o trilho claro (1,52:1) saiu');
  // O token vale o mesmo na web e no app (jornada-azul.ts gera os dois), e o contraste é medido aqui, contra o branco e o papel.
  const azul = readFileSync(join(raiz, 'packages/contratos/src/jornada-azul.ts'), 'utf8');
  const cor = azul.match(/bordaCampo: '(#[0-9A-Fa-f]{6})'/)[1];
  assert.match(readFileSync(join(raiz, 'src/ui/jornada-tokens.css'), 'utf8'), new RegExp(`--borda-campo: ${cor};`, 'i'));
  assert.match(readFileSync(join(raiz, 'apps/mobile/src/som.tsx'), 'utf8'), /chave: \{[^}]*backgroundColor: cores\.bordaCampo/);
  const luz = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((soma, c, i) => soma + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const fundo of ['#FFFFFF', '#F6F4FF']) assert.ok(contraste(cor, fundo) >= 3, `${cor} contra ${fundo}: ${contraste(cor, fundo).toFixed(2)}:1`);
  // A regra vale em todos os estados: nenhum seletor de foco ou de desativado troca o trilho por um mais claro.
  assert.doesNotMatch(css, /\.chave-studoo:(disabled|focus|focus-visible)[^{]*\{[^}]*background/);
});
