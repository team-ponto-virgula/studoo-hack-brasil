import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { jornadaAzul } from '../packages/contratos/src/jornada-azul.ts';
import { VISUAL_ONBOARDING } from '../packages/contratos/src/onboarding-visual.ts';

// Refino de 28/11/2026: o acesso, as boas-vindas, o preparo do primeiro estudo, a meta e a primeira vitória usam a
// linguagem da Jornada Azul (tokens, Quicksand nos títulos, Nunito no texto, botão com degrau). Sem paleta nem fonte próprias.
const ler = (caminho) => readFile(new URL(`../${caminho}`, import.meta.url), 'utf8');
const css = {
  acesso: await ler('src/app/acesso/acesso.css'),
  boasVindas: await ler('src/app/boas-vindas/boas-vindas.css'),
  jornada: await ler('src/app/onboarding/jornada.css'),
  cena: await ler('src/app/onboarding/visual.css'),
};

test('a paleta e a tipografia do onboarding são as da Jornada Azul', () => {
  const { cores, raios, tipografia } = jornadaAzul;
  assert.deepEqual(VISUAL_ONBOARDING.cores, {
    tinta: cores.texto, secundario: cores.textoSecundario, azul: cores.acao, superficie: cores.superficieSutil,
    borda: cores.gelo, azulSuave: cores.nevoa, azulLinha: cores.destaqueBorda, branco: cores.fundo,
  });
  assert.deepEqual(VISUAL_ONBOARDING.raio, { campo: raios.campo, cartao: raios.bloco, botao: raios.campo });
  assert.equal(VISUAL_ONBOARDING.titulo.tamanho, tipografia.titulo.tamanho);
  assert.equal(VISUAL_ONBOARDING.titulo.linha, tipografia.titulo.entrelinha);
  assert.equal(Number(VISUAL_ONBOARDING.titulo.peso), tipografia.titulo.peso);
  assert.equal(VISUAL_ONBOARDING.titulo.entreletra, -0.035 * tipografia.titulo.tamanho, 'o mesmo -0.035em dos títulos da web');
  assert.deepEqual(VISUAL_ONBOARDING.descricao, { tamanho: tipografia.corpo.tamanho, linha: tipografia.corpo.entrelinha });
});

test('web: nenhuma dessas telas volta a ter fonte ou cor fora dos tokens', () => {
  for (const [nome, texto] of Object.entries(css)) {
    assert.doesNotMatch(texto, /\bInter\b/, `${nome}: sem a fonte Inter`);
    assert.doesNotMatch(texto, /#(2854f4|17213d|626b7e|8590a6|b32735|7898ff|1e46d9)\b/i, `${nome}: sem as cores da paleta antiga`);
  }
  assert.match(css.acesso, /\.acesso__titulo \{[^}]*font-family: Quicksand, sans-serif; font-size: 1\.875rem; line-height: 2\.375rem; font-weight: 700; letter-spacing: -0\.035em;/);
  assert.match(css.jornada, /\.jornada-preparo h1 \{[^}]*font-family: Quicksand, sans-serif; font-size: 1\.875rem; font-weight: 700; letter-spacing: -0\.035em; line-height: 2\.375rem;/);
});

test('web: a ação principal tem o degrau da Jornada Azul e afunda ao toque; o campo tem a borda e o anel do sistema', () => {
  for (const [texto, seletor] of [[css.acesso, 'acesso__principal'], [css.jornada, 'jornada-primario']]) {
    const regra = new RegExp(`\\.${seletor} \\{([^}]*)\\}`).exec(texto)?.[1] ?? '';
    assert.match(regra, /min-height: var\(--jornada-acao\)/);
    assert.match(regra, /border-radius: var\(--raio-campo\)/);
    assert.match(regra, /box-shadow: 0 var\(--jornada-degrau\) 0 var\(--labio\)/);
    assert.match(regra, /font-size: 1\.0625rem/);
    assert.match(regra, /font-weight: 800/);
    assert.match(texto, new RegExp(`\\.${seletor}:active:not\\(:disabled\\) \\{ box-shadow: 0 1px 0 var\\(--labio\\); transform: translateY\\(3px\\); \\}`));
    assert.match(texto, new RegExp(`\\.${seletor}:disabled \\{ --labio: var\\(--labio-neutro\\); color: var\\(--texto2\\); border-color: var\\(--gelo\\); background: var\\(--nevoa\\);`));
  }
  assert.match(css.acesso, /\.acesso input \{[^}]*min-height: var\(--jornada-acao\);[^}]*border: 1\.5px solid var\(--borda-campo\); border-radius: var\(--raio-campo\);/);
  assert.match(css.acesso, /\.acesso input:focus \{ outline: none; border-color: var\(--acao\); box-shadow: 0 0 0 3px rgb\(36 87 221 \/ \.16\); \}/);
  assert.match(css.acesso, /\.acesso :is\(button, input, a\):focus-visible \{ outline: 3px solid var\(--acao\); outline-offset: 3px; \}/);
});

test('web: nenhum texto dessas telas fica abaixo de 13 px, e os links de ação têm 14 px ou mais', () => {
  for (const [nome, texto] of Object.entries(css)) {
    for (const [, valor, unidade] of texto.matchAll(/font-size: ([\d.]+)(rem|px)/g)) {
      const px = unidade === 'rem' ? Number(valor) * 16 : Number(valor);
      assert.ok(px >= 13, `${nome}: font-size ${valor}${unidade}`);
    }
  }
  assert.match(css.acesso, /\.acesso__senha-rotulo a \{ font-size: \.875rem; \}/, '"Esqueci minha senha"');
  assert.match(css.acesso, /\.acesso__email-contexto \.acesso__texto \{ flex-shrink: 0; font-size: \.875rem; \}/, '"Alterar"');
});

test('web: os passos do preparo não usam mais a classe do ProgressoStudoo', async () => {
  const preparo = await ler('src/app/onboarding/jornada.tsx');
  assert.match(preparo, /<div className="jornada-preparo__passos" aria-hidden="true">/);
  assert.doesNotMatch(preparo, /className="jornada-progresso"/);
  assert.doesNotMatch(css.jornada, /^\.jornada-progresso\b/m);
  assert.match(await ler('src/ui/jornada.tsx'), /jornada-progresso/, 'o nome continua sendo o do componente do sistema');
});

test('web: o realce de "passar por cima" só existe onde há ponteiro (no toque ele ficava preso depois do toque)', () => {
  for (const [nome, texto] of Object.entries(css)) {
    for (const linha of texto.split('\n')) {
      if (linha.includes(':hover')) assert.match(linha, /^@media \(hover: hover\) \{/, `${nome}: ${linha.slice(0, 80)}`);
    }
  }
});

test('"Experimentar sem conta" aparece como ação (azul, peso de ação) na web e no app', async () => {
  assert.match(css.acesso, /\.acesso__visitante \{[^}]*color: var\(--acesso-blue\); font-size: 1rem; line-height: 1\.5; font-weight: 800; \}/);
  const app = await ler('apps/mobile/src/acesso-mobile.tsx');
  assert.match(app, /<LinkAcesso rotulo="Experimentar sem conta" acao=/, 'no app o link não é mais o discreto (cinza)');
});

test('app: o acesso e o onboarding usam as fontes e as cores do tema, e o botão é o do sistema', async () => {
  const telas = {
    acesso: await ler('apps/mobile/src/acesso-mobile.tsx'),
    cadastro: await ler('apps/mobile/src/cadastro.tsx'),
    jornada: await ler('apps/mobile/src/jornada-conta.tsx'),
    estudo: await ler('apps/mobile/src/estudo.tsx'),
  };
  for (const [nome, texto] of Object.entries(telas)) {
    assert.doesNotMatch(texto, /fontFamily: 'Inter'/, `${nome}: sem a fonte Inter`);
    assert.doesNotMatch(texto, /#(2854f4|17213d|626b7e|8590a6|b32735|7898ff|1e46d9)\b/i, `${nome}: sem as cores da paleta antiga`);
  }
  // O botão do acesso e a ação principal do preparo delegam ao Botao da Jornada Azul (face de 52, degrau de 4, seta colada ao rótulo).
  assert.match(telas.acesso, /export function BotaoAcesso\([\s\S]*?return <Botao rotulo=\{rotulo\}[^\n]*icone=\{seta \? 'seta' : undefined\} \/>;/);
  assert.match(telas.jornada, /if \(!secundaria\) return <Botao rotulo=\{children\}[^\n]*icone=\{seta \? 'seta' : undefined\} \/>;/);
  // O campo tem a borda do sistema e o mesmo anel de foco da web.
  assert.match(telas.acesso, /caixaCampo: \{[^}]*borderWidth: 1\.5, borderColor: cores\.bordaCampo, borderRadius: raios\.campo/);
  assert.match(telas.acesso, /caixaCampoFocada: \{ borderColor: cor\.azul, boxShadow: '0 0 0 3px rgba\(36, 87, 221, 0\.16\)' \}/);
});

test('a fonte Inter saiu do produto: um só sistema tipográfico (Quicksand nos títulos, Nunito no texto)', async () => {
  assert.doesNotMatch(await ler('src/app/globals.css'), /font-family: Inter|inter-wght/);
  assert.doesNotMatch(await ler('apps/mobile/app/_layout.tsx'), /Inter\.ttf/);
  for (const arquivo of ['public/marca/inter-wght.woff2', 'apps/mobile/assets/fontes/Inter.ttf']) {
    await assert.rejects(readFile(new URL(`../${arquivo}`, import.meta.url)), { code: 'ENOENT' }, arquivo);
  }
});

test('web: o diagnóstico ("Por onde começamos?") tem respiro entre o título, o pedido e a explicação', async () => {
  // O diagnóstico usa .painel--pedido sem .pedido-novo: a regra geral precisa existir, igual à da main.
  assert.match(await ler('src/app/pedido.css'), /^\.painel--pedido \{ display: grid; gap: 24px; width: min\(100%, 44rem\); \}$/m);
  assert.match(await ler('src/app/diagnostico.tsx'), /<section className="painel painel--pedido" aria-labelledby="diagnostico-titulo"/);
});
