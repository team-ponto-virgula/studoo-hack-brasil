import { LIMITE_PERGUNTAS_DIAGNOSTICO, perfilDiagnosticoValido, type PassoDiagnostico, type PerfilDiagnostico } from '@studoo/contratos';
import type { ReactNode } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Botao, Tela, Titulo, estilos } from './interface';
import { Stu } from './mascote';
import { Bilhete, Olho, Picote } from './fita';
import { cores, fontes } from './tema';
import { EsperaViva } from './espera-viva';
import { mensagemDoCodigo, mensagens } from './mensagens';

type Pergunta = Extract<PassoDiagnostico, { tipo: 'pergunta' }>;

export function passoValido(passo: PassoDiagnostico, anterior: Pergunta | null): boolean {
  if (!passo?.id || (anterior && passo.id !== anterior.id)) return false;
  if (passo.tipo === 'resultado') return perfilDiagnosticoValido(passo.perfil);
  if (passo.tipo !== 'pergunta' || !Number.isInteger(passo.numero) || passo.numero < 1 ||
      passo.numero >= LIMITE_PERGUNTAS_DIAGNOSTICO || (anterior && passo.numero <= anterior.numero)) return false;
  return Boolean(passo.pergunta?.id && passo.pergunta.enunciado && Array.isArray(passo.pergunta.opcoes) &&
    passo.pergunta.opcoes.some(opcao => opcao.texto === 'Ainda não sei'));
}

export function Diagnostico({ objetivo, passo, ocupado, erro, acoes, consultar, repetir, gerar, pular, voltar, perguntaAnterior }: {
  objetivo: string;
  passo: PassoDiagnostico | null;
  ocupado: boolean;
  erro: string | null;
  acoes: ReactNode;
  consultar: (opcaoId?: string) => void;
  repetir: () => void;
  gerar: () => void;
  pular: () => void;
  voltar: () => void;
  perguntaAnterior?: () => void;
}) {
  const pergunta = passo?.tipo === 'pergunta' ? passo : null;
  const resultado = passo?.tipo === 'resultado' ? passo : null;
  const { width, height } = useWindowDimensions();
  const baixa = width < 768 && height <= 700;
  const rotuloRepetir = erro === 'consentimento_ia' ? mensagens.privacidade.permitirAgora : mensagens.tentarNovamente;
  return (
    <Tela pagina="diagnostico" avisoNoFluxo acoes={acoes} rodape={<View style={{ gap: 8 }}>
      {(!passo || erro) && <Botao plano rotulo={erro ? rotuloRepetir : 'Responder perguntas'}
        testID={passo ? 'diagnostico-repetir' : 'diagnostico-iniciar'} desativado={ocupado} acao={erro ? repetir : () => consultar()} />}
      {resultado && <Botao plano rotulo="Montar minha trilha" testID="diagnostico-montar" acao={gerar} />}
      {/* Fita, como .acoes-texto da web: as ações de texto numa linha que quebra, centrada. */}
      <View style={estilos.acoesTexto}>
      <Botao plano rotulo="Pular perguntas" testID="diagnostico-pular" variante="texto" acao={pular} />
      {perguntaAnterior && <Botao plano rotulo="Pergunta anterior" testID="diagnostico-anterior" variante="texto"
        desativado={ocupado} acao={perguntaAnterior} />}
      <Botao plano rotulo="Voltar ao pedido" testID="diagnostico-voltar" variante="texto" acao={voltar} />
      </View>
    </View>}>
      <View style={{ gap: 12 }}>
        {/* O servidor já numera a partir de 1 (Diagnostico.passo @default(1)). */}
        {pergunta && <Olho>Pergunta {pergunta.numero} · até {LIMITE_PERGUNTAS_DIAGNOSTICO}</Olho>}
        <View style={!passo && s.abertura}>
          <Titulo key={pergunta?.pergunta.id ?? passo?.tipo ?? 'preparando'} testID="diagnostico-titulo" foco
            estilo={!passo && [s.tituloAbertura, baixa && s.tituloBaixo, width >= 768 && s.tituloLargo]}>
            {pergunta?.pergunta.enunciado ?? (resultado ? 'Seu ponto de partida' : 'Por onde começamos?')}
          </Titulo>
          {!passo && <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Stu nome="stu-curioso" tamanho={baixa ? 56 : 72} animado="uma-vez" />
          </View>}
        </View>
        {/* Fita (docs/ui/DIRECAO-FITA.md, Diagnóstico): o pedido como bilhete, o ingresso do pedido já preenchido; na abertura,
            o convite no canhoto, depois do picote. Igual a .diagnostico-bilhete da web. */}
        <Bilhete estiloFora={s.bilhete}>
          <View style={s.pedido}>
            <Olho>{mensagens.pedido.seuPedido}</Olho>
            <Text style={s.objetivo}>{objetivo}</Text>
          </View>
          {!passo && <>
            <Picote />
            <Text style={[estilos.texto, s.convite]}>Responda algumas perguntas rápidas para ajustar a trilha ao que você quer aprender e ao que já sabe fazer.</Text>
          </>}
        </Bilhete>
        {ocupado && <EsperaViva motivo="diagnostico" compacta testID="espera-diagnostico" />}
        {/* Fita, como .aviso-erro da web: bilhete branco na tinta com a faixa rosa à esquerda. */}
        {erro && <View style={s.avisoErro}><Text role="alert" accessibilityLiveRegion="assertive" style={[estilos.texto, s.avisoErroTexto]}>
          {erro === 'consentimento_ia' || erro === 'ia_indisponivel' ? mensagemDoCodigo(erro) : 'Não foi possível carregar a pergunta. Você pode tentar novamente ou montar a trilha direto.'}
        </Text></View>}
        {pergunta?.pergunta.opcoes.map((opcao, indice) => (
          <Botao key={opcao.id} rotulo={opcao.texto} testID={`diagnostico-opcao-${indice}`}
            variante="secundario" desativado={ocupado} acao={() => consultar(opcao.id)} />
        ))}
        {resultado && <PontoDePartida perfil={resultado.perfil} />}
      </View>
    </Tela>
  );
}

const s = StyleSheet.create({
  avisoErro: { paddingVertical: 12, paddingHorizontal: 16, borderWidth: 2, borderLeftWidth: 8, borderColor: cores.tinta, borderLeftColor: '#F0B5BE',
    borderRadius: 16, backgroundColor: cores.fundo, boxShadow: `0 4px 0 ${cores.tinta}` },
  avisoErroTexto: { color: cores.erro, fontWeight: '700' },
  abertura: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  tituloAbertura: { flex: 1, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 },
  tituloBaixo: { fontSize: 24, lineHeight: 30 },
  tituloLargo: { fontSize: 36, lineHeight: 43 },
  bilhete: { marginTop: 6 },
  pedido: { gap: 6, paddingTop: 14, paddingBottom: 16, paddingHorizontal: 18 },
  objetivo: { color: cores.tinta, fontFamily: fontes.titulo, fontWeight: '700', fontSize: 24, lineHeight: 30, letterSpacing: -0.5 },
  convite: { paddingTop: 14, paddingBottom: 16, paddingHorizontal: 18, color: cores.tintaSuave, fontSize: 15, lineHeight: 22 },
});

export function PontoDePartida({ perfil, primeiroPasso }: { perfil: PerfilDiagnostico; primeiroPasso?: string }) {
  if (!perfilDiagnosticoValido(perfil)) return null;
  const nivel = { basico: 'básico', intermediario: 'intermediário', avancado: 'avançado' }[perfil.nivel];
  return <View testID="diagnostico-proposta" style={{ gap: 8 }}>
    <Text accessibilityRole="header" style={estilos.tituloBloco}>Ponto de partida</Text>
    <Text style={estilos.texto}>{primeiroPasso ?? (perfil.demonstrados.length ? 'Vamos partir do que você já mostrou.' : 'Vamos começar pelos fundamentos.')}</Text>
    {perfil.demonstrados.length > 0 && <Text style={estilos.texto}>Você mostrou que já sabe: {perfil.demonstrados.join(', ')}.</Text>}
    {perfil.lacunas.length > 0 && <Text style={estilos.texto}>Vamos praticar: {perfil.lacunas.join(', ')}.</Text>}
    <Text accessibilityRole="header" style={estilos.tituloBloco}>Você vai aprender</Text>
    <Text style={estilos.texto}>{perfil.escopo} · nível {nivel}</Text>
  </View>;
}
