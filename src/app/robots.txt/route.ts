import { headers } from 'next/headers';
import { ehHostDaApresentacao, ORIGEM_APRESENTACAO } from '@/enderecos-publicos';

export const dynamic = 'force-dynamic';

/**
 * No domínio da apresentação, buscadores e robôs de IA podem ler a página, o llms.txt e o sitemap, e baixar o que a página precisa para ser desenhada (scripts, estilos e imagens). No app (e em qualquer outro host),
 * nada é indexável: as telas são da pessoa, e as trilhas compartilhadas já respondem X-Robots-Tag noindex.
 */
export async function GET() {
  const apresentacao = ehHostDaApresentacao((await headers()).get('host'));
  const corpo = apresentacao
    ? ['User-agent: *', 'Allow: /$', 'Allow: /conheca', 'Allow: /llms.txt', 'Allow: /_next/static/', 'Allow: /marca/', 'Allow: /landing/', 'Disallow: /', '', `Sitemap: ${ORIGEM_APRESENTACAO}/sitemap.xml`, ''].join('\n')
    : ['User-agent: *', 'Allow: /llms.txt', 'Disallow: /', ''].join('\n');
  return new Response(corpo, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
