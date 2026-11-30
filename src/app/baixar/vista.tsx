import Link from 'next/link';
import type { ReactNode } from 'react';
import { ORIGEM_APP_STUDOO } from '@/enderecos-publicos';
import { Logo } from '../../ui';
import type { Aparelho } from '../conheca/aparelho';
import { tamanhoDoApk, type LinksDoSite } from '../conheca/links';
import { svgDoQr } from '../conheca/qr';
import { enderecoParaExperimentar } from '../conheca/continuacao';
import { textos } from '../conheca/textos';

const t = textos.baixar;

export interface ContextoDoBaixar {
  /** O aparelho que o servidor viu pelo agente do usuário: o cartão dele vem primeiro e em destaque (sem redirecionar). */
  aparelho: Aparelho;
  /** Lidos por pedido (`linksDoSite()`): trocar a variável no Dokploy muda a página sem publicar de novo. */
  links: LinksDoSite;
  /** A origem pública (https, nunca local) para o QR do iPhone sem TestFlight; null = sem esse QR. */
  origem: string | null;
}

/** O código QR de um cartão, só no computador: quem está no celular já tem o botão. */
function Qr({ endereco, alt, id }: { endereco: string; alt: string; id: string }) {
  return (
    <div className="cn-qr baixar-qr" role="group" aria-labelledby={`${id}-titulo`}>
      <p id={`${id}-titulo`} className="cn-qr__titulo">{textos.qr.titulo}</p>
      <span className="cn-qr__codigo" role="img" aria-label={alt} dangerouslySetInnerHTML={{ __html: svgDoQr(endereco) }} />
      <p className="cn-qr__legenda">{textos.qr.legenda}</p>
    </div>
  );
}

function Cartao({ id, titulo, destaque, children }: { id: string; titulo: string; destaque: boolean; children: ReactNode }) {
  return (
    <section id={id} className="baixar-cartao" data-destaque={destaque || undefined} aria-labelledby={`${id}-titulo`}>
      {destaque && <p className="baixar-cartao__selo">{t.seuAparelho}</p>}
      <h2 id={`${id}-titulo`} className="baixar-cartao__titulo">{titulo}</h2>
      {children}
    </section>
  );
}

function Passos({ itens }: { itens: readonly string[] }) {
  return (
    <>
      <h3 className="baixar-cartao__passos-titulo">{t.passos}</h3>
      <ol className="baixar-cartao__passos">{itens.map((passo) => <li key={passo}>{passo}</li>)}</ol>
    </>
  );
}

/**
 * A página /baixar, já com tudo decidido (pura: se testa com `renderToStaticMarkup`). Sempre aparece, em qualquer aparelho: o QR da página
 * de apresentação aponta para cá, e o cartão do aparelho detectado vem primeiro, com o selo "Seu aparelho". O iPad cai no cartão do iPhone
 * com as instruções da Tela de Início (o app nativo é só de iPhone).
 */
export function PaginaBaixar({ aparelho, links, origem }: ContextoDoBaixar) {
  const computador = aparelho === 'computador';
  const ipad = aparelho === 'ipad';
  const tamanho = tamanhoDoApk(links);
  const testflight = ipad ? null : links.testflight;

  const android = (
    <Cartao key="android" id="android" titulo={t.android} destaque={aparelho === 'android'}>
      <a className="botao botao--primario baixar-cartao__botao" href={links.apk} aria-label={textos.acoes.android.rotuloLeitor}>
        {textos.acoes.android.rotulo}
      </a>
      <p className="baixar-cartao__apoio">{textos.acoes.android.apoio(tamanho)}</p>
      <Passos itens={computador ? t.androidNoComputador : textos.s4.android.passos} />
      {computador && <Qr endereco={links.apk} alt={t.qrAndroid} id="baixar-qr-android" />}
    </Cartao>
  );

  const telaDeInicio = ipad ? textos.acoes.ipad : textos.acoes.iphoneEmBreve;
  const qrIphone = testflight ?? (origem ? `${origem}/baixar` : null);
  const iphone = (
    <Cartao key="iphone" id="iphone" titulo={ipad ? t.ipad : t.iphone} destaque={aparelho === 'iphone' || ipad}>
      {testflight ? (
        <>
          <a className="botao botao--primario baixar-cartao__botao" href={testflight}>
            {textos.qr.conviteIphone}
          </a>
          <p className="baixar-cartao__apoio">{textos.acoes.iphoneTestflight.apoio}</p>
          <Passos itens={computador ? t.testflightNoComputador : t.testflightPassos} />
        </>
      ) : (
        <>
          <a className="botao botao--primario baixar-cartao__botao" href={ORIGEM_APP_STUDOO} aria-label={telaDeInicio.rotuloLeitor}>
            {telaDeInicio.rotulo}
          </a>
          <p className="baixar-cartao__apoio">{telaDeInicio.apoio}</p>
          {!ipad && <p className="baixar-cartao__apoio">{textos.acoes.iphoneEmBreve.disponibilidade}</p>}
          <Passos itens={computador ? t.iphoneNoComputador : textos.folhaIphone.passos} />
        </>
      )}
      {computador && qrIphone && <Qr endereco={qrIphone} alt={t.qrIphone} id="baixar-qr-iphone" />}
    </Cartao>
  );

  const cartoes = aparelho === 'iphone' || ipad ? [iphone, android] : [android, iphone];

  return (
    <div className="pagina-publica baixar">
      <header className="pagina-publica__topo"><Link href="/" aria-label="Studoo"><Logo decorativo /></Link></header>
      <main id="conteudo-principal" className="pagina-publica__corpo baixar__corpo">
        <h1 className="baixar__titulo">{t.titulo}</h1>
        <p className="baixar__subtitulo">{t.subtitulo}</p>
        <div className="baixar__cartoes">{cartoes}</div>
        <footer className="baixar__rodape">
          <p>
            {t.semInstalar}{' '}
            {/* X6: o mesmo caminho do /conheca, que já abre a sessão de visitante. A raiz do app mandava o visitante novo ao /login. */}
            <a className="baixar__visitante" href={enderecoParaExperimentar()}>{textos.visitante}</a>
          </p>
          <p><a href="/privacidade">{t.politica}</a></p>
        </footer>
      </main>
    </div>
  );
}
