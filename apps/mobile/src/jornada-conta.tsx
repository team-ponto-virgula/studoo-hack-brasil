import type { EstadoOnboarding, MetaLicoesDia, ResumoRetencao } from '@studoo/contratos/onboarding';
import { LIMITES_GERACAO } from '@studoo/contratos';
import { METAS_VISUAIS_ONBOARDING, VISUAL_ONBOARDING } from '@studoo/contratos/onboarding-visual';
import { useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, Image, Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Marcado, Sobe, estilosContas, giroDaPilha } from './fita-contas';
import { Botao, Campo, Tela, TecladoAberto, Titulo, estilos } from './interface';
import { mensagemDeErro } from './mensagens';
import { cores, fontes, raios } from './tema';
import { ouvirVoltar } from './voltar';

export const OBJETIVO_MATERIAL_ONBOARDING = 'Quero estudar a partir de um material';
export type ModoPrimeiroEstudo = 'assunto' | 'material';
const METAS = METAS_VISUAIS_ONBOARDING;
const MARGEM_VERTICAL_PAGINA = 24;

/** A animação interna da Tela não estica os filhos; este corpo local sustenta o rodapé automático. */
function CorpoPreparacao({ children }: { children: ReactNode }) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const teclado = useContext(TecladoAberto);
  const alturaLivre = Math.max(0, height - insets.top - insets.bottom - 2 * MARGEM_VERTICAL_PAGINA);
  return <View style={{ minHeight: teclado ? 0 : alturaLivre }}>{children}</View>;
}

/** A ação principal é o botão da Jornada Azul (face de 52, degrau de 4, seta colada ao rótulo); as outras são ações de texto com alvo de 44. */
function Acao({ children, acao, testID, secundaria = false, desativada = false, seta = false }: {
  children: string; acao: () => void; testID: string; secundaria?: boolean; desativada?: boolean; seta?: boolean;
}) {
  if (!secundaria) return <Botao rotulo={children} acao={acao} testID={testID} desativado={desativada} icone={seta ? 'seta' : undefined} />;
  // Fita, ações de texto (pedido do Miguel, 28/11): a ação de texto comum (tinta sublinhada, alvo de 44).
  return <Botao plano variante="texto" rotulo={children} acao={acao} testID={testID} desativado={desativada} />;
}

/** Duas escolhas úteis, salvas na conta antes de iniciar o pipeline real de estudo. */
export function PrepararPrimeiroEstudo({ estado, ocupado, erro, preparar, adiar }: {
  estado: EstadoOnboarding;
  ocupado: boolean;
  erro: string | null;
  preparar: (objetivo: string, meta: MetaLicoesDia, modo: ModoPrimeiroEstudo) => Promise<void>;
  adiar: () => Promise<void>;
}) {
  const [passo, setPasso] = useState<'objetivo' | 'meta'>('objetivo');
  const [objetivo, setObjetivo] = useState(estado.objetivo ?? '');
  const [meta, setMeta] = useState<MetaLicoesDia>(estado.metaLicoesDia);
  const [modo, setModo] = useState<ModoPrimeiroEstudo>(estado.modo);
  const [validacao, setValidacao] = useState<string | null>(null);
  const campo = useRef<ComponentRef<typeof TextInput>>(null);
  const emCurso = useRef(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const registro = ouvirVoltar(() => {
      if (ocupado || emCurso.current) return true;
      if (passo === 'meta') { setPasso('objetivo'); return true; }
      return false;
    }, passo === 'meta');
    return () => registro.remove();
  }, [passo, ocupado]);

  function continuar(material = false) {
    if (ocupado) return;
    if (!material && objetivo.trim().length < LIMITES_GERACAO.objetivoMin) {
      setValidacao('Conte um pouco mais sobre o que quer aprender.');
      AccessibilityInfo.announceForAccessibility('Conte um pouco mais sobre o que quer aprender.');
      campo.current?.focus();
      return;
    }
    setModo(material ? 'material' : 'assunto');
    setValidacao(null);
    Keyboard.dismiss();
    setPasso('meta');
  }

  async function concluir() {
    if (ocupado || emCurso.current) return;
    emCurso.current = true;
    try {
      await preparar(modo === 'material' ? objetivo.trim() || OBJETIVO_MATERIAL_ONBOARDING : objetivo.trim(), meta, modo);
    } finally { emCurso.current = false; }
  }

  return <Tela pagina={`onboarding-${passo}`} semCabecalho estiloConteudo={s.pagina}>
    <CorpoPreparacao>
    <View style={s.topo}>
      <Image source={require('../assets/marca/logo-com-sorriso.png')} style={s.logo} resizeMode="contain" accessibilityLabel="Studoo" />
    </View>
    <View style={s.passos} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[s.passo, s.passoAtivo]} /><View style={[s.passo, passo === 'meta' && s.passoAtivo]} />
    </View>
    <Sobe indice={0} estilo={s.introducao}>
      <Text style={s.contexto}>Seu primeiro estudo · {passo === 'objetivo' ? '1' : '2'} de 2</Text>
      <Titulo foco key={passo} testID={`titulo-onboarding-${passo}`} estilo={s.titulo}>
        <Marcado texto={passo === 'objetivo' ? 'O que você quer aprender?' : 'Um passo por dia.'} />
      </Titulo>
      <Text style={s.descricao}>{passo === 'objetivo'
        ? 'Conte seu objetivo. O Stu transforma esse começo em uma trilha.'
        : 'Escolha uma meta que caiba na sua rotina. Você pode mudar depois.'}</Text>
    </Sobe>

    {passo === 'objetivo' ? <Sobe key="objetivo" indice={1} estilo={s.conteudo}>
      <Campo campoRef={campo} rotulo="Seu objetivo" testID="onboarding-objetivo" value={objetivo}
        onChangeText={(valor) => { setObjetivo(valor); setValidacao(null); }} placeholder="Quero aprender SQL para…" placeholderTextColor={cores.tintaSuave}
        multiline maxLength={LIMITES_GERACAO.objetivoMax} editable={!ocupado} style={s.campo} estiloRotulo={s.rotulo}
        erro={validacao ?? undefined} textAlignVertical="top" />
    </Sobe> : <View style={s.conteudo} accessibilityRole="radiogroup" accessibilityLabel="Meta diária de lições">
      {/* Fita: as metas assentam como a pilha leve (alternando a inclinação), como .jornada-metas > .jornada-meta na web. */}
      {METAS.map((item, indice) => <Sobe key={item.valor} indice={indice + 1} giro={giroDaPilha(indice)}><Pressable testID={`onboarding-meta-${item.valor}`} accessibilityRole="radio"
        accessibilityLabel={`${item.titulo}, ${item.descricao}`} accessibilityState={{ checked: meta === item.valor, disabled: ocupado }} disabled={ocupado}
        onPress={() => setMeta(item.valor)} style={({ pressed }) => [s.opcao, meta === item.valor && s.opcaoSelecionada, pressed && s.pressionada]}>
        <View style={[s.numeroMeta, meta === item.valor && s.numeroMetaSelecionado]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Text style={[s.numeroMetaTexto, meta === item.valor && s.numeroMetaTextoSelecionado]}>{item.valor}</Text></View>
        <View style={s.opcaoTextos}><Text style={s.opcaoTitulo}>{item.titulo}</Text><Text style={s.opcaoTexto}>{item.descricao}</Text></View>
        <View style={[s.radio, meta === item.valor && s.radioSelecionado]}>{meta === item.valor && <View style={s.radioCentro} />}</View>
      </Pressable></Sobe>)}
    </View>}
    {erro && <Text accessibilityRole="alert" testID="onboarding-erro" style={s.erro}>{erro}</Text>}
    <Sobe indice={2} estilo={s.acoes}>
      <Acao testID={passo === 'objetivo' ? 'onboarding-continuar' : 'onboarding-preparar'} desativada={ocupado} seta
        acao={passo === 'objetivo' ? () => continuar() : () => void concluir()}>
        {ocupado ? 'Salvando seu começo…' : passo === 'objetivo' ? 'Continuar' : 'Preparar meu estudo'}
      </Acao>
      {/* As duas ações de texto numa linha centrada que quebra, na mesma ordem. */}
      <View style={estilos.acoesTexto}>
        {passo === 'objetivo'
          ? <Acao testID="onboarding-material" secundaria desativada={ocupado} acao={() => continuar(true)}>Tenho um material</Acao>
          : <Acao testID="onboarding-voltar" secundaria desativada={ocupado} acao={() => setPasso('objetivo')}>Voltar</Acao>}
        <Acao testID="onboarding-adiar" secundaria desativada={ocupado} acao={() => void adiar()}>Mais tarde</Acao>
      </View>
    </Sobe>
    </CorpoPreparacao>
  </Tela>;
}

/** Integra-se ao próximo passo existente; não cria outra ação primária. */
export function MetaDoDiaMobile({ resumo, mudarMeta, compacto = false }: {
  resumo: ResumoRetencao;
  mudarMeta?: (meta: MetaLicoesDia) => Promise<void>;
  compacto?: boolean;
}) {
  const [editando, setEditando] = useState(false);
  const [meta, setMeta] = useState<MetaLicoesDia>(resumo.metaLicoesDia);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const enviando = useRef(false);
  useEffect(() => { if (!editando) setMeta(resumo.metaLicoesDia); }, [resumo.metaLicoesDia, editando]);
  async function salvar() {
    if (!mudarMeta || enviando.current) return;
    enviando.current = true; setOcupado(true); setErro(null);
    try { await mudarMeta(meta); setEditando(false); }
    catch (falha) { setErro(mensagemDeErro(falha)); }
    finally { enviando.current = false; setOcupado(false); }
  }
  return <View testID="meta-hoje" style={[s.meta, compacto && s.metaCompacta]}>
    <View style={s.metaCabeca}>
      <Text style={s.metaTitulo}>{resumo.metaAtingida
        ? `Meta atingida · ${resumo.licoesHoje} ${resumo.licoesHoje === 1 ? 'lição' : 'lições'} hoje`
        : `Hoje: ${resumo.licoesHoje} de ${resumo.metaLicoesDia} ${resumo.metaLicoesDia === 1 ? 'lição' : 'lições'}`}</Text>
      {mudarMeta && !compacto && <Botao plano variante="texto" testID="mudar-meta" rotulo={editando ? 'Cancelar' : 'Mudar meta'} desativado={ocupado}
        acao={() => { setEditando(!editando); setErro(null); }} estilo={s.link} />}
    </View>
    <View accessibilityRole="progressbar" accessibilityLabel="Meta diária de estudo"
      accessibilityValue={{ min: 0, max: resumo.metaLicoesDia, now: Math.min(resumo.licoesHoje, resumo.metaLicoesDia) }} style={s.trilho}>
      <View style={[s.preenchimento, { width: `${Math.min(1, resumo.licoesHoje / resumo.metaLicoesDia) * 100}%` }]} />
    </View>
    {!compacto && resumo.metaAtingida && <Text style={s.metaTexto}>Meta de hoje concluída. Você pode descansar ou seguir.</Text>}
    {editando && <View style={s.editor}>
      <View style={s.conteudo} accessibilityRole="radiogroup" accessibilityLabel="Meta diária de lições">
        {METAS.map((item) => <Pressable key={item.valor} accessibilityRole="radio" testID={`editar-meta-${item.valor}`}
          accessibilityLabel={`${item.titulo}, ${item.descricao}`} accessibilityState={{ checked: meta === item.valor, disabled: ocupado }} disabled={ocupado}
          onPress={() => setMeta(item.valor)} style={[s.opcao, meta === item.valor && s.opcaoSelecionada]}>
          <View style={[s.numeroMeta, meta === item.valor && s.numeroMetaSelecionado]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Text style={[s.numeroMetaTexto, meta === item.valor && s.numeroMetaTextoSelecionado]}>{item.valor}</Text></View>
          <View style={s.opcaoTextos}><Text style={s.opcaoTitulo}>{item.titulo}</Text><Text style={s.opcaoTexto}>{item.descricao}</Text></View>
          <View style={[s.radio, meta === item.valor && s.radioSelecionado]}>{meta === item.valor && <View style={s.radioCentro} />}</View>
        </Pressable>)}
      </View>
      <Acao testID="salvar-meta" desativada={ocupado} acao={() => void salvar()}>{ocupado ? 'Salvando…' : 'Salvar meta'}</Acao>
      {erro && <Text accessibilityRole="alert" style={s.erro}>{erro}</Text>}
    </View>}
  </View>;
}

const s = StyleSheet.create({
  pagina: { flexGrow: 1, paddingHorizontal: 28, paddingTop: MARGEM_VERTICAL_PAGINA, paddingBottom: MARGEM_VERTICAL_PAGINA, gap: 0, maxWidth: 620 },
  topo: { flexDirection: 'row', alignItems: 'center', minHeight: 47, marginBottom: 0 },
  logo: { width: 144, height: 47 },
  passos: { flexDirection: 'row', gap: 6, marginTop: 20 },
  // Fita: os passos como os segmentos da carta da frente (contorno de 2 na tinta, feito em ouro), como a web.
  passo: { flex: 1, height: 12, borderRadius: 4, borderWidth: 2, borderColor: cores.tinta, backgroundColor: cores.fundo },
  passoAtivo: { backgroundColor: cores.ouro },
  introducao: { alignItems: 'flex-start', marginTop: 24 },
  contexto: { ...estilosContas.olhoSecao, marginTop: 0, marginBottom: 8 },
  titulo: { fontFamily: fontes.titulo, fontSize: VISUAL_ONBOARDING.titulo.tamanho, lineHeight: VISUAL_ONBOARDING.titulo.linha, fontWeight: VISUAL_ONBOARDING.titulo.peso, letterSpacing: VISUAL_ONBOARDING.titulo.entreletra, color: cores.tinta, marginTop: 0 },
  descricao: { fontFamily: fontes.corpo, fontSize: VISUAL_ONBOARDING.descricao.tamanho, lineHeight: VISUAL_ONBOARDING.descricao.linha, color: cores.tintaSuave, marginTop: 8, marginBottom: 24 },
  conteudo: { gap: 12 },
  rotulo: { fontFamily: fontes.corpo, fontWeight: '800', fontSize: 14, lineHeight: 21, color: cores.texto },
  campo: { fontFamily: fontes.corpo, fontSize: 16, lineHeight: 24, minHeight: 120, borderWidth: 2, borderRadius: VISUAL_ONBOARDING.raio.campo, borderColor: cores.tinta, color: cores.texto, backgroundColor: cores.fundo, paddingVertical: 12, paddingHorizontal: 16 },
  acoes: { gap: 4, marginTop: 'auto', paddingTop: 24 },
  // As ações de texto ("Tenho um material", "Voltar", "Mais tarde"): alvo de 44, azul 800 como os links de ação da web.
  pressionada: { opacity: .78 },
  erro: { color: cores.erro, fontFamily: fontes.corpo, fontSize: 14, lineHeight: 21, fontWeight: '700', marginTop: 8 },
  // Fita: a meta é uma opção de bilhete (pilha leve: contorno de 2 e degrau de 3 na tinta), escolhida em ouro claro, com o
  // número em ouro; como .jornada-meta na web.
  opcao: { ...estilosContas.pilha, minHeight: 72, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  opcaoSelecionada: estilosContas.opcaoMarcada,
  numeroMeta: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: cores.tinta, alignItems: 'center', justifyContent: 'center', backgroundColor: cores.fundo },
  numeroMetaSelecionado: { backgroundColor: cores.ouro },
  numeroMetaTextoSelecionado: { color: cores.tinta },
  numeroMetaTexto: { fontFamily: fontes.titulo, fontSize: 22, lineHeight: 28, fontWeight: '700', color: cores.tinta },
  opcaoTextos: { flex: 1, gap: 2 },
  opcaoTitulo: { fontFamily: fontes.corpo, fontSize: 16, lineHeight: 24, fontWeight: '800', color: cores.tinta },
  opcaoTexto: { fontFamily: fontes.corpo, fontSize: 14, lineHeight: 21, fontWeight: '600', color: cores.tintaSuave },
  radio: { width: 22, height: 22, borderWidth: 2, borderRadius: 11, borderColor: cores.tinta, backgroundColor: cores.fundo, alignItems: 'center', justifyContent: 'center' },
  radioSelecionado: { borderColor: cores.tinta }, radioCentro: { width: 10, height: 10, borderRadius: 5, backgroundColor: cores.tinta },
  link: { paddingHorizontal: 4 },
  meta: { gap: 4 }, metaCompacta: { paddingVertical: 4 },
  metaCabeca: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 },
  metaTitulo: { fontFamily: fontes.corpo, fontSize: 14, lineHeight: 21, color: cores.tinta, fontWeight: '800', flexShrink: 1 },
  metaTexto: { fontFamily: fontes.corpo, fontSize: 14, lineHeight: 21, color: cores.tintaSuave },
  // Fita: a barra da meta como os segmentos (contorno de 2 na tinta, preenchida em ouro), como .meta-estudo progress na web.
  trilho: { height: 12, borderRadius: 6, borderWidth: 2, borderColor: cores.tinta, overflow: 'hidden', backgroundColor: cores.fundo },
  preenchimento: { height: 8, backgroundColor: cores.ouro },
  editor: { gap: 12, marginVertical: 8 },
  opcoesCompactas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  opcaoCompacta: { flex: 1, minWidth: 78, minHeight: 68, borderWidth: 1.5, borderColor: cores.bordaCampo, borderRadius: raios.campo, paddingHorizontal: 8, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', gap: 3 },
  metaOpcaoNumero: { fontFamily: fontes.titulo, fontSize: 18, lineHeight: 24, fontWeight: '700', color: cores.texto },
  metaOpcaoNome: { fontFamily: fontes.corpo, fontSize: 13, lineHeight: 20, color: cores.textoSecundario },
});
