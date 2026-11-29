import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, Path, Text as SvgText, TextPath } from 'react-native-svg';
import { Olho } from './fita';
import { Icone } from './icone';
import { degrauFora, useMovimentoReduzido } from './interface';
import { mensagens } from './mensagens';
import { cores, fontes } from './tema';
import { selosDoNo, type NoCaminho } from './trilha';

/*
 * Direção Fita (docs/ui/DIRECAO-FITA.md §3), o mapa da trilha e Minhas trilhas no app, iguais à web (src/ui/caminho.tsx
 * com src/app/fita-trilha.css, e a pilha da seção de planos de src/app/estudo.tsx):
 * - a fita: faixa azul larga na tinta, em zigue-zague na metade esquerda, com o assunto impresso ao longo dela (TextPath);
 * - os nós: círculo branco com contorno de 3 na tinta e o número; feito em ouro com o visto; à frente, tracejado;
 * - as legendas à direita (olho "LIÇÃO 0X" e título) e a etiqueta-bilhete da atual, inclinada 2°, presa por um cordão;
 * - a parte nova como fio na tinta com o olho mono;
 * - a pilha: o próximo passo em azul na frente e as outras trilhas atrás, inclinadas ±3°, em ouro e lavanda.
 */

/** A coluna dos nós ocupa 54% da largura do mapa (--coluna: 54cqw na web); as legendas começam 14 depois dela. */
export const COLUNA_DA_FITA = 54;
/** O nó da Fita: 60 (a atual, 70); a web usa --lente-base: 60px e --lente: 70px na atual. */
export const LENTE_DA_FITA = 60;
export const LENTE_ATUAL_DA_FITA = 70;

/** Posição do nó na Fita, em % da largura do mapa: alterna entre as duas bordas da coluna (24% e 76% dela), como a web. */
export function posicaoNaFita(indice: number) {
  return (COLUNA_DA_FITA * (indice % 2 ? 76 : 24)) / 100;
}

/** O começo da coluna das legendas e da etiqueta, em px. */
export function inicioDasLegendas(largura: number) {
  return (largura * COLUNA_DA_FITA) / 100 + 14;
}

/**
 * Os espaços entre as linhas na Fita (as legendas ficam ao lado do nó, não embaixo), os mesmos padding-bottom de
 * fita-trilha.css (alvo B, passo perto de 140): 64; antes da atual, 80; na atual, 76; no fim de uma parte, 84 (100 antes
 * da atual e 84 na atual; o olho da parte nova vai na legenda da linha seguinte).
 */
export function espacoNaFita(no: NoCaminho, seguinte: NoCaminho | undefined, fimDoTrecho: boolean, comStu = false) {
  const atual = no.estado === 'atual';
  const antesDaAtual = seguinte?.estado === 'atual';
  let espaco = 64;
  if (fimDoTrecho) espaco = atual ? 84 : antesDaAtual ? 100 : 84;
  else if (antesDaAtual) espaco = 80;
  else if (atual) espaco = 76;
  // A linha com o Stu embaixo da legenda (150; 176 no fim de uma parte), como .caminho-no:has(> .caminho-stu-fita) da web.
  if (comStu) espaco = Math.max(espaco, fimDoTrecho ? 176 : 150);
  // Na prévia, o resumo da lição entra na legenda.
  if (no.estado === 'previa' && no.resumo) espaco += 30;
  return espaco + (selosDoNo(no).length > 0 ? 24 : 0);
}

type Ponto = { x: number; y: number };

/** A curva da fita: tangentes verticais entre os centros dos nós (o zigue-zague), saindo de `inicio` (no alto do mapa). */
export function tracadoDaFita(pontos: readonly Ponto[], fim: Ponto | null, inicio: number) {
  const [primeiro] = pontos;
  let d = `M${primeiro.x} ${inicio}L${primeiro.x} ${primeiro.y}`;
  const todos = fim ? [...pontos, fim] : pontos;
  for (let i = 1; i < todos.length; i += 1) {
    const a = todos[i - 1];
    const b = todos[i];
    const meio = (b.y - a.y) / 2;
    d += `C${a.x} ${a.y + meio} ${b.x} ${b.y - meio} ${b.x} ${b.y}`;
  }
  return d;
}

/** O comprimento da curva (amostrada), para a fita se desenhar com o tracejado do tamanho dela. */
function comprimentoDaFita(pontos: readonly Ponto[], fim: Ponto | null, inicio: number) {
  const todos = fim ? [...pontos, fim] : pontos;
  let total = Math.max(0, pontos[0].y - inicio);
  for (let i = 1; i < todos.length; i += 1) {
    const a = todos[i - 1];
    const b = todos[i];
    const meio = (b.y - a.y) / 2;
    let anterior = a;
    for (let passo = 1; passo <= 16; passo += 1) {
      const t = passo / 16;
      const u = 1 - t;
      const x = u * u * u * a.x + 3 * u * u * t * a.x + 3 * u * t * t * b.x + t * t * t * b.x;
      const y = u * u * u * a.y + 3 * u * u * t * (a.y + meio) + 3 * u * t * t * (b.y - meio) + t * t * t * b.y;
      total += Math.hypot(x - anterior.x, y - anterior.y);
      anterior = { x, y };
    }
  }
  return Math.ceil(total);
}

const PathAnimado = Animated.createAnimatedComponent(Path);

/**
 * A fita do mapa (M5): se desenha em 1,3 s, sem quique (o tracejado do tamanho da curva corre até 0), e o assunto aparece
 * junto. Com movimento reduzido ou sem a entrada, já desenhada. Os pontos vêm na conta da lista de lições; a fita começa
 * `acima` dela (34 abaixo do alto do mapa, como a web) e desce até `altura`.
 */
export function FitaDoMapa({ pontos: naLista, fim: fimNaLista, largura, altura, acima, assunto, entrada }: {
  pontos: readonly Ponto[];
  fim: Ponto | null;
  largura: number;
  altura: number;
  acima: number;
  assunto: string;
  entrada: boolean;
}) {
  const reduzir = useMovimentoReduzido();
  const pontos = naLista.map((ponto) => ({ x: ponto.x, y: ponto.y + acima }));
  const fim = fimNaLista && { x: fimNaLista.x, y: fimNaLista.y + acima };
  const inicio = Math.min(34, pontos[0].y);
  const comprimento = comprimentoDaFita(pontos, fim, inicio);
  const [desenho] = useState(() => new Animated.Value(entrada ? 0 : 1));
  useEffect(() => {
    if (reduzir === null) return;
    if (reduzir || !entrada) {
      desenho.setValue(1);
      return;
    }
    const animacao = Animated.timing(desenho, { toValue: 1, duration: 1300, delay: 80, easing: Easing.bezier(0.45, 0, 0.2, 1), useNativeDriver: false });
    animacao.start();
    return () => animacao.stop();
    // Só ao abrir o mapa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduzir]);
  const d = tracadoDaFita(pontos, fim, inicio);
  const deslocamento = desenho.interpolate({ inputRange: [0, 1], outputRange: [comprimento, 0] });
  return (
    <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
      style={{ position: 'absolute', left: 0, top: -acima, width: largura, height: altura + acima }}>
      <Svg width={largura} height={altura + acima}>
        <Defs><Path id="fita-trilho" d={d} /></Defs>
        <PathAnimado d={d} fill="none" stroke={cores.tinta} strokeWidth={64} strokeLinecap="round"
          strokeDasharray={[comprimento, comprimento]} strokeDashoffset={deslocamento} />
        <PathAnimado d={d} fill="none" stroke={cores.acao} strokeWidth={56} strokeLinecap="round"
          strokeDasharray={[comprimento, comprimento]} strokeDashoffset={deslocamento} />
        <SvgText fill="#FFFFFF" fontFamily={fontes.mono} fontWeight="700" fontSize={12} letterSpacing={2.2} dy={4.5}>
          <TextPath href="#fita-trilho" startOffset={96}>{assunto}</TextPath>
        </SvgText>
      </Svg>
    </View>
  );
}

/**
 * O nó da Fita (alvo B): número mono (ou visto, na feita, em ouro) num círculo branco cheio com contorno na tinta; a atual,
 * maior, com o anel duplo. À frente e na proposta, o mesmo círculo, sem tracejado (`firme` fica para a passagem da criação). A recém-concluída e a recém-liberada dão um pulo
 * (de 0,7 ou 0,84 até 1) e a concluída solta confete; com movimento reduzido, paradas.
 */
export function LenteDaFita({ no, numero, pressionado, firme = false, recem = false, liberada = false, atraso = 0, confete }: {
  no: NoCaminho;
  numero: number;
  pressionado: boolean;
  firme?: boolean;
  recem?: boolean;
  liberada?: boolean;
  atraso?: number;
  confete?: ReactNode;
}) {
  const reduzir = useMovimentoReduzido();
  const atual = no.estado === 'atual';
  const lente = atual ? LENTE_ATUAL_DA_FITA : LENTE_DA_FITA;
  const [escala] = useState(() => new Animated.Value(recem ? 0.7 : liberada ? 0.84 : 1));
  useEffect(() => {
    if (reduzir === null || (!recem && !liberada)) return;
    if (reduzir) {
      escala.setValue(1);
      return;
    }
    const animacao = Animated.spring(escala, { toValue: 1, stiffness: 622, damping: 17, mass: 1, delay: (recem ? 200 : 340) + atraso, useNativeDriver: true });
    animacao.start();
    return () => animacao.stop();
  }, [reduzir, recem, liberada, atraso, escala]);
  return (
    <Animated.View style={[{ width: lente, height: lente, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressionado ? 0.94 : escala }] }]}>
      {atual && <View style={[estilosTrilha.anel, { width: lente + 20, height: lente + 20, borderRadius: (lente + 20) / 2 }]} />}
      <View style={[estilosTrilha.lente, { width: lente, height: lente, borderRadius: lente / 2 },
        no.estado === 'concluida' && { backgroundColor: cores.ouro }]}>
        {no.estado === 'concluida'
          ? <Icone nome="check" tamanho={Math.round(lente * 0.46)} cor={cores.tinta} traco={3} />
          : <Text style={[estilosTrilha.numero, atual && { fontSize: 26 }]}>{String(numero).padStart(2, '0')}</Text>}
        {confete}
      </View>
    </Animated.View>
  );
}

/** A legenda à direita do nó: o olho "LIÇÃO 0X" (com ✓ na feita), o título e os selos, centrada na altura do nó. */
/** O olho "PARTE 2" com o fio na tinta em cima, sobre a legenda (ou a etiqueta) da primeira lição de uma parte. */
function OlhoDaParte({ texto }: { texto?: string }) {
  if (!texto) return null;
  return <View style={estilosTrilha.parte}><Olho cor={cores.tinta}>{texto}</Olho></View>;
}

export function LegendaDaFita({ no, numero, esquerda, largura, centro, parte }: { no: NoCaminho; numero: number; esquerda: number; largura: number; centro: number; parte?: string }) {
  const [altura, setAltura] = useState(0);
  const selos = selosDoNo(no);
  return (
    <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
      onLayout={(evento) => setAltura(evento.nativeEvent.layout.height)}
      style={[estilosTrilha.legenda, { left: esquerda, width: largura, top: centro - altura / 2, opacity: altura ? 1 : 0 }]}>
      <OlhoDaParte texto={parte} />
      <Olho>{`${mensagens.trilha.olhoLicao(numero)}${no.estado === 'concluida' ? ' ✓' : ''}`}</Olho>
      <Text numberOfLines={3} style={estilosTrilha.legendaTitulo}>{no.titulo}</Text>
      {no.estado === 'previa' && no.resumo && <Text numberOfLines={2} style={estilosTrilha.legendaResumo}>{no.resumo}</Text>}
      {selos.map((selo) => (
        <Text key={selo.texto} style={[estilosTrilha.selo, selo.rever && { color: '#9A5B00' }]}>{selo.texto}</Text>
      ))}
    </View>
  );
}

/**
 * A etiqueta-bilhete da lição atual: na coluna da direita, inclinada 2°, presa ao nó por um cordão na tinta, com o olho
 * "AGORA · LIÇÃO 2", o título e o retrô "Começar/Continuar". Toca como o nó (o leitor de tela já ouve o nó com a ação).
 * Entra balançando de 10° até 2° (com movimento reduzido, já no lugar).
 */
export function EtiquetaDaFita({ no, numero, esquerda, largura, centro, cordao, atraso, desativado, tocar, parte }: {
  no: NoCaminho;
  /** A lição atual abre uma parte: o olho dela vem no alto da etiqueta. */
  parte?: string;
  numero: number;
  esquerda: number;
  largura: number;
  /** O centro do nó, na linha: a etiqueta fica centrada nele. */
  centro: number;
  /** Do nó até a etiqueta. */
  cordao: number;
  atraso: number;
  desativado: boolean;
  tocar: () => void;
}) {
  const reduzir = useMovimentoReduzido();
  const [altura, setAltura] = useState(0);
  const [entrada] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduzir === null) return;
    if (reduzir) {
      entrada.setValue(1);
      return;
    }
    const animacao = Animated.spring(entrada, { toValue: 1, stiffness: 305, damping: 22, mass: 1, delay: atraso, useNativeDriver: true });
    animacao.start();
    return () => animacao.stop();
  }, [reduzir, atraso, entrada]);
  return (
    <Animated.View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
      onLayout={(evento) => setAltura(evento.nativeEvent.layout.height)}
      style={[estilosTrilha.etiquetaLugar, { left: esquerda, width: largura, top: centro - altura / 2 }, {
        opacity: altura ? entrada.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }) : 0,
        transform: [
          { translateX: entrada.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
          { rotate: entrada.interpolate({ inputRange: [0, 1], outputRange: ['10deg', '2deg'] }) },
        ],
      }]}>
      <View style={[estilosTrilha.cordao, { width: cordao + 2, left: -cordao }]} />
      <Pressable testID="balao-no-atual" disabled={desativado} onPress={tocar} accessible={false}>
        {({ pressed }) => (
          <View style={degrauFora(5, 18, cores.tinta)}>
            <View style={estilosTrilha.etiqueta}>
              <OlhoDaParte texto={parte} />
              <Olho>{mensagens.trilha.olhoAgora(numero)}</Olho>
              <Text numberOfLines={3} style={estilosTrilha.etiquetaTitulo}>{no.titulo}</Text>
              <View style={[degrauFora(4, 14, cores.tinta, pressed)]}>
                <View style={estilosTrilha.retro}>
                  <Text style={estilosTrilha.retroTexto}>{no.andamento ? mensagens.trilha.continuarNo : mensagens.trilha.comecar}</Text>
                  <Icone nome="seta" tamanho={18} cor={cores.fundo} traco={2.5} />
                </View>
              </View>
            </View>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

/**
 * A parte para o leitor de tela ("Parte 2. 0 de 2 concluídas"): à vista, a parte é o olho sobre a legenda da primeira lição
 * dela (alvo B, sem o bloco de andamento).
 */
export function ParteDaFita({ titulo, texto }: { titulo: string; texto: string | null }) {
  return <Text accessibilityRole="header" style={estilosTrilha.soLeitor}>{texto ? `${titulo}. ${texto}` : titulo}</Text>;
}

/** Fala de preparo ou aviso do Stu (não a padrão): um bilhete pequeno ao lado dele, embaixo à direita. */
export function AvisoDoStu({ texto }: { texto: string }) {
  return (
    <View style={[degrauFora(3, 12, cores.tinta), { transform: [{ rotate: '-2deg' }] }]}>
      <View style={estilosTrilha.avisoBilhete}><Text style={estilosTrilha.avisoTexto}>{texto}</Text></View>
    </View>
  );
}

/* ---------------------------------------------------------------------------------------------------------------------
 * O alto da trilha (alvo B): o olho "SUA TRILHA", o título e o placar "1/6 LIÇÕES" à direita.
 */

/** O placar da trilha: "1/6" grande com "lições" em mono embaixo, sem anel, pontos nem XP (D16). */
export function PlacarDaTrilha({ concluidas, total }: { concluidas: number; total: number }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={mensagens.planos.contagem(concluidas, total)}
      accessibilityValue={{ min: 0, max: total, now: concluidas }} style={estilosTopo.placar}>
      <Text style={estilosTopo.placarNumero}>{concluidas}<Text style={estilosTopo.placarTotal}>/{total}</Text></Text>
      <Olho cor={cores.tintaSuave} estilo={estilosTopo.placarRotulo}>{mensagens.trilha.placar(total)}</Olho>
    </View>
  );
}

/** O andamento da sincronia na linha do olho: some quando está salvo; atualizando ou sem rede, texto mono. */
export function SincroniaNaLinha({ texto, visivel }: { texto: string; visivel: boolean }) {
  if (!visivel) return null;
  return <Text testID="selo-sincronia" accessibilityLiveRegion="polite" numberOfLines={1} style={estilosTopo.sincronia}>{texto}</Text>;
}

export const estilosTopo = StyleSheet.create({
  // O cabeçalho preso, opaco (papel a 100%): com a rolagem, nada aparece por trás dele.
  barra: { alignItems: 'flex-start', backgroundColor: cores.papel },
  linha: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
  titulo: { marginTop: 2, fontSize: 34, lineHeight: 37, letterSpacing: -1.36 },
  placar: { alignItems: 'flex-end', paddingTop: 4 },
  placarNumero: { color: cores.tinta, fontFamily: fontes.titulo, fontWeight: '700', fontSize: 52, lineHeight: 50, letterSpacing: -2.6 },
  placarTotal: { color: '#9AA0C2' },
  placarRotulo: { marginTop: 2, textTransform: 'none' },
  sincronia: { flexShrink: 1, color: cores.tintaSuave, fontFamily: fontes.mono, fontWeight: '700', fontSize: 11, lineHeight: 14, letterSpacing: 1.1, textTransform: 'uppercase' },
});

/* ---------------------------------------------------------------------------------------------------------------------
 * Minhas trilhas: a pilha (protótipo s4-b).
 */

/**
 * As cartas sobem em sequência (360 ms, 80 ms entre elas) e assentam a inclinação de ±6° a ±3° (M6). `ordem` é a vez da
 * carta (as de trás primeiro); com movimento reduzido, já no lugar.
 */
function useCartaEntrando(ordem: number) {
  const reduzir = useMovimentoReduzido();
  const [entrada] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduzir === null) return;
    if (reduzir) {
      entrada.setValue(1);
      return;
    }
    const animacao = Animated.timing(entrada, { toValue: 1, duration: 360, delay: ordem * 80, easing: Easing.bezier(0.2, 0.8, 0.3, 1), useNativeDriver: true });
    animacao.start();
    return () => animacao.stop();
  }, [reduzir, ordem, entrada]);
  return entrada;
}

/**
 * A pilha: o próximo passo na frente (primeiro na leitura) e as outras trilhas atrás, a primeira logo atrás da da frente e a
 * última no alto, cada uma 28 por baixo da de cima. O Stu da pilha espia por trás, no alto à direita.
 */
export function PilhaDeTrilhas({ frente, atras, stu }: { frente: ReactNode; atras: ReactNode[]; stu: ReactNode }) {
  const entradaStu = useCartaEntrando(atras.length + 2);
  return (
    <View testID="pilha-de-trilhas" style={estilosPilha.pilha}>
      <Animated.View pointerEvents="none" style={[estilosPilha.stu, { opacity: entradaStu, transform: [{ translateY: entradaStu.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]}>
        {stu}
      </Animated.View>
      <View style={estilosPilha.coluna}>
        <View style={{ zIndex: 50 }}>{frente}</View>
        {atras.map((carta, indice) => <View key={indice} style={{ zIndex: 40 - indice, marginBottom: -28 }}>{carta}</View>)}
      </View>
    </View>
  );
}

/** Uma trilha de trás: faixa em ouro (a primeira) ou lavanda, inclinada, com o título, a contagem mono e o "•••". */
export function CartaDeTras({ indice, total, titulo, contagem, capa, marca, menu, nomeAcessivel, desativado, abrir, testID }: {
  /** A capa escolhida, como miniatura de 48 à esquerda do título (como .plano-cartao__capa na web). */
  capa?: ReactNode;
  indice: number;
  /** Quantas cartas há atrás: as de trás entram primeiro. */
  total: number;
  titulo: string;
  contagem: string;
  marca?: ReactNode;
  menu: ReactNode;
  nomeAcessivel: string;
  desativado: boolean;
  abrir: () => void;
  testID: string;
}) {
  const ouro = indice % 2 === 0;
  const inclinacao = ouro ? -3 : 3;
  const entrada = useCartaEntrando(total - 1 - indice);
  return (
    <Animated.View style={{
      opacity: entrada,
      transform: [
        { translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) },
        { rotate: entrada.interpolate({ inputRange: [0, 1], outputRange: [`${inclinacao * 2}deg`, `${inclinacao}deg`] }) },
      ],
    }}>
      <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={nomeAcessivel} disabled={desativado} onPress={abrir}>
        {({ pressed }) => (
          <View style={[degrauFora(5, 24, cores.tinta), pressed && { transform: [{ translateY: 3 }] }]}>
            <View style={[estilosPilha.carta, { backgroundColor: ouro ? cores.ouro : '#E9E7FF' }]}>
              {capa && <View style={estilosPilha.cartaCapa}>{capa}</View>}
              <View style={[estilosPilha.cartaTopo, capa ? { marginLeft: 60 } : null]}>
                <Text numberOfLines={2} style={estilosPilha.cartaTitulo}>{titulo}</Text>
                <Text style={estilosPilha.cartaContagem}>{contagem}</Text>
              </View>
              {marca}
            </View>
          </View>
        )}
      </Pressable>
      <View style={estilosPilha.cartaMenu}>{menu}</View>
    </Animated.View>
  );
}

/** O próximo passo: cartão azul na frente, título grande em branco, "1/6" gigante, segmentos e o retrô branco. */
export function CartaDaFrente({ total, rotulo, titulo, concluidas, totalLicoes, capa, marca, menu, acao, testID }: {
  /** Quantas cartas há atrás: a da frente entra depois delas. */
  total: number;
  rotulo: string;
  titulo: string;
  concluidas: number;
  totalLicoes: number;
  capa?: ReactNode;
  marca?: ReactNode;
  menu: ReactNode;
  acao: ReactNode;
  testID: string;
}) {
  const entrada = useCartaEntrando(total);
  const segmentos = Math.min(totalLicoes, 12);
  const feitos = totalLicoes > 0 ? Math.round((concluidas / totalLicoes) * segmentos) : 0;
  return (
    <Animated.View testID={testID} style={[degrauFora(6, 26, cores.tinta), {
      opacity: entrada, transform: [{ translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }],
    }]}>
      <View style={estilosPilha.frente}>
        {capa && <View style={estilosPilha.capa}>{capa}</View>}
        <Olho cor="rgba(255, 255, 255, 0.94)" estilo={{ fontSize: 12, lineHeight: 16 }}>{rotulo}</Olho>
        <View style={estilosPilha.frenteTopo}>
          <Text accessibilityRole="header" style={estilosPilha.frenteTitulo}>{titulo}</Text>
          <Text importantForAccessibility="no" accessibilityElementsHidden style={estilosPilha.placar}>
            {concluidas}<Text style={estilosPilha.placarTotal}>/{totalLicoes}</Text>
          </Text>
        </View>
        {marca}
        <Text style={estilosPilha.frenteProgresso}>{mensagens.planos.contagem(concluidas, totalLicoes)}</Text>
        {segmentos > 0 && (
          <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={estilosPilha.segmentos}>
            {Array.from({ length: segmentos }, (_, indice) => (
              <View key={indice} style={[estilosPilha.segmento, indice < feitos && { backgroundColor: cores.ouro }]} />
            ))}
          </View>
        )}
        {acao}
      </View>
      <View style={estilosPilha.frenteMenu}>{menu}</View>
    </Animated.View>
  );
}

/** "Nova trilha" tracejada, embaixo da pilha. */
export function NovaTrilhaTracejada({ desativado, acao }: { desativado: boolean; acao: () => void }) {
  return (
    <Pressable testID="planos-nova" accessibilityRole="button" accessibilityLabel={mensagens.planos.novo} disabled={desativado} onPress={acao}
      style={({ pressed }) => [estilosPilha.nova, pressed && { transform: [{ translateY: 2 }] }, desativado && { opacity: 0.6 }]}>
      <Text style={estilosPilha.novaTexto}>{`+ ${mensagens.planos.novo}`}</Text>
    </Pressable>
  );
}

export const estilosTrilha = StyleSheet.create({
  lente: { alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: cores.tinta, backgroundColor: cores.fundo },
  anel: { position: 'absolute', borderWidth: 3, borderColor: cores.tinta, backgroundColor: cores.papel },
  numero: { color: cores.tinta, fontFamily: fontes.mono, fontWeight: '700', fontSize: 20, letterSpacing: -0.4 },
  legenda: { position: 'absolute', gap: 4 },
  legendaTitulo: { color: '#2B3563', fontFamily: fontes.corpo, fontWeight: '700', fontSize: 13, lineHeight: 18 },
  legendaResumo: { color: cores.tintaSuave, fontFamily: fontes.corpo, fontWeight: '600', fontSize: 12, lineHeight: 16 },
  selo: { color: cores.tinta, fontFamily: fontes.mono, fontWeight: '700', fontSize: 11, lineHeight: 14, letterSpacing: 0.66, textTransform: 'uppercase' },
  etiquetaLugar: { position: 'absolute', zIndex: 3 },
  etiqueta: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 16, borderWidth: 2, borderColor: cores.tinta, borderRadius: 18, backgroundColor: cores.fundo },
  etiquetaTitulo: { marginTop: 6, marginBottom: 12, color: cores.tinta, fontFamily: fontes.titulo, fontWeight: '700', fontSize: 17, lineHeight: 19.5, letterSpacing: -0.34 },
  retro: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12, borderWidth: 2,
    borderColor: cores.tinta, borderRadius: 14, backgroundColor: cores.acao },
  retroTexto: { color: cores.fundo, fontFamily: fontes.corpo, fontWeight: '800', fontSize: 15 },
  cordao: { position: 'absolute', top: '50%', height: 2.5, marginTop: -1.25, borderRadius: 2, backgroundColor: cores.tinta },
  parte: { alignSelf: 'stretch', marginBottom: 4, paddingTop: 6, borderTopWidth: 2.5, borderTopColor: cores.tinta },
  soLeitor: { position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' },
  avisoBilhete: { paddingHorizontal: 10, paddingVertical: 8, borderWidth: 2, borderColor: cores.tinta, borderRadius: 12, backgroundColor: cores.fundo },
  avisoTexto: { color: cores.tinta, fontFamily: fontes.corpo, fontWeight: '700', fontSize: 12, lineHeight: 16 },
});

const estilosPilha = StyleSheet.create({
  pilha: { marginTop: 52 },
  stu: { position: 'absolute', top: -50, right: 10, zIndex: 0 },
  coluna: { flexDirection: 'column-reverse', paddingHorizontal: 0 },
  carta: { minHeight: 88, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 34, borderWidth: 2, borderColor: cores.tinta, borderRadius: 24 },
  cartaTopo: { flexDirection: 'row', alignItems: 'baseline', gap: 12, paddingRight: 48 },
  cartaTitulo: { flex: 1, color: cores.tinta, fontFamily: fontes.corpo, fontWeight: '800', fontSize: 16, lineHeight: 20 },
  cartaContagem: { color: cores.tinta, fontFamily: fontes.mono, fontWeight: '700', fontSize: 12, lineHeight: 16, letterSpacing: 0.96 },
  cartaCapa: { position: 'absolute', top: 12, left: 14, width: 48, height: 48, overflow: 'hidden', borderWidth: 2, borderColor: cores.tinta, borderRadius: 12 },
  cartaMenu: { position: 'absolute', top: 8, right: 10, zIndex: 2 },
  frente: { paddingHorizontal: 22, paddingTop: 20, paddingBottom: 22, borderWidth: 2, borderColor: cores.tinta, borderRadius: 26, backgroundColor: cores.acao },
  capa: { height: 96, marginBottom: 14, overflow: 'hidden', borderWidth: 2, borderColor: cores.tinta, borderRadius: 16 },
  frenteTopo: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginTop: 10 },
  frenteTitulo: { flex: 1, color: cores.fundo, fontFamily: fontes.titulo, fontWeight: '700', fontSize: 32, lineHeight: 32, letterSpacing: -1.28 },
  placar: { marginTop: 14, color: cores.fundo, fontFamily: fontes.titulo, fontWeight: '700', fontSize: 64, lineHeight: 64, letterSpacing: -3.2 },
  placarTotal: { color: '#BFD0FF', fontSize: 28 },
  // Texto pequeno sobre o azul: branco a 94% (cerca de 4,7:1 sobre o azul de ação), como a web.
  frenteProgresso: { marginTop: 10, color: 'rgba(255, 255, 255, 0.94)', fontFamily: fontes.corpo, fontWeight: '600', fontSize: 15, lineHeight: 20 },
  segmentos: { flexDirection: 'row', gap: 6, marginTop: 16, marginBottom: 18 },
  segmento: { flex: 1, height: 12, borderWidth: 2, borderColor: cores.tinta, borderRadius: 4, backgroundColor: 'rgba(255, 255, 255, 0.9)' },
  frenteMenu: { position: 'absolute', top: 12, right: 12 },
  nova: { minHeight: 52, marginTop: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderStyle: 'dashed', borderColor: cores.tinta, borderRadius: 18 },
  novaTexto: { color: cores.tinta, fontFamily: fontes.corpo, fontWeight: '800', fontSize: 15 },
});

/** Estilo do "•••" sobre a carta azul (os pontos em branco) e sobre as de trás. */
export const menuDaPilha: { frente: StyleProp<ViewStyle>; atras: StyleProp<ViewStyle> } = {
  frente: { backgroundColor: 'rgba(255, 255, 255, 0.16)' },
  atras: { backgroundColor: 'rgba(255, 255, 255, 0.6)' },
};
