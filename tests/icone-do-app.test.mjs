// O ícone do app (arte do dono, 30/11): o app.json aponta para a arte quadrada e sem canal alfa, e o Android tem o ícone de
// camadas, com a antena, os óculos, a boca e as bochechas dentro do círculo que nenhum launcher corta. Sem servidor e sem
// banco; a camada do Android sai de scripts/gerar-icone-android.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { ARTE, ARTE_DP, CAMADA, FEICOES, FRENTE, composicao, corDoFundo, gerarFrente } from '../scripts/gerar-icone-android.mjs';

const raiz = resolve(import.meta.dirname, '..');
const app = JSON.parse(readFileSync(join(raiz, 'apps/mobile/app.json'), 'utf8')).expo;
const doApp = (caminho) => join(raiz, 'apps/mobile', caminho);
const pixels = async (entrada) => sharp(entrada).removeAlpha().raw().toBuffer({ resolveWithObject: true });

const LILAS = [233, 231, 255];
const lilas = ([r, g, b]) => Math.abs(r - LILAS[0]) + Math.abs(g - LILAS[1]) + Math.abs(b - LILAS[2]) <= 45;
/** As feições que se reconhecem pela cor: o branco dos olhos, o aro dos óculos, as bochechas e a boca. */
const feicao = ([r, g, b]) =>
  (r > 236 && g > 236 && b > 236) // o branco dos olhos
  || (r < 70 && g < 80 && b < 140) // o aro e as pupilas (a sombra entre o braço e o corpo é mais azul: b ≥ 160)
  // As bochechas: vermelho e verde quase iguais. Na beirada do corpo, onde o azul se mistura ao lilás, o verde passa do
  // vermelho em 19 ou mais; por isso a folga é de 14.
  || (r > 120 && r < 175 && b > 225 && Math.abs(r - g) < 14)
  || (r > 150 && g < 150 && b < 170) || (r > 50 && r < 120 && g < 50 && b < 110); // a boca

test('o ícone do app é a arte do dono: quadrada, 1024 px e sem canal alfa, a mesma no Android e no iPhone', async () => {
  assert.equal(app.icon, './assets/marca/icone-app-1024.png');
  assert.equal(app.ios.icon, undefined, 'o iPhone usa o ícone geral: o iOS arredonda sozinho');
  assert.ok(existsSync(doApp(app.icon)), `${app.icon} existe`);
  const meta = await sharp(doApp(app.icon)).metadata();
  // A Apple recusa ícone com transparência; o Expo pintaria de branco o que fosse transparente.
  assert.deepEqual([meta.width, meta.height, meta.channels, meta.hasAlpha], [1024, 1024, 3, false]);
  const [icone, arte] = [await pixels(doApp(app.icon)), await pixels(ARTE)];
  assert.ok(icone.data.equals(arte.data), 'os pixels são os da arte em assets/marca/icone/');
});

test('o Android tem o ícone de camadas: a frente é o arquivo que o script gera e o fundo é o lilás da arte', async () => {
  const adaptavel = app.android.adaptiveIcon;
  assert.ok(adaptavel, 'sem android.adaptiveIcon o Expo gera só o ícone antigo, que o launcher encolhe num fundo branco');
  assert.equal(doApp(adaptavel.foregroundImage), FRENTE);
  assert.equal(adaptavel.backgroundColor, await corDoFundo());
  assert.equal(adaptavel.backgroundColor, '#E9E7FF');
  const meta = await sharp(FRENTE).metadata();
  assert.deepEqual([meta.width, meta.height, meta.channels, meta.hasAlpha], [CAMADA.lado, CAMADA.lado, 3, false], 'a camada inteira, opaca');
  assert.equal(readFileSync(FRENTE)[25], 2, 'PNG em cores verdadeiras: com paleta de 256 cores o degradê do Stu ganha faixas');
  // O arquivo é o que o script gera (folga de 2 em 255 para outra versão da biblioteca de imagem).
  const [guardada, gerada] = [await pixels(FRENTE), await pixels(await gerarFrente())];
  let maior = 0;
  for (let i = 0; i < guardada.data.length; i += 1) maior = Math.max(maior, Math.abs(guardada.data[i] - gerada.data[i]));
  assert.ok(maior <= 2, `icone-app-android-frente-1024.png difere do que o script gera (até ${maior} em 255): rode node scripts/gerar-icone-android.mjs`);
});

test('o círculo das feições, medido na arte, é o que o script usa para centrar e reduzir', async () => {
  const { data } = await pixels(ARTE);
  const cor = (x, y) => [data[(y * 1024 + x) * 3], data[(y * 1024 + x) * 3 + 1], data[(y * 1024 + x) * 3 + 2]];
  // Onde cada feição está na arte: a antena é tudo que não é fundo acima do corpo; as outras se reconhecem pela cor.
  const regioes = [
    { nome: 'antena', x: [0, 1023], y: [0, 269], teste: (c) => !lilas(c) && Math.abs(c[0] - LILAS[0]) + Math.abs(c[1] - LILAS[1]) + Math.abs(c[2] - LILAS[2]) > 90 },
    { nome: 'óculos e olhos', x: [120, 900], y: [440, 850], teste: feicao },
    { nome: 'bochecha esquerda', x: [150, 350], y: [790, 930], teste: feicao },
    { nome: 'bochecha direita', x: [690, 890], y: [790, 930], teste: feicao },
    { nome: 'boca', x: [400, 640], y: [780, 960], teste: feicao },
  ];
  for (const { nome, x: [xa, xb], y: [ya, yb], teste } of regioes) {
    let achados = 0, maisLonge = 0;
    for (let y = ya; y <= yb; y += 1) for (let x = xa; x <= xb; x += 1) {
      if (!teste(cor(x, y))) continue;
      achados += 1;
      maisLonge = Math.max(maisLonge, Math.hypot(x - FEICOES.x, y - FEICOES.y));
    }
    assert.ok(achados > 3000, `${nome}: está na arte (${achados} pixels)`);
    assert.ok(maisLonge <= FEICOES.raio + 1, `${nome}: cabe no círculo das feições (o ponto mais longe está a ${maisLonge.toFixed(1)} px do centro, raio ${FEICOES.raio})`);
  }
});

test('na camada do Android as feições ficam dentro do círculo de 66 dp, e o Stu não encolhe além do preciso', async () => {
  const { lado, escala, esquerda, topo } = composicao();
  const pxPorDp = CAMADA.lado / CAMADA.dp;
  const meio = CAMADA.lado / 2;
  const segura = (CAMADA.seguraDp / 2) * pxPorDp;
  // Pela conta: o centro das feições no centro da camada, e o círculo delas entre 31 e 33 dp de raio.
  assert.ok(Math.abs(esquerda + FEICOES.x * escala - meio) <= 1 && Math.abs(topo + FEICOES.y * escala - meio) <= 1, 'as feições estão centradas');
  const raio = FEICOES.raio * escala;
  assert.ok(raio <= segura - 2, `as feições (${(raio / pxPorDp).toFixed(1)} dp de raio) cabem na zona segura (33 dp), com folga`);
  assert.ok(raio >= 31 * pxPorDp, 'e ocupam quase toda a zona segura');
  assert.equal(lado, Math.floor((ARTE_DP * CAMADA.lado) / CAMADA.dp / 2) * 2);

  // Pelo arquivo: fora do círculo de 66 dp não há olho, aro, boca nem bochecha, e acima do corpo só há o fundo.
  const { data } = await pixels(FRENTE);
  const cor = (x, y) => [data[(y * CAMADA.lado + x) * 3], data[(y * CAMADA.lado + x) * 3 + 1], data[(y * CAMADA.lado + x) * 3 + 2]];
  const fimDaAntena = topo + Math.floor(269 * escala);
  let foraFeicoes = 0, foraAntena = 0, dentro = 0;
  for (let y = 0; y < CAMADA.lado; y += 1) for (let x = 0; x < CAMADA.lado; x += 1) {
    const longe = Math.hypot(x + 0.5 - meio, y + 0.5 - meio) > segura;
    const c = cor(x, y);
    if (!longe) { if (feicao(c)) dentro += 1; continue; }
    if (feicao(c)) foraFeicoes += 1;
    if (y <= fimDaAntena && !lilas(c)) foraAntena += 1;
  }
  assert.equal(foraFeicoes, 0, 'nenhum pixel de olho, aro, boca ou bochecha fora da zona segura');
  assert.equal(foraAntena, 0, 'a antena inteira dentro da zona segura');
  assert.ok(dentro > 60000, `as feições estão na camada (${dentro} pixels)`);
});

test('para fora da arte a camada continua o desenho: lilás em cima, o azul do corpo embaixo, sem risco claro', async () => {
  const { lado, topo } = composicao();
  const { data } = await pixels(FRENTE);
  const cor = (x, y) => [data[(y * CAMADA.lado + x) * 3], data[(y * CAMADA.lado + x) * 3 + 1], data[(y * CAMADA.lado + x) * 3 + 2]];
  const fim = CAMADA.lado - 1;
  for (const [x, y] of [[0, 0], [fim, 0], [CAMADA.lado / 2, 0], [0, CAMADA.lado / 2], [fim, CAMADA.lado / 2]]) assert.deepEqual(cor(x, y), LILAS, `lilás em ${x}, ${y}`);
  for (const [x, y] of [[0, fim], [fim, fim], [CAMADA.lado / 2, fim]]) {
    const [r, , b] = cor(x, y);
    assert.ok(r < 40 && b > 200, `azul do corpo em ${x}, ${y}: ${cor(x, y)}`);
  }
  // A lasca de fundo que a arte tem na última linha (entre o braço e o corpo) não vira risco na parte repetida.
  let claros = 0;
  for (let y = topo + lado - 4; y < CAMADA.lado; y += 1) for (let x = 0; x < CAMADA.lado; x += 1) if (cor(x, y)[0] > 40) claros += 1;
  assert.equal(claros, 0, 'nenhum pixel claro da base da arte para baixo');
});
