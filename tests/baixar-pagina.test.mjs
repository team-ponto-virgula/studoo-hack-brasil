// /baixar como página própria (antes só redirecionava por aparelho): dois cartões (Android e iPhone), o do aparelho detectado primeiro e em
// destaque, sem redirecionar; o QR de cada um só no computador; o iPad no cartão do iPhone com a Tela de Início; "Experimentar sem conta" e a
// política embaixo. Os links vêm de linksDoSite() a cada pedido. Também: metadados, robots e sitemap no domínio da apresentação.
import { regrasDeRastreamento } from '../src/app/robots.txt/regras.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { register } from 'node:module';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

register('data:text/javascript,' + encodeURIComponent(`
export async function load(url, contexto, proximo) {
  if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
  return proximo(url, contexto);
}`));

const ler = (caminho) => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8');
const { PaginaBaixar } = await import('../src/app/baixar/vista.tsx');
const { APK_PADRAO, TESTFLIGHT_PADRAO, linksDoSite, tamanhoDoApk } = await import('../src/app/conheca/links.ts');
const { svgDoQr } = await import('../src/app/conheca/qr.ts');
const { textos } = await import('../src/app/conheca/textos.ts');
const { ORIGEM_APP_STUDOO } = await import('../src/enderecos-publicos.ts');
const { enderecoParaExperimentar } = await import('../src/app/conheca/continuacao.ts');

const ORIGEM = 'https://hellostudoo.com.br';
const pagina = (aparelho, links = linksDoSite({}), origem = ORIGEM) => renderToStaticMarkup(createElement(PaginaBaixar, { aparelho, links, origem }));
const cartoes = (html) => [...html.matchAll(/<section id="(android|iphone)" class="baixar-cartao"( data-destaque="true")?/g)].map((m) => ({ id: m[1], destaque: Boolean(m[2]) }));
const secao = (html, id) => html.match(new RegExp(`<section id="${id}"[\\s\\S]*?</section>`))[0];
const texto = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' ');

test('/baixar é uma página (page.tsx), não mais um redirecionamento', () => {
  assert.ok(existsSync(new URL('../src/app/baixar/page.tsx', import.meta.url)));
  assert.ok(!existsSync(new URL('../src/app/baixar/route.ts', import.meta.url)), 'sem route.ts: a página sempre aparece');
  const fonte = ler('src/app/baixar/page.tsx');
  assert.match(fonte, /links=\{linksDoSite\(\)\}/, 'os links são lidos a cada pedido');
  assert.match(fonte, /detectarAparelho\(cabecalhos\.get\('user-agent'\)\)/);
  assert.doesNotMatch(fonte, /redirect\(|status: 30\d/);
});

test('o cartão do aparelho detectado vem primeiro e em destaque; no computador, Android primeiro e nenhum destaque', () => {
  assert.deepEqual(cartoes(pagina('android')), [{ id: 'android', destaque: true }, { id: 'iphone', destaque: false }]);
  assert.deepEqual(cartoes(pagina('iphone')), [{ id: 'iphone', destaque: true }, { id: 'android', destaque: false }]);
  assert.deepEqual(cartoes(pagina('ipad')), [{ id: 'iphone', destaque: true }, { id: 'android', destaque: false }]);
  assert.deepEqual(cartoes(pagina('computador')), [{ id: 'android', destaque: false }, { id: 'iphone', destaque: false }]);
  assert.match(pagina('android'), /<p class="baixar-cartao__selo">Seu aparelho<\/p>/);
});

test('Android: botão "Baixar para Android" no APK de linksDoSite, com o tamanho e o passo a passo da landing', () => {
  const links = linksDoSite({});
  const android = secao(pagina('android', links), 'android');
  assert.match(android, new RegExp(`<a class="botao botao--primario baixar-cartao__botao" href="${APK_PADRAO.replace(/[.?]/g, '\\$&')}"[^>]*>Baixar para Android</a>`));
  assert.ok(texto(android).includes(textos.acoes.android.apoio(tamanhoDoApk(links))), 'apoio com o tamanho');
  assert.ok(tamanhoDoApk(links) && texto(android).includes(tamanhoDoApk(links)));
  for (const passo of textos.s4.android.passos) assert.ok(texto(android).includes(passo), passo);
  // Link vindo da variável: o botão segue o link, e o tamanho some (só o padrão foi medido).
  const outro = secao(pagina('android', linksDoSite({ STUDOO_APK_URL: 'https://exemplo.test/novo.apk' })), 'android');
  assert.match(outro, /href="https:\/\/exemplo\.test\/novo\.apk"/);
  assert.ok(texto(outro).includes(textos.acoes.android.apoio(null)));
});

test('iPhone: "Abrir convite do TestFlight" e os passos do TestFlight; sem convite, a Tela de Início', () => {
  const iphone = secao(pagina('iphone', linksDoSite({})), 'iphone');
  assert.match(iphone, new RegExp(`href="${TESTFLIGHT_PADRAO.replace(/[.?]/g, '\\$&')}"[^>]*>Abrir convite do TestFlight</a>`));
  for (const passo of textos.baixar.testflightPassos) assert.ok(texto(iphone).includes(passo), passo);
  // WCAG 2.5.3: o nome acessível é o texto visível (sem aria-label diferente).
  assert.match(iphone, /<a class="botao botao--primario baixar-cartao__botao" href="[^"]+">Abrir convite do TestFlight<\/a>/);
  assert.ok(texto(iphone).includes('Toque em “Abrir convite do TestFlight”, nesta página.'), 'o passo cita o botão que existe nesta página');
  const semConvite = secao(pagina('iphone', linksDoSite({ STUDOO_TESTFLIGHT_URL: '' })), 'iphone');
  assert.doesNotMatch(semConvite, /testflight\.apple\.com/);
  assert.ok(texto(semConvite).includes(textos.acoes.iphoneEmBreve.disponibilidade));
  for (const passo of textos.folhaIphone.passos) assert.ok(texto(semConvite).includes(passo), passo);
});

test('iPad: cai no cartão do iPhone com a instrução da Tela de Início, nunca o TestFlight', () => {
  const ipad = secao(pagina('ipad', linksDoSite({})), 'iphone');
  assert.match(ipad, /<h2 id="iphone-titulo" class="baixar-cartao__titulo">iPad<\/h2>/);
  assert.doesNotMatch(ipad, /testflight\.apple\.com/);
  assert.match(ipad, new RegExp(`href="${ORIGEM_APP_STUDOO}"[^>]*>${textos.acoes.ipad.rotulo}</a>`));
  for (const passo of textos.folhaIphone.passos) assert.ok(texto(ipad).includes(passo), passo);
});

test('QR de cada cartão só no computador: Android para o APK, iPhone para o convite (ou para /baixar, sem convite)', () => {
  const links = linksDoSite({});
  const html = pagina('computador', links);
  assert.ok(secao(html, 'android').includes(svgDoQr(links.apk)), 'QR do Android');
  assert.ok(secao(html, 'iphone').includes(svgDoQr(links.testflight)), 'QR do iPhone');
  assert.match(html, /aria-label="Código QR para baixar o Studoo no Android"/);
  assert.match(html, /aria-label="Código QR para abrir o Studoo no iPhone"/);
  for (const passo of [...textos.baixar.androidNoComputador, ...textos.baixar.testflightNoComputador]) assert.ok(texto(html).includes(passo), passo);
  assert.doesNotMatch(texto(html), /ao lado/, 'aqui o código fica abaixo dos passos');
  const semConvite = pagina('computador', linksDoSite({ STUDOO_TESTFLIGHT_URL: '' }));
  assert.ok(secao(semConvite, 'iphone').includes(svgDoQr(`${ORIGEM}/baixar`)));
  // O passo 1 cita o botão que a /baixar mostra ao iPhone sem convite (o QR leva para cá).
  assert.ok(texto(secao(semConvite, 'iphone')).includes(`toque em “${textos.acoes.iphoneEmBreve.rotulo}”`));
  assert.doesNotMatch(semConvite, /Abrir o app para adicionar/);
  for (const aparelho of ['android', 'iphone', 'ipad']) assert.doesNotMatch(pagina(aparelho), /baixar-qr/, `sem QR no ${aparelho}`);
});

test('embaixo: "Prefere não instalar? Experimentar sem conta" (app) e o link da política', () => {
  const html = pagina('android');
  // X6: o link abre a sessão de visitante direto (/conheca/continuar#iniciar=1), como no /conheca; a raiz do app mandava ao /login.
  assert.equal(enderecoParaExperimentar(), `${ORIGEM_APP_STUDOO}/conheca/continuar#iniciar=1`);
  assert.ok(html.includes(`Prefere não instalar? <a class="baixar__visitante" href="${enderecoParaExperimentar()}">Experimentar sem conta</a>`));
  assert.match(html, /<a href="\/privacidade">Política de privacidade<\/a>/);
  assert.match(html, /<h1 class="baixar__titulo">Baixe o Studoo<\/h1>/);
});

test('X2: os links do rodapé (Experimentar sem conta e a política) têm alvo de toque de 44 px de altura', () => {
  const regra = ler('src/app/baixar/baixar.css').match(/\.baixar__rodape a \{([^}]*)\}/)?.[1] ?? '';
  assert.match(regra, /display:\s*inline-flex/);
  assert.match(regra, /min-height:\s*44px/);
});

test('metadados: "Baixar o Studoo", descrição com Android e iPhone, indexável só no domínio da apresentação', () => {
  assert.equal(textos.baixar.tituloMeta, 'Baixar o Studoo');
  assert.match(textos.baixar.descricao, /Android/);
  assert.match(textos.baixar.descricao, /iPhone/);
  const fonte = ler('src/app/baixar/page.tsx');
  assert.match(fonte, /dominioProprio\s*\?\s*\{[^}]*canonical: `\$\{ORIGEM_APRESENTACAO\}\/baixar`[^]*robots: \{ index: true, follow: true \}/);
});

test('robots.txt libera /baixar e o sitemap da apresentação lista /baixar; os QR da landing seguem para /baixar', () => {
  assert.ok(regrasDeRastreamento('hellostudoo.com.br').split('\n').includes('Allow: /baixar$'));
  assert.match(ler('src/app/sitemap.xml/route.ts'), /`\$\{ORIGEM_APRESENTACAO\}\/baixar`/);
  assert.match(ler('src/app/conheca/pagina.tsx'), /svgDoQr\(`\$\{origem\}\/baixar`\)/);
});

