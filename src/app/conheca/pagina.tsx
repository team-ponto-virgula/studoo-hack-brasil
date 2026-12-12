import { Fragment, type ReactNode } from 'react';
import { cookies, headers } from 'next/headers';
import Link from 'next/link';
import { ehHostDaApresentacao, ORIGEM_APRESENTACAO, ORIGEM_APP_STUDOO } from '@/enderecos-publicos';
import { nomeCookieSessao } from '@/servidor/acesso/origem';
import { visitanteAtivo } from '@/servidor/acesso/visitante-ativo';
import { SemMusica } from './ilhas/sem-musica';
import { detectarAparelho, type Aparelho } from './aparelho';
import { CartaoQr } from './cartao-qr';
import { Celular, CapturaDaTela, JanelaDoNavegador, TAMANHOS } from './celular';
import { Enfeite, Fala, FitasAdesivas, LinkDaCaptura, Marco, NoApp, Onda, Regiao, StuGrande } from './cenario';
import { CAPTURAS } from './imagens.gerado';
import { telasDoHeroi } from './heroi';
import { IconeAbaixo, IconeBussola, IconeCaderno, IconeCelular, IconeFala, IconePonte, IconeTrofeu } from './icones';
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
import { StuNoCaderno } from './stu-no-caderno';
import { linhasDoTitulo, textos } from './textos';
import './conheca.css';
// A pele Fita vem depois da folha da página: só troca cor, contorno, sombra e letra (docs/ui/DIRECAO-FITA.md).
import './conheca-fita.css';
import './cabecalho.css';
import './stu-no-caderno.css';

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

/**
 * A página já com tudo decidido: pura, sem ler o pedido (por isso se testa com `renderToStaticMarkup`).
 *
 * A página é uma trilha pelo mundo do Studoo. O alto é o campo, e cada parada é uma região do mapa do app (floresta, lago, montanhas, vila e nuvens),
 * com as mesmas cores e os mesmos desenhos. As três primeiras paradas acompanham UMA lição de exemplo, a de frações: a anotação vira lição com a
 * fonte, o erro vira ponte e a pessoa ensina ao Stu. Depois vêm o assunto dela e o app no celular, e a trilha termina na chegada, com o troféu.
 */
export function PaginaVista({ aparelho, links, origem, dominioProprio = false, comSessao, visitante, naRaiz = false, podeSerIpad = false }: ContextoDaPagina) {
  const tamanho = tamanhoDoApk(links);
  const svg = origem && aparelho === 'computador' ? svgDoQr(`${origem}/baixar`) : null;
  const baseDoApp = dominioProprio ? ORIGEM_APP_STUDOO : '';
  const appParaInstalar = comSessao && !dominioProprio ? '/' : ORIGEM_APP_STUDOO + '/';
  const dados = { dominioProprio, aparelho, apk: links.apk, testflight: links.testflight, tamanho, visitanteAtivo: visitante, comSessao, appParaInstalar };
  const entrar = comSessao ? { rotulo: textos.cabecalho.abrir, href: baseDoApp + '/' } : { rotulo: textos.cabecalho.entrar, href: baseDoApp + '/login' };
  const telaDaTrilha = telasDoHeroi(aparelho)[1];
  const qrDoS4 = svg ? <CartaoQr svg={svg} apk={links.apk} tamanho={tamanho} idBase="cn-qr-s4" /> : null;
  const qrDoS4Iphone = svg ? <CartaoQr svg={svg} apk={links.apk} tamanho={tamanho} idBase="cn-qr-s4-iphone" semArquivo testflight={links.testflight} /> : null;
  // No cabeçalho, quem já entrou só precisa de "Abrir o Studoo". Os outros veem "Entrar" e o convite do aparelho: experimentar no computador, instalar no celular.
  const experimentarNoCabecalho = aparelho === 'computador' && visitante;

  return (
    <div className="cn-pagina" data-na-raiz={naRaiz || undefined} data-sem-musica="">
      {dominioProprio && <link rel="preconnect" href={ORIGEM_APP_STUDOO} />}
      {/* Antes das ilustrações para que uma leitura parcial já encontre os dados do produto. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdDoStudoo() }} />
      <SemMusica />
      <a className="pular" href="#conteudo">{textos.pular}</a>
      <header className="cn-cabecalho">
        <div className="cn-capsula">
          <a href="#conteudo" className="cn-inicio"><LogoDaPagina /></a>
          <Trilha />
          <div className="cn-cabecalho__acoes" data-convite={experimentarNoCabecalho ? 'experimentar' : undefined}>
            <Link className={comSessao ? 'botao botao--primario cn-entrar cn-entrar--abrir' : 'botao botao--texto cn-entrar'} href={entrar.href} prefetch={false}>{entrar.rotulo}</Link>
            {!comSessao && (experimentarNoCabecalho
              ? <BotaoVisitante dominioProprio={dominioProprio} ativo={visitante} comSessao={comSessao} variante="primario" rotulo={textos.cabecalho.comecar} className="cn-capsula__convite" rotuloCurto={textos.visitanteCurto} />
              : <a className="botao botao--primario cn-capsula__convite" href="#baixar">{textos.cabecalho.instalar}</a>)}
          </div>
        </div>
      </header>

      <main>
        <section id="conteudo" className="cn-heroi" aria-labelledby="cn-titulo-heroi" tabIndex={-1}>
          <div className="cn-secao cn-heroi__miolo">
            <div className="cn-heroi__texto">
              <p className="cn-finalista"><a href="https://hackbrasil.com/projetos/studoo">Finalista do Hack Brasil 2026</a></p>
              <h1 id="cn-titulo-heroi" className="cn-heroi__titulo">
                {linhasDoTitulo.map((linha, indice) => <Fragment key={linha}>{indice > 0 && ' '}<span className="cn-heroi__frase">{linha}</span></Fragment>)}
              </h1>
              <p className="cn-heroi__subtitulo">{textos.heroi.subtitulo}</p>
              <AcoesDeInstalar {...dados} lugar="heroi" reservarIpad={podeSerIpad} />
              <p className="cn-acesso">
                <a href={ORIGEM_APP_STUDOO}>Grátis na web</a>{' · '}
                <a href="/privacidade">Privacidade</a>{' · '}
                <a href={REPOSITORIO_PUBLICO} aria-label="GitHub do Studoo, código aberto">GitHub</a>
              </p>
            </div>
            <div className="cn-heroi__palco">
              <StuNoCaderno />
            </div>
          </div>
          <div className="cn-heroi__chao" aria-hidden="true">
            <FitasAdesivas />
          </div>
          <a className="cn-comecar" href={`#${PARADA_MATERIAL.id}`}>
            <span className="cn-comecar__selo">{textos.heroi.comecar.selo}</span>
            <span className="cn-comecar__rotulo">{textos.heroi.comecar.rotulo}</span>
            <IconeAbaixo />
          </a>
        </section>

        <VisualizadorDeCapturas>
          <Regiao parada={PARADA_MATERIAL} numero={1} total={TOTAL_DE_PARADAS} icone={ICONES_DAS_PARADAS[0]}>
            <div className="cn-anfitriao" data-revelar>
              <StuGrande nome="stu-estudando" tamanhos="(min-width: 740px) 170px, 124px" className="cn-anfitriao__stu" />
              <Fala>{PARADA_MATERIAL.fala}</Fala>
            </div>
            <div className="cn-palco cn-palco--material">
              <div className="cn-palco__demo">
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
            <aside className="cn-fontes" aria-label="Dados e fontes do Studoo">
              <div>
                <h3>Por que começar pelo celular?</h3>
                <p>No Brasil, <strong>87% dos usuários de internet das classes D e E</strong> acessam a rede só pelo celular. Por isso dá para fazer a lição inteira no navegador, sem instalar o app.</p>
                <a href="https://cetic.br/pt/tics/domicilios/2025/individuos/C16A/">TIC Domicílios 2025 · Cetic.br</a>
              </div>
              <div>
                <h3>Como conferimos as citações?</h3>
                <p>Em <strong>21 de 22 lições</strong>, encontramos o primeiro trecho citado na página indicada. Usamos seis arquivos DOCX da equipe. O teste não avaliou manuscritos nem aprendizagem.</p>
                <a href={`${REPOSITORIO_PUBLICO}/blob/main/docs/avaliacao-citacao/LEIA-ME.md`}>Ver o teste de 30/11/2026</a>
              </div>
              <p className="cn-dados"><strong>Você decide quando usar a IA.</strong> Pedimos sua permissão antes de enviar o material. O texto extraído expira em 24 horas. Citações e fotos reduzidas podem ficar na lição. <a href="/privacidade">Política de privacidade</a></p>
            </aside>
          </Regiao>

          <Regiao parada={PARADA_PONTE} numero={2} total={TOTAL_DE_PARADAS} icone={ICONES_DAS_PARADAS[1]}>
            <div className="cn-palco cn-palco--ponte">
              <div className="cn-palco__demo">
                <PonteViva fala={PARADA_PONTE.fala} stu={<StuGrande nome="stu-encorajador" tamanhos="(min-width: 740px) 132px, 104px" className="cn-anfitriao__stu" />} />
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
                  <Fichas dominioProprio={dominioProprio} visitanteAtivo={visitante} comSessao={comSessao} />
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
          <Onda />
          <div className="cn-chegada__ceu" aria-hidden="true">
            <Enfeite nome="estrela" onde={{ '--x': '8%', '--t': '20%', '--tam': 'clamp(16px, 2vw, 30px)' }} />
            <Enfeite nome="estrela" onde={{ '--x': '19%', '--t': '54%', '--tam': 'clamp(10px, 1.3vw, 18px)' }} />
            <Enfeite nome="estrela" onde={{ '--x': '31%', '--t': '15%', '--tam': 'clamp(9px, 1.1vw, 15px)' }} className="cn-enfeite--largo" />
            <Enfeite nome="estrela" onde={{ '--xr': '9%', '--t': '26%', '--tam': 'clamp(13px, 1.7vw, 25px)' }} />
            <Enfeite nome="estrela" onde={{ '--xr': '22%', '--t': '62%', '--tam': 'clamp(10px, 1.2vw, 17px)' }} className="cn-enfeite--largo" />
            <Enfeite nome="estrela" onde={{ '--xr': '34%', '--t': '13%', '--tam': 'clamp(9px, 1.1vw, 15px)' }} />
          </div>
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

      <footer className="cn-rodape">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="cn-rodape__logo" src="/marca/logo-com-sorriso-claro.png" width={140} height={46} alt="Studoo" loading="lazy" decoding="async" />
        <p className="cn-rodape__linha">Ponto e Vírgula · Júlio Akamine e Miguel Vaz</p>
        <p className="cn-rodape__linha">{textos.s6.linha}</p>
        <nav className="cn-rodape__links" aria-label="Links do rodapé">
          <Link href="/privacidade">{textos.s6.privacidade}</Link>
          <Link href="/suporte">{textos.s6.suporte}</Link>
          <a href={REPOSITORIO_PUBLICO} rel="noopener">{textos.s6.codigo}</a>
          <Link href={entrar.href}>{entrar.rotulo}</Link>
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
