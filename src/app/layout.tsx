import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { mensagens } from '../mensagens/pt-BR';
import './globals.css';
import { SegurancaComunidade } from './seguranca-comunidade';
import { AmbienteSom } from './ambiente-som';
import { AmbienteAceiteIa } from './aceite-ia';
import { AmbienteMovimento } from '../ui/movimento';

export const metadata: Metadata = {
  title: mensagens.nome,
  description: mensagens.descricao,
  robots: { index: false, follow: false },
  // iPhone com o Studoo na tela de início: abre como app, com o nome curto e a barra de status clara (o conteúdo não
  // passa por baixo dela); as áreas seguras laterais e de baixo ficam no CSS.
  appleWebApp: { capable: true, title: 'Studoo', statusBarStyle: 'default' },
  formatDetection: { telephone: false, email: false, address: false },
  // O ícone do Studoo é o rosto do Stu (arte do dono, 30/11): a aba lê o ICO (16, 32 e 48 px, que também é o que se pede em /favicon.ico) e o PNG de
  // 32 px; o da tela de início do iPhone é quadrado e opaco, porque o iOS arredonda sozinho. Tudo sai de scripts/gerar-icones-web.mjs.
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
      { url: '/marca/favicon-32.png', type: 'image/png', sizes: '32x32' },
    ],
    apple: { url: '/marca/icone-180.png', type: 'image/png', sizes: '180x180' },
  },
};

export const viewport: Viewport = {
  themeColor: '#FFFFFF',
  viewportFit: 'cover',
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="prefetch" as="font" type="font/woff2" crossOrigin="anonymous" href="/marca/nunito-wght-latim.woff2" />
        <link rel="prefetch" as="font" type="font/woff2" crossOrigin="anonymous" href="/marca/quicksand-wght-latim.woff2" />
      </head>
      <body><AmbienteMovimento /><AmbienteSom /><SegurancaComunidade>{children}</SegurancaComunidade><AmbienteAceiteIa /></body>
    </html>
  );
}
