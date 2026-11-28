import { ErroStudoo } from '@studoo/contratos';
import { normalizarEmailEntrada } from '@studoo/contratos/autenticacao';
import { BENEFICIOS_ONBOARDING, VISUAL_ONBOARDING } from '@studoo/contratos/onboarding-visual';
import { useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Animated, Easing, Image, Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions, type StyleProp, type ViewStyle, type TextStyle, type TextInputProps } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { criarClienteNativo } from './api-nativa';
import { appleDisponivelNoAparelho } from './apple-nativo';
import { googleNoAparelho } from './google-nativo';
import { LOGO_GOOGLE } from './marca-google';
import { Icone } from './icone';
import { Botao, RolagemDaTela, Tela } from './interface';
import { useMovimentoReduzido } from './movimento';
import { focarSemRolar } from './foco';
import { CenaStuOnboarding } from './onboarding-visual';
import { mensagemDeErro, mensagens } from './mensagens';
import { abrirPaginaDoStudoo, enderecoDoStudoo } from './seguranca';
import { cores, fontes, raios } from './tema';
import { ouvirVoltar } from './voltar';

/** Jornada Azul: o acesso usa os mesmos tokens, fontes e botão do restante do app (refino de 28/11/2026). */
const cor = { texto: cores.texto, secundario: cores.textoSecundario, azul: cores.acao, borda: cores.gelo, erro: cores.erro };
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

/** Uma troca curta de conteúdo, sem espera para tocar, digitar ou receber foco. */
export function TransicaoAcesso({ children, chave, estilo }: { children: ReactNode; chave: string | number; estilo?: StyleProp<ViewStyle> }) {
  const reduzir = useMovimentoReduzido();
  const progresso = useRef(new Animated.Value(1)).current;
  const ultimo = useRef<string | number | undefined>(undefined);
  useEffect(() => {
    if (reduzir === null) return;
    if (reduzir || ultimo.current === chave) { ultimo.current = chave; progresso.stopAnimation(); progresso.setValue(1); return; }
    ultimo.current = chave; progresso.setValue(0);
    const animacao = Animated.timing(progresso, { toValue: 1, duration: 240, easing: Easing.bezier(.2, .7, .25, 1), useNativeDriver: true });
    animacao.start();
    return () => { animacao.stop(); progresso.setValue(1); };
  }, [chave, reduzir, progresso]);
  return <Animated.View style={[estilo, { opacity: progresso.interpolate({ inputRange: [0, 1], outputRange: [.35, 1] }), transform: [{ translateY: progresso.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }]}>{children}</Animated.View>;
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

export function LinkAcesso({ rotulo, acao, testID, desativado = false, discreto = false }: { rotulo: string; acao: () => void; testID?: string; desativado?: boolean; discreto?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: desativado }} disabled={desativado} testID={testID} onPress={acao} style={({ pressed }) => [s.link, pressed && { opacity: .65 }]}><Text style={[s.linkTexto, discreto && s.linkDiscreto]}>{rotulo}</Text></Pressable>;
}

export function useConfigAcesso() {
  const [tentativa, setTentativa] = useState(0);
  const [config, setConfig] = useState({ google: false, apple: false, cadastro: false, recuperacao: false, visitante: false, carregada: false, erro: false });
  useEffect(() => {
    let ativo = true;
    void Promise.all([criarClienteNativo().configuracaoAcesso(), appleDisponivelNoAparelho().catch(() => false)])
      .then(([c, podeApple]) => { if (ativo) setConfig({ google: c.google && googleNoAparelho(), apple: c.apple === true && podeApple, cadastro: c.cadastro === true, recuperacao: c.recuperacao, visitante: c.visitante === true, carregada: true, erro: false }); })
      .catch(() => { if (ativo) setConfig((c) => ({ ...c, carregada: true, erro: true })); });
    return () => { ativo = false; };
  }, [tentativa]);
  return { ...config, tentar: () => setTentativa(t => t + 1) };
}

const beneficios = BENEFICIOS_ONBOARDING;

export function BoasVindasMobile({ entrar, criarConta }: { entrar: () => void; criarConta: () => void }) {
  const [pagina, setPagina] = useState(0);
  const config = useConfigAcesso();
  const atual = beneficios[pagina];
  const [primeiraLinha, segundaLinha] = atual.titulo.split('\n');
  const podeCriar = config.cadastro;
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const assinatura = ouvirVoltar(() => { if (pagina > 0) setPagina(p => p - 1); else entrar(); return true; }, true);
    return () => assinatura.remove();
  }, [pagina, entrar]);
  return <AcessoTela pagina="boas-vindas">
    <TransicaoAcesso chave={pagina} estilo={s.beneficio}>
      <TituloAcesso testID="titulo-boas-vindas" foco estilo={s.tituloBeneficio}>
        {primeiraLinha}{'\n'}<Text style={s.tituloBeneficioAzul}>{segundaLinha}</Text>
      </TituloAcesso>
      <Text style={[s.descricao, s.descricaoBeneficio]}>{atual.descricao}</Text>
      <View style={s.cenaBeneficio}><CenaStuOnboarding nome={atual.stu}>
      <View style={s.exemplo}>
        <Text style={s.seloExemplo}>Exemplo</Text>
        {pagina === 0 ? <><View style={s.linhaExemplo}><Icone nome="livro" tamanho={20} cor={cor.secundario} /><Text style={s.exemploTexto}>Quero aprender SQL</Text></View><View style={s.linhaExemplo}><View style={{ transform: [{ rotate: '90deg' }] }}><Icone nome="seta" tamanho={20} cor={cor.azul} /></View><Text style={s.exemploResultado}>Sua trilha <Text style={s.exemploDetalhe}>· 5 lições</Text></Text></View></> : pagina === 1 ? <><Text style={[s.exemploTexto, { color: cores.alerta }]}>↻  Ainda não foi dessa vez</Text><View style={s.linhaExemplo}><Text style={[s.exemploResultado, { flex: 1 }]}>Outro jeito de entender</Text><Icone nome="seta" tamanho={18} cor={cor.azul} /></View></> : <><View style={s.linhaExemplo}><Text style={[s.exemploTexto, { flex: 1 }]}>SQL para a prova</Text><Text style={s.exemploDetalhe}>1 de 5 lições</Text></View><View accessible accessibilityRole="progressbar" accessibilityLabel="Exemplo: 1 de 5 lições concluídas" accessibilityValue={{ min: 0, max: 5, now: 1 }} style={s.trilho}><View style={s.progresso} /></View><View style={s.linhaExemplo}><Text style={[s.exemploResultado, { flex: 1 }]}>Próximo: conectar tabelas</Text><Icone nome="seta" tamanho={18} cor={cor.azul} /></View></>}
      </View>
      </CenaStuOnboarding></View>
    </TransicaoAcesso>
    <View style={s.acoesBeneficio}>
      <View style={s.paginas}>{beneficios.map((b, i) => <Pressable key={b.titulo} accessibilityRole="button" accessibilityLabel={b.titulo.replace('\n', ' ')} accessibilityState={{ selected: i === pagina }} onPress={() => setPagina(i)} testID={`boas-vindas-pagina-${i + 1}`} style={s.pontoAlvo}><View style={[s.ponto, i === pagina && s.pontoAtual]} /></Pressable>)}</View>
      <BotaoAcesso rotulo={pagina < 2 ? 'Continuar' : podeCriar ? 'Criar minha conta' : 'Entrar no Studoo'} testID="boas-vindas-continuar" seta acao={() => pagina < 2 ? setPagina(p => p + 1) : podeCriar ? criarConta() : entrar()} />
      <LinkAcesso rotulo="Já tenho conta" acao={entrar} testID="boas-vindas-entrar" />
    </View>
  </AcessoTela>;
}

export const acessoEstilos = StyleSheet.create({ descricao: { color: cor.secundario, fontFamily: fontes.corpo, fontSize: 16, lineHeight: 24 }, bloco: { gap: 14 }, espaco: { marginTop: 32 }, contexto: { flexDirection: 'row', alignItems: 'center', gap: 12 }, contextoTexto: { flex: 1, color: cor.secundario, fontFamily: fontes.corpo, fontSize: 14, lineHeight: 21 }, olho: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' } });

const s = StyleSheet.create({
  conteudo: { maxWidth: 430, paddingTop: 28, paddingBottom: 20, backgroundColor: cores.fundo }, pagina: { width: '100%' },
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }, voltar: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 144, height: 144 * 184 / 560 }, palavra: { position: 'absolute', left: 0, top: 0, width: 144 * 348 / 560, height: 144 * 184 / 560, overflow: 'hidden' }, logoInteira: { width: 144, height: 144 * 184 / 560 },
  oculos: { position: 'absolute', left: 144 * 348 / 560, top: 0, width: 144 * 212 / 560, height: 144 * 184 / 560 }, imagemOculos: { position: 'absolute', left: -144 * 348 / 560, top: 0, width: 144, height: 144 * 184 / 560 },
  titulo: { color: cor.texto, fontFamily: fontes.titulo, fontSize: VISUAL_ONBOARDING.titulo.tamanho, lineHeight: VISUAL_ONBOARDING.titulo.linha, fontWeight: VISUAL_ONBOARDING.titulo.peso, letterSpacing: VISUAL_ONBOARDING.titulo.entreletra }, centro: { textAlign: 'center' },
  boas: { marginTop: 36, gap: 8 }, descricao: { color: cor.secundario, fontFamily: fontes.corpo, fontSize: 16, lineHeight: 24 }, formulario: { marginTop: 32, gap: 14 },
  campo: { gap: 8 }, rotulo: { color: cor.texto, fontFamily: fontes.corpo, fontSize: 14, lineHeight: 21, fontWeight: '800' }, caixaCampo: { borderWidth: 1.5, borderColor: cores.bordaCampo, borderRadius: raios.campo, backgroundColor: cores.fundo },
  // Como o campo da web: borda azul e um anel de 3 px no foco; no erro, a borda do erro.
  caixaCampoFocada: { borderColor: cor.azul, boxShadow: '0 0 0 3px rgba(36, 87, 221, 0.16)' }, caixaCampoErro: { borderColor: cor.erro },
  entrada: { minHeight: 49, paddingVertical: 12, paddingHorizontal: 16, color: cor.texto, fontFamily: fontes.corpo, fontSize: 16, lineHeight: 24 }, acessorio: { position: 'absolute', right: 3, top: 0, bottom: 0, justifyContent: 'center' }, olho: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  erro: { color: cor.erro, fontFamily: fontes.corpo, fontSize: 14, lineHeight: 21, fontWeight: '700' }, link: { minHeight: 44, paddingVertical: 10, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' }, linkTexto: { color: cor.azul, fontFamily: fontes.corpo, fontWeight: '800', fontSize: 15, lineHeight: 22, textAlign: 'center' }, linkDiscreto: { color: cor.secundario, fontWeight: '700' },
  alternativas: { gap: 10 }, divisor: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 10, marginBottom: 10 }, linha: { height: 1.5, flex: 1, backgroundColor: cores.gelo }, ou: { color: cor.secundario, fontFamily: fontes.corpo, fontSize: 13, lineHeight: 20, fontWeight: '800' }, provedor: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 12, paddingHorizontal: 14, borderWidth: 1.5, borderColor: cores.bordaCampo, borderRadius: raios.campo, backgroundColor: cores.fundo }, provedorTexto: { color: cor.texto, fontFamily: fontes.corpo, fontSize: 16, lineHeight: 24, fontWeight: '800', flexShrink: 1 },
  outros: { marginTop: 22 }, cadastroLinha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', columnGap: 5 }, outrosTexto: { color: cor.secundario, fontFamily: fontes.corpo, fontSize: 15, lineHeight: 22 }, rodape: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginTop: 'auto', paddingTop: 28 }, emailContexto: { flexDirection: 'row', alignItems: 'center', gap: 12 }, emailTexto: { color: cor.secundario, fontFamily: fontes.corpo, fontSize: 14, lineHeight: 21, flex: 1 }, labelSenha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }, avisoVisitante: { padding: 16, borderRadius: raios.campo, borderWidth: 1.5, borderColor: cores.destaqueBorda, backgroundColor: cores.nevoa, gap: 8 },
  beneficio: { alignItems: 'stretch', marginTop: 24 },
  tituloBeneficio: { fontSize: VISUAL_ONBOARDING.titulo.tamanho, lineHeight: VISUAL_ONBOARDING.titulo.linha, fontWeight: VISUAL_ONBOARDING.titulo.peso, letterSpacing: VISUAL_ONBOARDING.titulo.entreletra },
  tituloBeneficioAzul: { color: cor.azul },
  descricaoBeneficio: { fontSize: VISUAL_ONBOARDING.descricao.tamanho, lineHeight: VISUAL_ONBOARDING.descricao.linha, minHeight: 69, marginTop: 12, textAlign: 'left' },
  cenaBeneficio: { marginTop: 20 },
  exemplo: { paddingVertical: 12, paddingHorizontal: 16, marginHorizontal: 12, minHeight: 108, borderRadius: VISUAL_ONBOARDING.raio.cartao, backgroundColor: cores.fundo, borderWidth: 1.5, borderColor: VISUAL_ONBOARDING.cores.borda, gap: 9, marginTop: -8 },
  seloExemplo: { color: cor.secundario, fontFamily: fontes.corpo, fontSize: 13, lineHeight: 20, fontWeight: '800' }, linhaExemplo: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }, exemploTexto: { color: cor.texto, fontFamily: fontes.corpo, fontWeight: '700', fontSize: 14, lineHeight: 21 }, exemploResultado: { color: cor.azul, fontFamily: fontes.corpo, fontWeight: '800', fontSize: 14, lineHeight: 21 }, exemploDetalhe: { color: cor.secundario, fontFamily: fontes.corpo, fontSize: 13, lineHeight: 20, fontWeight: '600' }, trilho: { height: 8, borderRadius: 999, backgroundColor: cores.gelo, overflow: 'hidden' }, progresso: { height: 8, width: '20%', borderRadius: 999, backgroundColor: cor.azul }, acoesBeneficio: { marginTop: 'auto', paddingTop: 5 }, paginas: { flexDirection: 'row', justifyContent: 'center', minHeight: 44 }, pontoAlvo: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' }, ponto: { width: 8, height: 8, borderRadius: 4, backgroundColor: cores.bordaCampo }, pontoAtual: { width: 24, backgroundColor: cor.azul },
});
