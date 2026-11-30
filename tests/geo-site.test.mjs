import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { dadosEstruturadosDoStudoo, jsonLdDoStudoo, REPOSITORIO_PUBLICO } from '../src/app/conheca/dados-estruturados.ts';

// GEO (30/11): a página de apresentação precisa ser encontrada e entendida por buscadores e buscas por IA. Antes, o site inteiro
// respondia noindex, e robots.txt, sitemap.xml e llms.txt davam 404.

const ler = (caminho) => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8');

test('indexável só no domínio da apresentação; o app segue com o noindex do layout raiz', () => {
  assert.match(ler('src/app/layout.tsx'), /robots: \{ index: false, follow: false \}/);
  assert.match(ler('src/app/conheca/metadados.ts'), /dominioProprio \? \{ alternates: \{ canonical: ORIGEM_APRESENTACAO \}, robots: \{ index: true, follow: true \} \}/);
});

test('robots.txt: a apresentação abre a página, o llms.txt e o sitemap; o app fecha tudo menos o llms.txt', () => {
  const robots = ler('src/app/robots.txt/route.ts');
  assert.match(robots, /'Allow: \/\$', 'Allow: \/conheca', 'Allow: \/baixar', 'Allow: \/llms\.txt', 'Allow: \/sitemap\.xml', 'Allow: \/favicon\.ico', 'Allow: \/_next\/static\/', 'Allow: \/marca\/', 'Allow: \/landing\/', 'Allow: \/[0-9a-f]{32}\.txt', 'Disallow: \/'/);
  // O sitemap só lista o que é indexável: /privacidade herda o noindex do layout raiz.
  assert.doesNotMatch(ler('src/app/sitemap.xml/route.ts'), /privacidade/);
  assert.match(robots, /Sitemap: \$\{ORIGEM_APRESENTACAO\}\/sitemap\.xml/);
  assert.match(robots, /\['User-agent: \*', 'Allow: \/llms\.txt', 'Disallow: \/', ''\]/);
  assert.match(ler('src/app/sitemap.xml/route.ts'), /if \(!ehHostDaApresentacao\(.*\)\) return new Response\('Não encontrado', \{ status: 404 \}\)/);
});

test('llms.txt: título, resumo, trilha do Hack Brasil e os links para conferir', () => {
  const llms = ler('src/app/llms.txt/route.ts');
  assert.match(llms, /^const CORPO = `# Studoo\n\n> Seu caderno vira lição\./m);
  assert.match(llms, /Hack Brasil 2026, trilha Acesso à educação/);
  for (const link of ['(${ORIGEM_APP_STUDOO})', '(${ORIGEM_APRESENTACAO})', '(${REPOSITORIO_PUBLICO})']) assert.ok(llms.includes(link), link);
});

test('JSON-LD: SoftwareApplication grátis, em pt-BR, com o repositório; "<" escapado', () => {
  const dados = dadosEstruturadosDoStudoo();
  assert.equal(dados['@type'], 'SoftwareApplication');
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
  assert.ok(ler('src/app/robots.txt/route.ts').includes(`'Allow: /${chaves[0]}'`));
});
