import { ehHostDaApresentacao, ORIGEM_APRESENTACAO } from '@/enderecos-publicos';

// Um grupo só para todos os robôs públicos. Um grupo específico sem as mesmas
// restrições poderia liberar, por engano, o app, a API ou as trilhas pessoais.
const APRESENTACAO = [
  'User-agent: *',
  'User-agent: OAI-SearchBot',
  'User-agent: ChatGPT-User',
  'User-agent: GPTBot',
  'User-agent: Claude-SearchBot',
  'User-agent: Claude-User',
  'User-agent: PerplexityBot',
  'User-agent: Perplexity-User',
  'User-agent: ClaudeBot',
  'User-agent: Google-Extended',
  'User-agent: Applebot-Extended',
  'User-agent: CCBot',
  'User-agent: FirecrawlAgent',
  'Allow: /$',
  'Allow: /conheca$',
  'Allow: /conheca/opengraph-image',
  'Allow: /baixar$',
  'Allow: /deck$',
  'Allow: /privacidade$',
  'Allow: /suporte$',
  'Allow: /llms.txt$',
  'Allow: /sitemap.xml$',
  'Allow: /favicon.ico',
  'Allow: /_next/static/',
  'Allow: /marca/',
  'Allow: /landing/',
  'Allow: /1911c051e332e6b089f2b5c666e77684.txt',
  'Disallow: /',
  '',
  `Sitemap: ${ORIGEM_APRESENTACAO}/sitemap.xml`,
  '',
].join('\n');

const APP = ['User-agent: *', 'Allow: /llms.txt$', 'Disallow: /', ''].join('\n');

export function regrasDeRastreamento(host: string | null) {
  return ehHostDaApresentacao(host) ? APRESENTACAO : APP;
}
