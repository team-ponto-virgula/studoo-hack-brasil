import { BENEFICIOS_ONBOARDING, VISUAL_ONBOARDING } from '@studoo/contratos/onboarding-visual';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { criarClienteNativo } from './api-nativa';
import { Icone } from './icone';
import { Botao, Tela } from './interface';
import { useMovimentoReduzido } from './movimento';
import { focarSemRolar } from './foco';
import { CenaStuOnboarding } from './onboarding-visual';
import { MarcaTexto } from './fita';
import { Sobe, estilosContas } from './fita-contas';
import { cores, fontes } from './tema';
import { ouvirVoltar } from './voltar';

/** Jornada Azul: o acesso usa os mesmos tokens, fontes e botão do restante do app (refino de 28/11/2026). */
const cor = { texto: cores.tinta, secundario: cores.tintaSuave, azul: cores.acao, borda: cores.gelo, erro: cores.erro };
const logo = require('../assets/marca/logo-com-sorriso.png');
const oculos = require('../assets/marca/abertura-oculos-hd.png');

/** Mesmas camadas originais da abertura; uma saudação breve, sem atrasar o acesso. */
export function LogoAcesso({ acontecimento = 'entrada' }: { acontecimento?: string }) {
  const reduzir = useMovimentoReduzido();
  const progresso = useRef(new Animated.Value(1)).current;
  const vistos = useRef(new Set<string>());
  useEffect(() => {
    if (reduzir === null) return;
    if (reduzir || vistos.current.has(acontecimento)) { vistos.current.add(acontecimento); progresso.stopAnimation(); progresso.setValue(1); return; }
    const estreia = vistos.current.size === 0;
    vistos.current.add(acontecimento);
    progresso.setValue(0);
    const animacao = Animated.timing(progresso, { toValue: 1, duration: estreia ? 780 : 440, easing: Easing.bezier(.22, 1, .36, 1), useNativeDriver: true });
    animacao.start();
    return () => { animacao.stop(); progresso.setValue(1); };
  }, [acontecimento, reduzir, progresso]);
  return <View accessible accessibilityRole="image" accessibilityLabel="Studoo" style={s.logo}>
    <View style={s.palavra} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Image source={logo} style={s.logoInteira} accessible={false} /></View>
    <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.oculos, { transform: [
      { translateY: progresso.interpolate({ inputRange: [0, .28, .58, 1], outputRange: [0, -4, -2, 0] }) },
      { rotate: progresso.interpolate({ inputRange: [0, .28, .58, 1], outputRange: ['0deg', '-7deg', '3deg', '0deg'] }) },
    ] }]}><Image source={oculos} style={s.imagemOculos} accessible={false} /></Animated.View>
  </View>;
}

export function AcessoTela({ children, pagina, voltar, ocupado = false, acontecimento }: { children: ReactNode; pagina: string; voltar?: () => void; ocupado?: boolean; acontecimento?: string }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return <Tela pagina={`acesso-${pagina}`} semCabecalho estiloConteudo={[s.conteudo, { paddingHorizontal: width < 375 ? 20 : 24 }]}>
    <View style={[s.pagina, { minHeight: Math.max(0, height - insets.top - insets.bottom - 56) }]}>
      <View style={s.cabecalho}><LogoAcesso acontecimento={acontecimento} />{voltar && <Pressable accessibilityRole="button" accessibilityLabel="Voltar" disabled={ocupado} testID="acesso-voltar" onPress={voltar} style={s.voltar}><Icone nome="setaVoltar" tamanho={22} cor={cor.secundario} /></Pressable>}</View>
      {children}
    </View>
  </Tela>;
}

export function TituloAcesso({ children, testID, centro = false, foco = false, estilo }: { children: ReactNode; testID?: string; centro?: boolean; foco?: boolean; estilo?: StyleProp<TextStyle> }) {
  const ref = useRef<ComponentRef<typeof Text>>(null);
  useEffect(() => { if (foco) { const timer = setTimeout(() => focarSemRolar(ref.current), 80); return () => clearTimeout(timer); } }, [foco, children]);
  return <Text ref={ref} accessibilityRole="header" testID={testID} style={[s.titulo, centro && s.centro, estilo, Platform.OS === 'web' && { outlineStyle: 'solid', outlineWidth: 0 }]}>{children}</Text>;
}

/** O botão do acesso é o da Jornada Azul: face de 52, degrau de 4 e a seta colada ao rótulo; enquanto envia, fica apagado, como na web. */
export function BotaoAcesso({ rotulo, acao, desativado = false, ocupado = false, testID, secundario = false, seta = false }: { rotulo: string; acao: () => void; desativado?: boolean; ocupado?: boolean; testID?: string; secundario?: boolean; seta?: boolean }) {
  return <Botao rotulo={rotulo} acao={acao} desativado={desativado || ocupado} ocupado={ocupado} testID={testID} variante={secundario ? 'secundario' : 'primario'} icone={seta ? 'seta' : undefined} />;
}

const beneficios = BENEFICIOS_ONBOARDING;

export function BoasVindasMobile({ entrar, criarConta }: { entrar: () => void; criarConta: () => void }) {
  const [pagina, setPagina] = useState(0);
  const [podeCriar, setPodeCriar] = useState(false);
  useEffect(() => {
    let ativo = true;
    void criarClienteNativo().configuracaoAcesso().then(config => {
      if (ativo) setPodeCriar(config.cadastro === true);
    }).catch(() => undefined);
    return () => { ativo = false; };
  }, []);
  const atual = beneficios[pagina];
  const [primeiraLinha, segundaLinha] = atual.titulo.split('\n');
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const assinatura = ouvirVoltar(() => { if (pagina > 0) setPagina(p => p - 1); else entrar(); return true; }, true);
    return () => assinatura.remove();
  }, [pagina, entrar]);
  return <AcessoTela pagina="boas-vindas">
    <View style={s.beneficio}>
      <Sobe key={`titulo-${pagina}`} indice={0}><TituloAcesso testID="titulo-boas-vindas" foco estilo={s.tituloBeneficio}>
        {primeiraLinha}{'\n'}<MarcaTexto>{segundaLinha}</MarcaTexto>
      </TituloAcesso></Sobe>
      <Sobe key={`descricao-${pagina}`} indice={1}><Text style={[s.descricao, s.descricaoBeneficio]}>{atual.descricao}</Text></Sobe>
      <Sobe key={`cena-${pagina}`} indice={2} estilo={s.cenaBeneficio}><CenaStuOnboarding nome={atual.stu}>
      <View style={s.exemplo}>
        <Text style={s.seloExemplo}>Exemplo</Text>
        {pagina === 0 ? <><View style={s.linhaExemplo}><Icone nome="livro" tamanho={20} cor={cor.secundario} /><Text style={s.exemploTexto}>Quero aprender SQL</Text></View><View style={s.linhaExemplo}><View style={{ transform: [{ rotate: '90deg' }] }}><Icone nome="seta" tamanho={20} cor={cor.azul} /></View><Text style={s.exemploResultado}>Sua trilha <Text style={s.exemploDetalhe}>· 5 lições</Text></Text></View></> : pagina === 1 ? <><Text style={[s.exemploTexto, { color: cores.alerta }]}>↻  Ainda não foi dessa vez</Text><View style={s.linhaExemplo}><Text style={[s.exemploResultado, { flex: 1 }]}>Outro jeito de entender</Text><Icone nome="seta" tamanho={18} cor={cor.azul} /></View></> : <><View style={s.linhaExemplo}><Text style={[s.exemploTexto, { flex: 1 }]}>SQL para a prova</Text><Text style={s.exemploDetalhe}>1 de 5 lições</Text></View><View accessible accessibilityRole="progressbar" accessibilityLabel="Exemplo: 1 de 5 lições concluídas" accessibilityValue={{ min: 0, max: 5, now: 1 }} style={s.trilho}><View style={s.progresso} /></View><View style={s.linhaExemplo}><Text style={[s.exemploResultado, { flex: 1 }]}>Próximo: conectar tabelas</Text><Icone nome="seta" tamanho={18} cor={cor.azul} /></View></>}
      </View>
      </CenaStuOnboarding></Sobe>
    </View>
    <View style={s.acoesBeneficio}>
      <View style={s.paginas}>{beneficios.map((b, i) => <Pressable key={b.titulo} accessibilityRole="button" accessibilityLabel={b.titulo.replace('\n', ' ')} accessibilityState={{ selected: i === pagina }} onPress={() => setPagina(i)} testID={`boas-vindas-pagina-${i + 1}`} style={s.pontoAlvo}><View style={[s.ponto, i === pagina && s.pontoAtual]} /></Pressable>)}</View>
      <BotaoAcesso rotulo={pagina < 2 ? 'Continuar' : podeCriar ? 'Criar minha conta' : 'Entrar no Studoo'} testID="boas-vindas-continuar" seta acao={() => pagina < 2 ? setPagina(p => p + 1) : podeCriar ? criarConta() : entrar()} />
      {/* Fita, ações de texto (pedido do Miguel, 28/11): a ação de texto comum, com o papel de link (leva à entrada). */}
      <Botao plano variante="texto" papel="link" rotulo="Já tenho conta" acao={entrar} testID="boas-vindas-entrar" estilo={{ alignSelf: 'center' }} />
    </View>
  </AcessoTela>;
}


const s = StyleSheet.create({
  conteudo: { maxWidth: 430, paddingTop: 28, paddingBottom: 20, backgroundColor: cores.papel },
  pagina: { width: '100%' },
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 },
  voltar: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 144, height: 144 * 184 / 560 },
  palavra: { position: 'absolute', left: 0, top: 0, width: 144 * 348 / 560, height: 144 * 184 / 560, overflow: 'hidden' },
  logoInteira: { width: 144, height: 144 * 184 / 560 },
  oculos: { position: 'absolute', left: 144 * 348 / 560, top: 0, width: 144 * 212 / 560, height: 144 * 184 / 560 },
  imagemOculos: { position: 'absolute', left: -144 * 348 / 560, top: 0, width: 144, height: 144 * 184 / 560 },
  titulo: { color: cor.texto, fontFamily: fontes.titulo, fontSize: VISUAL_ONBOARDING.titulo.tamanho, lineHeight: VISUAL_ONBOARDING.titulo.linha, fontWeight: VISUAL_ONBOARDING.titulo.peso, letterSpacing: VISUAL_ONBOARDING.titulo.entreletra },
  centro: { textAlign: 'center' },
  descricao: { color: cor.secundario, fontFamily: fontes.corpo, fontSize: 16, lineHeight: 24 },
  beneficio: { alignItems: 'stretch', marginTop: 24 },
  tituloBeneficio: { fontSize: VISUAL_ONBOARDING.titulo.tamanho, lineHeight: VISUAL_ONBOARDING.titulo.linha, fontWeight: VISUAL_ONBOARDING.titulo.peso, letterSpacing: VISUAL_ONBOARDING.titulo.entreletra },
  descricaoBeneficio: { fontSize: VISUAL_ONBOARDING.descricao.tamanho, lineHeight: VISUAL_ONBOARDING.descricao.linha, minHeight: 69, marginTop: 12, textAlign: 'left' },
  cenaBeneficio: { marginTop: 20 },
  // Fita: o exemplo é um bilhete (contorno de 2, degrau de 5 na tinta, raio 22) e o "Exemplo" vai no olho mono, como a web.
  exemplo: { ...estilosContas.bilhete, paddingVertical: 12, paddingHorizontal: 16, marginHorizontal: 12, minHeight: 108, gap: 9, marginTop: -8 },
  seloExemplo: estilosContas.olhoSecao,
  linhaExemplo: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  exemploTexto: { color: cor.texto, fontFamily: fontes.corpo, fontWeight: '700', fontSize: 14, lineHeight: 21 },
  exemploResultado: { color: cor.azul, fontFamily: fontes.corpo, fontWeight: '800', fontSize: 14, lineHeight: 21 },
  exemploDetalhe: { color: cor.secundario, fontFamily: fontes.corpo, fontSize: 13, lineHeight: 20, fontWeight: '600' },
  trilho: { height: 12, borderRadius: 6, borderWidth: 2, borderColor: cores.tinta, backgroundColor: cores.fundo, overflow: 'hidden' },
  progresso: { height: 8, width: '20%', backgroundColor: cores.ouro },
  acoesBeneficio: { marginTop: 'auto', paddingTop: 5 },
  paginas: { flexDirection: 'row', justifyContent: 'center', minHeight: 44 },
  pontoAlvo: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  ponto: { width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: cores.tinta, backgroundColor: cores.fundo },
  pontoAtual: { width: 26, backgroundColor: cores.ouro },
});
