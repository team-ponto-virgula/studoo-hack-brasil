import { headers } from 'next/headers';
import { regrasDeRastreamento } from './regras';

export const dynamic = 'force-dynamic';

export async function GET() {
  const corpo = regrasDeRastreamento((await headers()).get('host'));
  return new Response(corpo, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
