import { headers } from 'next/headers';
import { ehHostDaApresentacao, ORIGEM_APRESENTACAO } from '@/enderecos-publicos';

export const dynamic = 'force-dynamic';

/** Só o domínio da apresentação tem sitemap: a página inicial, o download, a política pública e o llms.txt. */
export async function GET() {
  if (!ehHostDaApresentacao((await headers()).get('host'))) return new Response('Não encontrado', { status: 404 });
  const enderecos = [`${ORIGEM_APRESENTACAO}/`, `${ORIGEM_APRESENTACAO}/baixar`, `${ORIGEM_APRESENTACAO}/privacidade`, `${ORIGEM_APRESENTACAO}/llms.txt`];
  const corpo = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${enderecos.map((loc) => `  <url><loc>${loc}</loc></url>`).join('\n')}\n</urlset>\n`;
  return new Response(corpo, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
