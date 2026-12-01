import { useState, type ComponentRef, type Ref } from 'react';
import { falarTextoComFormulas } from '@studoo/contratos';
import { FormulaNaOpcao, TextoComFormulas, useTrechos } from './texto-com-formulas';
import { Animated, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { usePulinho } from './animacoes';
import { degrauFora, estilos } from './interface';
import { cores, fontes } from './tema';
import { focoVisivel } from './foco';
import { CORES_FITA_AULA, Carimbo, useTremorDoCarimbo } from './fita-aula';

/** Letras das opções de múltipla escolha, como na web (A, B, C…). */
export const letras = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

/**
 * Opção de múltipla escolha da aula: cartão com a letra à esquerda, o texto alinhado à esquerda e os estados de marcada,
 * certa e errada. O desafio da ponte usa o mesmo cartão, como decidido no levantamento de paridade (PT5).
 */
export function Opcao({ id, letra, texto, selecionada, retorno, desativada, apagada, acao, corTextoErro = cores.tinta, referencia, carimbo }: {
  /** Fita (M7): o texto do carimbo gentil na opção errada; sem ele, a errada fica só em âmbar. */
  carimbo?: string;
  /** A opção em si, para quem leva o foco do leitor de tela até ela (o "Tentar de novo" do "Resolva comigo"). */
  referencia?: Ref<ComponentRef<typeof Pressable>>;
  /** Cor do texto da opção errada: âmbar na aula; no desafio da ponte, a web mantém o azul da marcada. */
  corTextoErro?: string;
  id: string;
  letra: string;
  texto: string;
  selecionada: boolean;
  retorno: 'certa' | 'errada' | null;
  desativada: boolean;
  apagada: boolean;
  acao: () => void;
}) {
  const [focada, setFocada] = useState(false);
  const pulo = usePulinho(retorno === 'certa', 1.04);
  const comCarimbo = retorno === 'errada' && Boolean(carimbo);
  const tremor = useTremorDoCarimbo(comCarimbo);
  let estado = null;
  // Fita: a opção é um bilhete, com o degrau de 4 sempre na tinta (box-shadow 0 4px 0 var(--tinta) na web); o estado muda o fundo.
  const corDegrau: string = cores.tinta;
  if (retorno === 'certa') estado = opcaoEstilos.opcaoCerta;
  else if (retorno === 'errada') estado = opcaoEstilos.opcaoErrada;
  else if (selecionada) estado = opcaoEstilos.opcaoSelecionada;

  // Spec 16, item 6: o quadrinho da letra cresce com o texto do sistema (lado de 1,75 × o tamanho da letra, no mínimo 30,
  // sempre quadrado e raio 9); o texto da opção ocupa o resto da linha e quebra ao lado dele, nunca por baixo.
  const { fontScale } = useWindowDimensions();
  const lado = ladoDaLetra(fontScale);
  const trechos = useTrechos(texto.trim());
  const formula = trechos.length === 1 && trechos[0].tipo === 'formula' ? trechos[0] : null;
  const estiloDoTexto = [estilos.texto, opcaoEstilos.opcaoTexto, selecionada && !retorno && { color: cores.tinta },
    retorno === 'certa' && { color: cores.sucesso }, retorno === 'errada' && { color: corTextoErro }];
  return (
    <Animated.View style={{ transform: [{ scale: pulo }, { translateX: tremor }], opacity: apagada ? 0.55 : 1 }}>
      {/* aria-checked além do accessibilityState: o React Native Web só lê os atributos aria-* (o leitor de tela da web precisava do estado). */}
      <Pressable ref={referencia} testID={`opcao-${id}`} accessibilityRole="radio" accessibilityState={{ checked: selecionada, disabled: desativada }} aria-checked={selecionada}
        // O texto falado (a fórmula lida pela árvore): nunca o texto cru com `$…$` (caso real cb532bb, opções só em fórmula).
        accessibilityLabel={falarTextoComFormulas(texto)} disabled={desativada} onPress={acao} onFocus={() => setFocada(focoVisivel())} onBlur={() => setFocada(false)}
        style={({ pressed }) => [degrauFora(4, 16, corDegrau, pressed), focada && estilos.foco]}>
        {/* A face: borda de 2 que fecha em volta (o degrau de 4 é o pai, por fora, como a sombra da web). */}
        <View style={[opcaoEstilos.opcao, estado]}>
        <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
          style={[opcaoEstilos.letra, { width: lado, height: lado }, selecionada && opcaoEstilos.letraSelecionada, retorno === 'certa' && opcaoEstilos.letraCerta,
            retorno === 'errada' && opcaoEstilos.letraErrada]}>
          <Text style={[opcaoEstilos.letraTexto, (selecionada || retorno === 'certa') && !(retorno === 'errada') && { color: cores.fundo }]}>{letra}</Text>
        </View>
        {/* Como na web: o texto da opção marcada fica verde no acerto e âmbar no erro. */}
        {/* Marcada (antes de verificar), o texto vai para o azul escuro da web (.opcoes label:has(input:checked)). */}
        {formula ? <FormulaNaOpcao formula={formula} estilo={estiloDoTexto} />
          : <TextoComFormulas texto={texto} estilo={estiloDoTexto} />}
        {comCarimbo && <Carimbo texto={carimbo ?? ''} />}
        </View>
      </Pressable>
    </Animated.View>
  );
}

/**
 * O tamanho da letra da opção (14) e o lado do quadrinho: 1,75 × a letra já ampliada pelo sistema, no mínimo 30, sem
 * arredondar, como a web (calc(1.75em), 30 / 36,75 / 49 a 100, 150 e 200% de texto).
 */
export const LETRA_DA_OPCAO = 14;
export function ladoDaLetra(fontScale: number) {
  return Math.max(30, 1.75 * LETRA_DA_OPCAO * (fontScale > 0 ? fontScale : 1));
}

const opcaoEstilos = StyleSheet.create({
  // .opcoes label: 60 de altura mínima, 12 × 16 de respiro, borda de 2 em volta e raio de 16.
  // Fita: o bilhete, contorno de 2,5 na tinta (a web: border 2.5px solid var(--tinta)); os estados mudam só o fundo.
  opcao: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 16, borderWidth: 2.5,
    borderColor: cores.tinta, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: cores.fundo },
  opcaoSelecionada: { backgroundColor: CORES_FITA_AULA.marcada },
  opcaoCerta: { backgroundColor: CORES_FITA_AULA.certa },
  opcaoErrada: { backgroundColor: CORES_FITA_AULA.errada },
  opcaoTexto: { flex: 1, fontWeight: '700', color: cores.tinta },
  // A letra numa caixinha mono lavanda na tinta; marcada na ação, certa no verde, errada no ouro.
  letra: { width: 30, height: 30, flexShrink: 0, alignSelf: 'center', borderRadius: 9, borderWidth: 2, borderColor: cores.tinta, alignItems: 'center', justifyContent: 'center',
    backgroundColor: cores.ceu },
  letraSelecionada: { backgroundColor: cores.acao },
  letraCerta: { backgroundColor: cores.sucesso },
  letraErrada: { backgroundColor: cores.ouro },
  letraTexto: { color: cores.tinta, fontFamily: fontes.mono, fontWeight: '700', fontSize: LETRA_DA_OPCAO, lineHeight: 18, textAlign: 'center' },
});
