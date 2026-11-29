import sharp from 'sharp';
import { imagemGenerica, TAMANHO_OG } from '@/servidor/og/base';
import { textos } from './textos';

export const runtime = 'nodejs';
export const size = TAMANHO_OG;
export const contentType = 'image/png';
export const alt = textos.pagina.titulo;

export default async function Imagem() {
  const cartao = await imagemGenerica();
  const png = await sharp(Buffer.from(await cartao.arrayBuffer())).png({ palette: true, quality: 100 }).toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'content-type': contentType } });
}
