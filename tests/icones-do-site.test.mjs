// Os ícones do site (arte do dono, 30/11): o que o layout e o manifesto declaram existe, tem o tamanho que diz, e cada arquivo tem a forma que o seu uso pede
// (o do iPhone quadrado e opaco, os outros com os cantos arredondados). Sem servidor e sem banco; os arquivos saem de scripts/gerar-icones-web.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import manifesto from '../src/app/manifest.ts';

const raiz = resolve(import.meta.dirname, '..');
const publico = (url) => join(raiz, 'public', url);
const layout = readFileSync(join(raiz, 'src/app/layout.tsx'), 'utf8');
const ASSINATURA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Largura, altura e transparência do PNG, e o alfa do pixel do canto de cima à esquerda. */
async function forma(arquivo) {
  const { data, info } = await sharp(arquivo).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const canais = (await sharp(arquivo).metadata()).channels;
  return { largura: info.width, altura: info.height, canais, alfaDoCanto: data[3] };
}

/** As entradas do ICO: o tamanho que o cabeçalho diz e o PNG que vem dentro. */
function entradasDoIco(bytes) {
  assert.equal(bytes.readUInt16LE(0), 0, 'reservado');
  assert.equal(bytes.readUInt16LE(2), 1, 'tipo 1: ícone');
  return Array.from({ length: bytes.readUInt16LE(4) }, (_, i) => {
    const entrada = 6 + 16 * i;
    const tamanho = bytes.readUInt32LE(entrada + 8);
    const deslocamento = bytes.readUInt32LE(entrada + 12);
    assert.ok(deslocamento + tamanho <= bytes.length, `a imagem ${i} cabe no arquivo`);
    return { largura: bytes[entrada] || 256, altura: bytes[entrada + 1] || 256, dados: bytes.subarray(deslocamento, deslocamento + tamanho) };
  });
}

test('o layout declara o ICO, o PNG da aba e o ícone do iPhone, e os três arquivos existem com os tamanhos declarados', async () => {
  const bloco = /icons:\s*\{([\s\S]*?)\n  \},/.exec(layout)?.[1];
  assert.ok(bloco, 'o bloco icons do layout');
  const declarados = [...bloco.matchAll(/\{\s*url:\s*'([^']+)'[^}]*?sizes:\s*'([^']+)'/g)].map((m) => ({ url: m[1], tamanhos: m[2].split(' ') }));
  assert.deepEqual(declarados.map((d) => d.url), ['/favicon.ico', '/marca/favicon-32.png', '/marca/icone-180.png']);
  for (const { url, tamanhos } of declarados) {
    assert.ok(existsSync(publico(url)), `${url} existe em public/`);
    if (url.endsWith('.ico')) {
      assert.deepEqual(entradasDoIco(readFileSync(publico(url))).map((e) => `${e.largura}x${e.altura}`), tamanhos, 'o ICO tem os tamanhos que o layout diz');
    } else {
      const { largura, altura } = await forma(publico(url));
      assert.deepEqual([`${largura}x${altura}`], tamanhos, `${url} tem o tamanho que o layout diz`);
    }
  }
  assert.doesNotMatch(layout, /icone\.svg/, 'o ícone antigo em SVG não é mais o da aba');
  assert.equal(existsSync(publico('/marca/icone.svg')), false, 'e o arquivo antigo saiu');
});

test('favicon.ico: 16, 32 e 48 px, e cada entrada é um PNG com o tamanho que o cabeçalho diz', async () => {
  const entradas = entradasDoIco(readFileSync(publico('/favicon.ico')));
  assert.deepEqual(entradas.map((e) => e.largura), [16, 32, 48]);
  for (const { largura, altura, dados } of entradas) {
    assert.ok(dados.subarray(0, 8).equals(ASSINATURA_PNG), `${largura} px: é um PNG`);
    const real = await forma(dados);
    assert.deepEqual([real.largura, real.altura], [largura, altura], `${largura} px: o PNG tem o tamanho do cabeçalho`);
    // Em 16 px o pixel do canto pega uma beirada do arco: pode sobrar um fio de alfa (8 de 255), que não se vê.
    assert.ok(real.alfaDoCanto < 32, `${largura} px: o canto é transparente (cantos arredondados), alfa ${real.alfaDoCanto}`);
  }
});

test('o ícone do iPhone é quadrado e opaco (o iOS pinta de preto o que for transparente) e os do manifesto, do e-mail e da aba têm os cantos arredondados', async () => {
  const iphone = await forma(publico('/marca/icone-180.png'));
  assert.deepEqual([iphone.largura, iphone.altura, iphone.canais], [180, 180, 3], 'RGB, sem canal alfa');
  for (const [arquivo, lado] of [['/marca/icone-192.png', 192], ['/marca/icone-512.png', 512], ['/marca/favicon-32.png', 32]]) {
    const { largura, altura, alfaDoCanto } = await forma(publico(arquivo));
    assert.deepEqual([largura, altura], [lado, lado], arquivo);
    assert.equal(alfaDoCanto, 0, `${arquivo}: o canto é transparente`);
  }
  // O 512 também é a imagem de compartilhar da Explorar: o WhatsApp deixa de mostrar imagem grande demais.
  assert.ok(readFileSync(publico('/marca/icone-512.png')).length <= 150 * 1024, 'icone-512.png até 150 KB');
});

test('o manifesto lista os ícones de 192 e 512 px, e os arquivos têm esses tamanhos', async () => {
  const { icons } = manifesto();
  assert.deepEqual(icons.map((i) => [i.src, i.sizes, i.type, i.purpose]), [
    ['/marca/icone-192.png', '192x192', 'image/png', 'any'],
    ['/marca/icone-512.png', '512x512', 'image/png', 'any'],
  ]);
  for (const { src, sizes } of icons) {
    const { largura, altura } = await forma(publico(src));
    assert.equal(`${largura}x${altura}`, sizes, src);
  }
});

test('a arte do dono, de onde tudo sai, está no repositório: uma quadrada e opaca e outra recortada, as duas em 1024 px', async () => {
  const quadrada = await forma(join(raiz, 'assets/marca/icone/studoo-icone-04-1024.png'));
  const recortada = await forma(join(raiz, 'assets/marca/icone/studoo-icone-04-recorte-iphone.png'));
  assert.deepEqual([quadrada.largura, quadrada.altura, quadrada.alfaDoCanto], [1024, 1024, 255]);
  assert.deepEqual([recortada.largura, recortada.altura, recortada.alfaDoCanto], [1024, 1024, 0]);
});
