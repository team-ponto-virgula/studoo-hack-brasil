import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  AccessibilityInfo, Animated, Easing, Image, Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop, SvgXml } from 'react-native-svg';
import {
  LIMITES_COMUNIDADE, MOTIVOS_DENUNCIA, TEMAS, ehCapaFoto, enderecoCapa, svgCapa,
  type CartaoTrilha, type EstadoSeguir, type MotivoDenuncia, type Novidade, type PaginaExplorar, type PerfilPublico, type PessoaNovidade, type Tema,
  type TrilhaCompartilhada,
} from '@studoo/contratos';
import { origemConfigurada, type ClienteNativo } from './api-nativa';
import { Icone } from './icone';
import { AvisoDoApp, Botao, Campo, CartaoConfirmacao, MenuDeAcoes, Tela, Titulo, degrauFora, degrade, estilos, useMovimentoReduzido } from './interface';
import { gestoJaExplicado, marcarGestoExplicado } from './preferencias';
import { mensagens } from './mensagens';
import {
  AcoesDeQuemRecebe, Avatar, BotaoParar, CabecalhoPerfil, Esqueleto, PreviaTrilha, Status, codigoDoErro, compartilharNoSistema, copiar,
  socialEstilos, temFolhaDoSistema, textoDoErro, urlDoLink, urlDoPerfil, focarSemRolar,
} from './social';
import { cores, fontes } from './tema';
import { Stu } from './mascote';
import { Marcado, Sobe, estilosContas, giroDaPilha } from './fita-contas';
import { FaixaDeCaminho } from './fita-pedido';
import { tocaSons } from './sons';

/*
 * Comunidade no app (spec 10, etapas B, C1 e C2), espelhando src/app/comunidade.tsx, src/app/seguir.tsx e a página /p da web
 * em b320548: a capa gerada, o cartão de trilha (o mesmo no Explorar, no perfil e na prévia), o Explorar com as abas "Todos"
 * e "Seguindo", o Em alta, o Valeu, Denunciar, Seguir, as Novidades e o perfil de outra pessoa. Textos do contrato.
 */

const c = mensagens.comunidade;
const s = mensagens.seguranca;
const temas = mensagens.temas;

function anunciar(texto: string) {
  setTimeout(() => AccessibilityInfo.announceForAccessibility(texto), 0);
}

/** A foto pública vem sem sessão. Se não abrir, vale a mesma capa desenhada que o contrato fornece. */
export function CapaTrilha({ codigo, tema, capa }: { codigo: string; tema: Tema | null; capa?: string | null }) {
  const [falhou, setFalhou] = useState<string | null>(null);
  let foto: string | null = null;
  try {
    if (ehCapaFoto(capa)) foto = `${origemConfigurada().origin}${enderecoCapa(capa)}`;
  } catch {
    // Sem origem configurada, continua com a capa desenhada.
  }
  return (
    <View style={StyleSheet.absoluteFill} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {foto && foto !== falhou ? <>
        <Image source={{ uri: foto }} accessible={false} resizeMode="cover" style={StyleSheet.absoluteFill} onError={() => setFalhou(foto)} />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, degrade('linear-gradient(to bottom, rgba(15, 23, 42, 0.38) 0%, transparent 38%, transparent 52%, rgba(15, 23, 42, 0.42) 100%)')]} />
      </> : <SvgXml xml={svgCapa({ codigo, tema, capa })} width="100%" height="100%" />}
    </View>
  );
}

/**
 * O lugar no Em alta (spec 16, item 16): a pílula "1º" no canto superior direito da capa, 13 px 800 #0B1B5C sobre branco,
 * 24 de altura e raio 12. Escondida do leitor de tela: o corpo do cartão diz "1º em alta".
 */
function Posicao({ numero }: { numero: number }) {
  return (
    <View testID={`posicao-${numero}`} pointerEvents="none" style={comunidadeEstilos.posicao} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Text style={comunidadeEstilos.posicaoTexto}>{c.posicaoSelo(numero)}</Text>
    </View>
  );
}

export type AcoesCartao = {
  queroEstudar: (cartao: CartaoTrilha) => void;
  abrir: (planoId: string) => void;
  valeu: (cartao: CartaoTrilha) => void;
  denunciar: (cartao: CartaoTrilha) => void;
  /** Bloquear quem fez a trilha (spec 14), logo abaixo de "Denunciar". */
  bloquear: (cartao: CartaoTrilha) => void;
  compartilhar: (cartao: CartaoTrilha) => void;
  /** Título: a prévia da trilha (a página /t da web) dentro do app. */
  abrirPrevia: (codigo: string, origem?: string) => void;
  /** Foto e nome de quem fez: o perfil dela dentro do app. */
  abrirPerfil: (perfilId: string, origem?: string) => void;
  guardarAlvo?: (origem: string, no: ComponentRef<typeof Pressable> | null) => void;
  /** O código do cartão em andamento ("Adicionando…", valeu indo). */
  ocupado: string | null;
};

/** Botão quadrado de ícone do cartão (compartilhar, "•••"), como `.cartao-trilha__icone`: 44 × 44 com borda de 2. */
function BotaoDoCartao({ rotulo, icone, acao, testID, desativado = false }: { rotulo: string; icone: 'compartilhar' | 'mais'; acao: () => void; testID?: string; desativado?: boolean }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={rotulo} accessibilityState={{ disabled: desativado }} disabled={desativado}
      onPress={acao} style={({ pressed }) => [comunidadeEstilos.icone, pressed && { backgroundColor: cores.nevoa }, desativado && { opacity: 0.6 }]}>
      <Icone nome={icone} tamanho={20} cor={cores.texto} />
    </Pressable>
  );
}

/**
 * O "•••" do cartão do Explorar e do perfil de outra pessoa: o menu de ações do Studoo (spec 11), igual no iPhone, no Android
 * e na web, com "Denunciar" em vermelho. Na fileira do cartão, o botão tem o contorno dos vizinhos (Curtir e Compartilhar).
 * "Denunciar" abre o diálogo da denúncia, outra janela: ela espera o balão sair (janelas.ts, dentro do menu).
 */
export function MenuCartao({ titulo, aoDenunciar, aoBloquear, nomeDono, testID, estilo }: {
  titulo: string; aoDenunciar: () => void; testID: string;
  /** "Bloquear <nome>" (spec 14), logo abaixo de "Denunciar"; nunca no próprio conteúdo. */
  aoBloquear?: () => void; nomeDono?: string; estilo?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={estilo ?? comunidadeEstilos.menu}>
      <MenuDeAcoes rotulo={mensagens.planos.maisOpcoesRotulo(titulo)} testID={testID} estiloBotao={comunidadeEstilos.icone} corDosPontos={cores.texto}
        acoes={[
          { rotulo: c.denunciar, icone: 'bandeirinha', aoEscolher: aoDenunciar, perigo: true, testID: `${testID}-denunciar` },
          ...(aoBloquear && nomeDono ? [{ rotulo: s.bloquear(nomeDono), icone: 'bloquear' as const, aoEscolher: aoBloquear, perigo: true, testID: `${testID}-bloquear` }] : []),
        ]} />
    </View>
  );
}

type PedidoBloqueio = { alvoTipo: 'perfil' | 'trilha'; alvo: string; nome: string; perfilId?: string | null };
type DepoisDoBloqueio = { aoBloquear?: () => void; aoDesbloquear?: () => void };

/**
 * Bloquear (spec 14, seção 1): a confirmação do Studoo ("Bloquear <nome>?", "Bloquear" vermelho e "Cancelar"), o
 * POST /api/bloqueios e o aviso "Pessoa bloqueada." com "Desfazer", que chama o desbloqueio. O id do bloqueio vem na resposta;
 * sem ele, o app procura na lista (GET /api/bloqueios) pelo perfil ou pelo nome. Depois de bloquear, quem chamou volta ao
 * Explorar recarregado (`aoBloquear`). Vale para conta e visitante com sessão.
 */
function useConfirmacaoDeBloqueio(cliente: ClienteNativo) {
  const [pedido, setPedido] = useState<(PedidoBloqueio & DepoisDoBloqueio) | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const { avisar } = useContext(AvisoDoApp);
  async function desfazer(id: string | undefined, alvo: PedidoBloqueio & DepoisDoBloqueio) {
    try {
      let chave = id;
      if (!chave) {
        const { itens } = await cliente.bloqueados();
        chave = (itens as { id: string; nome: string; perfilId?: string | null }[])
          .find((item) => (alvo.perfilId && item.perfilId === alvo.perfilId) || item.nome === alvo.nome)?.id;
      }
      if (!chave) { avisar(textoDoErro('nao_encontrado'), { icone: 'alerta' }); return; }
      await cliente.desbloquear(chave);
      avisar(s.desbloqueada);
      alvo.aoDesbloquear?.();
    } catch (falha) {
      avisar(textoDoErro(codigoDoErro(falha)), { icone: 'alerta' });
    }
  }
  async function confirmar() {
    if (!pedido) return;
    const alvo = pedido;
    setOcupado(true);
    setErro(null);
    try {
      const r = await cliente.bloquear(alvo.alvoTipo, alvo.alvo) as { bloqueado: true; id?: string };
      setPedido(null);
      avisar(s.bloqueada, { acao: { rotulo: s.desfazer, aoTocar: () => void desfazer(r.id, alvo) } });
      alvo.aoBloquear?.();
    } catch (falha) {
      setErro(textoDoErro(codigoDoErro(falha)));
    } finally {
      setOcupado(false);
    }
  }
  const dialogo = pedido ? (
    <CartaoConfirmacao testID="bloquear" mensagem={s.bloquearTitulo(pedido.nome)} texto={s.bloquearTexto} confirmarRotulo={s.bloquearAcao}
      cancelarRotulo={s.cancelar} destrutivo ocupado={ocupado} erro={erro}
      aoCancelar={() => { setPedido(null); setErro(null); }} aoConfirmar={() => void confirmar()} />
  ) : null;
  return { pedir: (alvo: PedidoBloqueio, depois: DepoisDoBloqueio) => { setErro(null); setPedido({ ...alvo, ...depois }); }, dialogo };
}

/**
 * A confirmação do bloqueio mora na raiz do Estudo: o "Bloquear" do aviso da denúncia e o "Desfazer" seguem funcionando
 * depois que a tela que pediu saiu (o perfil denunciado volta ao Explorar).
 */
const BloqueioDoApp = createContext<((alvo: PedidoBloqueio, depois: DepoisDoBloqueio) => void) | null>(null);

export function ProvedorBloqueio({ cliente, children }: { cliente: ClienteNativo; children: ReactNode }) {
  const { pedir, dialogo } = useConfirmacaoDeBloqueio(cliente);
  return <BloqueioDoApp.Provider value={pedir}>{children}{dialogo}</BloqueioDoApp.Provider>;
}

export function useBloqueio({ cliente, aoBloquear, aoDesbloquear }: { cliente: ClienteNativo } & DepoisDoBloqueio) {
  const raiz = useContext(BloqueioDoApp);
  const local = useConfirmacaoDeBloqueio(cliente);
  const pedir = raiz ?? local.pedir;
  return { pedirBloqueio: (alvo: PedidoBloqueio) => pedir(alvo, { aoBloquear, aoDesbloquear }), dialogo: raiz ? null : local.dialogo };
}

/**
 * Cartão de trilha, como `CartaoDeTrilha` da web em 6122cc2 (rodada de banca e lote 4): capa com o tema inteiro no alto,
 * "Demonstração" embaixo à esquerda e o numeral do Em alta embaixo à direita; título (abre a prévia); quem fez (foto e
 * nome num link só, "por" em cinza e só o nome sublinhado); legenda; contagem e números logo acima dos botões; e as ações:
 * Quero estudar / Continuar (azul claro) / Abrir minha trilha, o Valeu (coração, palavra e contagem), Compartilhar e "•••"
 * com Denunciar. Na própria trilha, sem Valeu: "Compartilhar" com ícone e palavra, e a contagem de valeus fica nos números.
 */
export function CartaoDeTrilha({ cartao, acoes, posicao, testID, alturaCapa, duasLinhas = false }: {
  cartao: CartaoTrilha; acoes: AcoesCartao; posicao?: number; testID?: string;
  /** Capa mais baixa no celular (112 na grade, 104 no Em alta); sem ela, a capa tem a proporção 2:1. */
  alturaCapa?: number;
  /** Em fileira ou grade de várias colunas, o título reserva exatamente duas linhas (o resto bate com o vizinho). */
  duasLinhas?: boolean;
}) {
  const sua = cartao.situacao === 'sua';
  const ocupado = acoes.ocupado === cartao.codigo;
  const id = testID ?? `cartao-${cartao.codigo}`;
  const principal = sua
    ? <Botao rotulo={c.sua} variante="secundario" testID={`${id}-sua`} acao={() => cartao.planoId && acoes.abrir(cartao.planoId)} estilo={[comunidadeEstilos.principal, comunidadeEstilos.contorno]} />
    : cartao.situacao === 'adicionada'
      ? <Botao rotulo={c.continuar} variante="secundario" testID={`${id}-continuar`} acao={() => cartao.planoId && acoes.abrir(cartao.planoId)}
          estilo={[comunidadeEstilos.principal, comunidadeEstilos.contorno, comunidadeEstilos.continuar]} />
      : <Botao rotulo={ocupado ? c.adicionando : c.queroEstudar} testID={`${id}-quero`} ocupado={ocupado} acao={() => acoes.queroEstudar(cartao)} estilo={comunidadeEstilos.principal} />;
  // A curtida mora no botão e não mexe nesta linha; na trilha própria, que não tem o botão, a contagem vem aqui.
  const curtidasDaDona = sua && cartao.valeus > 0 ? c.valeus(cartao.valeus) : null;
  const por = c.por('');
  return (
    <View testID={id} style={[degrauFora(5, 22, cores.tinta), comunidadeEstilos.cartaoFora]}>
      <View style={comunidadeEstilos.cartao}>
        <View style={[comunidadeEstilos.capa, alturaCapa !== undefined && { aspectRatio: undefined, height: alturaCapa }]}>
          <CapaTrilha codigo={cartao.codigo} tema={cartao.tema} capa={cartao.capa} />
          {posicao !== undefined && <Posicao numero={posicao} />}
          {/* Spec 16, item 17: a capa leva só o selo do tema ("Exemplo" vai para a linha de informações). */}
          {cartao.tema && (
            <View style={[comunidadeEstilos.selo, comunidadeEstilos.seloTema, posicao !== undefined && comunidadeEstilos.seloTemaComPosicao]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <Text numberOfLines={1} style={comunidadeEstilos.seloTexto}>{temas[cartao.tema]}</Text>
            </View>
          )}
        </View>
        <View style={comunidadeEstilos.corpo}>
          {posicao !== undefined && <Text style={comunidadeEstilos.somenteLeitor}>{c.posicao(posicao)}</Text>}
          <Pressable accessibilityRole="link" testID={`${id}-titulo`} ref={(no) => acoes.guardarAlvo?.(`${id}-titulo`, no)}
            onPress={() => acoes.abrirPrevia(cartao.codigo, `${id}-titulo`)}
            style={[comunidadeEstilos.tituloToque, duasLinhas && comunidadeEstilos.tituloDuasLinhas]}>
            <Text accessibilityRole="header" style={comunidadeEstilos.titulo}>{cartao.titulo}</Text>
          </Pressable>
          {/* Quem fez: a foto e o nome num link só, que leva ao perfil dela; "por" em cinza, só o nome sublinhado. */}
          {cartao.dono.perfilId ? (
            <Pressable accessibilityRole="link" accessibilityLabel={c.perfilDe(cartao.dono.nome)} testID={`${id}-dono`}
              ref={(no) => acoes.guardarAlvo?.(`${id}-dono`, no)}
              onPress={() => acoes.abrirPerfil(cartao.dono.perfilId!, `${id}-dono`)} style={[comunidadeEstilos.dono, comunidadeEstilos.donoLink]}>
              <Avatar nome={cartao.dono.nome} cor={cartao.dono.cor} foto={cartao.dono.foto} />
              <Text style={comunidadeEstilos.donoLinha}>
                <Text style={comunidadeEstilos.donoPor}>{por}</Text>
                <Text style={comunidadeEstilos.donoNome}>{cartao.dono.nome}</Text>
              </Text>
            </Pressable>
          ) : (
            <View style={comunidadeEstilos.dono}>
              <Avatar nome={cartao.dono.nome} cor={cartao.dono.cor} foto={cartao.dono.foto} />
              <Text style={comunidadeEstilos.donoTexto}>{c.por(cartao.dono.nome)}</Text>
            </View>
          )}
          {cartao.legenda && <Text style={comunidadeEstilos.legenda}>{cartao.legenda}</Text>}
          {/* Contagem e números ancorados logo acima dos botões: as últimas linhas batem na fileira. */}
          <View style={comunidadeEstilos.rodape}>
            {/* "6 lições · 3 partes · Exemplo": o selo neutro (spec 10) na linha; o leitor de tela ouve o nome inteiro (item 9). */}
            <View style={comunidadeEstilos.metaLinha}>
              <Text style={comunidadeEstilos.meta}>{c.contagem(cartao.totalLicoes, cartao.totalPartes)}{cartao.demonstracao ? ' · ' : ''}</Text>
              {cartao.demonstracao && (
                <View testID={`${id}-exemplo`} accessible accessibilityLabel={c.demonstracaoRotulo} style={comunidadeEstilos.seloNeutro}>
                  <Text style={comunidadeEstilos.seloNeutroTexto}>{c.demonstracao}</Text>
                </View>
              )}
            </View>
            {/* Altura fixa: "N estudando" ou "Nova" (ninguém estudando); curtir não muda a altura do cartão. */}
            <View testID={`${id}-numeros`} style={comunidadeEstilos.numerosLinha}>
              {cartao.estudando === 0
                ? <View accessible accessibilityLabel={c.novaRotulo} style={comunidadeEstilos.nova}><Text style={comunidadeEstilos.novaTexto}>{c.nova}</Text></View>
                : <Text style={comunidadeEstilos.meta}>{[c.estudando(cartao.estudando), curtidasDaDona].filter(Boolean).join(' · ')}</Text>}
              {cartao.estudando === 0 && curtidasDaDona && <Text style={comunidadeEstilos.meta}>{` · ${curtidasDaDona}`}</Text>}
            </View>
          </View>
          <View style={comunidadeEstilos.acoes}>
            {principal}
            {!sua && <BotaoValeu cartao={cartao} testID={`${id}-valeu`} aoTocar={() => acoes.valeu(cartao)} />}
            {sua ? (
              // Na própria trilha, o compartilhar ocupa a linha, com o ícone e a palavra.
              <Botao rotulo={c.compartilhar} iconeAntes="compartilhar" variante="secundario" nomeAcessivel={c.compartilharRotulo(cartao.titulo)}
                testID={`${id}-compartilhar`} acao={() => acoes.compartilhar(cartao)} estilo={[comunidadeEstilos.principal, comunidadeEstilos.contorno]} />
            ) : (
              <BotaoDoCartao rotulo={c.compartilharRotulo(cartao.titulo)} icone="compartilhar" testID={`${id}-compartilhar`} acao={() => acoes.compartilhar(cartao)} />
            )}
            {!sua && <MenuCartao titulo={cartao.titulo} testID={`${id}-mais`} aoDenunciar={() => acoes.denunciar(cartao)}
              aoBloquear={() => acoes.bloquear(cartao)} nomeDono={cartao.dono.nome} />}
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * Curtir (spec 10, "Revisão do dono (19/11)"; esboço `curtir-390.png`): coração de 20, "Curtir" e a contagem (some no zero),
 * num botão de contorno #8792BD que fica branco também curtido: só o coração enche (#D6336C) e a palavra e o número ficam
 * #A3204A. Ao curtir, o coração cresce para 1,3× e volta em 280 ms e o número rola em 180 ms: o antigo sai para cima e o novo
 * entra por baixo; ao descurtir, o coração esvazia em 120 ms, sem pulo, e o número rola para baixo. Com movimento reduzido, a
 * troca é na hora. O nome acessível é fixo ("Curtir “X”"); o estado vai no `selected` e a contagem no valor. O botão não
 * desliga enquanto envia.
 */
function BotaoValeu({ cartao, testID, aoTocar }: { cartao: CartaoTrilha; testID: string; aoTocar: () => void }) {
  const marcado = Boolean(cartao.valeuMeu);
  const reduzir = useMovimentoReduzido();
  const animar = reduzir === false;
  const [pulo] = useState(() => new Animated.Value(1));
  const [cheio] = useState(() => new Animated.Value(marcado ? 1 : 0));
  const antes = useRef(marcado);
  useEffect(() => {
    const anterior = antes.current;
    antes.current = marcado;
    if (!animar) { cheio.setValue(marcado ? 1 : 0); pulo.setValue(1); return; }
    if (marcado && !anterior) {
      // curva 0.2, 0.9, 0.3, 1.4 da revisão, nas duas metades do pulo (280 ms ao todo).
      const curva = Easing.bezier(0.2, 0.9, 0.3, 1.4);
      cheio.setValue(1);
      const pular = Animated.sequence([
        Animated.timing(pulo, { toValue: 1.3, duration: 120, easing: curva, useNativeDriver: true }),
        Animated.timing(pulo, { toValue: 1, duration: 160, easing: curva, useNativeDriver: true }),
      ]);
      pular.start();
      return () => pular.stop();
    }
    if (!marcado && anterior) {
      const esvaziar = Animated.timing(cheio, { toValue: 0, duration: 120, easing: Easing.out(Easing.ease), useNativeDriver: true });
      esvaziar.start();
      return () => esvaziar.stop();
    }
  }, [marcado, animar, cheio, pulo]);

  // A rolagem do número (0 → 1 em 180 ms): o novo entra a 10 px de distância e aparece; o antigo, por cima dele, sai pelo lado
  // oposto e some. Antes da pintura (layout effect), para o número novo não piscar parado no primeiro quadro.
  const [rolagem] = useState(() => new Animated.Value(1));
  const [saindo, setSaindo] = useState<{ valor: number; sobe: boolean } | null>(null);
  const valeusAntes = useRef(cartao.valeus);
  useLayoutEffect(() => {
    const anterior = valeusAntes.current;
    valeusAntes.current = cartao.valeus;
    if (cartao.valeus === anterior) return;
    if (!animar) { rolagem.setValue(1); setSaindo(null); return; }
    const sobe = cartao.valeus > anterior;
    rolagem.setValue(0);
    setSaindo({ valor: anterior, sobe });
    const rolar = Animated.timing(rolagem, { toValue: 1, duration: 180, easing: Easing.out(Easing.ease), useNativeDriver: true });
    rolar.start(({ finished }) => { if (finished) setSaindo(null); });
    return () => rolar.stop();
  }, [cartao.valeus, animar, rolagem]);
  const distancia = saindo?.sobe === false ? -10 : 10;
  const cor = marcado ? '#A3204A' : cores.texto;
  const corDoNumero = marcado ? '#A3204A' : cores.textoSecundario;
  // O antigo sai sobre o novo; sem número novo (a contagem chegou a zero), ele mesmo ocupa o lugar até sair.
  const antigoVisivel = saindo !== null && saindo.valor > 0;
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={c.valeuRotulo(cartao.titulo)}
      accessibilityState={{ selected: marcado }} accessibilityValue={cartao.valeus > 0 ? { text: c.valeus(cartao.valeus) } : undefined}
      aria-pressed={marcado} onPress={aoTocar}
      style={({ pressed }) => [comunidadeEstilos.valeu, pressed && { backgroundColor: cores.nevoa }]}>
      <Animated.View style={[comunidadeEstilos.valeuCoracao, { transform: [{ scale: pulo }] }]}>
        <Icone nome="valeu" tamanho={20} cor={cores.texto} />
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: cheio }]}>
          <Icone nome="valeu" tamanho={20} cor="#D6336C" cheio />
        </Animated.View>
      </Animated.View>
      <Text importantForAccessibility="no" style={[comunidadeEstilos.valeuTexto, { color: cor }]}>{c.valeu}</Text>
      {(cartao.valeus > 0 || antigoVisivel) && (
        <View style={comunidadeEstilos.valeuRolo} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {cartao.valeus > 0 && (
            <Animated.Text testID={`${testID}-n`}
              style={[comunidadeEstilos.valeuTexto, comunidadeEstilos.valeuNumero, { color: corDoNumero, opacity: rolagem,
                transform: [{ translateY: rolagem.interpolate({ inputRange: [0, 1], outputRange: [distancia, 0] }) }] }]}>
              {cartao.valeus}
            </Animated.Text>
          )}
          {antigoVisivel && (
            <Animated.Text testID={`${testID}-n-antigo`}
              style={[comunidadeEstilos.valeuTexto, comunidadeEstilos.valeuNumero, cartao.valeus > 0 && comunidadeEstilos.valeuNumeroAntigo,
                { color: corDoNumero, opacity: rolagem.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                  transform: [{ translateY: rolagem.interpolate({ inputRange: [0, 1], outputRange: [0, -distancia] }) }] }]}>
              {saindo.valor}
            </Animated.Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

/** Rádio de 20 com o miolo na cor de ação, como o `accent-color` da web. */
function Radio({ marcado }: { marcado: boolean }) {
  return (
    <View style={[comunidadeEstilos.radio, marcado && { borderColor: cores.acao }]}>
      {marcado && <View style={comunidadeEstilos.radioMiolo} />}
    </View>
  );
}

/**
 * Denunciar trilha ou perfil, como `DialogoDenuncia` da web em 6122cc2: o alvo nomeado («"Título", de Nome» ou o nome da
 * pessoa), os quatro motivos em rádio, nenhum marcado, e "Enviar denúncia" desligado até a pessoa escolher; e "Cancelar".
 */
export function DialogoDenuncia({ cliente, alvoTipo, alvo, alvoNome, aoFechar, aoEnviar }: {
  cliente: ClienteNativo; alvoTipo: 'trilha' | 'perfil'; alvo: string;
  /** O que está sendo denunciado, por extenso. */
  alvoNome: string;
  /** Enviada: o protocolo do servidor, para o aviso "Denúncia enviada (protocolo …)" (spec 14). */
  aoFechar: () => void; aoEnviar: (protocolo: string | undefined) => void;
}) {
  const [motivo, setMotivo] = useState<MotivoDenuncia | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  // Como a web: ao abrir, o foco vai para o primeiro motivo; sem motivo escolhido, "Enviar" mostra o erro e volta para ele.
  const primeiro = useRef<ComponentRef<typeof Pressable>>(null);
  const { width } = useWindowDimensions();
  useEffect(() => {
    const espera = setTimeout(() => focarSemRolar(primeiro.current), 250);
    return () => clearTimeout(espera);
  }, []);

  async function enviar() {
    if (!motivo) { setErro(c.denuncia.escolha); anunciar(c.denuncia.escolha); focarSemRolar(primeiro.current); return; }
    setEnviando(true);
    setErro(null);
    try {
      const r = await cliente.denunciar(alvoTipo, alvo, motivo) as { registrada: true; protocolo?: string };
      aoEnviar(r.protocolo);
    } catch (falha) {
      setErro(textoDoErro(codigoDoErro(falha)));
      setEnviando(false);
    }
  }

  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={() => { if (!enviando) aoFechar(); }}>
      <Pressable accessible={false} style={estilos.modalFundo} onPress={() => { if (!enviando) aoFechar(); }}>
        <Pressable testID="denuncia" accessible={false} accessibilityViewIsModal role="dialog" aria-modal onPress={() => {}} style={[estilos.dialogoCartao, { maxWidth: 416 }]}>
          <Text accessibilityRole="header" style={estilos.dialogoTitulo}>{alvoTipo === 'trilha' ? c.denuncia.tituloTrilha : c.denuncia.tituloPerfil}</Text>
          <Text testID="denuncia-alvo" style={comunidadeEstilos.denunciaAlvo}>{alvoNome}</Text>
          <Text style={estilos.dialogoTexto}>{alvoTipo === 'trilha' ? c.denuncia.texto : c.denuncia.textoPerfil}</Text>
          <View accessibilityRole="radiogroup" accessibilityLabel={c.denuncia.escolha} style={comunidadeEstilos.motivos}>
            {MOTIVOS_DENUNCIA.map((opcao, indice) => (
              <Pressable key={opcao} ref={indice === 0 ? primeiro : undefined} testID={`denuncia-${opcao}`} accessibilityRole="radio"
                accessibilityState={{ checked: motivo === opcao }} aria-checked={motivo === opcao}
                onPress={() => { setMotivo(opcao); setErro(null); }} style={[comunidadeEstilos.motivo, motivo === opcao && comunidadeEstilos.motivoMarcado]}>
                <Radio marcado={motivo === opcao} />
                <Text style={comunidadeEstilos.motivoTexto}>{c.denuncia.motivos[opcao]}</Text>
              </Pressable>
            ))}
          </View>
          {erro && <Text accessibilityRole="alert" style={socialEstilos.erro}>{erro}</Text>}
          {/* .recorte__acoes: até 600 de largura, uma embaixo da outra; a ação vem primeiro. */}
          <View style={[comunidadeEstilos.dialogoAcoes, width > 600 && comunidadeEstilos.dialogoAcoesLado]}>
            {/* Nenhum motivo vem marcado: "Enviar" só liga depois que a pessoa escolhe. */}
            <Botao rotulo={enviando ? c.denuncia.enviando : c.denuncia.enviar} variante="destrutivo" testID="denuncia-enviar" ocupado={enviando}
              desativado={!motivo} acao={() => void enviar()} />
            <Botao rotulo={c.denuncia.cancelar} variante="secundario" testID="denuncia-cancelar" desativado={enviando} acao={aoFechar} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/**
 * As ações dos cartões (Quero estudar, Valeu, Compartilhar, Denunciar) com o estado da lista, como `useAcoesDeCartao` da
 * web: um só lugar para o Explorar, o perfil da dona e o perfil de outra pessoa. O app sempre tem sessão.
 */
export function useAcoesDeCartao({ cliente, setCartoes, removerCartao, aoBloquear, aoAdicionado, aoAbrir, abrirPrevia, abrirPerfil, aoAnunciar }: {
  cliente: ClienteNativo;
  setCartoes: (mudar: (cartao: CartaoTrilha) => CartaoTrilha) => void;
  /** Depois da denúncia, o cartão some para quem denunciou (spec 14; o servidor filtra nas leituras seguintes). */
  removerCartao?: (codigo: string) => void;
  /** Depois de bloquear ou desbloquear: voltar ao Explorar recarregado (spec 14). */
  aoBloquear?: () => void;
  aoAdicionado: (planoId: string, nomeDono: string, jaTinha: boolean) => void;
  aoAbrir: (planoId: string) => void;
  abrirPrevia: AcoesCartao['abrirPrevia'];
  abrirPerfil: AcoesCartao['abrirPerfil'];
  aoAnunciar?: (texto: string) => void;
}) {
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [denuncia, setDenuncia] = useState<CartaoTrilha | null>(null);
  // O aviso do próprio app (lote 4): o Valeu e a denúncia enviada avisam numa faixa no pé da tela, nunca no sistema.
  const { avisar } = useContext(AvisoDoApp);
  const { pedirBloqueio, dialogo: dialogoBloqueio } = useBloqueio({ cliente, aoBloquear, aoDesbloquear: aoBloquear });
  const bloquearDono = (cartao: CartaoTrilha) =>
    pedirBloqueio({ alvoTipo: 'trilha', alvo: cartao.codigo, nome: cartao.dono.nome, perfilId: cartao.dono.perfilId ?? null });
  const falar = (texto: string) => { anunciar(texto); aoAnunciar?.(texto); };
  // Um envio de curtida por cartão: o estado que a pessoa quer agora e o de antes do primeiro toque (para voltar no erro).
  const envios = useRef(new Map<string, { desejado: boolean; antes: { valeuMeu: boolean; valeus: number } }>());
  async function enviarCurtida(codigo: string) {
    const envio = envios.current.get(codigo);
    if (!envio) return;
    const pedido = envio.desejado;
    try {
      const r = await cliente.valeu(codigo, pedido);
      if (envio.desejado !== r.valeuMeu) {
        // O servidor confirmou este estado: se o reenvio falhar, é a ele que a tela volta (não ao de antes do primeiro toque).
        envio.antes = { valeuMeu: r.valeuMeu, valeus: r.valeus };
        await enviarCurtida(codigo);
        return;
      }
      envios.current.delete(codigo);
      setCartoes((atual) => (atual.codigo === codigo ? { ...atual, valeuMeu: r.valeuMeu, valeus: r.valeus } : atual));
    } catch (falha) {
      envios.current.delete(codigo);
      setCartoes((atual) => (atual.codigo === codigo ? { ...atual, valeuMeu: envio.antes.valeuMeu, valeus: envio.antes.valeus } : atual));
      const erro = codigoDoErro(falha);
      avisar(erro === 'limite_comunidade' ? c.valeuLimite : erro === 'compartilhar_visitante' ? c.valeuContaTemporaria : c.valeuErroRede, { icone: 'alerta' });
    }
  }
  /** O aviso que explica o gesto, só na primeira curtida neste aparelho: "Caio vai ver sua curtida…" (5 s, com o coração). */
  async function explicarNaPrimeiraVez(cartao: CartaoTrilha) {
    if (await gestoJaExplicado()) return;
    await marcarGestoExplicado();
    const primeiroNome = cartao.dono.nome.trim().split(/\s+/)[0] || cartao.dono.nome;
    // O gesto já tocou o seu som: o aviso entra calado.
    avisar(c.valeuAviso(primeiroNome), { icone: 'valeu', duracaoMs: 5000, som: null });
  }
  const acoes: AcoesCartao = {
    ocupado,
    abrir: aoAbrir,
    abrirPrevia,
    abrirPerfil,
    async queroEstudar(cartao) {
      setOcupado(cartao.codigo);
      try {
        const feito = await cliente.adicionarTrilha(cartao.codigo);
        setCartoes((atual) => (atual.codigo === cartao.codigo ? { ...atual, situacao: 'adicionada', planoId: feito.planoId, estudando: atual.estudando + (feito.jaTinha ? 0 : 1) } : atual));
        aoAdicionado(feito.planoId, feito.dono.nome, feito.jaTinha);
      } catch (falha) {
        falar(textoDoErro(codigoDoErro(falha)));
      } finally {
        setOcupado(null);
      }
    },
    /**
     * Curtir (spec 10, revisão de 19/11): muda na hora; o leitor de tela ouve "Você curtiu “X”." ou "Curtida retirada de
     * “X”."; o aviso que explica o gesto só aparece na primeira curtida da pessoa neste aparelho. Toques rápidos: vale o último
     * estado (com um envio em andamento, o app guarda o desejado e manda de novo só se ainda for diferente). Erro: volta ao
     * estado anterior e o aviso diz o que houve.
     */
    async valeu(cartao) {
      const ativo = !cartao.valeuMeu;
      // O som do valeu só ao marcar (spec 12, como na web).
      if (ativo) void tocaSons.tocarEfeito('valeu');
      setCartoes((atual) => (atual.codigo === cartao.codigo ? { ...atual, valeuMeu: ativo, valeus: Math.max(0, atual.valeus + (ativo ? 1 : -1)) } : atual));
      anunciar(ativo ? c.valeuEnviado(cartao.titulo) : c.valeuRetirado(cartao.titulo));
      if (ativo) void explicarNaPrimeiraVez(cartao);
      const envio = envios.current.get(cartao.codigo);
      if (envio) { envio.desejado = ativo; return; }
      envios.current.set(cartao.codigo, { desejado: ativo, antes: { valeuMeu: Boolean(cartao.valeuMeu), valeus: cartao.valeus } });
      await enviarCurtida(cartao.codigo);
    },
    denunciar(cartao) {
      setDenuncia(cartao);
    },
    bloquear: bloquearDono,
    async compartilhar(cartao) {
      const url = urlDoLink(cartao.codigo);
      if (temFolhaDoSistema()) {
        await compartilharNoSistema(cartao.titulo, mensagens.compartilhar.textoCompartilhar(cartao.titulo), url);
        return;
      }
      falar((await copiar(url)) ? c.linkCopiado : mensagens.compartilhar.copiarFalhou);
    },
  };
  const dialogo = (
    <>
      {denuncia && (
        <DialogoDenuncia cliente={cliente} alvoTipo="trilha" alvo={denuncia.codigo} alvoNome={c.denuncia.alvoTrilha(denuncia.titulo, denuncia.dono.nome)}
          aoFechar={() => setDenuncia(null)} aoEnviar={(protocolo) => {
            const cartao = denuncia;
            setDenuncia(null);
            removerCartao?.(cartao.codigo);
            avisarDenuncia(avisar, protocolo, () => bloquearDono(cartao));
          }} />
      )}
      {dialogoBloqueio}
    </>
  );
  return { acoes, dialogo };
}

/**
 * O aviso depois da denúncia (spec 14): "Denúncia enviada (protocolo …). Obrigado por avisar." com a ação "Bloquear" (quem
 * ainda vê o conteúdo ainda não bloqueou a pessoa). Sem protocolo na resposta, o texto de antes.
 */
export function avisarDenuncia(avisar: (texto: string, opcoes?: { acao?: { rotulo: string; aoTocar: () => void } }) => void, protocolo: string | undefined, bloquear?: () => void) {
  avisar(protocolo ? s.denunciaEnviada(protocolo) : c.denuncia.enviada, bloquear ? { acao: { rotulo: s.bloquearAcao, aoTocar: bloquear } } : undefined);
}

/** Esmaecimento de 24 na borda da fileira que ainda tem conteúdo (a máscara `linear-gradient` da web): o fundo da página por cima. */
function Esmaecer({ lado }: { lado: 'esquerda' | 'direita' }) {
  const id = `esmaecer-${lado}`;
  return (
    <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
      style={[comunidadeEstilos.esmaecer, lado === 'esquerda' ? { left: 0 } : { right: 0 }]}>
      <Svg width={24} height="100%">
        <Defs>
          <LinearGradient id={id} x1={lado === 'esquerda' ? '0' : '1'} y1="0" x2={lado === 'esquerda' ? '1' : '0'} y2="0">
            <Stop offset="0" stopColor={cores.fundo} stopOpacity={1} />
            <Stop offset="1" stopColor={cores.fundo} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="24" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/**
 * Fileira rolável que vai até as bordas da tela no celular (as fichas de tema e o Em alta, como a web na rodada de banca):
 * o conteúdo começa no respiro da página e some sob a borda, com o esmaecimento de 24 na borda que ainda tem o que rolar.
 */
function Fileira({ children, estiloConteudo, testID, papel, rotulo, encaixe, xInicial = 0, aoRolar }: {
  children: ReactNode; estiloConteudo?: StyleProp<ViewStyle>; testID?: string; papel?: 'list' | 'radiogroup'; rotulo?: string;
  xInicial?: number; aoRolar?: (x: number) => void;
  /** Passo do encaixe ao rolar (o Em alta encaixa um cartão por vez). */
  encaixe?: number;
}) {
  const [medidas, setMedidas] = useState({ largura: 0, conteudo: 0, x: xInicial });
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const xParaRestaurar = useRef(xInicial);
  const rola = medidas.conteudo > medidas.largura + 2;
  return (
    <View style={comunidadeEstilos.fileira}>
      <ScrollView ref={rolagem} horizontal showsHorizontalScrollIndicator={false} testID={testID} accessibilityRole={papel} accessibilityLabel={rotulo}
        snapToInterval={encaixe} snapToAlignment={encaixe ? 'start' : undefined} decelerationRate={encaixe ? 'fast' : undefined} disableIntervalMomentum={Boolean(encaixe)}
        scrollEventThrottle={32}
        onLayout={(evento) => { const largura = evento.nativeEvent.layout.width; setMedidas((atual) => (atual.largura === largura ? atual : { ...atual, largura })); }}
        onContentSizeChange={(conteudo) => {
          setMedidas((atual) => (atual.conteudo === conteudo ? atual : { ...atual, conteudo }));
          if (xParaRestaurar.current > 0 && conteudo > xParaRestaurar.current) {
            rolagem.current?.scrollTo({ x: xParaRestaurar.current, animated: false });
            xParaRestaurar.current = 0;
          }
        }}
        onScroll={(evento) => {
          const x = evento.nativeEvent.contentOffset.x;
          setMedidas((atual) => (Math.abs(atual.x - x) < 1 ? atual : { ...atual, x }));
          aoRolar?.(x);
        }}
        contentContainerStyle={[comunidadeEstilos.fileiraConteudo, estiloConteudo]}>
        {children}
      </ScrollView>
      {rola && medidas.x > 2 && <Esmaecer lado="esquerda" />}
      {rola && medidas.x + medidas.largura < medidas.conteudo - 2 && <Esmaecer lado="direita" />}
    </View>
  );
}

/**
 * Lista horizontal do "Em alta", como a web: cada cartão com 86 % da largura (até 21 rem), encaixe ao rolar e o numeral no
 * canto da capa. As setas da web só existem com ponteiro fino a partir de 768 px: no celular, não.
 */
function EmAlta({ cartoes, acoes, titulo, xInicial, aoRolar }: {
  cartoes: CartaoTrilha[]; acoes: AcoesCartao; titulo: string; xInicial?: number; aoRolar?: (x: number) => void;
}) {
  const [largura, setLargura] = useState(0);
  // 86 % da largura do conteúdo da página (a lista vai até as bordas, com o respiro da página dentro), até 21 rem.
  const item = largura ? Math.min(largura * 0.86, 336) : 0;
  return (
    <View style={comunidadeEstilos.emAlta}>
      <View>
        <Text accessibilityRole="header" style={comunidadeEstilos.secao}>{titulo}</Text>
        <Text style={[socialEstilos.dica, { marginTop: 2 }]}>{c.emAltaDica}</Text>
      </View>
      <View onLayout={(evento) => setLargura(evento.nativeEvent.layout.width)}>
        {item > 0 && (
          <Fileira testID="em-alta" papel="list" encaixe={item + 8} estiloConteudo={comunidadeEstilos.emAltaLista} xInicial={xInicial} aoRolar={aoRolar}>
            {cartoes.map((cartao, indice) => (
              <View key={cartao.codigo} style={{ width: item }}>
                <CartaoDeTrilha cartao={cartao} acoes={acoes} posicao={indice + 1} testID={`em-alta-${indice + 1}`} alturaCapa={ALTURA_CAPA_EM_ALTA} duasLinhas />
              </View>
            ))}
          </Fileira>
        )}
      </View>
    </View>
  );
}

/** Grade de cartões: uma coluna no celular, como `repeat(auto-fill, minmax(min(100%, 17rem), 1fr))` da web. */
function Grade({ cartoes, acoes, prefixo }: { cartoes: CartaoTrilha[]; acoes: AcoesCartao; prefixo: string }) {
  const [largura, setLargura] = useState(0);
  const larguraJanela = useWindowDimensions().width;
  const colunas = Math.max(1, Math.floor((largura + 16) / (272 + 16)));
  const lado = colunas > 1 ? (largura - 16 * (colunas - 1)) / colunas : undefined;
  return (
    <View accessibilityRole="list" onLayout={(evento) => setLargura(evento.nativeEvent.layout.width)} style={comunidadeEstilos.grade}>
      {cartoes.map((cartao, indice) => (
        <Sobe key={cartao.codigo} indice={indice} giro={giroDaPilha(indice)} estilo={lado ? { width: lado } : comunidadeEstilos.gradeItem}>
          <CartaoDeTrilha cartao={cartao} acoes={acoes} testID={`${prefixo}-${cartao.codigo}`} duasLinhas={colunas > 1}
            alturaCapa={larguraJanela <= 767 ? ALTURA_CAPA_GRADE : undefined} />
        </Sobe>
      ))}
    </View>
  );
}

/** O Stu e o texto de um vazio, como `.explorar__vazio` da web. */
function Vazio({ titulo, texto, acao }: { titulo: string; texto?: string; acao?: ReactNode }) {
  return (
    <View testID="explorar-vazio" style={comunidadeEstilos.vazio}>
      <Stu nome="stu-curioso" tamanho={96} animado="uma-vez" />
      <View style={comunidadeEstilos.vazioTexto}>
        <Text accessibilityRole="header" style={comunidadeEstilos.secao}>{titulo}</Text>
        {texto && <Text style={estilos.texto}>{texto}</Text>}
        {acao}
      </View>
    </View>
  );
}

/** Ficha de tema do Explorar (`.ficha-tema`): marcada, fundo na cor do texto. */
function FichaTema({ rotulo, marcada, aoTocar, testID }: { rotulo: string; marcada: boolean; aoTocar: () => void; testID?: string }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ selected: marcada }} aria-pressed={marcada} onPress={aoTocar}
      style={({ pressed }) => [comunidadeEstilos.fichaTema, marcada && comunidadeEstilos.fichaTemaMarcada, pressed && !marcada && { backgroundColor: cores.nevoa }]}>
      <Text style={[comunidadeEstilos.fichaTemaTexto, marcada && { color: '#FFFFFF' }]}>{rotulo}</Text>
    </Pressable>
  );
}

/** "Ver trilhas da comunidade" no pedido, logo depois de "Adicionar por link": o segundo bilhete-faixa de "Outros caminhos". */
export function IrAoExplorar({ ocupado, acao }: { ocupado: boolean; acao: () => void }) {
  return <FaixaDeCaminho testID="ir-ao-explorar" icone="bussola" rotulo={c.irAoExplorar} desativado={ocupado} acao={acao} indice={2} />;
}

/** O que o Explorar guarda quando a pessoa abre um perfil ou uma trilha dele: ao voltar, a mesma aba, tema, lista e rolagem. */
export type MemoriaExplorar = {
  tema: Tema | null;
  aba: 'todos' | 'seguindo';
  busca: string;
  pagina: PaginaExplorar | null;
  y: number;
  temasX: number;
  altaX: number;
  foco: string | null;
};

/**
 * Tela Explorar, como `Explorar` da web dentro do app: título, abas "Todos" e "Seguindo", fichas de tema, "Em alta esta
 * semana" (top 10), "Novas" (20 por página, "Ver mais trilhas") e os vazios com o Stu. Pela barra de baixo, abre do zero
 * (como a web); voltando de um perfil ou de uma trilha, volta como estava (`memoria`).
 */
export function TelaExplorar({ cliente, visitante, entradaDaConta, acoesTela, aoAdicionado, aoAbrir, abrirPrevia, abrirPerfil, irParaTrilhas, memoria, guardar }: {
  cliente: ClienteNativo;
  visitante: boolean;
  entradaDaConta: () => void;
  acoesTela?: ReactNode;
  aoAdicionado: (planoId: string, nomeDono: string, jaTinha: boolean) => void;
  aoAbrir: (planoId: string) => void;
  abrirPrevia: (codigo: string) => void;
  abrirPerfil: (perfilId: string) => void;
  irParaTrilhas: () => void;
  memoria?: MemoriaExplorar | null;
  guardar?: (memoria: MemoriaExplorar) => void;
}) {
  const [tema, setTema] = useState<Tema | null>(memoria?.tema ?? null);
  const [aba, setAba] = useState<'todos' | 'seguindo'>(memoria?.aba ?? 'todos');
  const [busca, setBusca] = useState(memoria?.busca ?? '');
  const [rascunhoBusca, setRascunhoBusca] = useState(busca);
  const [pagina, setPagina] = useState<PaginaExplorar | null>(memoria?.pagina ?? null);
  const [carregando, setCarregando] = useState(!memoria?.pagina);
  const [maisCarregando, setMaisCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const primeira = useRef(Boolean(memoria?.pagina));
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const posicao = useRef({ y: memoria?.y ?? 0, temasX: memoria?.temasX ?? 0, altaX: memoria?.altaX ?? 0 });
  const restaurar = useRef(memoria?.y ?? 0);
  const focoAoVoltar = useRef(memoria?.foco);
  const origemAtual = useRef<string | null>(null);
  const alvos = useRef(new Map<string, ComponentRef<typeof Pressable>>());
  const visitanteSeguindo = visitante && aba === 'seguindo';
  const atual = useRef<MemoriaExplorar | null>(null);
  atual.current = { tema, aba, busca, pagina: carregando ? null : pagina, ...posicao.current, foco: origemAtual.current };
  useEffect(() => () => {
    if (atual.current) guardar?.({ ...atual.current, ...posicao.current, foco: origemAtual.current });
  }, [guardar]);

  const retomarFoco = useCallback(() => {
    const id = focoAoVoltar.current;
    if (!id || restaurar.current > 0 || !alvos.current.has(id)) return;
    focoAoVoltar.current = null;
    requestAnimationFrame(() => focarSemRolar(alvos.current.get(id)));
  }, []);
  const guardarAlvo = useCallback((id: string, no: ComponentRef<typeof Pressable> | null) => {
    if (no) {
      alvos.current.set(id, no);
      retomarFoco();
    } else alvos.current.delete(id);
  }, [retomarFoco]);

  // Depois de bloquear ou desbloquear alguém (spec 14), o Explorar recarrega do zero.
  const [recarga, setRecarga] = useState(0);
  const filtro = useMemo(() => ({ tema, seguindo: aba === 'seguindo', busca: busca || null }), [tema, aba, busca]);
  const consulta = useMemo(() => ({ filtro, recarga }), [filtro, recarga]);
  const consultaAtual = useRef(consulta);
  consultaAtual.current = consulta;
  const paginando = useRef<typeof consulta | null>(null);
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    setMaisCarregando(false);
    setErro(null);
    if (visitanteSeguindo) {
      setPagina(null);
      setCarregando(false);
      return;
    }
    let ativo = true;
    posicao.current.altaX = 0;
    setCarregando(true);
    setPagina(null);
    cliente.explorar(filtro).then((dados) => { if (ativo) setPagina(dados); })
      .catch((falha) => { if (ativo) setErro(textoDoErro(codigoDoErro(falha))); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [cliente, consulta, filtro, visitanteSeguindo]);

  async function verMais() {
    if (!pagina?.cursor || carregando || paginando.current === consulta) return;
    paginando.current = consulta;
    setMaisCarregando(true);
    try {
      const parametros = { ...filtro, cursor: pagina.cursor };
      const proxima = await cliente.explorar(parametros);
      if (consultaAtual.current === consulta) {
        setPagina((anterior) => anterior && { ...anterior, novas: [...anterior.novas, ...proxima.novas], cursor: proxima.cursor });
      }
    } catch (falha) {
      if (consultaAtual.current === consulta) anunciar(textoDoErro(codigoDoErro(falha)));
    } finally {
      if (paginando.current === consulta) paginando.current = null;
      if (consultaAtual.current === consulta) setMaisCarregando(false);
    }
  }

  function buscar(termo: string) {
    setRascunhoBusca(termo);
    setBusca(termo.trim());
    Keyboard.dismiss();
  }

  const setCartoes = (mudar: (cartao: CartaoTrilha) => CartaoTrilha) =>
    setPagina((atual) => atual && { ...atual, emAlta: atual.emAlta.map(mudar), novas: atual.novas.map(mudar) });
  const removerCartao = (codigo: string) =>
    setPagina((atual) => atual && { ...atual, emAlta: atual.emAlta.filter((cartao) => cartao.codigo !== codigo), novas: atual.novas.filter((cartao) => cartao.codigo !== codigo) });
  const { acoes, dialogo } = useAcoesDeCartao({
    cliente, setCartoes, removerCartao, aoBloquear: () => setRecarga((n) => n + 1), aoAdicionado, aoAbrir,
    abrirPrevia: (codigo, origem) => { origemAtual.current = origem ?? null; abrirPrevia(codigo); },
    abrirPerfil: (perfilId, origem) => { origemAtual.current = origem ?? null; abrirPerfil(perfilId); },
  });
  const acoesComFoco = { ...acoes, guardarAlvo };
  const codigosMostrados = new Set(pagina?.emAlta.map(({ codigo }) => codigo));
  const novas = pagina?.novas.filter(({ codigo }) => {
    if (codigosMostrados.has(codigo)) return false;
    codigosMostrados.add(codigo);
    return true;
  }) ?? [];
  const vazio = pagina && pagina.emAlta.length === 0 && pagina.novas.length === 0;
  const b = mensagens.buscaExplorar;
  const v = mensagens.sessaoVisitante;

  return (
    <Tela pagina="explorar" acoes={acoesTela} rolagem={rolagem} aoRolar={(y) => { posicao.current.y = y; }} estiloConteudo={FIM_COM_BARRA}
      aoMedirConteudo={(altura) => {
        // Voltando de um perfil ou de uma trilha: a rolagem de antes, assim que a lista guardada já tem altura para ela.
        if (restaurar.current > 0 && altura > restaurar.current) {
          rolagem.current?.scrollTo({ y: restaurar.current, animated: false });
          posicao.current.y = restaurar.current;
          restaurar.current = 0;
        }
        retomarFoco();
      }}>
      <View style={comunidadeEstilos.painel} accessibilityState={{ busy: carregando }}>
        <View style={comunidadeEstilos.topo}>
          <Titulo testID="titulo-explorar" foco={!memoria?.foco}><Marcado texto={c.titulo} /></Titulo>
          <Text style={comunidadeEstilos.subtitulo}>{c.subtitulo}</Text>
        </View>

        {!visitanteSeguindo && (
          <View style={{ gap: 8 }}>
            <Campo testID="explorar-busca" rotulo={b.campo} placeholder={b.placeholder} value={rascunhoBusca}
              maxLength={80} returnKeyType="search" onChangeText={setRascunhoBusca} onSubmitEditing={() => buscar(rascunhoBusca)} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Botao rotulo={b.buscar} testID="explorar-buscar" variante="secundario" compacto acao={() => buscar(rascunhoBusca)} />
              {(rascunhoBusca || busca) ? <Botao rotulo={b.limpar} testID="explorar-limpar-busca" variante="texto" compacto acao={() => buscar('')} /> : null}
            </View>
          </View>
        )}

        <View accessibilityRole="radiogroup" accessibilityLabel={c.abasRotulo} style={comunidadeEstilos.abas}>
          {(['todos', 'seguindo'] as const).map((opcao) => (
            <Pressable key={opcao} testID={`aba-${opcao}`} accessibilityRole="button" accessibilityState={{ selected: aba === opcao }} aria-pressed={aba === opcao}
              onPress={() => setAba(opcao)} style={[comunidadeEstilos.aba, aba === opcao && comunidadeEstilos.abaMarcada]}>
              {opcao === 'seguindo' && <Icone nome="pessoa" tamanho={18} cor={aba === opcao ? cores.tinta : cores.tintaSuave} />}
              <Text style={[comunidadeEstilos.abaTexto, aba === opcao && { color: cores.tinta }]}>{opcao === 'todos' ? c.abaTodos : c.abaSeguindo}</Text>
            </Pressable>
          ))}
        </View>

        {/* Uma linha só, rolável, até as bordas da tela; na aba Seguindo sem ninguém seguido, não há o que filtrar. */}
        {!visitanteSeguindo && !(aba === 'seguindo' && pagina?.seguindoAlguem === false) && (
          <Fileira papel="radiogroup" rotulo={c.temas} estiloConteudo={comunidadeEstilos.temasConteudo}
            xInicial={posicao.current.temasX} aoRolar={(x) => { posicao.current.temasX = x; }}>
            <FichaTema rotulo={c.todos} marcada={tema === null} testID="tema-todos" aoTocar={() => setTema(null)} />
            {TEMAS.map((opcao) => <FichaTema key={opcao} rotulo={temas[opcao]} marcada={tema === opcao} testID={`tema-${opcao}`} aoTocar={() => setTema(opcao)} />)}
          </Fileira>
        )}

        {!visitanteSeguindo && erro && <Text accessibilityRole="alert" style={socialEstilos.erro}>{erro}</Text>}
        {!visitanteSeguindo && carregando && !pagina && (
          <View style={comunidadeEstilos.esqueleto} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <View style={comunidadeEstilos.esqueletoBloco} /><View style={comunidadeEstilos.esqueletoBloco} /><View style={comunidadeEstilos.esqueletoBloco} />
          </View>
        )}

        {visitanteSeguindo && (
          <Vazio titulo={v.seguindoTitulo} texto={v.seguindoTexto} acao={<View style={{ alignItems: 'flex-start', gap: 8 }}>
            <Botao rotulo={v.entrar} testID="seguindo-entrar" acao={entradaDaConta} />
            <Botao rotulo={v.voltarComunidade} testID="vazio-ver-todas" variante="secundario" acao={() => setAba('todos')} />
          </View>} />
        )}
        {!visitanteSeguindo && vazio && busca && (aba === 'todos' || pagina.seguindoAlguem !== false) && (
          <Vazio titulo={b.vazia(busca)} acao={<Botao rotulo={b.limpar} variante="secundario" acao={() => buscar('')} />} />
        )}
        {!visitanteSeguindo && vazio && aba === 'seguindo' && (!busca || pagina.seguindoAlguem === false) && (
          <Vazio titulo={pagina.seguindoAlguem ? c.seguidosSemTrilhas : c.vazioSeguindoTitulo} texto={pagina.seguindoAlguem ? undefined : c.vazioSeguindoTexto}
            acao={<Botao rotulo={c.vazioSeguindoAcao} variante="secundario" testID="vazio-ver-todas" acao={() => { setTema(null); setAba('todos'); }} estilo={{ alignSelf: 'flex-start' }} />} />
        )}
        {vazio && !busca && aba === 'todos' && (
          <Vazio titulo={tema ? c.vazioTema(temas[tema]) : c.vazioTitulo} texto={tema ? c.vazioTemaTexto : c.vazioTexto}
            acao={tema
              ? <Botao rotulo={c.vazioTemaAcao} variante="secundario" testID="vazio-ver-temas" acao={() => setTema(null)} estilo={{ alignSelf: 'flex-start' }} />
              : <Botao rotulo={c.vazioAcao} testID="vazio-minhas-trilhas" acao={irParaTrilhas} estilo={{ alignSelf: 'flex-start' }} />} />
        )}

        {!visitanteSeguindo && pagina && pagina.emAlta.length > 0 && (
          <EmAlta cartoes={pagina.emAlta} acoes={acoesComFoco} titulo={tema ? c.emAltaDoTema(temas[tema]) : c.emAlta}
            xInicial={posicao.current.altaX} aoRolar={(x) => { posicao.current.altaX = x; }} />
        )}

        {!visitanteSeguindo && pagina && (novas.length > 0 || pagina.cursor) && (
          <View style={comunidadeEstilos.novas}>
            <Text accessibilityRole="header" style={comunidadeEstilos.secao}>{busca ? b.resultados : aba === 'seguindo' ? c.seguindoTitulo : tema ? c.novasDoTema(temas[tema]) : c.novas}</Text>
            {!!novas.length && <Grade cartoes={novas} acoes={acoesComFoco} prefixo="nova" />}
            {pagina.cursor
              ? <Botao rotulo={maisCarregando ? c.carregando : c.carregarMais} variante="secundario" testID="ver-mais" ocupado={maisCarregando} acao={() => void verMais()}
                  estilo={comunidadeEstilos.verMais} />
              : pagina.novas.length >= LIMITES_COMUNIDADE.porPagina && <Text style={socialEstilos.dica}>{c.fim}</Text>}
          </View>
        )}
      </View>
      {dialogo}
    </Tela>
  );
}

/** Grade de cartões do perfil (a página da dona e o perfil de outra pessoa), com as mesmas ações do Explorar. */
export function CartoesDoPerfil({ cliente, inicial, titulo, aoAdicionado, aoAbrir, abrirPrevia, abrirPerfil, aoBloquear }: {
  cliente: ClienteNativo;
  /** No perfil de outra pessoa: depois de bloquear, o Explorar recarregado (spec 14). */
  aoBloquear?: () => void;
  inicial: CartaoTrilha[];
  titulo: string;
  aoAdicionado: (planoId: string, nomeDono: string, jaTinha: boolean) => void;
  aoAbrir: (planoId: string) => void;
  abrirPrevia: (codigo: string) => void;
  abrirPerfil: (perfilId: string) => void;
}) {
  const [cartoes, setLista] = useState(inicial);
  useEffect(() => { setLista(inicial); }, [inicial]);
  const { acoes, dialogo } = useAcoesDeCartao({
    cliente, aoAdicionado, aoAbrir, abrirPrevia, abrirPerfil, aoBloquear, setCartoes: (mudar) => setLista((atual) => atual.map(mudar)),
    removerCartao: (codigo) => setLista((atual) => atual.filter((cartao) => cartao.codigo !== codigo)),
  });
  return (
    <View testID="perfil-cartoes" style={comunidadeEstilos.perfilCartoes}>
      <Text accessibilityRole="header" style={comunidadeEstilos.perfilCartoesTitulo}>{titulo}</Text>
      <Grade cartoes={cartoes} acoes={acoes} prefixo="perfil" />
      {dialogo}
    </View>
  );
}

/**
 * Botão Seguir, como `BotaoSeguir` da web: "Seguir" (cheio) ou "Seguindo" (claro, com o visto); para a própria pessoa e conta
 * de visitante não aparece. O resultado é anunciado; a contagem de quem chamou muda na hora.
 */
export function BotaoSeguir({ cliente, perfilId, nome, estado, aoMudar }: {
  cliente: ClienteNativo; perfilId: string; nome: string; estado?: EstadoSeguir; aoMudar?: (seguidores: number) => void;
}) {
  const [seguindo, setSeguindo] = useState(Boolean(estado?.seguindo));
  const [ocupado, setOcupado] = useState(false);
  if (estado && !estado.podeSeguir) return null;

  async function alternar() {
    const ativo = !seguindo;
    if (ativo) void tocaSons.tocarEfeito('seguir');
    setOcupado(true);
    setSeguindo(ativo);
    try {
      const r = await cliente.seguir(perfilId, ativo);
      setSeguindo(r.seguindo);
      aoMudar?.(r.seguidores);
      anunciar(ativo ? c.passouASeguir(nome) : c.deixouDeSeguir(nome));
    } catch (falha) {
      setSeguindo(!ativo);
      anunciar(textoDoErro(codigoDoErro(falha)));
    } finally {
      setOcupado(false);
    }
  }

  // Como a web: "Seguir" cheio com a pessoa; "Seguindo" claro com o visto; enquanto o pedido vai, desativado (disabled).
  return (
    <Botao rotulo={seguindo ? c.seguindo : c.seguir} iconeAntes={seguindo ? 'check' : 'pessoa'} variante={seguindo ? 'secundario' : 'primario'}
      testID="botao-seguir" desativado={ocupado} nomeAcessivel={seguindo ? c.seguindoRotulo(nome) : c.seguirRotulo(nome)} acao={() => void alternar()} />
  );
}

/** Rostos de quem agiu numa novidade (até 3, sobrepostos), como `.novidade__rostos`. */
function Rostos({ pessoas }: { pessoas: PessoaNovidade[] }) {
  if (pessoas.length === 0) return null;
  return (
    <View style={comunidadeEstilos.rostos} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {pessoas.slice(0, 3).map((pessoa, indice) => (
        <Avatar key={pessoa.perfilId} nome={pessoa.nome} cor={pessoa.cor} foto={pessoa.foto} estilo={[comunidadeEstilos.rosto, indice > 0 && { marginLeft: -8 }]} />
      ))}
    </View>
  );
}

function textoDaNovidade(n: Novidade): string {
  if (n.tipo === 'adicoes') return c.novidadeAdicoes(n.quantidade, n.titulo);
  const total = n.pessoas.length + n.outros;
  const quem = c.listaPessoas(n.pessoas.map((p) => p.nome), n.outros);
  if (n.tipo === 'valeus') return c.novidadeValeus(quem, total, n.titulo);
  return c.novidadeSeguidores(n.pessoas.length > 0 ? quem : null, total);
}

/** Novidades da dona (últimos 7 dias), agrupadas, como `NovidadesDoPerfil` da web; sem novidade, uma linha discreta. */
export function NovidadesDoPerfil({ cliente, abrirPlano }: { cliente: ClienteNativo; abrirPlano: (id: string) => void }) {
  const [itens, setItens] = useState<Novidade[] | null>(null);
  const [erro, setErro] = useState(false);
  useEffect(() => {
    let ativo = true;
    cliente.novidades().then((r) => { if (ativo) setItens(r.itens); }).catch(() => { if (ativo) setErro(true); });
    return () => { ativo = false; };
  }, [cliente]);
  if (erro) return null;
  if (itens === null) {
    return (
      <View style={comunidadeEstilos.novidadesCarregando} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={comunidadeEstilos.novidadeEsqueleto} /><View style={comunidadeEstilos.novidadeEsqueleto} />
      </View>
    );
  }
  if (itens.length === 0) return <Text testID="novidades-vazio" style={comunidadeEstilos.novidadesVazio}>{c.novidadesVazio}</Text>;
  return (
    <View testID="novidades" style={comunidadeEstilos.novidades}>
      <View style={comunidadeEstilos.novidadesTopo}>
        <Text accessibilityRole="header" style={comunidadeEstilos.secaoPerfil}>{c.novidadesTitulo}</Text>
        <Text style={comunidadeEstilos.novidadesSemana}>{c.novidadesSemana}</Text>
      </View>
      <View style={comunidadeEstilos.novidadesLista}>
        {itens.map((n, i) => {
          const fundo = n.tipo === 'valeus' ? '#FDE8EE' : n.tipo === 'seguidores' ? '#E3F6EA' : cores.ceu;
          const cor = n.tipo === 'valeus' ? '#A3204A' : n.tipo === 'seguidores' ? '#14513B' : cores.acaoEscura;
          return (
            <Sobe key={`${n.tipo}-${'planoId' in n ? n.planoId : 'seguidores'}-${i}`} indice={i} giro={giroDaPilha(i)} estilo={comunidadeEstilos.novidade}>
              <View style={[comunidadeEstilos.novidadeIcone, { backgroundColor: fundo }]}>
                <Icone nome={n.tipo === 'adicoes' ? 'livro' : n.tipo === 'valeus' ? 'valeu' : 'pessoa'} tamanho={20} cor={cor} />
              </View>
              <View style={comunidadeEstilos.novidadeCorpo}>
                {'planoId' in n
                  ? <Pressable accessibilityRole="button" onPress={() => abrirPlano(n.planoId)} style={comunidadeEstilos.novidadeLink}>
                      <Text style={comunidadeEstilos.novidadeTexto}>{textoDaNovidade(n)}</Text>
                    </Pressable>
                  : <Text style={comunidadeEstilos.novidadeTexto}>{textoDaNovidade(n)}</Text>}
                <Text style={comunidadeEstilos.novidadeQuando}>{c.quando(n.em)}</Text>
              </View>
              {n.tipo !== 'adicoes' && <Rostos pessoas={n.pessoas} />}
            </Sobe>
          );
        })}
      </View>
    </View>
  );
}

/** "Compartilhar perfil" pela folha do sistema (o código com a foto no centro, da web, entra com a App-3). */
function CompartilharPerfil({ perfilId, nome }: { perfilId: string; nome: string }) {
  async function compartilhar() {
    const url = urlDoPerfil(perfilId);
    if (temFolhaDoSistema()) { await compartilharNoSistema(mensagens.perfil.paginaTitulo(nome), mensagens.perfil.textoCompartilharPerfil(nome), url); return; }
    anunciar((await copiar(url)) ? mensagens.perfil.linkPerfilCopiado : mensagens.compartilhar.copiarFalhou);
  }
  return <Botao rotulo={mensagens.perfil.compartilharPerfil} iconeAntes="compartilhar" variante="secundario" testID="perfil-publico-compartilhar" acao={() => void compartilhar()} />;
}

/** O Stu com uma frase e "Criar minha trilha": perfil indisponível e link inativo (como as páginas públicas da web). */
function Indisponivel({ titulo, texto, criar }: { titulo: string; texto?: string; criar: () => void }) {
  return (
    <View testID="indisponivel" style={comunidadeEstilos.indisponivel}>
      <Stu nome="stu-surpreso" tamanho={96} halo animado="uma-vez" />
      <Titulo foco>{titulo}</Titulo>
      {texto && <Text style={estilos.texto}>{texto}</Text>}
      <Botao rotulo={mensagens.compartilhar.criarMinha} acao={criar} estilo={{ alignSelf: 'flex-start' }} />
    </View>
  );
}

/**
 * O perfil de outra pessoa dentro do app (a página /p da web): o cabeçalho com Seguir (e a contagem que muda na hora) e
 * "Compartilhar perfil", os cartões dela ("Trilhas de Ana") e "Denunciar perfil" no fim. Sem a comunidade, a lista simples.
 */
export function TelaPerfilPublico({ cliente, perfilId, visitante, entradaDaConta, acoesTela, aoAdicionado, aoAbrir, abrirPrevia, abrirPerfil, criarTrilha, irAoExplorar }: {
  cliente: ClienteNativo;
  perfilId: string;
  visitante: boolean;
  entradaDaConta: () => void;
  /** Depois de bloquear, de denunciar o perfil ou de desbloquear: o Explorar recarregado (spec 14). */
  irAoExplorar: () => void;
  acoesTela?: ReactNode;
  aoAdicionado: (planoId: string, nomeDono: string, jaTinha: boolean) => void;
  aoAbrir: (planoId: string) => void;
  abrirPrevia: (codigo: string) => void;
  abrirPerfil: (perfilId: string) => void;
  criarTrilha: () => void;
}) {
  const [perfil, setPerfil] = useState<PerfilPublico | null>(null);
  const [falha, setFalha] = useState<string | null>(null);
  const [seguidores, setSeguidores] = useState<number | undefined>(undefined);
  const [denunciando, setDenunciando] = useState(false);
  // Perfil de quem você bloqueou, aberto por um link (spec 14): o servidor responde nao_encontrado nos dois sentidos; o app
  // procura o perfil na própria lista de bloqueios para mostrar "Você bloqueou esta pessoa." com "Desbloquear".
  const [bloqueio, setBloqueio] = useState<{ id: string; nome: string } | null>(null);
  const [desbloqueando, setDesbloqueando] = useState(false);
  const [recarga, setRecarga] = useState(0);
  // A denúncia enviada usa o aviso do próprio app (lote 4).
  const { avisar } = useContext(AvisoDoApp);
  const { pedirBloqueio, dialogo: dialogoBloqueio } = useBloqueio({ cliente, aoBloquear: irAoExplorar, aoDesbloquear: irAoExplorar });
  useEffect(() => {
    let ativo = true;
    setPerfil(null);
    setFalha(null);
    setBloqueio(null);
    cliente.perfilPublico(perfilId).then((dados) => { if (ativo) { setPerfil(dados); setSeguidores(dados.alcance.seguidores); } })
      .catch(async (erro) => {
        const codigo = codigoDoErro(erro);
        if (codigo === 'nao_encontrado') {
          const meu = await cliente.bloqueados()
            .then(({ itens }) => (itens as { id: string; nome: string; perfilId?: string | null }[]).find((item) => item.perfilId === perfilId) ?? null)
            .catch(() => null);
          if (ativo && meu) { setBloqueio({ id: meu.id, nome: meu.nome }); return; }
        }
        if (ativo) setFalha(codigo);
      });
    return () => { ativo = false; };
  }, [cliente, perfilId, recarga]);

  async function desbloquear() {
    if (!bloqueio) return;
    setDesbloqueando(true);
    try {
      await cliente.desbloquear(bloqueio.id);
      avisar(s.desbloqueada);
      setRecarga((n) => n + 1);
    } catch (falha) {
      avisar(textoDoErro(codigoDoErro(falha)), { icone: 'alerta' });
    } finally {
      setDesbloqueando(false);
    }
  }
  const comunidade = perfil?.alcance.seguidores !== undefined;

  return (
    <Tela pagina={`perfil-${perfilId}`} acoes={acoesTela} estiloConteudo={FIM_COM_BARRA}>
      <View style={comunidadeEstilos.perfilPublico}>
        {!perfil && !falha && (
          <View style={socialEstilos.cabeca} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <View style={[socialEstilos.cabecaFaixa, { backgroundColor: cores.gelo }]} />
            <Esqueleto estilo={{ padding: 18 }} />
          </View>
        )}
        {bloqueio && (
          <View testID="perfil-bloqueado" style={comunidadeEstilos.indisponivel}>
            <Titulo foco>{s.perfilBloqueado}</Titulo>
            <Botao rotulo={s.desbloquear} testID="perfil-desbloquear" variante="secundario" ocupado={desbloqueando} acao={() => void desbloquear()}
              dica={s.desbloquearRotulo(bloqueio.nome)} estilo={{ alignSelf: 'flex-start' }} />
          </View>
        )}
        {falha && (falha === 'nao_encontrado' || falha === 'link_inativo'
          ? <Indisponivel titulo={mensagens.perfil.inativo} texto={mensagens.perfil.inativoTexto} criar={criarTrilha} />
          : <Text accessibilityRole="alert" style={socialEstilos.erro}>{textoDoErro(falha)}</Text>)}
        {perfil && (
          <>
            <CabecalhoPerfil demo={Boolean(perfil.demo)} nome={perfil.nome} cor={perfil.cor} foto={perfil.foto} resumo={perfil.resumo} interesses={perfil.interesses}
              alcance={{ ...perfil.alcance, ...(seguidores !== undefined ? { seguidores } : {}) }}
              acoes={<>
                {comunidade && !visitante && !perfil.demo && <BotaoSeguir cliente={cliente} perfilId={perfilId} nome={perfil.nome} estado={perfil.seguir} aoMudar={setSeguidores} />}
                <CompartilharPerfil perfilId={perfilId} nome={perfil.nome} />
              </>} />
            {comunidade && (perfil.demo || visitante) && (
              <View style={{ gap: 8, alignItems: 'flex-start' }}>
                <Text style={estilos.texto}>{perfil.demo ? 'Este perfil é um exemplo e não pode ser seguido.' : mensagens.sessaoVisitante.seguir}</Text>
                {visitante && <Botao rotulo={mensagens.sessaoVisitante.entrar} testID="perfil-publico-entrar" variante="secundario" acao={entradaDaConta} />}
              </View>
            )}
            {perfil.cartoes ? (
              <>
                <CartoesDoPerfil cliente={cliente} inicial={perfil.cartoes} titulo={mensagens.perfil.paginaTitulo(perfil.nome)}
                  aoAdicionado={aoAdicionado} aoAbrir={aoAbrir} abrirPrevia={abrirPrevia} abrirPerfil={abrirPerfil} aoBloquear={irAoExplorar} />
                <View style={comunidadeEstilos.denunciarPerfil}>
                  <BotaoParar rotulo={c.denuncia.tituloPerfil} icone="bandeirinha" testID="denunciar-perfil" acao={() => setDenunciando(true)} />
                  <BotaoParar rotulo={s.bloquear(perfil.nome)} icone="bloquear" testID="bloquear-perfil"
                    acao={() => pedirBloqueio({ alvoTipo: 'perfil', alvo: perfilId, nome: perfil.nome, perfilId })} />
                </View>
              </>
            ) : (
              <>
                <Text accessibilityRole="header" style={comunidadeEstilos.perfilCartoesTitulo}>{mensagens.perfil.paginaTitulo(perfil.nome)}</Text>
                <View style={comunidadeEstilos.listaSimples}>
                  {perfil.trilhas.map((trilha) => (
                    <Pressable key={trilha.codigo} accessibilityRole="link" accessibilityLabel={mensagens.perfil.abrirTrilha(trilha.titulo)}
                      onPress={() => abrirPrevia(trilha.codigo)} style={[degrauFora(4, 18, cores.gelo), comunidadeEstilos.listaSimplesFora]}>
                      <View style={comunidadeEstilos.listaSimplesItem}>
                        <Text style={comunidadeEstilos.listaSimplesTitulo}>{trilha.titulo}</Text>
                        <Text style={comunidadeEstilos.listaSimplesMeta}>{mensagens.compartilhar.totalLicoes(trilha.totalLicoes)}</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              </>
            )}
          </>
        )}
      </View>
      {denunciando && (
        <DialogoDenuncia cliente={cliente} alvoTipo="perfil" alvo={perfilId} alvoNome={perfil?.nome ?? ''} aoFechar={() => setDenunciando(false)}
          aoEnviar={(protocolo) => {
            const nome = perfil?.nome ?? '';
            setDenunciando(false);
            // O perfil denunciado some para quem denunciou (spec 14): de volta ao Explorar recarregado.
            avisarDenuncia(avisar, protocolo, () => pedirBloqueio({ alvoTipo: 'perfil', alvo: perfilId, nome, perfilId }));
            irAoExplorar();
          }} />
      )}
      {dialogoBloqueio}
    </Tela>
  );
}

/**
 * A prévia de uma trilha compartilhada dentro do app (a página /t da web): o Stu, de quem é, título, contagem e origem, as
 * ações ("Adicionar às minhas trilhas", "Abrir nas minhas trilhas" ou "Abrir trilha"), "Quem compartilhou" com Seguir e as
 * lições por parte. Link encerrado: "Este link não está mais ativo".
 */
export function TelaPreviaTrilha({ cliente, codigo, acoesTela, aoAdicionado, aoAbrir, criarTrilha, irAoExplorar }: {
  cliente: ClienteNativo;
  codigo: string;
  /** Depois de denunciar ou bloquear pelo "•••" da prévia: o Explorar recarregado (spec 14). */
  irAoExplorar: () => void;
  acoesTela?: ReactNode;
  aoAdicionado: (planoId: string, nomeDono: string, jaTinha: boolean) => void;
  aoAbrir: (planoId: string) => void;
  criarTrilha: () => void;
}) {
  const [trilha, setTrilha] = useState<TrilhaCompartilhada | null>(null);
  const [falha, setFalha] = useState<string | null>(null);
  const [adicionando, setAdicionando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [denunciando, setDenunciando] = useState(false);
  const { avisar } = useContext(AvisoDoApp);
  const { pedirBloqueio, dialogo: dialogoBloqueio } = useBloqueio({ cliente, aoBloquear: irAoExplorar, aoDesbloquear: irAoExplorar });
  const bloquearDono = (t: TrilhaCompartilhada) =>
    pedirBloqueio({ alvoTipo: 'trilha', alvo: t.codigo, nome: t.dono.nome, perfilId: t.dono.perfilId ?? null });
  useEffect(() => {
    let ativo = true;
    cliente.trilhaCompartilhada(codigo).then((dados) => { if (ativo) setTrilha(dados); })
      .catch((e) => { if (ativo) setFalha(codigoDoErro(e)); });
    return () => { ativo = false; };
  }, [cliente, codigo]);

  async function adicionar() {
    if (!trilha) return;
    setAdicionando(true);
    setErro(null);
    try {
      const feito = await cliente.adicionarTrilha(trilha.codigo);
      aoAdicionado(feito.planoId, feito.dono.nome, feito.jaTinha);
    } catch (e) {
      const cod = codigoDoErro(e);
      if (cod === 'link_inativo') setFalha(cod);
      else setErro(textoDoErro(cod));
      setAdicionando(false);
    }
  }

  return (
    <Tela pagina={`previa-${codigo}`} acoes={acoesTela} estiloConteudo={FIM_COM_BARRA}>
      {!trilha && !falha && <Esqueleto />}
      {falha && (falha === 'link_inativo' || falha === 'nao_encontrado'
        // Spec 14: a trilha fora do ar (link encerrado, removida ou em revisão) usa o mesmo título da página /t da web.
        ? <Indisponivel titulo={mensagens.seguranca.trilhaIndisponivel} texto={mensagens.compartilhar.inativoTexto} criar={criarTrilha} />
        : <Text accessibilityRole="alert" style={socialEstilos.erro}>{textoDoErro(falha)}</Text>)}
      {trilha && !falha && (
        <PreviaTrilha trilha={trilha}
          calor={{ seguir: trilha.dono.perfilId && trilha.seguirDono
            ? <View style={comunidadeEstilos.seguirNaPrevia}><BotaoSeguir cliente={cliente} perfilId={trilha.dono.perfilId} nome={trilha.dono.nome} estado={trilha.seguirDono} /></View>
            : null }}
          acoes={<>
            <AcoesDeQuemRecebe trilha={trilha} ocupado={adicionando} adicionar={() => void adicionar()} abrir={aoAbrir} />
            {erro && <Text accessibilityRole="alert" style={socialEstilos.erro}>{erro}</Text>}
            {/* O "•••" da trilha recebida (spec 14): Denunciar e "Bloquear <nome>"; nunca na própria trilha. */}
            {trilha.situacao !== 'sua' && (
              <MenuCartao titulo={trilha.titulo} testID="previa-mais" estilo={comunidadeEstilos.menuPrevia} aoDenunciar={() => setDenunciando(true)}
                aoBloquear={() => bloquearDono(trilha)} nomeDono={trilha.dono.nome} />
            )}
          </>} />
      )}
      {denunciando && trilha && (
        <DialogoDenuncia cliente={cliente} alvoTipo="trilha" alvo={trilha.codigo} alvoNome={c.denuncia.alvoTrilha(trilha.titulo, trilha.dono.nome)}
          aoFechar={() => setDenunciando(false)} aoEnviar={(protocolo) => {
            setDenunciando(false);
            // A trilha denunciada some para quem denunciou: de volta ao Explorar recarregado.
            avisarDenuncia(avisar, protocolo, () => bloquearDono(trilha));
            irAoExplorar();
          }} />
      )}
      {dialogoBloqueio}
    </Tela>
  );
}

/**
 * Fim da rolagem nas telas com a barra de abas (o Perfil e as configurações também usam): o respiro de sempre. A reserva da
 * cápsula (a altura dela, a distância até a borda e mais 16, spec 05) vem da `Tela`; antes, com a barra no fluxo, eram 120
 * entre o último bloco e a barra.
 */
export const FIM_COM_BARRA = { paddingBottom: 24 } as const;

/** Capas mais baixas no celular (até 767 de largura), como a web: 112 na grade e 104 no Em alta. */
const ALTURA_CAPA_GRADE = 112;
const ALTURA_CAPA_EM_ALTA = 104;

const comunidadeEstilos = StyleSheet.create({
  // .quem-compartilhou__seguir: 6 acima e a largura do próprio botão.
  seguirNaPrevia: { marginTop: 6, alignSelf: 'flex-start' },
  // .cartao-trilha como bilhete (Fita): contorno de 2 na tinta, cantos de 22 e o degrau de 5 na tinta por fora; a capa fecha
  // com uma linha de 2 na tinta.
  cartaoFora: { flex: 1 },
  cartao: { flex: 1, overflow: 'hidden', borderWidth: 2, borderColor: cores.tinta, borderRadius: 22, backgroundColor: cores.fundo },
  capa: { aspectRatio: 2, overflow: 'hidden', borderBottomWidth: 2, borderBottomColor: cores.tinta },
  posicao: { position: 'absolute', top: 10, right: 10, height: 24, minWidth: 24, paddingHorizontal: 8, borderRadius: 12, backgroundColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center', zIndex: 1, boxShadow: '0 2px 6px rgba(15, 23, 42, 0.12)' },
  posicaoTexto: { color: cores.texto, fontFamily: fontes.corpo, fontSize: 13, lineHeight: 18, fontWeight: '800' },
  // .cartao-trilha__tema / __demo: pílulas brancas de 20 de linha com 3 × 10 de respiro; o tema inteiro no alto, à esquerda
  // (até a largura da capa menos 20, quebrando se precisar), e "Demonstração" embaixo, à esquerda.
  // Fita: o selo do tema é uma etiqueta mono com contorno de 1,5 na tinta, sem sombra (.cartao-trilha__tema em fita-contas.css).
  selo: { position: 'absolute', left: 10, paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999, backgroundColor: '#FFFFFF',
    borderWidth: 1.5, borderColor: cores.tinta },
  seloTema: { top: 10, maxWidth: '94%' },
  // Com a pílula da posição à direita, o tema para antes dela (24 + 10 de margem + 8 de vão).
  seloTemaComPosicao: { maxWidth: '72%' },
  metaLinha: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  // O selo neutro da spec 10: #F1F4FD com o texto #5E6A85 13 px 800.
  seloNeutro: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 1, backgroundColor: '#F1F4FD' },
  seloNeutroTexto: { color: '#5E6A85', fontFamily: fontes.corpo, fontWeight: '800', fontSize: 13, lineHeight: 18 },
  seloTexto: { color: cores.tinta, fontFamily: fontes.mono, fontSize: 11, lineHeight: 18, fontWeight: '700', letterSpacing: 0.88, textTransform: 'uppercase' },
  corpo: { flex: 1, gap: 6, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16, minWidth: 0 },
  somenteLeitor: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
  tituloToque: { minHeight: 44, paddingTop: 2, alignSelf: 'flex-start' },
  // Em fileira ou grade de várias colunas: duas linhas reservadas (2,6 em + 2).
  tituloDuasLinhas: { minHeight: 48.8 },
  titulo: { color: cores.texto, fontFamily: fontes.titulo, fontWeight: '700', fontSize: 18, lineHeight: 23.4, letterSpacing: -0.27 },
  dono: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 },
  donoLink: { minHeight: 44 },
  // "por" em cinza, sem negrito (600); só o nome sublinhado, na cor do link.
  donoLinha: { flexShrink: 1, fontFamily: fontes.corpo, fontSize: 16, lineHeight: 24, fontWeight: '800' },
  donoPor: { color: cores.textoSecundario, fontWeight: '600' },
  // O link dentro da frase, na tinta sublinhada (como a ação de texto comum).
  donoNome: { color: cores.tinta, textDecorationLine: 'underline' },
  donoTexto: { flexShrink: 1, color: cores.textoSecundario, fontFamily: fontes.corpo, fontSize: 16, lineHeight: 24, fontWeight: '800' },
  legenda: { color: cores.texto, fontFamily: fontes.corpo, fontSize: 16, lineHeight: 23.2 },
  meta: { color: cores.textoSecundario, fontFamily: fontes.corpo, fontSize: 15, lineHeight: 20, fontWeight: '800' },
  // .linha-numeros: 26 de altura fixa; "Nova" é a pílula verde-clara (#E6F4EE, texto #14513B).
  numerosLinha: { flexDirection: 'row', alignItems: 'center', height: 26 },
  nova: { height: 26, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 999, backgroundColor: '#E6F4EE' },
  novaTexto: { color: '#14513B', fontFamily: fontes.corpo, fontSize: 14, lineHeight: 18, fontWeight: '800' },
  // .cartao-trilha__rodape: contagem e números ancorados acima dos botões (margin-top: auto); as ações a 12 deles.
  rodape: { gap: 4, marginTop: 'auto' },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingTop: 12 },
  principal: { flexBasis: '100%', flexGrow: 1 },
  // Contornos dos controles com 3:1 sobre o branco (#8792BD); "Continuar" em azul claro da marca.
  contorno: { borderColor: '#8792BD' },
  continuar: { backgroundColor: cores.ceu },
  // .curtir: contorno de 2 #8792BD, raio 14, fundo branco (curtido também), 14 de folga e 6 entre o coração e a palavra.
  valeu: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minWidth: 44, minHeight: 44, paddingHorizontal: 14,
    borderWidth: 2, borderColor: '#8792BD', borderRadius: 14, backgroundColor: cores.fundo },
  valeuCoracao: { width: 20, height: 20 },
  valeuTexto: { color: cores.texto, fontFamily: fontes.corpo, fontSize: 16, lineHeight: 24, fontWeight: '800' },
  // .cartao-trilha__valeu-n: a contagem em algarismos de largura fixa, no mínimo 1,25 em.
  // Sem recorte: com 10 → 9 o antigo é mais largo que o lugar e seria cortado; ele some pela opacidade, dentro do botão de 44.
  valeuRolo: { marginLeft: 2 },
  valeuNumero: { fontVariant: ['tabular-nums'] },
  valeuNumeroAntigo: { position: 'absolute', left: 0, top: 0 },
  icone: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, borderWidth: 2, borderColor: '#8792BD',
    borderRadius: 14, backgroundColor: cores.fundo },
  // .denuncia__alvo: o que está sendo denunciado, logo abaixo do título (6 mais perto dele), em 800.
  denunciaAlvo: { marginTop: -6, color: cores.texto, fontFamily: fontes.corpo, fontSize: 16, lineHeight: 24, fontWeight: '800' },
  menu: { position: 'relative' },

  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#767676', alignItems: 'center', justifyContent: 'center' },
  radioMiolo: { width: 10, height: 10, borderRadius: 5, backgroundColor: cores.acao },
  motivos: { gap: 6 },
  // Fita: o motivo é um bilhete pequeno (contorno de 2 e degrau de 3 na tinta); o marcado, ouro claro.
  motivo: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 12, borderWidth: 2, borderColor: cores.tinta, borderRadius: 14,
    backgroundColor: cores.fundo, boxShadow: `0 3px 0 ${cores.tinta}` },
  motivoMarcado: estilosContas.opcaoMarcada,
  motivoTexto: { flex: 1, color: cores.texto, fontFamily: fontes.corpo, fontSize: 16, lineHeight: 24, fontWeight: '800' },
  dialogoAcoes: { gap: 10, marginTop: 4 },
  dialogoAcoesLado: { flexDirection: 'row-reverse', justifyContent: 'flex-start' },

  // .painel--explorar: grade com vão de 20.
  painel: { gap: 20 },
  topo: { gap: 4 },
  subtitulo: { color: cores.textoSecundario, fontFamily: fontes.corpo, fontSize: 17, lineHeight: 25.5 },
  // Fita: os rótulos de seção no olho mono (.explorar__secao e .perfil-secao__titulo em fita-contas.css).
  secao: estilosContas.olhoSecao,
  secaoPerfil: estilosContas.olhoSecao,
  // Fita: as abas na cápsula, como a barra de abas: branca, contorno de 2 e degrau de 4 na tinta; a atual em ouro com contorno
  // de 2 na tinta por dentro e rótulo na tinta (as outras na tinta suave).
  abas: { flexDirection: 'row', alignSelf: 'flex-start', gap: 4, padding: 4, borderRadius: 18, borderWidth: 2, borderColor: cores.tinta, backgroundColor: cores.fundo,
    boxShadow: `0 4px 0 ${cores.tinta}` },
  aba: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 18, borderRadius: 12 },
  abaMarcada: { backgroundColor: cores.ouro, boxShadow: `inset 0 0 0 2px ${cores.tinta}` },
  abaTexto: { color: cores.tintaSuave, fontFamily: fontes.corpo, fontSize: 16, lineHeight: 24, fontWeight: '900' },
  // Fileiras até as bordas da tela no celular: a margem negativa do respiro da página (20) e o mesmo respiro dentro.
  fileira: { marginHorizontal: -20 },
  fileiraConteudo: { paddingHorizontal: 20 },
  esmaecer: { position: 'absolute', top: 0, bottom: 0, width: 24 },
  temasConteudo: { gap: 8, paddingTop: 2, paddingBottom: 6 },
  // .explorar__demo: 15/25,5 em cinza, com o selo "Demonstração" tracejado no começo.
  fichaTema: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderWidth: 2, borderColor: cores.bordaCampo, borderRadius: 999, backgroundColor: cores.fundo },
  fichaTemaMarcada: { borderColor: cores.texto, backgroundColor: cores.texto },
  fichaTemaTexto: { color: cores.texto, fontFamily: fontes.corpo, fontSize: 16, lineHeight: 24, fontWeight: '800' },
  esqueleto: { gap: 16 },
  esqueletoBloco: { height: 280, borderRadius: 20, backgroundColor: cores.nevoa },
  // Fita: tracejado de 2,5 na tinta, fundo branco (.explorar__vazio em fita-contas.css).
  vazio: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 18, padding: 22, borderWidth: 2.5, borderStyle: 'dashed', borderColor: cores.tinta,
    borderRadius: 22, backgroundColor: cores.fundo },
  vazioTexto: { flexGrow: 1, flexShrink: 1, flexBasis: 256, gap: 8, alignItems: 'flex-start' },
  emAlta: { gap: 10 },
  emAltaLista: { gap: 8, paddingTop: 6, paddingBottom: 14 },
  novas: { gap: 12 },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  gradeItem: { width: '100%' },
  verMais: { alignSelf: 'center', minWidth: 224 },

  perfilCartoes: { gap: 4 },
  perfilCartoesTitulo: { ...estilosContas.olhoSecao, marginTop: 28, marginBottom: 12 },
  perfilPublico: { gap: 0 },
  denunciarPerfil: { marginTop: 24, alignItems: 'flex-start', gap: 8 },
  menuPrevia: { alignSelf: 'flex-start', marginTop: 4 },
  listaSimples: { gap: 12 },
  listaSimplesFora: {},
  listaSimplesItem: { gap: 4, paddingHorizontal: 18, paddingVertical: 16, borderWidth: 2, borderColor: cores.gelo, borderRadius: 18, backgroundColor: cores.fundo },
  listaSimplesTitulo: { color: cores.texto, fontFamily: fontes.corpo, fontSize: 17, lineHeight: 25.5, fontWeight: '900' },
  listaSimplesMeta: { color: cores.textoSecundario, fontFamily: fontes.corpo, fontSize: 16, lineHeight: 24, fontWeight: '700' },
  indisponivel: { gap: 12, alignItems: 'flex-start' },

  novidades: { gap: 10 },
  novidadesTopo: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 12, rowGap: 4 },
  novidadesSemana: estilosContas.olhoSecao,
  novidadesLista: { gap: 8 },
  novidade: { ...estilosContas.pilha, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  novidadeIcone: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  novidadeCorpo: { flex: 1, gap: 2, minWidth: 0 },
  novidadeLink: { minHeight: 44, justifyContent: 'center' },
  novidadeTexto: { color: cores.texto, fontFamily: fontes.corpo, fontSize: 16, lineHeight: 21.6, fontWeight: '800' },
  novidadeQuando: { color: cores.textoSecundario, fontFamily: fontes.corpo, fontSize: 13, lineHeight: 19.5, fontWeight: '700' },
  rostos: { flexDirection: 'row' },
  rosto: { borderWidth: 2, borderColor: '#FFFFFF' },
  novidadesVazio: { paddingHorizontal: 14, paddingVertical: 10, borderLeftWidth: 4, borderLeftColor: cores.gelo, color: cores.textoSecundario,
    fontFamily: fontes.corpo, fontSize: 15, lineHeight: 21.75 },
  novidadesCarregando: { gap: 8 },
  novidadeEsqueleto: { height: 56, borderRadius: 16, backgroundColor: cores.nevoa },
});

