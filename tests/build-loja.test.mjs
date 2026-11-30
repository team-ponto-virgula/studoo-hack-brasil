import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

// Build de loja mais rápido (30/11): o APK do /conheca só para celulares de verdade (ARM de 64 e 32 bits, sem x86 de
// emulador) e o Gradle e o CocoaPods guardados entre um build e outro.

const ler = (caminho) => readFile(new URL(`../${caminho}`, import.meta.url), 'utf8');

test('APK do /conheca: só ARM de 64 e 32 bits, sem x86 de emulador', async () => {
  const eas = JSON.parse(await ler('apps/mobile/eas.json'));
  assert.equal(eas.build.preview.env.ORG_GRADLE_PROJECT_reactNativeArchitectures, 'arm64-v8a,armeabi-v7a');
  // A loja (AAB) segue com todas: o Google Play entrega a de cada aparelho.
  assert.equal(eas.build.production.env.ORG_GRADLE_PROJECT_reactNativeArchitectures, undefined);
});

test('build de loja guarda o Gradle e os pods entre um build e outro', async () => {
  const fluxo = await ler('.github/workflows/build-loja.yml');
  assert.match(fluxo, /path: ~\/Library\/Caches\/CocoaPods\n\s+key: cocoapods-loja-/);
  assert.match(fluxo, /~\/\.gradle\/caches\n\s+~\/\.gradle\/wrapper\n\s+key: gradle-loja-/);
  assert.match(fluxo, /GRADLE_OPTS: -Dorg\.gradle\.caching=true/);
});
