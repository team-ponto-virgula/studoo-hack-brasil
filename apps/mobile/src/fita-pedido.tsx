import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type LayoutRectangle } from 'react-native';
import { focoVisivel } from './foco';
import { Sobe } from './fita-contas';
import { Icone } from './icone';
import { estilos, useMovimentoReduzido } from './interface';
import { cores, fontes } from './tema';
import type { NomeIcone } from './trilha';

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
      {/* A amarela primeiro, como na web: o leitor de tela e o foco percorrem a amarela e depois a azul ("Surpreenda-me" no fim).
          A azul fica por baixo pelo zIndex (1 contra 2), não pela ordem. */}
      <Fita cor="amarela" ideias={amarela} desativada={desativada} topo={baixa ? 62 : 78} />
      <Fita cor="azul" ideias={azul} desativada={desativada} topo={baixa ? 86 : 104} />
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
        style={fitaEstilos.stu}>{stu(baixa ? 72 : 88)}</View>
    </View>
  );
}

function Fita({ cor, ideias, desativada, topo }: { cor: 'amarela' | 'azul'; ideias: IdeiaNaFita[]; desativada: boolean; topo: number }) {
  const reduzir = useMovimentoReduzido();
  const azul = cor === 'azul';
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const [largura, setLargura] = useState(0);
  const [foco, setFoco] = useState<LayoutRectangle | null>(null);
  const deslocamento = foco ? Math.max(0, foco.x + (foco.width - largura) / 2) : null;
  useEffect(() => {
    if (deslocamento !== null) rolagem.current?.scrollTo({ x: deslocamento, animated: false });
  }, [deslocamento]);
  const volta = (oculta: boolean) => (
    <View style={fitaEstilos.volta} importantForAccessibility={oculta ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={oculta}>
      {ideias.map((ideia) => <IdeiaDaFita key={ideia.texto} ideia={ideia} azul={azul} desativada={desativada} oculta={oculta} aoFocar={setFoco} />)}
    </View>
  );
  return (
    <View onLayout={e => setLargura(e.nativeEvent.layout.width)} style={[fitaEstilos.fita,
      { top: topo, zIndex: azul ? 1 : 2, backgroundColor: azul ? cores.acao : cores.ouro, transform: [{ rotate: azul ? '-6deg' : '4deg' }] },
      foco && { left: 0, right: 0, zIndex: 4, transform: [] }]}>
      {/* Com movimento reduzido, a fita para e rola com o dedo; a segunda volta, que só emendava o letreiro, sai. */}
      {reduzir === false ? <Letreiro reverso={azul} foco={deslocamento} duas={volta(false)} copia={volta(true)} />
        : <ScrollView ref={rolagem} horizontal showsHorizontalScrollIndicator={false}>{volta(false)}</ScrollView>}
    </View>
  );
}

/** Duas voltas iguais andam uma largura e recomeçam sem emenda; a azul vai ao contrário. O toque para a fita. */
function Letreiro({ reverso, foco, duas, copia }: { reverso: boolean; foco: number | null; duas: ReactNode; copia: ReactNode }) {
  const [largura, setLargura] = useState(0);
  const [x] = useState(() => new Animated.Value(0));
  const posicao = useRef(0);
  const parada = useRef(false);
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);
  const andar = useRef(() => {});
  andar.current = () => {
    if (!largura || parada.current || foco !== null) return;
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
    const inicio = reverso ? -largura : 0;
    posicao.current = foco === null ? inicio : -foco;
    x.setValue(posicao.current);
    andar.current();
    return () => {
      x.stopAnimation();
      parada.current = false;
      if (relogio.current) clearTimeout(relogio.current);
    };
  }, [largura, reverso, x, foco]);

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
function IdeiaDaFita({ ideia, azul, desativada, oculta, aoFocar }: {
  ideia: IdeiaNaFita; azul: boolean; desativada: boolean; oculta: boolean; aoFocar: (layout: LayoutRectangle | null) => void;
}) {
  const [focado, setFocado] = useState(false);
  const medida = useRef<LayoutRectangle | null>(null);
  const cor = ideia.escolhida ? cores.tinta : azul ? cores.fundo : cores.tinta;
  return (
    <View style={fitaEstilos.item} onLayout={e => {
      medida.current = e.nativeEvent.layout;
      if (focado) aoFocar(medida.current);
    }}>
      <Pressable testID={oculta ? undefined : ideia.testID} accessibilityRole="button" accessibilityState={{ selected: Boolean(ideia.escolhida), disabled: desativada }}
        accessible={!oculta} focusable={!oculta && !desativada} tabIndex={oculta || desativada ? -1 : 0} disabled={desativada} onPress={ideia.acao}
        onFocus={() => {
          if (oculta || !focoVisivel()) return;
          setFocado(true);
          aoFocar(medida.current);
        }}
        onBlur={() => { setFocado(false); aoFocar(null); }}
        style={({ pressed }) => [fitaEstilos.ideia, ideia.escolhida && { backgroundColor: cores.fundo }, desativada && { opacity: 0.6 },
          pressed && { transform: [{ translateY: 1 }] }, focado && estilos.foco]}>
        <Text numberOfLines={1} style={[fitaEstilos.ideiaTexto, { color: cor }]}>{ideia.texto}</Text>
      </Pressable>
      <Text importantForAccessibility="no" accessibilityElementsHidden style={[fitaEstilos.estrela, { color: azul ? cores.fundo : cores.tinta }]}>✦</Text>
    </View>
  );
}

/**
 * Uma saída de "Outros caminhos" no pé do pedido (.pedido-novo > .por-link__abrir da web): bilhete-faixa com o ícone numa caixinha
 * lavanda na tinta, o rótulo em tinta 800 e a seta mono; contorno de 2 e degrau de 4 na tinta, alvo de 58. Sobe em sequência
 * (`indice`, 80 ms entre peças); com movimento reduzido, já está no lugar. O leitor de tela ouve só o rótulo (a seta é desenho).
 */
export function FaixaDeCaminho({ icone, rotulo, desativado, acao, testID, indice }: {
  icone: NomeIcone; rotulo: string; desativado: boolean; acao: () => void; testID: string; indice: number;
}) {
  const [focado, setFocado] = useState(false);
  return (
    <Sobe indice={indice}>
      <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={rotulo} accessibilityState={{ disabled: desativado }}
        disabled={desativado} onPress={acao} onFocus={() => setFocado(focoVisivel())} onBlur={() => setFocado(false)}
        style={({ pressed }) => [fitaEstilos.caminho, pressed && fitaEstilos.caminhoApertado, focado && estilos.foco]}>
        <View style={fitaEstilos.caminhoIcone}><Icone nome={icone} tamanho={18} cor={cores.tinta} /></View>
        <Text style={[fitaEstilos.caminhoTexto, desativado && { color: cores.tintaSuave }]}>{rotulo}</Text>
        <Text style={fitaEstilos.caminhoSeta} accessible={false} importantForAccessibility="no">→</Text>
      </Pressable>
    </Sobe>
  );
}

const fitaEstilos = StyleSheet.create({
  caminho: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingVertical: 8, paddingLeft: 8, paddingRight: 16,
    borderWidth: 2, borderColor: cores.tinta, borderRadius: 16, backgroundColor: cores.fundo, boxShadow: `0 4px 0 ${cores.tinta}` },
  caminhoApertado: { transform: [{ translateY: 2 }], boxShadow: `0 2px 0 ${cores.tinta}` },
  // Lavanda da Fita (--lavanda da web; não há token no app).
  caminhoIcone: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: cores.tinta, borderRadius: 10,
    backgroundColor: '#E9E7FF' },
  caminhoTexto: { flex: 1, color: cores.tinta, fontFamily: fontes.corpo, fontWeight: '800', fontSize: 16, lineHeight: 22 },
  caminhoSeta: { color: cores.tinta, fontFamily: fontes.mono, fontWeight: '700', fontSize: 18, lineHeight: 22 },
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
