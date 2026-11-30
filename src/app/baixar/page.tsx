import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { ehHostDaApresentacao, ORIGEM_APRESENTACAO } from '@/enderecos-publicos';
import { detectarAparelho } from '../conheca/aparelho';
import { linksDoSite } from '../conheca/links';
import { origemPublica } from '../conheca/origem-publica';
import { textos } from '../conheca/textos';
import { PaginaBaixar } from './vista';
import '../compartilhar.css';
import '../fita-contas.css';
import './baixar.css';

/** Sempre dinâmica: o aparelho e os links de instalação (variáveis do servidor) são lidos a cada pedido. */
export const dynamic = 'force-dynamic';

/** No domínio da apresentação a página é pública e indexável; no app e nos outros hosts segue o noindex do layout raiz. */
export async function generateMetadata(): Promise<Metadata> {
  const dominioProprio = ehHostDaApresentacao((await headers()).get('host'));
  const { tituloMeta: title, descricao: description } = textos.baixar;
  return {
    title,
    description,
    openGraph: { title, description, type: 'website', locale: 'pt_BR', siteName: 'Studoo' },
    ...(dominioProprio
      ? { metadataBase: new URL(ORIGEM_APRESENTACAO), alternates: { canonical: `${ORIGEM_APRESENTACAO}/baixar` }, robots: { index: true, follow: true } }
      : {}),
  };
}

/**
 * /baixar: a página de instalação (antes só redirecionava por aparelho). O QR da página de apresentação aponta para cá; a página sempre
 * aparece, com o cartão do aparelho detectado primeiro.
 */
export default async function Baixar() {
  const cabecalhos = await headers();
  const dominioProprio = ehHostDaApresentacao(cabecalhos.get('host'));
  return (
    <PaginaBaixar
      aparelho={detectarAparelho(cabecalhos.get('user-agent'))}
      links={linksDoSite()}
      origem={dominioProprio ? ORIGEM_APRESENTACAO : origemPublica({ protocolo: cabecalhos.get('x-forwarded-proto'), host: cabecalhos.get('x-forwarded-host') ?? cabecalhos.get('host') })}
    />
  );
}
