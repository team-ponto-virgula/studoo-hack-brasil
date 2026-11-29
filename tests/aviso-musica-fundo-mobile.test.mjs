import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

// AR8 (Jornada Azul, revisão R2) e spec 16, item 14: com a barra parada no alto (a aula), o aviso "Música de fundo ligada."
// não fica mais sobre um botão ou campo que rola por baixo dele ("Enviar minha explicação" no retorno do Explique).
// O app faz o que a web já fazia no cabeçalho preso (data-aviso-musica-faixa): um fundo da cor da barra atrás do aviso.
const interfaceApp = await readFile(new URL('../apps/mobile/src/interface.tsx', import.meta.url), 'utf8');
const cssDoAviso = await readFile(new URL('../src/ui/aviso.css', import.meta.url), 'utf8');
const ambiente = await readFile(new URL('../src/app/ambiente-som.tsx', import.meta.url), 'utf8');
const regras = await readFile(new URL('../src/app/aviso-musica-regras.ts', import.meta.url), 'utf8');

const fundo = interfaceApp.slice(interfaceApp.indexOf('export function FundoDoAvisoNoAlto('), interfaceApp.indexOf('export const AlturaDaFaixaFixa'));
const estilo = (nome) => new RegExp(`\\n  ${nome}: \\{([^\\n]*)\\},`).exec(interfaceApp)?.[1] ?? '';

test('AR8 (app): só a tela com a barra parada no alto ganha o fundo, logo abaixo do aviso e por cima da rolagem', () => {
  // Onde o aviso entra no fluxo da tela (onboarding e retenção), não há aviso flutuando: o fundo também não aparece.
  assert.match(interfaceApp, /\{aviso\?\.noAlto && topo && !avisoEmFluxo && <FundoDoAvisoNoAlto key=\{`fundo-\$\{aviso\.vez\}`\} aviso=\{aviso\} alto=\{altoDoAviso\} \/>\}/);
  // Depois da rolagem e antes da faixa do aviso: o conteúdo passa por baixo do fundo, e o aviso fica por cima dele.
  const rolagem = interfaceApp.indexOf('</ScrollView>');
  const noAlto = interfaceApp.indexOf('{aviso?.noAlto && !avisoEmFluxo && <FaixaDoAviso key={aviso.vez}');
  const lugar = interfaceApp.indexOf('<FundoDoAvisoNoAlto key=');
  assert.ok(rolagem < lugar && lugar < noAlto);
  assert.match(estilo('avisoFundo'), /position: 'absolute', top: 0, left: 0, right: 0, zIndex: 69,/);
  assert.match(estilo('avisoLugar'), /zIndex: 70/);
  assert.match(estilo('avisoFundo'), /backgroundColor: cores\.fundo/, 'a cor da barra da aula');
});

test('AR8 (app): o fundo vai da borda de cima até 8 abaixo do aviso, e a altura acompanha o texto do próprio aviso', () => {
  // paddingTop = o lugar do aviso; a cópia invisível tem os estilos e o texto do aviso; 8 de respiro embaixo.
  assert.match(fundo, /style=\{\[estilos\.avisoFundo, \{ paddingTop: alto, opacity: entrada \}\]\}/);
  assert.match(fundo, /<View style=\{\[estilos\.aviso, estilos\.avisoFantasma\]\}>/);
  assert.match(fundo, /<Text style=\{estilos\.avisoTexto\}>\{aviso\.texto\}<\/Text>/);
  assert.match(fundo, /\{aviso\.acao && <View style=\{estilos\.avisoAcao\}><Text style=\{estilos\.avisoAcaoTexto\}>\{aviso\.acao\.rotulo\}<\/Text><\/View>\}/);
  assert.match(estilo('avisoFundo'), /paddingHorizontal: 16, paddingBottom: 8/);
  assert.match(estilo('avisoFantasma'), /opacity: 0/);
});

test('AR8 (app): o leitor de tela não lê a cópia, o toque não passa para o que está escondido e nada desce no conteúdo', () => {
  assert.match(fundo, /aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"/);
  assert.doesNotMatch(fundo, /pointerEvents="(none|box-none)"/, 'como a faixa da web: o toque no fundo não chega ao botão coberto');
  assert.doesNotMatch(fundo, /Pressable|onPress|tocaSons|SecureStore|rolarAte|scrollTo/, 'sem ação, sem áudio, sem preferência e sem rolar');
  // Entra junto com o aviso (220 ms; 120 com movimento reduzido) e sai com ele, sem mexer no conteúdo.
  assert.match(fundo, /duration: reduzir !== false \? 120 : 220/);
});

test('AR8 (web): a barra da aula é um cabeçalho preso e ganha a faixa do mesmo fundo atrás do aviso', () => {
  assert.match(regras, /export const CABECALHOS_DO_ALTO = '[^']*\.aula-topo[^']*';/);
  assert.match(ambiente, /marcarFaixa\(indice >= 0 && getComputedStyle\(elementos\[indice\]\)\.position === 'sticky' \? elementos\[indice\] : null, altura\);/);
  assert.match(cssDoAviso, /\[data-aviso-musica-faixa\]::after \{[^}]*height: calc\(var\(--aviso-musica-reserva, 0px\) \+ 8px\); background: inherit; \}/);
});
