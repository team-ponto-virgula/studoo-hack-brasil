// Gera a camada da frente do ícone adaptável do Android a partir da arte do dono (assets/marca/icone/studoo-icone-04-1024.png).
// Uso: node scripts/gerar-icone-android.mjs
//
// Por que o Android precisa de um arquivo só dele: a arte do dono é um quadrado cheio, do jeito que o iPhone pede (quem
// arredonda é o iOS). No Android 8 ou mais novo o ícone tem duas camadas de 108 × 108 dp, e cada fabricante recorta uma
// forma no meio (círculo, quadrado de cantos redondos, gota); só o círculo de 66 dp do centro nunca é cortado. Sem
// `android.adaptiveIcon` no app.json, o Expo gera só o ícone antigo, e o launcher o encolhe para uns 56% dentro de uma
// forma branca (iconloaderlib do Android: fundo branco, 0,7 × 0,807 para um quadrado cheio).
//
// O que sai daqui: a mesma arte, sem redesenho, reduzida para 68 dp e centrada pelas feições (a antena, os óculos, a
// boca e as bochechas cabem num círculo de raio 488 px na arte, com centro em 519, 517). Assim todas ficam dentro do
// círculo de 66 dp, e o Stu aparece quase do tamanho que tem no iPhone. Para fora da arte, a camada repete a beirada:
// lilás em cima e dos lados, o azul do corpo embaixo. Essa sobra só aparece nos efeitos de movimento do launcher e numa
// faixa de 2 dp nas formas mais quadradas. A camada de trás é só a cor do fundo da arte (`backgroundColor` no app.json).
//
// Determinístico: rodar de novo dá os mesmos bytes. tests/icone-do-app.test.mjs confere a zona segura e a cor.
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const raiz = resolve(import.meta.dirname, '..');
export const ARTE = join(raiz, 'assets/marca/icone/studoo-icone-04-1024.png');
export const FRENTE = join(raiz, 'apps/mobile/assets/marca/icone-app-android-frente-1024.png');

/** A camada inteira tem 108 dp; o launcher mostra os 72 dp do meio e garante só o círculo de 66 dp. */
export const CAMADA = { lado: 1024, dp: 108, visivelDp: 72, seguraDp: 66 };
/** O círculo que contém as feições, medido na arte de 1024 px: antena, óculos, boca e bochechas. */
export const FEICOES = { x: 519, y: 517, raio: 488 };
/** A arte ocupa 68 dp da camada (644 px), com o centro das feições no centro da camada. */
export const ARTE_DP = 68;

// Sem `effort` nem `quality`: no sharp os dois ligam a paleta de 256 cores, e o degradê do Stu ganharia faixas.
const PNG = { compressionLevel: 9, adaptiveFiltering: true, palette: false };

/** Onde a arte fica na camada: o lado em pixels e as margens de cada lado. */
export function composicao() {
  const lado = Math.floor((ARTE_DP * CAMADA.lado) / CAMADA.dp / 2) * 2;
  const escala = lado / 1024;
  const esquerda = Math.round(CAMADA.lado / 2 - FEICOES.x * escala);
  const topo = Math.round(CAMADA.lado / 2 - FEICOES.y * escala);
  return { lado, escala, esquerda, topo, direita: CAMADA.lado - esquerda - lado, base: CAMADA.lado - topo - lado };
}

/** A cor do fundo da arte (o lilás do canto de cima), no formato do app.json. */
export async function corDoFundo() {
  const { data } = await sharp(ARTE).removeAlpha().extract({ left: 0, top: 0, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
  return `#${[data[0], data[1], data[2]].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/** As últimas linhas da arte reduzida, onde tudo é corpo ou braço: é delas que sai o azul que continua para baixo. */
const LINHAS_DA_BASE = 15;

/**
 * Na última linha da arte sobra uma lasca do fundo entre o braço e o corpo (8 px em 111–119, e um reflexo em 903–905). No
 * iPhone o canto arredondado a esconde; aqui, repetida para baixo, viraria um risco claro. Cada pixel claro das últimas
 * linhas (vermelho acima de 40; o azul do corpo e do braço não passa de 36) recebe a cor do pixel de cima.
 */
function fecharLascasDaBase(pixels, lado) {
  for (let y = lado - LINHAS_DA_BASE; y < lado; y += 1) {
    for (let x = 0; x < lado; x += 1) {
      const i = (y * lado + x) * 3;
      if (pixels[i] > 40) pixels.copyWithin(i, i - lado * 3, i - lado * 3 + 3);
    }
  }
}

/** Uma linha de pixels RGB com a média dos vizinhos (duas passadas, para a transição ficar suave). */
function borrarLinha(linha, largura, raio) {
  let atual = linha;
  for (let passada = 0; passada < 2; passada += 1) {
    const saida = Buffer.alloc(atual.length);
    for (let x = 0; x < largura; x += 1) {
      const de = Math.max(0, x - raio);
      const ate = Math.min(largura - 1, x + raio);
      for (let canal = 0; canal < 3; canal += 1) {
        let soma = 0;
        for (let v = de; v <= ate; v += 1) soma += atual[v * 3 + canal];
        saida[x * 3 + canal] = Math.round(soma / (ate - de + 1));
      }
    }
    atual = saida;
  }
  return atual;
}

/**
 * A camada da frente, em PNG, opaca: a arte reduzida no meio e, para fora dela, a beirada repetida até encher os 108 dp.
 * Em cima e dos lados é o lilás (e o braço, onde ele toca a borda). Embaixo é a última linha da arte, que vai perdendo
 * as emendas (a sombra entre o braço e o corpo) em 16 linhas, até virar só o azul do corpo.
 */
export async function gerarFrente() {
  const { data, info } = await sharp(ARTE).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== 1024 || info.height !== 1024) throw new Error(`${ARTE}: ${info.width}x${info.height}, e a arte tem de ser 1024x1024.`);
  if (data[3] !== 255) throw new Error(`${ARTE}: tem transparência no canto, e a arte quadrada tem de ser opaca.`);
  const { lado, esquerda, topo, base } = composicao();
  const reduzida = await sharp(ARTE).removeAlpha().resize(lado, lado, { fit: 'fill', kernel: 'lanczos3' }).raw().toBuffer();
  fecharLascasDaBase(reduzida, lado);

  const L = CAMADA.lado;
  const camada = Buffer.alloc(L * L * 3);
  const linha = (y) => camada.subarray(y * L * 3, (y + 1) * L * 3);
  // As linhas da arte, com a primeira e a última coluna repetidas para os lados.
  for (let y = 0; y < lado; y += 1) {
    const destino = linha(topo + y);
    for (let x = 0; x < L; x += 1) {
      const origem = (y * lado + Math.min(lado - 1, Math.max(0, x - esquerda))) * 3;
      reduzida.copy(destino, x * 3, origem, origem + 3);
    }
  }
  // Acima da arte: a primeira linha, que é só o lilás.
  for (let y = 0; y < topo; y += 1) linha(topo).copy(linha(y));
  // Abaixo: a última linha, cada vez mais borrada na horizontal.
  const ultima = Buffer.from(linha(topo + lado - 1));
  const borrada = borrarLinha(ultima, L, 14);
  for (let k = 1; k <= base; k += 1) {
    const t = Math.min(1, k / 16);
    const destino = linha(topo + lado - 1 + k);
    for (let i = 0; i < L * 3; i += 1) destino[i] = Math.round(ultima[i] * (1 - t) + borrada[i] * t);
  }
  return sharp(camada, { raw: { width: L, height: L, channels: 3 } }).png(PNG).toBuffer();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const frente = await gerarFrente();
  writeFileSync(FRENTE, frente);
  const { lado, esquerda, topo } = composicao();
  const pxPorDp = CAMADA.lado / CAMADA.dp;
  const raioDasFeicoes = (FEICOES.raio * lado) / 1024 / pxPorDp;
  console.log(`icone-app-android-frente-1024.png ${(frente.length / 1024).toFixed(1)} KB`);
  console.log(`arte em ${lado} px (${(lado / pxPorDp).toFixed(1)} dp), a ${esquerda} px da esquerda e ${topo} px do alto`);
  console.log(`feições num círculo de ${(raioDasFeicoes * 2).toFixed(1)} dp (a zona segura tem ${CAMADA.seguraDp} dp)`);
  console.log(`cor do fundo: ${await corDoFundo()} (android.adaptiveIcon.backgroundColor)`);
}
