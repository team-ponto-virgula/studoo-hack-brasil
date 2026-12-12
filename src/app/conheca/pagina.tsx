import type { ReactNode } from 'react';
import { cookies, headers } from 'next/headers';
import Link from 'next/link';
import { ehHostDaApresentacao, ORIGEM_APRESENTACAO, ORIGEM_APP_STUDOO } from '@/enderecos-publicos';
import { nomeCookieSessao } from '@/servidor/acesso/origem';
import { visitanteAtivo } from '@/servidor/acesso/visitante-ativo';
import { Abertura } from './abertura';
import { Desenho } from '../../ui/mundo';
import { SemMusica } from './ilhas/sem-musica';
import { detectarAparelho, type Aparelho } from './aparelho';
import { CartaoQr } from './cartao-qr';
import { Celular, CapturaDaTela, JanelaDoNavegador, TAMANHOS } from './celular';
import { Fala, LinkDaCaptura, Marco, NoApp, Regiao, StuGrande } from './cenario';
import { CAPTURAS } from './imagens.gerado';
import { telasDoHeroi } from './heroi';
import { IconeBussola, IconeCaderno, IconeCelular, IconeFala, IconePonte, IconeTrofeu } from './icones';
import { LogoDaPagina } from './ilhas/logo';
import { AcoesDeInstalar, SecaoInstalar } from './ilhas/instalar';
import { Fichas } from './ilhas/fichas';
import { MaterialVivo } from './ilhas/material';
import { PonteViva } from './ilhas/ponte';
import { EnsinarVivo } from './ilhas/ensinar';
import { Trilha } from './ilhas/trilha';
import { AssuntoProprio, BotaoVisitante } from './ilhas/visitante';
import { VisualizadorDeCapturas } from './ilhas/visualizador';
import { Revelar } from './ilhas/revelar';
import { CarregarPerto } from './ilhas/carregar-perto';
import { SaidaDoApp } from './ilhas/saida-do-app';
import { temCookieDeSessao } from './inicio';
import { linksDoSite, tamanhoDoApk, type LinksDoSite } from './links';
import { origemPublica } from './origem-publica';
import { jsonLdDoStudoo, REPOSITORIO_PUBLICO } from './dados-estruturados';
import { svgDoQr } from './qr';
import { textos } from './textos';
import './conheca.css';

/** O ícone do marco de cada parada, na ordem de `textos.paradas`. */
const ICONES_DAS_PARADAS: readonly ReactNode[] = [<IconeCaderno key="caderno" />, <IconePonte key="ponte" />, <IconeFala key="fala" />, <IconeBussola key="bussola" />, <IconeCelular key="celular" />];

const [PARADA_MATERIAL, PARADA_PONTE, PARADA_ENSINAR, PARADA_ASSUNTOS, PARADA_BAIXAR] = textos.paradas;
const TOTAL_DE_PARADAS = textos.paradas.length;

export interface ContextoDaPagina {
  /** O aparelho que o servidor viu pelo agente do usuário. */
  aparelho: Aparelho;
  links: LinksDoSite;
  /** A origem pública (https, nunca local) para o QR; null = sem QR. */
  origem: string | null;
  /** No domínio de apresentação, o login e a sessão ficam no subdomínio do app. */
  dominioProprio?: boolean;
  /** A pessoa já tem sessão (o "Entrar" vira "Abrir o Studoo"). */
  comSessao: boolean;
  /** O servidor liga o modo visitante. */
  visitante: boolean;
  /** A página está sendo servida em "/" (a raiz de quem não entrou); o app instalado na tela de início segue dela direto para o login. */
  naRaiz?: boolean;
  /** O Safari do iPad também pode enviar a identificação de um Mac. */
  podeSerIpad?: boolean;
}

/** A mesma apresentação na raiz pública e em /conheca. As três primeiras paradas formam uma lição de frações. */
export function PaginaVista({ aparelho, links, origem, dominioProprio = false, comSessao, visitante, naRaiz = false, podeSerIpad = false }: ContextoDaPagina) {
  const tamanho = tamanhoDoApk(links);
  const svg = origem && aparelho === 'computador' ? svgDoQr(`${origem}/baixar`) : null;
  const baseDoApp = dominioProprio ? ORIGEM_APP_STUDOO : '';
  const appParaInstalar = comSessao && !dominioProprio ? '/' : ORIGEM_APP_STUDOO + '/';
  const dados = { aparelho, apk: links.apk, testflight: links.testflight, tamanho, visitanteAtivo: visitante, comSessao, appParaInstalar };
  const entrar = comSessao ? { rotulo: textos.cabecalho.abrir, href: baseDoApp + '/' } : { rotulo: textos.cabecalho.entrar, href: baseDoApp + '/login' };
  const telaDaTrilha = telasDoHeroi(aparelho)[1];
  const qrDoS4 = svg ? <CartaoQr svg={svg} apk={links.apk} tamanho={tamanho} idBase="cn-qr-s4" /> : null;
  const qrDoS4Iphone = svg ? <CartaoQr svg={svg} apk={links.apk} tamanho={tamanho} idBase="cn-qr-s4-iphone" semArquivo testflight={links.testflight} /> : null;
  // No cabeçalho, quem já entrou só precisa de "Abrir o Studoo". Os outros veem "Entrar" e o convite do aparelho: experimentar no computador, instalar no celular.
  const experimentarNoCabecalho = aparelho === 'computador' && visitante;

  return (
    <div className="cn-pagina" data-na-raiz={naRaiz || undefined} data-sem-musica="">
      {dominioProprio && <link rel="preconnect" href={ORIGEM_APP_STUDOO} />}
      <SemMusica />
      <a className="pular" href="#conteudo">{textos.pular}</a>
      <header className="cn-cabecalho">
        <div className="cn-capsula">
          <a href="#conteudo" className="cn-inicio"><LogoDaPagina /></a>
          <Trilha />
          <div className="cn-cabecalho__acoes" data-convite={experimentarNoCabecalho ? 'experimentar' : undefined}>
            <Link className={comSessao ? 'botao botao--primario cn-entrar cn-entrar--abrir' : 'botao botao--texto cn-entrar'} href={entrar.href} prefetch={false}>{entrar.rotulo}</Link>
            {!comSessao && (experimentarNoCabecalho
              ? <BotaoVisitante ativo={visitante} comSessao={comSessao} variante="primario" rotulo={textos.cabecalho.comecar} className="cn-capsula__convite" rotuloCurto={textos.visitanteCurto} />
              : <a className="botao botao--primario cn-capsula__convite" href="#baixar">{textos.cabecalho.instalar}</a>)}
          </div>
        </div>
      </header>

      <main>
        <Abertura dados={dados} reservarIpad={podeSerIpad} />

        <VisualizadorDeCapturas>
          <Regiao parada={PARADA_MATERIAL} numero={1} total={TOTAL_DE_PARADAS} icone={ICONES_DAS_PARADAS[0]}>
            <div className="cn-palco cn-palco--material">
              <div className="cn-palco__demo">
                <div className="cn-anfitriao" data-revelar>
                  <StuGrande nome="stu-estudando" tamanhos="(min-width: 740px) 170px, 124px" className="cn-anfitriao__stu" />
                  <Fala>{PARADA_MATERIAL.fala}</Fala>
                </div>
                <MaterialVivo />
                <p className="cn-formatos">
                  <span className="cn-formatos__rotulo">{textos.material.le}</span>
                  {textos.material.formatos.map((formato) => <span key={formato} className="cn-formato">{formato}</span>)}
                  <span className="cn-formatos__ou">{textos.material.ouAssunto}</span>
                </p>
              </div>
              <NoApp captura={CAPTURAS['momento-1']} alt={textos.material.noApp.alt} legenda={textos.material.noApp.legenda}>
                <a href="/landing/regra-dos-tercos.pdf" target="_blank" rel="noopener noreferrer" aria-label={textos.material.noApp.pdf.rotuloLeitor}>{textos.material.noApp.pdf.rotulo}</a>
              </NoApp>
            </div>
          </Regiao>

          <Regiao parada={PARADA_PONTE} numero={2} total={TOTAL_DE_PARADAS} icone={ICONES_DAS_PARADAS[1]}>
            <div className="cn-palco cn-palco--ponte">
              <div className="cn-palco__demo">
                <PonteViva fala={PARADA_PONTE.fala} stu={<StuGrande nome="stu-encorajador" tamanhos="(min-width: 740px) 132px, 104px" className="cn-anfitriao__stu" />} enfeites={<>
                  <Desenho nome="barco" className="cn-lago__enfeite cn-lago__barco" />
                  <Desenho nome="arvore" className="cn-lago__enfeite cn-lago__arvore" />
                  <Desenho nome="arbusto" className="cn-lago__enfeite cn-lago__arbusto" />
                  <Desenho nome="flores" className="cn-lago__enfeite cn-lago__flores" />
                  <Desenho nome="bandeira" className="cn-lago__enfeite cn-lago__bandeira" />
                </>} />
              </div>
              <NoApp captura={CAPTURAS['momento-2']} alt={textos.ponte.noApp.alt} legenda={textos.ponte.noApp.legenda} />
            </div>
          </Regiao>

          <Regiao parada={PARADA_ENSINAR} numero={3} total={TOTAL_DE_PARADAS} icone={ICONES_DAS_PARADAS[2]}>
            <div className="cn-palco cn-palco--ensinar">
              <div className="cn-palco__demo">
                <EnsinarVivo fala={<Fala className="cn-ensinar__fala">{PARADA_ENSINAR.fala}</Fala>} />
              </div>
              <NoApp captura={CAPTURAS['momento-3']} alt={textos.ensinar.noApp.alt} legenda={textos.ensinar.noApp.legenda} />
            </div>
          </Regiao>

          <Regiao parada={PARADA_ASSUNTOS} numero={4} total={TOTAL_DE_PARADAS} icone={ICONES_DAS_PARADAS[3]}>
            <div className="cn-palco cn-palco--assuntos">
              <div className="cn-palco__demo">
                <div className="cn-anfitriao cn-anfitriao--lado" data-revelar>
                  <StuGrande nome="stu-tres-quartos" tamanhos="(min-width: 740px) 132px, 104px" className="cn-anfitriao__stu" />
                  <Fala>{PARADA_ASSUNTOS.fala}</Fala>
                </div>
                <div className="cn-pedido" data-revelar>
                  <AssuntoProprio ativo={visitante} comSessao={comSessao} />
                  <Fichas visitanteAtivo={visitante} comSessao={comSessao} />
                </div>
              </div>
              <NoApp captura={telaDaTrilha.captura} alt={textos.assuntos.noApp.alt} legenda={textos.assuntos.noApp.legenda} />
            </div>
          </Regiao>

          <Regiao parada={PARADA_BAIXAR} numero={5} total={TOTAL_DE_PARADAS} icone={ICONES_DAS_PARADAS[4]}>
            <div className="cn-palco cn-palco--levar">
              <div className="cn-instalador" data-revelar><SecaoInstalar {...dados} qr={qrDoS4} qrIphone={qrDoS4Iphone} /></div>
              <div className="cn-sincronia" data-revelar>
                <div className="cn-anfitriao cn-anfitriao--lado">
                  <StuGrande nome="stu-animado" tamanhos="(min-width: 740px) 120px, 96px" className="cn-anfitriao__stu" />
                  <Fala>{PARADA_BAIXAR.fala}</Fala>
                </div>
                <div className="cn-composto">
                  <JanelaDoNavegador captura={CAPTURAS['janela-4']} alt={textos.sincronia.janelaAlt} />
                  <Celular plataforma={CAPTURAS['momento-4'].plataforma}>
                    <CapturaDaTela captura={CAPTURAS['momento-4']} alt={textos.sincronia.celularAlt} tamanhos={TAMANHOS.celularDoComposto} sobDemanda />
                  </Celular>
                  <p className="cn-selo-sincronia"><span className="cn-selo-sincronia__ponto" aria-hidden="true" />{textos.sincronia.selo}</p>
                </div>
                <p className="cn-noapp__links cn-sincronia__links">
                  <LinkDaCaptura captura={CAPTURAS['momento-4']} alt={textos.sincronia.celularAlt} />
                  <LinkDaCaptura captura={CAPTURAS['janela-4']} alt={textos.sincronia.janelaAlt} />
                </p>
              </div>
            </div>
          </Regiao>
        </VisualizadorDeCapturas>

        <section className="cn-chegada" data-parada={TOTAL_DE_PARADAS + 1} aria-labelledby="cn-titulo-chegada">
          <div className="cn-secao cn-chegada__miolo">
            <Marco numero={TOTAL_DE_PARADAS + 1} total={TOTAL_DE_PARADAS} lugar={textos.s5.lugar} icone={<IconeTrofeu />} soLugar />
            <div className="cn-chegada__palco">
              <span className="cn-chegada__stu" aria-hidden="true" data-revelar>
                <StuGrande nome="stu-celebrando" tamanhos="(min-width: 900px) 340px, 220px" />
              </span>
              <div className="cn-chegada__convite" data-revelar>
                <h2 id="cn-titulo-chegada" className="cn-titulo">{textos.s5.titulo}</h2>
                <AcoesDeInstalar {...dados} lugar="final" />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Dados estruturados (schema.org): o que buscadores e buscas por IA leem para entender o produto sem rodar a página. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdDoStudoo() }} />
      <footer className="cn-rodape">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="cn-rodape__logo" src="/marca/logo-com-sorriso-claro.png" width={140} height={46} alt="Studoo" loading="lazy" decoding="async" />
        <p className="cn-rodape__linha">{textos.s6.linha}</p>
        <nav className="cn-rodape__links" aria-label="Links do rodapé">
          <Link href="/privacidade" prefetch={false}>{textos.s6.privacidade}</Link>
          <Link href="/suporte" prefetch={false}>{textos.s6.suporte}</Link>
          <a href={REPOSITORIO_PUBLICO} rel="noopener">{textos.s6.codigo}</a>
          <Link href={entrar.href} prefetch={false}>{entrar.rotulo}</Link>
        </nav>
      </footer>
      <Revelar />
      <CarregarPerto />
      {naRaiz && <SaidaDoApp />}
    </div>
  );
}

/**
 * A página de apresentação do Studoo: servidor, rápida, com ilhas de cliente pequenas para a trilha, as três demonstrações, o aparelho, o QR e o visitante.
 * Serve `/conheca` (para compartilhar) e, para quem não tem sessão, a `/`. O aparelho, os links e a origem do QR são lidos a CADA pedido.
 */
export async function PaginaDeApresentacao({ naRaiz = false }: { naRaiz?: boolean } = {}) {
  const cabecalhos = await headers();
  const biscoitos = await cookies();
  const agente = cabecalhos.get('user-agent') ?? '';
  const dominioProprio = ehHostDaApresentacao(cabecalhos.get('host'));
  return (
    <PaginaVista
      aparelho={detectarAparelho(agente)}
      podeSerIpad={/Macintosh/.test(agente)}
      links={linksDoSite()}
      dominioProprio={dominioProprio}
      origem={dominioProprio ? ORIGEM_APRESENTACAO : origemPublica({ protocolo: cabecalhos.get('x-forwarded-proto'), host: cabecalhos.get('x-forwarded-host') ?? cabecalhos.get('host') })}
      comSessao={!dominioProprio && temCookieDeSessao(biscoitos.get(nomeCookieSessao())?.value)}
      visitante={visitanteAtivo()}
      naRaiz={naRaiz}
    />
  );
}
