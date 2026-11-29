import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, Line, Pattern, Polygon, Rect } from 'react-native-svg';
import type { AutoAvaliacao } from '@studoo/contratos';
import { Olho, Picote } from './fita';
import { degrauFora } from './interface';
import { mensagens } from './mensagens';
import { useMovimentoReduzido } from './movimento';
import { cores, fontes } from './tema';

/*
 * Fita na aula e na conclusão (docs/ui/DIRECAO-FITA.md §3 e §4), as mesmas peças de src/app/fita-aula.css na web: o fio de
 * contas do topo, o carimbo gentil da errada (M7), o bilhete do painel de retorno e o recibo da conclusão (M8).
 * Com movimento reduzido, tudo já aparece no estado final.
 */

/** Âmbar claro da opção errada e azul-claro da marcada (os mesmos da web: #fff6ea, #dfe8ff), e o verde claro da certa. */
export const CORES_FITA_AULA = { errada: '#FFF6EA', marcada: '#DFE8FF', certa: '#E3F6EA', pontilhado: '#9AA0C2', textoRetorno: '#2B3563' };

/**
 * O fio de contas (Thread Stepper) no lugar da barra: uma conta por etapa, as feitas na tinta, a atual em ouro (verde depois
 * do acerto) e as próximas vazias, ligadas por fio tracejado. A conta nova acende com mola viva, como a web (aula-conta).
 */
export function FioDeContas({ total, atual, revisao = false, certa = false }: { total: number; atual: number; revisao?: boolean; certa?: boolean }) {
  const reduzir = useMovimentoReduzido();
  const [acender] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduzir !== false) { acender.setValue(1); return; }
    acender.setValue(0.5);
    const animacao = Animated.spring(acender, { toValue: 1, stiffness: 622, damping: 17, mass: 1, delay: 160, useNativeDriver: true });
    animacao.start();
    return () => animacao.stop();
  }, [atual, reduzir, acender]);
  return (
    <View testID="fio-de-contas" style={estilosFitaAula.fio} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {Array.from({ length: total }, (_, numero) => {
        const feita = revisao || numero < atual;
        const eAtual = !revisao && numero === atual;
        return (
          <Fragment key={numero}>
            {numero > 0 && (revisao || numero <= atual
              ? <View style={estilosFitaAula.fioCheio} />
              : <View style={estilosFitaAula.fioVazio}>
                <Svg width="100%" height={3}><Line x1="0" y1="1.5" x2="100%" y2="1.5" stroke={cores.tinta} strokeWidth={2.5} strokeDasharray="4 4" /></Svg>
              </View>)}
            {eAtual
              ? <Animated.View style={[estilosFitaAula.conta, estilosFitaAula.contaAtual, certa && { backgroundColor: cores.sucessoClaro }, { transform: [{ scale: acender }] }]} />
              : <View style={[estilosFitaAula.conta, feita && { backgroundColor: cores.tinta }]} />}
          </Fragment>
        );
      })}
    </View>
  );
}

/**
 * M7, o carimbo gentil: contorno âmbar, girado, com o texto de erro. Cai de 1,6× a -12° até 1× a -6° com mola viva (622/17).
 * Enfeite: o leitor de tela já ouve "Resposta incorreta" no painel. `estilo` posiciona (por padrão, no canto de cima à direita).
 */
export function Carimbo({ texto, estilo }: { texto: string; estilo?: StyleProp<ViewStyle> }) {
  const reduzir = useMovimentoReduzido();
  const [queda] = useState(() => new Animated.Value(reduzir === false ? 0 : 1));
  useEffect(() => {
    if (reduzir !== false) { queda.setValue(1); return; }
    const animacao = Animated.spring(queda, { toValue: 1, stiffness: 622, damping: 17, mass: 1, useNativeDriver: true });
    animacao.start();
    return () => animacao.stop();
  }, [reduzir, queda]);
  return (
    <Animated.View testID="carimbo" pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
      style={[estilosFitaAula.carimbo, estilo, {
        opacity: queda.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
        transform: [
          { scale: queda.interpolate({ inputRange: [0, 1], outputRange: [1.6, 1] }) },
          { rotate: queda.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '-6deg'] }) },
        ],
      }]}>
      <Text numberOfLines={1} style={estilosFitaAula.carimboTexto}>{texto}</Text>
    </Animated.View>
  );
}

/** O tremor de 2 px no bilhete quando o carimbo bate (170 ms depois de cair). Devolve o translateX. */
export function useTremorDoCarimbo(ativo: boolean) {
  const reduzir = useMovimentoReduzido();
  const [x] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!ativo || reduzir !== false) { x.setValue(0); return; }
    const passo = (valor: number) => Animated.timing(x, { toValue: valor, duration: 60, easing: Easing.out(Easing.quad), useNativeDriver: true });
    const animacao = Animated.sequence([Animated.delay(170), passo(-2), passo(2), passo(-1), passo(0)]);
    animacao.start();
    return () => animacao.stop();
  }, [ativo, reduzir, x]);
  return x;
}

/**
 * O painel de retorno como bilhete: branco, contorno de 2,5 e degrau de 5 na tinta, com a faixa de 10 no alto (ouro na
 * errada, verde na certa), como .aula-rodape[data-retorno] .aula-rodape__conteudo na web.
 */
export function BilheteDoRetorno({ certa, children, estilo }: { certa: boolean; children: ReactNode; estilo?: StyleProp<ViewStyle> }) {
  return (
    <View testID="bilhete-do-retorno" style={[degrauFora(5, 22, cores.tinta), estilosFitaAula.bilheteFora]}>
      <View style={[estilosFitaAula.bilhete, estilo]}>
        <View style={[estilosFitaAula.faixa, { backgroundColor: certa ? cores.sucessoClaro : cores.ouro }]} />
        {children}
      </View>
    </View>
  );
}

/** Número que rola de zero até o valor em 600 ms (M8), `atraso` depois de montar; com movimento reduzido, já no valor. */
export function NumeroRolando({ valor, formatar, atraso = 0 }: { valor: number; formatar: (valor: number) => string; atraso?: number }) {
  const reduzir = useMovimentoReduzido();
  const [atual, setAtual] = useState(reduzir === false ? 0 : valor);
  // Rola uma vez só: o segundo plano conta como movimento reduzido, e a volta ao app não pode recomeçar a contagem do zero.
  const rolou = useRef(false);
  useEffect(() => {
    // Com movimento reduzido (ou se a preferência mudar no meio: a limpeza abaixo para a contagem), o valor final na hora.
    if (reduzir !== false || rolou.current) { rolou.current = true; setAtual(valor); return; }
    const progresso = new Animated.Value(0);
    const ouvinte = progresso.addListener(({ value }) => setAtual(Math.round(valor * value)));
    const animacao = Animated.timing(progresso, { toValue: 1, duration: 600, delay: atraso, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    animacao.start(({ finished }) => { if (finished) rolou.current = true; });
    return () => { animacao.stop(); progresso.removeListener(ouvinte); };
  }, [valor, atraso, reduzir]);
  return <>{formatar(atual)}</>;
}

/** Uma linha do recibo: rótulo em mono, os pontos e o valor (só o que a lição teve). */
export function LinhaDoRecibo({ rotulo, children, testID }: { rotulo: string; children: ReactNode; testID?: string }) {
  return (
    <View testID={testID} style={estilosFitaAula.linha} accessible>
      <Text style={estilosFitaAula.linhaRotulo}>{rotulo}</Text>
      <View style={estilosFitaAula.pontilhado} />
      <Text style={estilosFitaAula.linhaValor}>{children}</Text>
    </View>
  );
}

/** O código de barras de enfeite no pé do recibo (o mesmo desenho do gradiente da web: 2, 3 e 1 de traço). */
export function CodigoDeBarras() {
  const id = useId().replace(/:/g, '');
  return (
    <View style={estilosFitaAula.barras} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Svg width="100%" height={34}>
        <Defs>
          <Pattern id={`barras-${id}`} patternUnits="userSpaceOnUse" width={13} height={34}>
            <Rect x={0} y={0} width={2} height={34} fill={cores.tinta} />
            <Rect x={4} y={0} width={3} height={34} fill={cores.tinta} />
            <Rect x={9} y={0} width={1} height={34} fill={cores.tinta} />
          </Pattern>
        </Defs>
        <Rect x={0} y={0} width="100%" height={34} fill={`url(#barras-${id})`} />
      </Svg>
    </View>
  );
}

/** A borda serrilhada do recibo (dentes de 14), em cima ou embaixo. */
function Serrilha({ cor, lado }: { cor: string; lado: 'cima' | 'baixo' }) {
  const id = useId().replace(/:/g, '');
  return (
    <Svg width="100%" height={7} style={lado === 'cima' ? estilosFitaAula.serrilhaCima : estilosFitaAula.serrilhaBaixo}>
      <Defs>
        <Pattern id={`serrilha-${lado}-${id}`} patternUnits="userSpaceOnUse" width={14} height={7}>
          <Polygon points={lado === 'cima' ? '0,7 7,0 14,7' : '0,0 7,7 14,0'} fill={cor} />
        </Pattern>
      </Defs>
      <Rect x={0} y={0} width="100%" height={7} fill={`url(#serrilha-${lado}-${id})`} />
    </Svg>
  );
}

/**
 * O recibo da conclusão (s6-b): papel branco picotado, inclinado 1,2°, com as bordas serrilhadas e o degrau na tinta (a mesma
 * forma, deslocada 5 × 6, atrás). M8: sai da fenda de baixo para cima em 520 ms (a borda de baixo do lugar dele é a fenda:
 * o que ainda não saiu fica escondido). `acima` é o que fica por cima do recibo, sem ser cortado (o Stu).
 */
export function Recibo({ children, acima, alturaAcima = 0, testID }: { children: ReactNode; acima?: ReactNode; alturaAcima?: number; testID?: string }) {
  const reduzir = useMovimentoReduzido();
  const [saida] = useState(() => new Animated.Value(reduzir === false ? 0 : 1));
  const [altura, setAltura] = useState(0);
  useEffect(() => {
    if (reduzir !== false) { saida.setValue(1); return; }
    if (!altura) return;
    const animacao = Animated.timing(saida, { toValue: 1, duration: 520, delay: 80, easing: Easing.bezier(0.2, 0.8, 0.3, 1), useNativeDriver: true });
    animacao.start();
    return () => animacao.stop();
  }, [reduzir, saida, altura]);
  return (
    <View testID={testID} style={estilosFitaAula.reciboLugar}>
      <View style={[estilosFitaAula.fenda, { paddingTop: alturaAcima }]}>
        <Animated.View onLayout={(evento) => setAltura(evento.nativeEvent.layout.height)}
          style={{ transform: [{ translateY: saida.interpolate({ inputRange: [0, 1], outputRange: [Math.max(1, altura) * 0.62, 0] }) }, { rotate: '1.2deg' }] }}>
          <View style={estilosFitaAula.reciboSombra} pointerEvents="none">
            <Serrilha cor={cores.tinta} lado="cima" />
            <View style={{ flex: 1, backgroundColor: cores.tinta }} />
            <Serrilha cor={cores.tinta} lado="baixo" />
          </View>
          <Serrilha cor={cores.fundo} lado="cima" />
          {/* Sem nada por cima (a primeira vitória tem o cabeçalho próprio), sem o respiro de 62 do Stu. */}
          <View style={[estilosFitaAula.recibo, !acima && estilosFitaAula.reciboSemAcima]}>{children}</View>
          <Serrilha cor={cores.fundo} lado="baixo" />
        </Animated.View>
      </View>
      {acima && <View style={estilosFitaAula.reciboAcima} pointerEvents="none">{acima}</View>}
    </View>
  );
}

/** Tempo como 1:05 (o mesmo formato da conclusão). */
const formatarTempo = (segundos: number) => `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;

/**
 * O recibo da conclusão inteiro (s6-b), como .conclusao-recibo da web: a cabeça (título e nome), as linhas pontilhadas só do
 * que a lição teve (tempo e acertos rolando, etapas, prática, ponte), o picote, a próxima lição (ou o resumo da trilha) e o
 * código de barras; o Stu fica por cima, sem ser cortado pela fenda.
 */
export function ReciboDaConclusao({ cabeca, stu, alturaDoStu, resumo, legenda, proxima, resumoDaTrilha }: {
  cabeca: ReactNode;
  stu?: ReactNode;
  alturaDoStu: number;
  resumo?: { segundos: number; acertosDePrimeira: number; exercicios: number; etapas: number; pratica?: AutoAvaliacao; ponteConstruida?: boolean };
  legenda?: string;
  proxima?: string;
  resumoDaTrilha?: string;
}) {
  const textos = mensagens.licao.resumo;
  return (
    <Recibo testID="recibo-conclusao" acima={stu} alturaAcima={Math.max(0, alturaDoStu - 46)}>
      {cabeca}
      {legenda && <Olho estilo={estilosFitaAula.legenda}>{legenda}</Olho>}
      {resumo && (
        <View testID="numeros-licao" style={estilosFitaAula.linhas} accessible
          accessibilityLabel={`${textos.titulo}: ${textos.tempo} ${formatarTempo(resumo.segundos)}, ${textos.acerto} ${textos.acertos(resumo.acertosDePrimeira, resumo.exercicios)}, ${textos.etapas} ${textos.etapasFeitas(resumo.etapas)}${resumo.pratica ? `, ${textos.pratica} ${mensagens.licao.pratica.opcoes[resumo.pratica]}` : ''}${resumo.ponteConstruida ? `, ${textos.ponte} ${textos.ponteAtravessada}` : ''}`}>
          <LinhaDoRecibo rotulo={textos.tempo}><NumeroRolando valor={resumo.segundos} formatar={formatarTempo} atraso={360} /></LinhaDoRecibo>
          <LinhaDoRecibo rotulo={textos.acerto}>
            <NumeroRolando valor={resumo.acertosDePrimeira} formatar={(valor) => textos.acertos(valor, resumo.exercicios)} atraso={440} />
          </LinhaDoRecibo>
          <LinhaDoRecibo rotulo={textos.etapas}>{textos.etapasFeitas(resumo.etapas)}</LinhaDoRecibo>
          {resumo.pratica && <LinhaDoRecibo rotulo={textos.pratica}>{mensagens.licao.pratica.opcoes[resumo.pratica]}</LinhaDoRecibo>}
          {resumo.ponteConstruida && <LinhaDoRecibo rotulo={textos.ponte}>{`${textos.ponteAtravessada} ✓`}</LinhaDoRecibo>}
        </View>
      )}
      <Picote recuo={22} estilo={estilosFitaAula.picote} />
      {resumoDaTrilha
        ? <Text style={estilosFitaAula.proxima}>{resumoDaTrilha}</Text>
        : proxima && <Text style={estilosFitaAula.proxima}>{`${mensagens.trilha.proxima} → ${proxima}`}</Text>}
      <CodigoDeBarras />
    </Recibo>
  );
}

export const estilosFitaAula = StyleSheet.create({
  legenda: { marginTop: 16, marginBottom: -8, textAlign: 'center' },
  linhas: { marginTop: 16 },
  picote: { marginTop: 14, marginBottom: 12 },
  proxima: { color: cores.tinta, fontFamily: fontes.mono, fontWeight: '700', fontSize: 13, lineHeight: 18, letterSpacing: 0.5, textAlign: 'center', textTransform: 'uppercase' },
  fio: { height: 20, flexDirection: 'row', alignItems: 'center' },
  conta: { width: 14, height: 14, borderRadius: 7, borderWidth: 2.5, borderColor: cores.tinta, backgroundColor: cores.fundo },
  contaAtual: { width: 20, height: 20, borderRadius: 10, backgroundColor: cores.ouro },
  fioCheio: { flex: 1, minWidth: 4, height: 2.5, backgroundColor: cores.tinta },
  fioVazio: { flex: 1, minWidth: 4, height: 3, justifyContent: 'center' },
  carimbo: { position: 'absolute', zIndex: 2, top: -14, right: 10, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 2.5, borderColor: '#9A5B00',
    borderRadius: 8, backgroundColor: 'rgba(255, 246, 234, 0.94)' },
  carimboTexto: { color: '#9A5B00', fontFamily: fontes.mono, fontWeight: '900', fontSize: 11, lineHeight: 14, letterSpacing: 1.1, textTransform: 'uppercase' },
  bilheteFora: { alignSelf: 'stretch' },
  bilhete: { gap: 6, paddingTop: 22, paddingHorizontal: 18, paddingBottom: 12, borderWidth: 2.5, borderColor: cores.tinta, borderRadius: 22,
    backgroundColor: cores.fundo, overflow: 'hidden' },
  faixa: { position: 'absolute', top: 0, left: 0, right: 0, height: 10, borderBottomWidth: 2.5, borderBottomColor: cores.tinta },
  reciboLugar: { alignSelf: 'center', width: '100%', maxWidth: 340 },
  // A fenda corta o que ainda não saiu: 18 embaixo para a serrilha, o degrau e a inclinação; 10 nos lados.
  fenda: { overflow: 'hidden', paddingHorizontal: 10, paddingBottom: 18 },
  reciboAcima: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
  recibo: { paddingTop: 62, paddingHorizontal: 22, paddingBottom: 22, backgroundColor: cores.fundo },
  // Sem o Stu por cima, só o nome da lição no alto: 22, o respiro dos lados.
  reciboSemAcima: { paddingTop: 22 },
  reciboSombra: { position: 'absolute', top: 6, left: 5, right: -5, bottom: -6 },
  serrilhaCima: { marginBottom: -1 },
  serrilhaBaixo: { marginTop: -1 },
  linha: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, paddingVertical: 5 },
  linhaRotulo: { color: cores.tinta, fontFamily: fontes.mono, fontWeight: '600', fontSize: 14, lineHeight: 20, textTransform: 'uppercase' },
  pontilhado: { flex: 1, minWidth: 12, marginBottom: 5, borderBottomWidth: 2, borderStyle: 'dotted', borderColor: '#9AA0C2' },
  linhaValor: { color: cores.tinta, fontFamily: fontes.mono, fontWeight: '800', fontSize: 14, lineHeight: 20, textTransform: 'uppercase', textAlign: 'right' },
  barras: { height: 34, marginTop: 12, marginHorizontal: 30 },
});
