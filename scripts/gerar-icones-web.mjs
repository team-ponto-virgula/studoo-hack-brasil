// Gera os ícones da web a partir da arte do dono (30/11/2026), que está em assets/marca/icone/.
// Uso: node scripts/gerar-icones-web.mjs
// São duas versões da mesma arte, 1024 × 1024:
//   - studoo-icone-04-1024.png: quadrada e sem transparência, a que a Apple e as lojas pedem (quem arredonda é o sistema);
//   - studoo-icone-04-recorte-iphone.png: a mesma arte com os cantos arredondados do iPhone e os cantos transparentes.
// Escreve:
//   - public/favicon.ico: 16, 32 e 48 px (PNG dentro do ICO), para quem pede /favicon.ico (a pesquisa do Google lê múltiplos de 48 px);
//   - public/marca/favicon-32.png: o ícone da aba nos navegadores que escolhem pelo tamanho, e o da aba da janela na página de apresentação;
//   - public/marca/icone-180.png: o da tela de início do iPhone, quadrado e opaco (o iOS arredonda sozinho e pinta de preto o que for transparente);
//   - public/marca/icone-192.png e icone-512.png: o do manifesto do site, o do cabeçalho dos e-mails e o da imagem de compartilhar da Explorar,
//     com os cantos arredondados, como eram os de antes.
// O logo com sorriso (o "studoo" escrito) não muda: este script só cuida do ícone. Determinístico: rodar de novo dá os mesmos bytes.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const raiz = resolve(import.meta.dirname, '..');
const origem = join(raiz, 'assets/marca/icone');
const QUADRADA = join(origem, 'studoo-icone-04-1024.png');
const ARREDONDADA = join(origem, 'studoo-icone-04-recorte-iphone.png');
const marca = join(raiz, 'public/marca');
const PNG = { compressionLevel: 9, adaptiveFiltering: true, effort: 10 };

/** Confere as duas artes antes de gerar qualquer coisa: o tamanho e o que cada uma deve ter nos cantos. */
async function conferirOrigem() {
  for (const [caminho, opaca] of [[QUADRADA, true], [ARREDONDADA, false]]) {
    const { data, info } = await sharp(caminho).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    if (info.width !== 1024 || info.height !== 1024) throw new Error(`${caminho}: ${info.width}x${info.height}, e a arte tem de ser 1024x1024.`);
    const alfaDoCanto = data[3];
    if (opaca && alfaDoCanto !== 255) throw new Error(`${caminho}: tem transparência no canto, e a versão quadrada tem de ser opaca.`);
    if (!opaca && alfaDoCanto !== 0) throw new Error(`${caminho}: o canto não é transparente, e a versão arredondada tem de ser recortada.`);
  }
}

const reduzir = (caminho, lado) => sharp(caminho).resize(lado, lado, { fit: 'fill', kernel: 'lanczos3' });

/** Um ICO com um PNG por tamanho (aceito por todos os navegadores desde o Vista): cabeçalho, uma entrada de 16 bytes por imagem, e os PNG. */
function montarIco(imagens) {
  const cabecalho = Buffer.alloc(6);
  cabecalho.writeUInt16LE(1, 2); // tipo 1: ícone
  cabecalho.writeUInt16LE(imagens.length, 4);
  let deslocamento = cabecalho.length + 16 * imagens.length;
  const entradas = imagens.map(({ lado, dados }) => {
    const entrada = Buffer.alloc(16);
    entrada.writeUInt8(lado, 0); // largura e altura (nunca chega a 256 aqui)
    entrada.writeUInt8(lado, 1);
    entrada.writeUInt16LE(1, 4); // planos
    entrada.writeUInt16LE(32, 6); // bits por pixel
    entrada.writeUInt32LE(dados.length, 8);
    entrada.writeUInt32LE(deslocamento, 12);
    deslocamento += dados.length;
    return entrada;
  });
  return Buffer.concat([cabecalho, ...entradas, ...imagens.map(({ dados }) => dados)]);
}

await conferirOrigem();
mkdirSync(marca, { recursive: true });

// Sem a transparência: o iOS não a aceita no ícone da tela de início.
const icone180 = await reduzir(QUADRADA, 180).removeAlpha().png(PNG).toBuffer();
writeFileSync(join(marca, 'icone-180.png'), icone180);

const arredondados = {};
for (const lado of [16, 32, 48, 192, 512]) arredondados[lado] = await reduzir(ARREDONDADA, lado).png(PNG).toBuffer();
writeFileSync(join(marca, 'icone-192.png'), arredondados[192]);
writeFileSync(join(marca, 'icone-512.png'), arredondados[512]);
writeFileSync(join(marca, 'favicon-32.png'), arredondados[32]);
writeFileSync(join(raiz, 'public/favicon.ico'), montarIco([16, 32, 48].map((lado) => ({ lado, dados: arredondados[lado] }))));

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
console.log(`icone-180.png ${kb(icone180.length)} (quadrado, sem transparência)`);
for (const lado of [192, 512]) console.log(`icone-${lado}.png ${kb(arredondados[lado].length)}`);
console.log(`favicon-32.png ${kb(arredondados[32].length)}`);
console.log(`favicon.ico ${kb(montarIco([16, 32, 48].map((lado) => ({ lado, dados: arredondados[lado] }))).length)} (16, 32 e 48 px)`);
