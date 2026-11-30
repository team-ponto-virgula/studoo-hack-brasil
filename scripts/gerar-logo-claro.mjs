// Gera a versão clara do logo escrito, para fundo marinho (o rodapé da /conheca), a partir do logo de sempre.
// Uso: node scripts/gerar-logo-claro.mjs
// O "stud" marinho vira branco e os óculos com o sorriso, de #2563FF, viram #7F9BFF: o azul da marca some no marinho
// (3,3:1) e o claro passa de 6:1. O alfa de cada pixel fica igual, então as bordas continuam suaves. Determinístico.
import { resolve } from 'node:path';
import sharp from 'sharp';

const marca = resolve(import.meta.dirname, '..', 'public/marca');
const { data, info } = await sharp(`${marca}/logo-com-sorriso.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  if (data[i + 3] === 0) continue;
  // Só há duas cores no desenho: o marinho (#0B1B5C, azul abaixo de 170) e o azul da marca.
  const [r, g, b] = data[i + 2] < 170 ? [255, 255, 255] : [0x7f, 0x9b, 0xff];
  data[i] = r; data[i + 1] = g; data[i + 2] = b;
}
await sharp(data, { raw: info }).png({ compressionLevel: 9, adaptiveFiltering: true }).toFile(`${marca}/logo-com-sorriso-claro.png`);
