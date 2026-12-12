import { headers } from 'next/headers';
import { ehHostDaApresentacao, ORIGEM_APRESENTACAO } from '@/enderecos-publicos';

export const dynamic = 'force-dynamic';

/**
 * No domínio da apresentação, buscadores e robôs de IA podem ler a página, o deck, o llms.txt e o sitemap, e baixar o que a página precisa para ser desenhada (scripts, estilos e imagens). O .txt liberado é a chave do IndexNow (Bing e outros), que prova que o domínio é nosso ao pedir uma nova leitura. No app (e em qualquer outro host),
 * nada é indexável: as telas são da pessoa, e as trilhas compartilhadas já respondem X-Robots-Tag noindex.
 */
export async function GET() {
  const apresentacao = ehHostDaApresentacao((await headers()).get('host'));
  const corpo = apresentacao
    ? ['User-agent: *', 'Allow: /$', 'Allow: /conheca', 'Allow: /baixar', 'Allow: /deck$', 'Allow: /llms.txt', 'Allow: /sitemap.xml', 'Allow: /favicon.ico', 'Allow: /_next/static/', 'Allow: /marca/', 'Allow: /landing/', 'Allow: /1911c051e332e6b089f2b5c666e77684.txt', 'Disallow: /', '', `Sitemap: ${ORIGEM_APRESENTACAO}/sitemap.xml`, ''].join('\n')
    : ['User-agent: *', 'Allow: /llms.txt', 'Disallow: /', ''].join('\n');
  return new Response(corpo, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
