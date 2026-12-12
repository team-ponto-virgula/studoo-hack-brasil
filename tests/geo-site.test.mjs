import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { regrasDeRastreamento } from '../src/app/robots.txt/regras.ts';
import { dadosEstruturadosDoStudoo, jsonLdDoStudoo, REPOSITORIO_PUBLICO } from '../src/app/conheca/dados-estruturados.ts';

// GEO (30/11): a página de apresentação precisa ser encontrada e entendida por buscadores e buscas por IA. Antes, o site inteiro
// respondia noindex, e robots.txt, sitemap.xml e llms.txt davam 404.

const ler = (caminho) => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8');

test('indexável só no domínio da apresentação; o app segue com o noindex do layout raiz', () => {
  assert.match(ler('src/app/layout.tsx'), /robots: \{ index: false, follow: false \}/);
  assert.match(ler('src/app/conheca/metadados.ts'), /dominioProprio \? \{ alternates: \{ canonical: ORIGEM_APRESENTACAO \}, robots: \{ index: true, follow: true \} \}/);
});

test('robots.txt disponibiliza as mesmas páginas para buscadores e robôs de IA, sem abrir o app', () => {
  const site = regrasDeRastreamento('hellostudoo.com.br');
  assert.equal(site, regrasDeRastreamento('www.hellostudoo.com.br:443'));
  const regras = site.split('\n');
  for (const agente of ['*', 'OAI-SearchBot', 'GPTBot', 'ChatGPT-User', 'Claude-SearchBot', 'PerplexityBot', 'Perplexity-User', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'FirecrawlAgent']) {
    assert.ok(regras.includes(`User-agent: ${agente}`));
    assert.ok(regras.indexOf(`User-agent: ${agente}`) < regras.indexOf('Allow: /$'));
  }
  for (const rota of ['/', '/conheca', '/baixar', '/deck', '/privacidade', '/suporte', '/llms.txt', '/sitemap.xml']) {
    assert.ok(regras.includes(`Allow: ${rota}$`), rota);
  }
  for (const rota of ['/marca/', '/landing/', '/_next/static/', '/favicon.ico', '/conheca/opengraph-image']) {
    assert.ok(regras.includes(`Allow: ${rota}`), rota);
  }
  assert.ok(regras.includes('Disallow: /'));
  assert.doesNotMatch(site, /^Allow: \/(?:$|api|login|cadastro|t\/|p\/|conheca\/continuar)/m);
  assert.ok(regras.includes('Sitemap: https://hellostudoo.com.br/sitemap.xml'));
  for (const host of ['app.hellostudoo.com.br', 'localhost', 'hellostudoo.com.br.exemplo.org', null]) {
    assert.equal(regrasDeRastreamento(host), 'User-agent: *\nAllow: /llms.txt$\nDisallow: /\n');
  }
  const sitemap = ler('src/app/sitemap.xml/route.ts');
  assert.match(sitemap, /\/privacidade/);
  assert.match(sitemap, /if \(!ehHostDaApresentacao\(.*\)\) return new Response\('Não encontrado', \{ status: 404 \}\)/);
});

test('llms.txt: título, resumo, trilha do Hack Brasil e os links para conferir', () => {
  const llms = ler('src/app/llms.txt/route.ts');
  assert.match(llms, /^const CORPO = `# Studoo\n\n> Seu caderno vira lição\./m);
  assert.match(llms, /Hack Brasil 2026, trilha Acesso à educação/);
  assert.match(llms, /18 de 20 pessoas concluíram a atividade sem ajuda.*amostra é de conveniência.*piloto com protocolo ainda não foi feito/);
  for (const link of ['(${ORIGEM_APP_STUDOO})', '(${ORIGEM_APRESENTACAO})', '(${REPOSITORIO_PUBLICO})']) assert.ok(llms.includes(link), link);
});

test('JSON-LD: SoftwareApplication grátis, em pt-BR, com o repositório; "<" escapado', () => {
  const dados = dadosEstruturadosDoStudoo();
  assert.equal(dados['@type'], 'SoftwareApplication');
  assert.equal(dados.publisher['@type'], 'Organization');
  assert.equal(dados.publisher.name, 'Ponto e Vírgula');
  assert.equal(dados.isBasedOn.codeRepository, REPOSITORIO_PUBLICO);
  assert.equal(dados.applicationCategory, 'EducationalApplication');
  assert.equal(dados.inLanguage, 'pt-BR');
  assert.equal(dados.offers.price, '0');
  assert.ok(dados.sameAs.includes(REPOSITORIO_PUBLICO));
  assert.deepEqual(JSON.parse(jsonLdDoStudoo()), dados);
  assert.doesNotMatch(jsonLdDoStudoo(), /</);
  assert.match(ler('src/app/conheca/pagina.tsx'), /<script type="application\/ld\+json" dangerouslySetInnerHTML=\{\{ __html: jsonLdDoStudoo\(\) \}\} \/>/);
});

test('IndexNow: a chave publicada em public/ é a mesma que o robots.txt libera', async () => {
  const { readdirSync } = await import('node:fs');
  const chaves = readdirSync(new URL('../public/', import.meta.url)).filter((nome) => /^[0-9a-f]{32}\.txt$/.test(nome));
  assert.equal(chaves.length, 1);
  assert.equal(ler(`public/${chaves[0]}`), chaves[0].slice(0, 32));
  assert.ok(regrasDeRastreamento('hellostudoo.com.br').includes(`Allow: /${chaves[0]}`));
});
