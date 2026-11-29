import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ritmoDaLetra, trechoDecodificando } from '@studoo/contratos';
import { Olho, Picote } from './fita';
import { useMovimentoReduzido } from './interface';
import { Stu } from './mascote';
import { mensagens } from './mensagens';
import { cores, fontes } from './tema';

/*
 * Fita (docs/ui/DIRECAO-FITA.md §3 e §4, M4 e M9), a criação ao vivo como impressora, igual a src/app/impressora.tsx:
 * a fenda na tinta com a luz verde e o olho "Imprimindo · lição N", o papel que desce uma linha por lição (mola 305/33),
 * em mono, com o recorte em zigue-zague; a lição da vez letra a letra, num ritmo irregular, com o trecho decodificando;
 * embaixo, o contador grande das lições prontas e o Stu da impressora. Com movimento reduzido, cada lição sai já impressa.
 * Só a montagem: com a proposta pronta, a tela volta ao mapa. O som e o anúncio de cada lição continuam com a fila da geração.
 */

type Fluxo = { titulo: string; licoes: string[] };

export function ImpressoraDaCriacao({ fluxos }: { fluxos: readonly Fluxo[] }) {
  const reduzir = useMovimentoReduzido();
  const { height } = useWindowDimensions();
  const linhas = fluxos.flatMap((fluxo, parte) => fluxo.licoes.map((titulo, licao) => ({ titulo, parte, novaParte: licao === 0, tituloDaParte: fluxo.titulo })));
  const [impressas, setImpressas] = useState(0);
  const [letras, setLetras] = useState(0);
  const atual = linhas[impressas];

  useEffect(() => {
    if (!atual || reduzir === null) return;
    const terminar = () => { setLetras(0); setImpressas(impressas + 1); };
    if (reduzir) { terminar(); return; }
    let digitadas = 0;
    let relogio: ReturnType<typeof setTimeout>;
    const passo = () => {
      digitadas += 1;
      setLetras(digitadas);
      relogio = setTimeout(digitadas < atual.titulo.length ? passo : terminar, digitadas < atual.titulo.length ? ritmoDaLetra(atual.titulo, digitadas) : 160);
    };
    relogio = setTimeout(passo, 120);
    return () => clearTimeout(relogio);
  }, [impressas, atual?.titulo, reduzir]);

  return (
    // A mesma altura do palco da web (a tela menos a faixa e o rodapé): o contador fica no pé, como lá.
    <View style={[criacaoEstilos.impressora, { minHeight: Math.max(0, height - 330) }]}>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={criacaoEstilos.fendaFora}>
          <View style={criacaoEstilos.fenda}>
            <Luz reduzir={reduzir !== false} />
            <Olho cor="#C9D2FF">{mensagens.geracao.imprimindo(Math.min(impressas + 1, Math.max(linhas.length, 1)))}</Olho>
            <View style={criacaoEstilos.fendaRisco} />
          </View>
        </View>
        <View style={criacaoEstilos.papel}>
          {linhas.slice(0, impressas + 1).map((linha, indice) => (
            <LinhaDoPapel key={`${linha.parte}-${indice}`} reduzir={reduzir !== false} ultima={indice === impressas && impressas < linhas.length}>
              {linha.novaParte && linha.parte > 0 && <Picote recuo={18} corDoFuro={cores.papel} estilo={criacaoEstilos.picote} />}
              {linha.novaParte && <Olho estilo={criacaoEstilos.parte}>{mensagens.trilha.parte(linha.parte + 1)}{linha.tituloDaParte ? ` · ${linha.tituloDaParte}` : ''}</Olho>}
              <View style={[criacaoEstilos.item, indice < impressas && !linhas[indice + 1]?.novaParte && criacaoEstilos.itemTracejado]}>
                <Text style={criacaoEstilos.numero}>{String(indice + 1).padStart(2, '0')}</Text>
                {indice === impressas ? <Escrevendo titulo={linha.titulo} letras={letras} reduzir={reduzir !== false} />
                  : <Text style={criacaoEstilos.titulo}>{linha.titulo}</Text>}
                <Text style={criacaoEstilos.visto}>{indice < impressas ? '✓' : ''}</Text>
              </View>
            </LinhaDoPapel>
          ))}
          {impressas >= linhas.length && (
            <View style={criacaoEstilos.item}>
              <Text style={criacaoEstilos.numero}>{String(linhas.length + 1).padStart(2, '0')}</Text>
              <View style={criacaoEstilos.vazio} />
            </View>
          )}
          <Recorte />
        </View>
      </View>
      <View style={criacaoEstilos.contador}>
        <View>
          <Olho>{mensagens.geracao.licoesProntas}</Olho>
          <Text importantForAccessibility="no" style={criacaoEstilos.numeroGrande}>{impressas}</Text>
        </View>
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Stu nome="stu-impressora" tamanho={height <= 820 ? 96 : 120} animado="laco" />
        </View>
      </View>
    </View>
  );
}

/** A linha nova desce do papel com a mola 305/33 (M4); com movimento reduzido, já no lugar. */
function LinhaDoPapel({ children, reduzir, ultima }: { children: ReactNode; reduzir: boolean; ultima: boolean }) {
  const [descida] = useState(() => new Animated.Value(reduzir || !ultima ? 1 : 0));
  useEffect(() => {
    if (reduzir) { descida.setValue(1); return; }
    const mola = Animated.spring(descida, { toValue: 1, stiffness: 305, damping: 33, mass: 1, useNativeDriver: true });
    mola.start();
    return () => mola.stop();
  }, [descida, reduzir]);
  return (
    <Animated.View style={{ opacity: descida, transform: [{ translateY: descida.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

/** A lição da vez: as letras já impressas, algumas ainda em blocos sobre o ouro (M9), e o cursor. */
function Escrevendo({ titulo, letras, reduzir }: { titulo: string; letras: number; reduzir: boolean }) {
  return (
    <Text style={[criacaoEstilos.titulo, { color: cores.acao }]}>
      {trechoDecodificando(titulo, letras).map((pedaco, indice) => pedaco.bloco
        ? <Text key={indice} style={criacaoEstilos.bloco}>{pedaco.texto}</Text> : pedaco.texto)}
      {!reduzir && <Text style={criacaoEstilos.cursor}>▌</Text>}
    </Text>
  );
}

/** A luz verde da fenda, que respira enquanto imprime (parada com movimento reduzido). */
function Luz({ reduzir }: { reduzir: boolean }) {
  const [brilho] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduzir) { brilho.setValue(1); return; }
    const laco = Animated.loop(Animated.sequence([
      Animated.timing(brilho, { toValue: 0.55, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(brilho, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ]));
    laco.start();
    return () => laco.stop();
  }, [brilho, reduzir]);
  return <Animated.View style={[criacaoEstilos.luz, { opacity: brilho }]} />;
}

/** O recorte em zigue-zague embaixo do papel: dentes de 16, no branco do papel, como o ::after da web. */
function Recorte() {
  const [largura, setLargura] = useState(0);
  const dentes = Math.ceil(largura / 16);
  let caminho = 'M0 0';
  for (let i = 0; i < dentes; i += 1) caminho += ` L${i * 16 + 8} 8 L${(i + 1) * 16} 0`;
  return (
    <View pointerEvents="none" style={criacaoEstilos.recorte} onLayout={(evento) => setLargura(evento.nativeEvent.layout.width)}>
      {largura > 0 && <Svg width={largura} height={10}><Path d={`${caminho} L${largura} 0 Z`} fill={cores.fundo} /></Svg>}
    </View>
  );
}

const criacaoEstilos = StyleSheet.create({
  impressora: { justifyContent: 'space-between', paddingTop: 16, paddingBottom: 12 },
  fendaFora: { zIndex: 2, borderRadius: 16, backgroundColor: '#050C2E', paddingBottom: 6 },
  fenda: { height: 54, flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingTop: 13, paddingHorizontal: 20, borderRadius: 16, backgroundColor: cores.tinta },
  fendaRisco: { position: 'absolute', left: 22, right: 22, bottom: 12, height: 6, borderRadius: 6, backgroundColor: '#050C2E' },
  luz: { width: 10, height: 10, marginTop: 2, borderRadius: 5, backgroundColor: '#34D399', boxShadow: '0 0 10px #34D399' },
  papel: { zIndex: 1, marginTop: -16, marginHorizontal: 8, marginBottom: 16, paddingTop: 30, paddingBottom: 18, paddingHorizontal: 18,
    borderLeftWidth: 2, borderRightWidth: 2, borderColor: cores.tinta, backgroundColor: cores.fundo },
  picote: { marginTop: 8, marginBottom: 18 },
  parte: { paddingTop: 4, marginBottom: 4 },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 10 },
  itemTracejado: { borderBottomWidth: 1.5, borderStyle: 'dashed', borderColor: '#C7CBE6' },
  numero: { width: 30, color: cores.tinta, fontFamily: fontes.mono, fontWeight: '600', fontSize: 15, lineHeight: 20 },
  titulo: { flex: 1, color: cores.tinta, fontFamily: fontes.mono, fontWeight: '600', fontSize: 15, lineHeight: 20 },
  bloco: { color: cores.tinta, backgroundColor: cores.ouro },
  cursor: { color: cores.acao },
  visto: { width: 22, color: cores.sucesso, fontWeight: '800', fontSize: 15, lineHeight: 20, textAlign: 'center' },
  vazio: { height: 12, width: '70%', marginTop: 4, borderRadius: 3, backgroundColor: '#DADFF3' },
  recorte: { position: 'absolute', left: -2, right: -2, bottom: -9, height: 10 },
  contador: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, paddingTop: 8 },
  numeroGrande: { marginTop: 6, color: cores.tinta, fontFamily: fontes.titulo, fontWeight: '700', fontSize: 64, lineHeight: 64, letterSpacing: -3.2 },
});
