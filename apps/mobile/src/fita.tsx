import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { degrauFora } from './interface';
import { useMovimentoReduzido } from './movimento';
import { cores, fontes } from './tema';

/*
 * Primitivas da direção Fita (docs/ui/DIRECAO-FITA.md §2), as mesmas de globals.css na web: o olho mono (.olho), a
 * marca-texto (.marca-texto), o bilhete (.bilhete) e o picote com furos (.picote).
 */

/** O olho: rótulo curto em mono, caixa alta, na tinta suave (.olho da web: 11/14, 700, 0,14em). */
export function Olho({ children, cor = cores.tintaSuave, estilo, testID }: { children: ReactNode; cor?: string; estilo?: StyleProp<TextStyle>; testID?: string }) {
  return <Text testID={testID} style={[estilosFita.olho, { color: cor }, estilo]}>{children}</Text>;
}

/**
 * A marca-texto atrás de uma palavra do título (dentro de um Text). Na web, o amarelo varre da esquerda (background-size);
 * no app, o texto aninhado não tem largura própria, então o amarelo acende no mesmo tempo (420 ms, 120 ms depois do
 * título). Com movimento reduzido, já aceso.
 */
export function MarcaTexto({ children }: { children: ReactNode }) {
  const reduzir = useMovimentoReduzido();
  const [entrada] = useState(() => new Animated.Value(reduzir === false ? 0 : 1));
  useEffect(() => {
    if (reduzir !== false) { entrada.setValue(1); return; }
    const animacao = Animated.timing(entrada, { toValue: 1, duration: 420, delay: 120, easing: Easing.bezier(0.2, 0, 0, 1), useNativeDriver: false });
    animacao.start();
    return () => animacao.stop();
  }, [reduzir, entrada]);
  const fundo = entrada.interpolate({ inputRange: [0, 1], outputRange: ['rgba(251, 191, 36, 0)', cores.ouro] });
  return <Animated.Text style={{ backgroundColor: fundo, color: cores.tinta }}>{children}</Animated.Text>;
}

/**
 * O bilhete: branco, contorno de 2 na tinta, raio 22 e degrau de 5 na tinta por fora (sem ocupar lugar, como a sombra de
 * .bilhete na web). `estiloFora` posiciona (margens, largura); `estilo` vai na face (respiro, fundo).
 */
export function Bilhete({ children, estilo, estiloFora, raio = 22, degrau = 5, fundo = cores.fundo, testID }: {
  children: ReactNode;
  estilo?: StyleProp<ViewStyle>;
  estiloFora?: StyleProp<ViewStyle>;
  raio?: number;
  degrau?: number;
  fundo?: string;
  testID?: string;
}) {
  return (
    <View testID={testID} style={[degrauFora(degrau, raio, cores.tinta), estiloFora]}>
      <View style={[{ borderWidth: 2, borderColor: cores.tinta, borderRadius: raio, backgroundColor: fundo, overflow: 'hidden' }, estilo]}>{children}</View>
    </View>
  );
}

/**
 * O picote: linha tracejada de 2 (6 de traço, 5 de vão) com um furo de meia-lua em cada borda, na cor do papel. `recuo` é
 * o respiro lateral do bilhete, para a linha encostar nas bordas (na web, margin-inline: calc(-1 * respiro - 2px)).
 */
export function Picote({ recuo = 0, corDoFuro = cores.papel, estilo }: { recuo?: number; corDoFuro?: string; estilo?: StyleProp<ViewStyle> }) {
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden pointerEvents="none"
      style={[{ height: 2, marginHorizontal: -(recuo + 2) }, estilo]}>
      <Svg width="100%" height={2}><Line x1="0" y1="1" x2="100%" y2="1" stroke={cores.tinta} strokeWidth={2} strokeDasharray="6 5" /></Svg>
      <View style={[estilosFita.furoLugar, { left: 0 }]}>
        <View style={[estilosFita.furo, { left: -13, backgroundColor: corDoFuro }]} />
      </View>
      <View style={[estilosFita.furoLugar, { right: 0 }]}>
        <View style={[estilosFita.furo, { left: 0, backgroundColor: corDoFuro }]} />
      </View>
    </View>
  );
}

export const estilosFita = StyleSheet.create({
  olho: { fontFamily: fontes.mono, fontWeight: '700', fontSize: 11, lineHeight: 14, letterSpacing: 1.54, textTransform: 'uppercase' },
  // A meia-lua: um círculo de 26 com contorno de 2, cortado pela caixa de 13 que encosta na borda.
  furoLugar: { position: 'absolute', top: -12, width: 13, height: 26, overflow: 'hidden' },
  furo: { position: 'absolute', top: 0, width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: cores.tinta },
});
