import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { focoVisivel } from './foco';
import { estilos, useMovimentoReduzido } from './interface';
import { cores, fontes } from './tema';

/*
 * Fita (docs/ui/DIRECAO-FITA.md §3), a nova trilha: as ideias como fitas adesivas que rolam como letreiro, a amarela a +4°
 * por cima (com o Stu em pé nela) e a azul a -6° embaixo. As mesmas medidas de .pedido-fita em src/app/fita-pedido.css.
 */

export type IdeiaNaFita = { texto: string; testID: string; escolhida?: boolean; acao: () => void };

/** Px por segundo do letreiro (na web, 40 s e 48 s por volta dão perto disso em 390). */
const VELOCIDADE = 28;
/** Depois do toque, a fita espera um pouco e volta a andar de onde parou. */
const VOLTA_DEPOIS_DO_TOQUE = 1500;

export function FitasDeIdeias({ amarela, azul, stu, desativada, rotulo }: {
  amarela: IdeiaNaFita[];
  azul: IdeiaNaFita[];
  /** O único Stu da tela, em pé na fita amarela (nunca no azul), no tamanho que a fita pede. */
  stu: (tamanho: number) => ReactNode;
  desativada: boolean;
  rotulo: string;
}) {
  const { height } = useWindowDimensions();
  // Tela baixa (360 × 800 e menos): a fita encolhe para "Montar minha trilha" seguir à vista, como na web (max-height: 820px).
  const baixa = height <= 820;
  return (
    <View testID="ideias-pedido" role="group" accessibilityLabel={rotulo} style={[fitaEstilos.faixa, baixa && { height: 140 }]}>
      <Fita cor="azul" ideias={azul} desativada={desativada} topo={baixa ? 86 : 104} />
      <Fita cor="amarela" ideias={amarela} desativada={desativada} topo={baixa ? 62 : 78} />
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
        style={fitaEstilos.stu}>{stu(baixa ? 72 : 88)}</View>
    </View>
  );
}

function Fita({ cor, ideias, desativada, topo }: { cor: 'amarela' | 'azul'; ideias: IdeiaNaFita[]; desativada: boolean; topo: number }) {
  const reduzir = useMovimentoReduzido();
  const azul = cor === 'azul';
  const volta = (oculta: boolean) => (
    <View style={fitaEstilos.volta} importantForAccessibility={oculta ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={oculta}>
      {ideias.map((ideia) => <IdeiaDaFita key={ideia.texto} ideia={ideia} azul={azul} desativada={desativada} oculta={oculta} />)}
    </View>
  );
  return (
    <View style={[fitaEstilos.fita, { top: topo, zIndex: azul ? 1 : 2, backgroundColor: azul ? cores.acao : cores.ouro, transform: [{ rotate: azul ? '-6deg' : '4deg' }] }]}>
      {/* Com movimento reduzido, a fita para e rola com o dedo; a segunda volta, que só emendava o letreiro, sai. */}
      {reduzir === false ? <Letreiro reverso={azul} duas={volta(false)} copia={volta(true)} />
        : <ScrollView horizontal showsHorizontalScrollIndicator={false}>{volta(false)}</ScrollView>}
    </View>
  );
}

/** Duas voltas iguais andam uma largura e recomeçam sem emenda; a azul vai ao contrário. O toque para a fita. */
function Letreiro({ reverso, duas, copia }: { reverso: boolean; duas: ReactNode; copia: ReactNode }) {
  const [largura, setLargura] = useState(0);
  const [x] = useState(() => new Animated.Value(0));
  const posicao = useRef(0);
  const parada = useRef(false);
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);
  const andar = useRef(() => {});
  andar.current = () => {
    if (!largura || parada.current) return;
    const alvo = reverso ? 0 : -largura;
    const resta = Math.abs(alvo - posicao.current);
    Animated.timing(x, { toValue: alvo, duration: (resta / VELOCIDADE) * 1000, easing: Easing.linear, useNativeDriver: true }).start(({ finished }) => {
      if (!finished) return;
      posicao.current = reverso ? -largura : 0;
      x.setValue(posicao.current);
      andar.current();
    });
  };
  useEffect(() => {
    if (!largura) return;
    posicao.current = reverso ? -largura : 0;
    x.setValue(posicao.current);
    andar.current();
    return () => {
      x.stopAnimation();
      if (relogio.current) clearTimeout(relogio.current);
    };
  }, [largura, reverso, x]);

  function parar() {
    parada.current = true;
    if (relogio.current) clearTimeout(relogio.current);
    x.stopAnimation((valor) => { posicao.current = valor; });
  }
  function seguir() {
    if (relogio.current) clearTimeout(relogio.current);
    relogio.current = setTimeout(() => { parada.current = false; andar.current(); }, VOLTA_DEPOIS_DO_TOQUE);
  }

  return (
    <Animated.View onTouchStart={parar} onTouchEnd={seguir} onTouchCancel={seguir}
      style={[fitaEstilos.trilho, { transform: [{ translateX: x }] }]}>
      <View onLayout={(evento) => setLargura(evento.nativeEvent.layout.width)}>{duas}</View>
      {copia}
    </Animated.View>
  );
}

/** Cada ideia é um botão de 44 impresso na fita, em mono, com a estrela entre uma e outra. A escolhida ganha o fundo branco. */
function IdeiaDaFita({ ideia, azul, desativada, oculta }: { ideia: IdeiaNaFita; azul: boolean; desativada: boolean; oculta: boolean }) {
  const [focado, setFocado] = useState(false);
  const cor = ideia.escolhida ? cores.tinta : azul ? cores.fundo : cores.tinta;
  return (
    <View style={fitaEstilos.item}>
      <Pressable testID={oculta ? undefined : ideia.testID} accessibilityRole="button" accessibilityState={{ selected: Boolean(ideia.escolhida), disabled: desativada }}
        accessible={!oculta} disabled={desativada} onPress={ideia.acao} onFocus={() => setFocado(focoVisivel())} onBlur={() => setFocado(false)}
        style={({ pressed }) => [fitaEstilos.ideia, ideia.escolhida && { backgroundColor: cores.fundo }, desativada && { opacity: 0.6 },
          pressed && { transform: [{ translateY: 1 }] }, focado && estilos.foco]}>
        <Text numberOfLines={1} style={[fitaEstilos.ideiaTexto, { color: cor }]}>{ideia.texto}</Text>
      </Pressable>
      <Text importantForAccessibility="no" accessibilityElementsHidden style={[fitaEstilos.estrela, { color: azul ? cores.fundo : cores.tinta }]}>✦</Text>
    </View>
  );
}

const fitaEstilos = StyleSheet.create({
  faixa: { height: 168, marginTop: 10, marginHorizontal: -20 },
  fita: { position: 'absolute', left: -40, right: -40, height: 48, justifyContent: 'center', overflow: 'hidden', borderTopWidth: 2, borderBottomWidth: 2, borderColor: cores.tinta },
  trilho: { flexDirection: 'row', alignSelf: 'flex-start' },
  volta: { flexDirection: 'row', alignItems: 'center' },
  item: { flexDirection: 'row', alignItems: 'center' },
  ideia: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8 },
  ideiaTexto: { fontFamily: fontes.mono, fontWeight: '700', fontSize: 13, letterSpacing: 1.56, textTransform: 'uppercase' },
  estrela: { marginLeft: 12, marginRight: 12, fontSize: 13 },
  stu: { position: 'absolute', zIndex: 3, top: 0, right: '13%' },
});
