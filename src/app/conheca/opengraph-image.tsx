import { join } from 'node:path';
import sharp from 'sharp';
import { carregarLogo, raiz, resposta, TAMANHO_OG } from '@/servidor/og/base';
import { linhasDoTitulo, textos } from './textos';

export const runtime = 'nodejs';
export const size = TAMANHO_OG;
export const contentType = 'image/png';
export const alt = textos.pagina.titulo;

export default async function Imagem() {
  const marca = await carregarLogo();
  const cartao = await resposta(
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', width: '100%', height: '100%', padding: '88px 0 88px 72px',
      fontFamily: 'Nunito', fontWeight: 800, color: '#101e52', background: 'linear-gradient(110deg, #ffffff, #e8f0ff)' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {marca ? <img src={marca} width={202} height={66} alt="" /> : <span style={{ fontSize: 54 }}>Studoo</span>}
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 52, fontSize: 92, lineHeight: 1.02, letterSpacing: '-4px' }}>
        <span>{linhasDoTitulo[0]}</span>
        <span style={{ color: '#2459ed' }}>{linhasDoTitulo[1]}</span>
      </div>
      <span style={{ marginTop: 'auto', borderRadius: 32, padding: '12px 24px', background: '#e5eeff', color: '#224ba9', fontSize: 24 }}>
        {textos.heroi.evento} · {textos.heroi.categoria}
      </span>
    </div>,
  );
  const pasta = join(raiz, 'public/landing');
  const stu = await sharp(join(pasta, 'stu-caderno-780.webp')).resize(566).png().toBuffer();
  const png = await sharp(Buffer.from(await cartao.arrayBuffer()))
    .composite([{ input: stu, left: 596, top: 76 }, { input: join(pasta, 'sublinhado.svg'), left: 72, top: 408 }])
    .png({ palette: true, quality: 100, dither: 0.4 }).toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'content-type': contentType } });
}
