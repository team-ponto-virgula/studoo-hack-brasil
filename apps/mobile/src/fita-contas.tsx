import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { partirMarca } from '@studoo/contratos/experiencia';
import { MarcaTexto } from './fita';
import { useMovimentoReduzido } from './movimento';
import { cores, fontes } from './tema';

/*
 * Fita (docs/ui/DIRECAO-FITA.md), a área da Vitrine (Onda 2) no app, igual a src/app/fita-contas.css e fita-contas.tsx da web:
 * o título com a marca-texto na palavra-chave, a entrada em sequência e os estilos de bilhete, pilha leve e olho.
 */

/** O título com a marca-texto na palavra-chave da lista comum (`partirMarca`, a mesma da web). Vai dentro de um Text. */
export function Marcado({ texto }: { texto: string }) {
  const partes = partirMarca(texto);
  if (!partes) return <>{texto}</>;
  return <>{partes[0]}<MarcaTexto>{partes[1]}</MarcaTexto>{partes[2]}</>;
}

/**
 * Entrada em sequência (como `fita-subir` da web): o bloco sobe 16 e aparece em 360 ms, 80 ms depois do anterior
 * (`indice`). `giro` inclina a partida e o bloco assenta reto (a pilha leve). Com movimento reduzido, já no lugar.
 */
export function Sobe({ indice = 0, giro = 0, children, estilo, testID }: { indice?: number; giro?: number; children: ReactNode; estilo?: StyleProp<ViewStyle>; testID?: string }) {
  const reduzir = useMovimentoReduzido();
  const [entrada] = useState(() => new Animated.Value(reduzir === false ? 0 : 1));
  useEffect(() => {
    if (reduzir !== false) { entrada.setValue(1); return; }
    const animacao = Animated.timing(entrada, { toValue: 1, duration: 360, delay: Math.min(indice, 7) * 80, easing: Easing.bezier(0.2, 0.8, 0.3, 1), useNativeDriver: true });
    animacao.start();
    return () => animacao.stop();
  }, [reduzir, entrada, indice]);
  const transform = [
    { translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [giro ? 18 : 16, 0] }) },
    ...(giro ? [{ rotate: entrada.interpolate({ inputRange: [0, 1], outputRange: [`${giro}deg`, '0deg'] }) }] : []),
  ];
  return <Animated.View testID={testID} style={[estilo, { opacity: entrada, transform }]}>{children}</Animated.View>;
}

/** A inclinação de partida da pilha leve, alternando o lado (como `:nth-child(even)` da web). */
export const giroDaPilha = (indice: number) => (indice % 2 ? 2 : -2);

/**
 * Divisória de dentro do bilhete: tracejado claro de 1,5 (#C7CBE6), como as linhas da fita impressa e
 * `border-top: 1.5px dashed #c7cbe6` na web. Em SVG porque o iOS não desenha borda tracejada de um lado só.
 * `noTopo` cola a linha no alto do bloco pai (sem ocupar lugar), como a borda de cima da web.
 */
export function Tracejado({ noTopo = false }: { noTopo?: boolean }) {
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
      style={noTopo ? estilosContas.tracejadoNoTopo : estilosContas.tracejado}>
      <Svg width="100%" height={1.5}><Line x1="0" y1="0.75" x2="100%" y2="0.75" stroke="#C7CBE6" strokeWidth={1.5} strokeDasharray="6 4" /></Svg>
    </View>
  );
}

export const estilosContas = StyleSheet.create({
  tracejado: { height: 1.5 },
  tracejadoNoTopo: { position: 'absolute', top: 0, left: 0, right: 0, height: 1.5 },
  /** O cartão como bilhete: contorno de 2 e degrau de 5 na tinta, raio 22 (.bilhete da web). */
  bilhete: { borderWidth: 2, borderColor: cores.tinta, borderRadius: 22, backgroundColor: cores.fundo, boxShadow: `0 5px 0 ${cores.tinta}` },
  /** Item de lista como bilhete menor (pilha leve): contorno de 2, degrau de 3, raio 16. */
  pilha: { borderWidth: 2, borderColor: cores.tinta, borderRadius: 16, backgroundColor: cores.fundo, boxShadow: `0 3px 0 ${cores.tinta}` },
  /** Opção escolhida (quem pode ver, motivo): fundo ouro claro, contorno na tinta. */
  opcaoMarcada: { borderColor: cores.tinta, backgroundColor: '#FFF6DB' },
  /** O rótulo de seção no olho mono (12/16, 700, caixa alta, 0,14em), como .perfil-secao__titulo na web. */
  olhoSecao: { fontFamily: fontes.mono, fontWeight: '700', fontSize: 12, lineHeight: 16, letterSpacing: 1.68, textTransform: 'uppercase', color: cores.tintaSuave },
});
