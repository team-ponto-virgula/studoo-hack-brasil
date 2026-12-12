import { AvisoDemonstracao } from './aviso-demonstracao';
import { ApoioDaLicao } from './estudio-adaptativo';
import { focarSemRolar } from './foco';
import type { ClienteEstudio, NomeStu } from '@studoo/contratos';
import type { ClienteElegibilidadeVoz } from './voz-ao-vivo-painel';
import {
  acertouParte,
  embaralharExercicioDaRodada,
  etapasDaLicao,
  exerciciosDaLicao,
  faltaParaVerificar,
  motivoParaRever,
  ordemInicial,
  respostaParaTentarDeNovo,
  respostaCompleta,
  ultimoExercicio,
  migrarPassoAula,
  VERSAO_ETAPAS_AULA,
  type AutoAvaliacao,
  type Avaliacao,
  falarTextoComFormulas,
  textoSemFormulas,
  type EscolhaNoSuaVez,
  type EtapaAula,
  type ExercicioPublico,
  type LicaoDetalhe,
  etapaTemFolga,
} from '@studoo/contratos';
import { useEffect, useMemo, useRef, useState, type ComponentRef, type MutableRefObject, type ReactNode, type Ref } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useAparecer, usePulinho } from './animacoes';
import {
  TranscritorContexto,
  Associar,
  CampoAberta,
  CorrecaoAberta,
  Escuta,
  EtapaPratica,
  Falas,
  Passos,
  RecursoDaLicao,
  TextoComFalas,
  Trecho,
  VerdadeiroFalso,
  pararVoz,
} from './aula-formatos';
import { CONTEXTO_DO_ENUNCIADO, CONTEXTO_DO_RETORNO, DesenhoDoVisual, OPCOES_DA_FORMULA, VisuaisDaLicao } from './desenho';
import { alturaDaFiguraNaTela, alturaMaximaDaFigura, desenhoDoVisual, temProcurado } from './desenho-svg';
import { Confete } from './festa';
import { useResolvaComigo } from './resolva-comigo';
import { TextoComFormulas } from './texto-com-formulas';
import { Ordenar } from './ordenar';
import { Icone } from './icone';
import { Botao, BotaoIcone, Campo, EstadoErro, Tela, Titulo, estilos, useBalanco, useMovimentoReduzido, caixaAlta, SeloDemonstracao, Chevron, degrauFora, quebraEquilibrada } from './interface';
import { mensagens, textoDaFalta } from './mensagens';
import { Opcao, letras } from './opcao';
import { BilheteDoRetorno, Carimbo, CORES_FITA_AULA, FioDeContas } from './fita-aula';
import { Olho } from './fita';
import { BotaoSom } from './som';
import { Stu } from './mascote';
import { tocaSons } from './sons';
import { cores, fontes } from './tema';
import type { NomeIcone } from './trilha';

/**
 * O que a pessoa fez na lição, para o resumo da conclusão: `acertos` de `exercicios` (quem segue com um erro termina com
 * menos acertos) e `rever` quando ficou exercício sem acerto ou a prática em "ainda não". Como na web.
 */
export type ResumoLicao = {
  segundos: number;
  tentativas: number;
  dePrimeira: boolean;
  etapas: number;
  acertos: number;
  /** Exercícios acertados na primeira tentativa: o placar da conclusão. */
  acertosDePrimeira: number;
  exercicios: number;
  pratica?: AutoAvaliacao;
  rever: boolean;
  /** Alguma ponte de reforço foi vencida nesta visita: a conclusão mostra o cartão da ponte (só com conteúdo real). */
  ponteConstruida?: boolean;
  /** A pessoa explicou ao Stu nesta visita: a conclusão mostra o cartão do ensino. */
  ensinouStu?: boolean;
};

/** O andamento de uma lição, guardado em memória para a pessoa continuar de onde parou (como na web). */
type Andamento = {
  versao?: number;
  rascunhoEnsino?: string;
  passo: number;
  respostas: string[];
  avaliacoes: (Avaliacao | null)[];
  primeiras: (boolean | null)[];
  tentativas: number;
  comprovante: string | null;
  autoAvaliacao: AutoAvaliacao | null;
  revisao: number[] | null;
  /** Segundos já estudados, para o tempo do resumo seguir de onde parou. Como na web. */
  segundos?: number;
  /** O que faltava no cronômetro da prática. Como na web. */
  praticaRestante?: number;
  /** Pontes vencidas e explicação ao Stu desta visita: quem sai e volta no meio ainda vê os cartões da conclusão. */
  pontes?: Record<number, boolean>;
  ensinou?: boolean;
  salvoEm: number;
};
const andamentos = new Map<string, Andamento>();
/** As trilhas com alguma lição começada (e quando): o cartão da trilha diz Continuar. Como na web. */
const planosComAndamento = new Map<string, number>();

export function limparAndamentosDaSessao() {
  andamentos.clear();
  planosComAndamento.clear();
}

export function temAndamentoNoPlano(planoId: string): boolean {
  const salvo = planosComAndamento.get(planoId);
  return Boolean(salvo && Date.now() - salvo < 86_400_000);
}

/** Se a lição foi começada e tem andamento guardado (o mapa diz Continuar). */
export function temAndamento(id: string): boolean {
  const salvo = andamentos.get(id);
  return Boolean(salvo && salvo.passo > 0 && Date.now() - salvo.salvoEm < 86_400_000);
}

function lerAndamento(licao: LicaoDetalhe, etapas: readonly EtapaAula[], exercicios: number): Andamento | null {
  const salvo = andamentos.get(licao.id);
  if (licao.concluida || !salvo || Date.now() - salvo.salvoEm > 86_400_000 || salvo.passo <= 0) return null;
  const passo = migrarPassoAula(etapas, salvo.passo, salvo.versao);
  if (passo >= etapas.length) return null;
  return [salvo.respostas, salvo.avaliacoes, salvo.primeiras].every((lista) => lista.length === exercicios) ? { ...salvo, passo } : null;
}

const t = mensagens.licao;
const iconesDaEtapa: Record<EtapaAula['tipo'], NomeIcone> = { conceito: 'livro', exemplo: 'lampada', exercicio: 'alvo', ensino: 'lapis', pratica: 'relogio' };
const coresDaEtapa: Record<EtapaAula['tipo'], { texto: string; fundo: string }> = {
  conceito: { texto: cores.acao, fundo: '#E7ECFF' },
  exemplo: { texto: '#8A5A00', fundo: '#FFF1CC' },
  exercicio: { texto: cores.sucesso, fundo: '#E3F6EA' },
  ensino: { texto: '#6B3FA0', fundo: '#F1E8FB' },
  pratica: { texto: '#6B3FA0', fundo: '#F1E8FB' },
};

/** Título do acerto: varia entre as lições, sem sorteio (a mesma lição tem sempre o mesmo), como na web. */
/** A resposta com que um exercício começa: no ordenar em lista única (spec 08, 19/11), a ordem do servidor; nos outros, vazia. */
function respostaDoComeco(exercicio: ExercicioPublico): string {
  return exercicio.tipo === 'ordenar' ? ordemInicial(exercicio) : '';
}

/**
 * A resposta guardada de quem saiu no meio. No ordenar, só serve uma ordem com todos os itens (o andamento de antes da
 * lista única guardava fichas, com vagas): senão, a ordem do servidor.
 */
function respostaRetomada(exercicio: ExercicioPublico, guardada: string | undefined): string {
  if (exercicio.tipo !== 'ordenar') return guardada ?? '';
  const ids = exercicio.itens.map((item) => item.id);
  const lidos = (guardada ?? '').split(',').filter((id) => ids.includes(id));
  return lidos.length === ids.length && new Set(lidos).size === ids.length ? lidos.join(',') : ordemInicial(exercicio);
}

function tituloDoAcerto(id: string) {
  let soma = 0;
  for (const caractere of id) soma = (soma * 31 + caractere.charCodeAt(0)) >>> 0;
  return t.certas[soma % t.certas.length];
}

/** Linhas extras do retorno: o aviso da correção e, no ordenar e no associar, quantos já estão certos. */
function extrasDoRetorno(avaliacao: Avaliacao, exercicio: ExercicioPublico | null): string[] {
  const linhas = avaliacao.observacao ? [avaliacao.observacao] : [];
  if (!avaliacao.correta && avaliacao.certos && exercicio?.tipo === 'ordenar') linhas.push(t.ordenar.certos(avaliacao.certos.length, exercicio.itens.length));
  if (!avaliacao.correta && avaliacao.certos && exercicio?.tipo === 'associar') linhas.push(t.associar.certos(avaliacao.certos.length, exercicio.esquerda.length));
  return linhas;
}

/**
 * A resposta em texto legível, para a 1ª tábua da ponte ("Sua tentativa: 3"): o texto da opção, dos itens na ordem
 * escolhida, dos pares ou do verdadeiro/falso com o porquê, nunca o código interno. A mesma regra da web (aula.tsx).
 */
function respostaLegivel(exercicio: ExercicioPublico, resposta: string): string {
  const limpa = resposta.trim();
  if (!limpa) return '';
  switch (exercicio.tipo) {
    case 'multipla_escolha':
      return exercicio.opcoes.find((opcao) => opcao.id === limpa)?.texto ?? '';
    case 'ordenar':
      return limpa.split(',').map((id) => exercicio.itens.find((item) => item.id === id)?.texto).filter(Boolean).join(' · ');
    case 'associar':
      return limpa.split(',').map((par) => {
        const [esquerda, direita] = par.split('=');
        const e = exercicio.esquerda.find((item) => item.id === esquerda)?.texto;
        const d = exercicio.direita.find((item) => item.id === direita)?.texto;
        return e && d ? `${e} → ${d}` : '';
      }).filter(Boolean).join(' · ');
    case 'verdadeiro_falso': {
      const [valor = '', porque = ''] = limpa.split(':');
      const rotulo = valor === 'verdadeiro' ? t.verdadeiroFalso.verdadeiro : valor === 'falso' ? t.verdadeiroFalso.falso : '';
      const justificativa = exercicio.justificativas.find((item) => item.id === porque)?.texto;
      return rotulo && justificativa ? `${rotulo} · ${justificativa}` : rotulo;
    }
    default:
      return limpa;
  }
}

/**
 * Aula por etapas, como na web (spec 02), com o número de etapas de cada lição: conceito, exemplo (ou demonstração, com
 * recurso, passos e frases para ouvir), de um a três exercícios de formatos variados e, quando a lição pede, a prática no
 * mundo real com cronômetro. Depois da resposta, o rodapé vira o painel de retorno, verde no acerto (com confete) ou
 * âmbar no erro (o exercício treme); dá para tentar de novo ou continuar. Continuar segue para a próxima etapa; na última,
 * registra a conclusão (se a confirmação expirar, a aula volta ao último exercício). O título de cada etapa e o do retorno
 * recebem o foco do leitor de tela.
 */
export function Licao({ cliente, licao, erro, pendente, voltar, saida, avaliar, concluir, responderSuaVez }: {
  /** O cliente do app (com `configuracaoAcesso` e `sessao`, a conversa ao vivo do Explique pode aparecer na prévia web). */
  cliente: ClienteEstudio & Pick<ClienteElegibilidadeVoz, 'configuracaoAcesso' | 'sessao'>;
  licao: LicaoDetalhe;
  erro: string | null;
  pendente: string | null;
  voltar: () => void;
  /** Onde a tela guarda o "sair" da lição, para o voltar do aparelho fazer o mesmo que o X. */
  saida?: MutableRefObject<(() => void) | null>;
  avaliar: (resposta: string, indice: number) => Promise<Avaliacao | null>;
  concluir: (comprovante: string, resumo: ResumoLicao, pratica?: AutoAvaliacao) => Promise<true | string>;
  /** O "Sua vez" do "Resolva comigo" (spec 15): sem isto, o exemplo fica em texto. */
  responderSuaVez?: (escolha: EscolhaNoSuaVez) => Promise<unknown>;
}) {
  // .aula-quadro da web: respiro clamp(16px, 5vw, 28px) (19,5 px em 390, 18 em 360).
  const { width: larguraJanela, height: alturaJanela } = useWindowDimensions();
  const respiroQuadro = { padding: Math.min(28, Math.max(16, larguraJanela * 0.05)) };
  /**
   * A figura do exercício: até 200 na tela em 390 × 844 (spec 15), na largura útil do quadro (janela, margens de 16 e o respiro com
   * a borda de 2). Em tela mais baixa (iPhone SE, 667), ela encolhe na proporção da altura, para as opções começarem na primeira tela.
   */
  const alturaDaFigura = alturaMaximaDaFigura(larguraJanela - 32 - 2 * (respiroQuadro.padding + 2), alturaDaFiguraNaTela(alturaJanela));
  const etapas = useMemo(() => etapasDaLicao(licao), [licao]);
  // Spec 16, item 23: a ordem das opções vem da semente do contrato (id da lição, índice do exercício e rodada), a mesma da
  // web: a mesma tentativa tem a mesma letra para a mesma opção nas duas plataformas. Cada revisão rápida sobe a rodada e
  // embaralha de novo, sem repetir a ordem anterior (também igual na web).
  const [rodadaDeOpcoes, setRodadaDeOpcoes] = useState(0);
  const exercicios = useMemo(
    () => exerciciosDaLicao(licao).map((exercicio, numero) => embaralharExercicioDaRodada(exercicio, licao.id, numero, rodadaDeOpcoes)),
    [licao, rodadaDeOpcoes],
  );
  // Quem saiu no meio continua de onde parou.
  const [retomada] = useState(() => lerAndamento(licao, etapas, exercicios.length));
  const [passo, setPasso] = useState(retomada?.passo ?? 0);
  // Troca de etapa com direção, como na web: voltar a uma etapa anterior entra pela esquerda; avançar, pela direita.
  const [etapaVista, setEtapaVista] = useState({ passo, voltando: false });
  if (etapaVista.passo !== passo) setEtapaVista({ passo, voltando: passo < etapaVista.passo });
  const [respostas, setRespostas] = useState<string[]>(() => exercicios.map((exercicio, numero) => respostaRetomada(exercicio, retomada?.respostas?.[numero])));
  /** Ordenar em lista única (spec 08, 19/11): a ordem com que cada tentativa começou (o "Voltar à ordem inicial" e a falta). */
  const [iniciais, setIniciais] = useState<string[]>(() => exercicios.map(respostaDoComeco));
  const [avaliacoes, setAvaliacoes] = useState<(Avaliacao | null)[]>(() => retomada?.avaliacoes ?? exercicios.map(() => null));
  const [primeiras, setPrimeiras] = useState<(boolean | null)[]>(() => retomada?.primeiras ?? exercicios.map(() => null));
  const [tentativas, setTentativas] = useState(retomada?.tentativas ?? 0);
  const [comprovante, setComprovante] = useState<string | null>(retomada?.comprovante ?? null);
  const [autoAvaliacao, setAutoAvaliacao] = useState<AutoAvaliacao | null>(retomada?.autoAvaliacao ?? null);
  /** Revisão antes de concluir: os exercícios que ficaram sem acerto voltam uma vez, nesta ordem. */
  const [revisao, setRevisao] = useState<number[] | null>(retomada?.revisao ?? null);
  const [avisoRetomada, setAvisoRetomada] = useState(retomada !== null);
  /** A última correção errada de cada exercício: a dica fica embaixo do campo na nova tentativa. Como na web. */
  const [errosAnteriores, setErrosAnteriores] = useState<(Avaliacao | null)[]>(() => exercicios.map(() => null));
  // Onde fica a prática e, dentro dela, o "Como foi?": para rolar até a pergunta.
  const praticaY = useRef(0);
  const comoFoiY = useRef(0);
  /** Nas etapas de leitura: ainda tem conteúdo abaixo da parte visível (o botão diz "Continuar lendo"). Como na web. */
  const [temMais, setTemMais] = useState(false);
  const alturaConteudo = useRef(0);
  /** Chegou ao fim desta etapa: o "Continuar lendo" não volta (um som tocando muda a altura do conteúdo). */
  const chegouAoFim = useRef(false);
  /**
   * A medida inicial da etapa já passou (250 ms depois da troca): só então o "fim" fica preso. Antes, as medidas podem
   * chegar fora de ordem (a altura visível antes da do conteúdo, o rodapé de vidro medido por último) e o fim seria
   * decidido cedo demais, com conteúdo embaixo do rodapé (iPhone, 20/11).
   */
  const medidaPronta = useRef(false);
  /** A conferência do "Continuar lendo": se a tela não andou, não há mais o que rolar (o rodapé vira "Avançar"). */
  const conferirLeitura = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [errosSeguidos, setErrosSeguidos] = useState(0);
  const [pedidoPonte, setPedidoPonte] = useState(0);
  /** O rodapé que a ponte clara entrega (a ação do passo atual), ou null. */
  const [rodapePonte, setRodapePonte] = useState<ReactNode | null>(null);
  const [rodapeEnsino, setRodapeEnsino] = useState<ReactNode | null>(null);
  const [consultaAberta, setConsultaAberta] = useState(false);
  const [explicacaoAberta, setExplicacaoAberta] = useState(false);
  /** O reforço deste exercício foi feito: o painel troca o "Quase lá!" pelo convite a tentar de novo. Como na web. */
  const [ponteFeita, setPonteFeita] = useState(false);
  /** Citação aberta no conceito (a primeira, quando a lição veio do material), como na web. */
  const [citacaoAberta, setCitacaoAberta] = useState<number | null>(() => (licao.referencias?.length ? 0 : null));
  /** Pontes vencidas nesta visita, por exercício: o Stu comemora a travessia e a conclusão conta a ponte. Como na web. */
  const [pontesPorExercicio, setPontesPorExercicio] = useState<Record<number, boolean>>(() => retomada?.pontes ?? {});
  const [ensinoOcupado, setEnsinoOcupado] = useState(false);
  const [rascunhoEnsino, setRascunhoEnsino] = useState(retomada?.rascunhoEnsino ?? '');
  /** A pessoa já explicou ao Stu nesta visita: o convite do acerto sai. Como na web. */
  const [ensinou, setEnsinou] = useState(retomada?.ensinou ?? false);
  /** No exercício e na prática, há conteúdo abaixo da parte visível (reforço, consulta, "Explique", "Como foi?"). */
  const [temAbaixo, setTemAbaixo] = useState(false);
  // A pílula "Ver mais abaixo" divide o rodapé com o painel de retorno: o painel desconta a altura dela (cabe em metade da janela).
  const [alturaDaPilula, setAlturaDaPilula] = useState(0);
  // Onde fica o exercício: para levar a consulta aberta para cima do painel de retorno.
  const exercicioY = useRef(0);
  const [inicio] = useState(() => Date.now() - (retomada?.segundos ?? 0) * 1000);
  /** Cada "Praticar mais um pouco" recomeça o cronômetro da prática. Como na web. */
  const [voltasPratica, setVoltasPratica] = useState(0);
  const praticaRestante = useRef<number | undefined>(retomada?.praticaRestante);
  /** Quantos exercícios a revisão rápida trouxe, para o contador "Revisão 1 de 2". Como na web. */
  const [revisaoTotal, setRevisaoTotal] = useState(retomada?.revisao?.length ?? 0);
  const tituloEtapa = useRef<ComponentRef<typeof Text>>(null);
  /** O cartão da fonte e onde ele está: o marcador [n] leva até ele e dá o foco (citação focal, rodada 4I da web). */
  const cartaoCitacao = useRef<ComponentRef<typeof View>>(null);
  const citacaoY = useRef(0);
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const apoioPosicao = useRef(0);
  const [apoioVazio, setApoioVazio] = useState(true);
  // Para rolar até o fim do exercício depois da correção: onde ele termina, quanto já rolou e a altura visível.
  const fimDoExercicio = useRef(0);
  const topoDoRotulo = useRef(0);
  const posicaoRolagem = useRef(0);
  /** Como na web: onde a pessoa estava em cada etapa ao sair dela, para a "Etapa anterior" voltar para lá. */
  const posicoesDasEtapas = useRef<Record<number, number>>({});
  const voltandoEtapa = useRef(false);
  const alturaVisivel = useRef(0);
  const reduzir = useMovimentoReduzido();

  const etapa = etapas[passo];
  /** Spec 15: com `resolucao`, a etapa Exemplo é o "Resolva comigo" (o contador de etapas não muda). */
  const resolva = useResolvaComigo({
    licao, responder: responderSuaVez, visivel: etapa.tipo === 'exemplo',
    // O cabeçalho continua fixo e a etapa não muda entre os passos. Recomeça a rolagem para tirar o enunciado de trás dele.
    aoTrocarPasso: () => {
      rolagem.current?.scrollTo({ y: 0, animated: false });
      posicaoRolagem.current = 0;
    },
    aoTerminar: () => { posicoesDasEtapas.current[passo] = posicaoRolagem.current; setPasso((atual) => atual + 1); },
  });
  const indice = etapa.tipo === 'exercicio' ? etapa.indice : -1;
  const exercicio = indice >= 0 ? exercicios[indice] : null;
  const resposta = indice >= 0 ? respostas[indice] : '';
  const avaliacao = indice >= 0 ? avaliacoes[indice] : null;
  /**
   * Spec 15, seção 12: a figura do retorno se reenquadra (o procurado entra na janela), mas fica na CAIXA da figura do enunciado
   * (a altura dela, em unidades do desenho): só a escala muda, e nem as opções nem o rodapé pulam.
   */
  const caixaDaFigura = useMemo(() => {
    if (!exercicio?.visual || exercicio.visual.tipo === 'formula') return undefined;
    const desenho = desenhoDoVisual(exercicio.visual, CONTEXTO_DO_ENUNCIADO, { alturaMaxima: alturaDaFigura });
    return desenho && !desenho.naoCabe ? desenho.altura : undefined;
  }, [exercicio, alturaDaFigura]);
  /** A descrição da figura revelada, para o leitor de tela ouvir junto do retorno, numa frase só. */
  const descricaoDoRetorno = useMemo(() => {
    if (!avaliacao?.correta || !avaliacao.visual || !temProcurado(exercicio?.visual)) return undefined;
    return desenhoDoVisual(avaliacao.visual, CONTEXTO_DO_RETORNO, { alturaMaxima: alturaDaFigura })?.descricao;
  }, [avaliacao, exercicio, alturaDaFigura]);
  const ocupado = pendente !== null;
  const total = etapas.length;
  const passoDoEnsino = etapas.findIndex(item => item.tipo === 'ensino');
  const ensinando = etapa.tipo === 'ensino';
  const ultima = passo === total - 1;
  // Na revisão, o contador voltaria para trás: o topo diz "Revisão rápida" e a barra fica cheia. Como na web.
  const andamento = revisao && exercicio ? t.revisaoAndamento : t.posicao(passo + 1, total);
  const retorno = avaliacao ? (avaliacao.correta ? 'certa' : 'errada') : null;
  let nomeEtapa: string = t.conceito;
  if (etapa.tipo === 'exemplo') nomeEtapa = resolva.ativo ? mensagens.resolvaComigo.selo : licao.exemploTipo === 'demonstracao' ? t.demonstracao : t.exemplo;
  else if (etapa.tipo === 'ensino') nomeEtapa = mensagens.estudio.ensinoTitulo;
  else if (etapa.tipo === 'pratica') nomeEtapa = t.pratica.etapa;
  else if (etapa.tipo === 'exercicio') {
    nomeEtapa = revisao
      ? t.revisaoDe(Math.max(1, revisaoTotal - revisao.length + 1), Math.max(revisaoTotal, revisao.length))
      : exercicios.length > 1 ? t.exercicioDe(indice + 1, exercicios.length) : t.exercicio;
  }
  // A reação do Stu mora no painel de retorno (spec 13, emenda de 19/11): só depois da resposta.
  // Fita: no erro que leva o carimbo (múltipla escolha, V/F e lacuna), o Stu do carimbo, parado, como na web.
  const carimbado = Boolean(avaliacao && !avaliacao.correta && exercicio && ['multipla_escolha', 'verdadeiro_falso', 'lacuna'].includes(exercicio.tipo));
  const reacaoDoStu: ReacaoDoStu | undefined = !avaliacao ? undefined : carimbado ? 'carimbo' : !avaliacao.correta ? 'erro'
    : pontesPorExercicio[indice] ? 'ponte' : primeiras[indice] === true ? 'primeira' : 'acerto';

  useEffect(() => {
    // Cada etapa começa do topo, como uma tela nova (menos na volta pela "Etapa anterior", que reabre onde a pessoa
    // estava); a voz de uma etapa não continua na outra.
    const destino = voltandoEtapa.current ? posicoesDasEtapas.current[passo] ?? 0 : 0;
    voltandoEtapa.current = false;
    rolagem.current?.scrollTo({ y: 0, animated: false });
    posicaoRolagem.current = 0;
    // O conteúdo da etapa ainda está sendo medido: a volta à posição espera um instante.
    const volta = destino > 0 ? setTimeout(() => { rolagem.current?.scrollTo({ y: destino, animated: false }); posicaoRolagem.current = destino; }, 80) : undefined;
    chegouAoFim.current = false;
    medidaPronta.current = false;
    // Uma conferência do "Continuar lendo" da etapa anterior não vale para esta.
    clearTimeout(conferirLeitura.current);
    const medida = setTimeout(() => { medidaPronta.current = true; medirMais(); }, 250);
    pararVoz();
    // O reforço é de cada exercício: um pedido antigo não vale para o próximo.
    setPedidoPonte(0);
    setPonteFeita(false);
    setExplicacaoAberta(false);
    if (passo === 0) return () => { clearTimeout(medida); clearTimeout(volta); };
    const espera = setTimeout(() => {
      if (tituloEtapa.current) AccessibilityInfo.sendAccessibilityEvent(tituloEtapa.current, 'focus');
    }, 120);
    return () => {
      clearTimeout(espera);
      clearTimeout(medida);
      clearTimeout(volta);
    };
    // medirMais lê as medidas do momento.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passo, revisao]);

  // O aviso de "continuou de onde parou" vale para a etapa em que a pessoa voltou; na seguinte, sai.
  useEffect(() => {
    if (retomada && passo !== retomada.passo) setAvisoRetomada(false);
  }, [passo, retomada]);

  /**
   * Spec 16, item 4: no Conceito e no Exemplo curtos (cabem sem rolar e sobram 40% ou mais da área livre), o stu-feliz de 72
   * entra acima do cartão e o conjunto fica no meio da sobra, entre o alto da aula e o rodapé. A conta usa a altura sem o
   * que este ajuste acrescentou (o Stu e o espaço), para não oscilar. Com conteúdo maior, tudo fica em cima, como antes.
   */
  const [stuDaEtapa, setStuDaEtapa] = useState<number | null>(null);
  const acrescimoDoStu = useRef(0);
  const comStuNaEtapa = etapa.tipo === 'exemplo';
  acrescimoDoStu.current = stuDaEtapa === null ? 0 : stuDaEtapa + (comStuNaEtapa ? STU_DA_ETAPA + STU_DA_ETAPA_VAO : 0);
  useEffect(() => { setStuDaEtapa(null); }, [passo]);
  function ajustarStuDaEtapa() {
    if (!alturaVisivel.current || !alturaConteudo.current) return;
    const leitura = (etapa.tipo === 'conceito' || (etapa.tipo === 'exemplo' && !resolva.ativo)) && !ponteAberta;
    const espaco = leitura ? espacoDoStuDaEtapa(alturaConteudo.current - acrescimoDoStu.current, alturaVisivel.current, comStuNaEtapa) : null;
    setStuDaEtapa((antes) => (antes === espaco || (antes !== null && espaco !== null && Math.abs(antes - espaco) < 3) ? antes : espaco));
  }

  /** Confere se o fim do conteúdo (a legenda, o passo a passo) ainda está abaixo da parte visível. */
  function medirMais() {
    ajustarStuDaEtapa();
    // Sem as duas medidas (a parte visível e a altura real do conteúdo), nada se decide: com uma delas em zero, o fim
    // parecia já à vista (iPhone, 20/11).
    if (!alturaVisivel.current || !alturaConteudo.current) return;
    const falta = alturaConteudo.current - (posicaoRolagem.current + alturaVisivel.current);
    // Como na web: no exercício e na prática, um aviso discreto no rodapé leva ao que ficou abaixo (antes, nada mostrava).
    const abaixo = (etapa.tipo === 'exercicio' || etapa.tipo === 'pratica') && falta > 48;
    setTemAbaixo((antes) => (antes === abaixo ? antes : abaixo));
    if (chegouAoFim.current) return;
    const leitura = etapa.tipo === 'conceito' || etapa.tipo === 'exemplo';
    const novo = leitura && falta > 24;
    if (leitura && !novo && medidaPronta.current) chegouAoFim.current = true;
    setTemMais((antes) => (antes === novo ? antes : novo));
  }

  /** "Continuar lendo": rola mais um pedaço do conteúdo. */
  function lerMais() {
    const antes = posicaoRolagem.current;
    rolagem.current?.scrollTo({ y: antes + alturaVisivel.current * 0.75, animated: reduzir === false });
    // Rede de segurança (iPhone, 20/11): um toque em "Continuar lendo" nunca fica sem efeito. Se a tela não andou, o fim já
    // está à vista: o rodapé vira "Avançar" (e a pílula "Ver mais abaixo" sai). Nada fica para trás, porque nada rolou.
    clearTimeout(conferirLeitura.current);
    conferirLeitura.current = setTimeout(() => {
      if (Math.abs(posicaoRolagem.current - antes) >= 1) return;
      chegouAoFim.current = true;
      setTemMais(false);
      setTemAbaixo(false);
    }, reduzir === false ? 600 : 200);
  }

  /** Leva até o "Como foi?" da prática (no fim do cronômetro ou ao concluir sem contar como foi). */
  function mostrarComoFoi() {
    rolagem.current?.scrollTo({ y: Math.max(0, 24 + praticaY.current + comoFoiY.current - 80), animated: reduzir === false });
  }

  useEffect(() => () => { pararVoz(); clearTimeout(conferirLeitura.current); }, []);

  // Um erro novo (rede no Verificar, conclusão que não foi registrada) aparece no alto: a tela sobe até ele.
  useEffect(() => {
    if (erro) rolagem.current?.scrollTo({ y: 0, animated: reduzir === false });
  }, [erro, reduzir]);

  useEffect(() => {
    if (!avaliacao) return;
    // O painel de retorno ocupa mais rodapé: espera a nova medida da rolagem e leva o fim do exercício (itens certos e
    // errados, correção) para dentro da tela.
    const espera = setTimeout(() => {
      // O exercício é medido dentro da etapa; a etapa começa depois do respiro do topo da rolagem (24) e sobra uma folga (16).
      const sobra = fimDoExercicio.current + 24 + 16 - (posicaoRolagem.current + alturaVisivel.current);
      const destino = posicaoRolagem.current + Math.max(0, sobra);
      const y = avaliacao.correta ? destino : Math.min(destino, topoDoRotulo.current + 16);
      if (y !== posicaoRolagem.current && alturaVisivel.current > 0) rolagem.current?.scrollTo({ y, animated: reduzir === false });
    }, 180);
    return () => clearTimeout(espera);
  }, [avaliacao, reduzir]);

  // Guarda o andamento a cada passo; o começo intocado não precisa.
  useEffect(() => {
    if (licao.concluida || (passo === 0 && tentativas === 0)) return;
    planosComAndamento.set(licao.planoId, Date.now());
    andamentos.set(licao.id, {
      versao: VERSAO_ETAPAS_AULA, rascunhoEnsino, passo, respostas, avaliacoes, primeiras, tentativas, comprovante, autoAvaliacao, revisao,
      segundos: Math.round((Date.now() - inicio) / 1000), salvoEm: Date.now(),
      ...(praticaRestante.current !== undefined ? { praticaRestante: praticaRestante.current } : {}),
      // Defeito d da rodada 4: sem isso, quem saía e voltava no meio perdia o cartão "Ponte construída" na conclusão.
      pontes: pontesPorExercicio, ensinou,
    });
  }, [licao.id, licao.concluida, passo, respostas, avaliacoes, primeiras, tentativas, comprovante, autoAvaliacao, revisao, pontesPorExercicio, ensinou, rascunhoEnsino]);

  /** Sair da lição: o andamento fica guardado, então sai direto (e continua de onde parou na volta). */
  function sair() {
    voltar();
  }

  /**
   * Recomeçar do zero (quem voltou no meio e prefere começar de novo). Como na web, pergunta na própria linha do aviso
   * ("…? Recomeçar do zero · Cancelar"), porque as respostas desta vez se perdem.
   */
  const [confirmandoRecomeco, setConfirmandoRecomeco] = useState(false);

  function recomecarAgora() {
    andamentos.delete(licao.id);
    setPasso(0);
    setRespostas(exercicios.map(respostaDoComeco));
    setIniciais(exercicios.map(respostaDoComeco));
    setAvaliacoes(exercicios.map(() => null));
    setPrimeiras(exercicios.map(() => null));
    setTentativas(0);
    setComprovante(null);
    setAutoAvaliacao(null);
    setRevisao(null);
    setAvisoRetomada(false);
    setErrosAnteriores(exercicios.map(() => null));
    setPontesPorExercicio({});
    setEnsinou(false);
  }

  useEffect(() => {
    if (!saida) return;
    saida.current = sair;
    return () => { saida.current = null; };
  });

  /** O marcador [n] abre aquela fonte (não fecha) e leva a tela e o leitor de tela até o cartão, como a web. */
  function mostrarCitacao(numero: number) {
    setCitacaoAberta(numero);
    setTimeout(() => {
      rolagem.current?.scrollTo({ y: Math.max(0, citacaoY.current - 16), animated: reduzir === false });
      focarSemRolar(cartaoCitacao.current);
    }, 80);
  }

  function mudarResposta(valor: string) {
    setRespostas((atuais) => atuais.map((atual, posicao) => (posicao === indice ? valor : atual)));
  }

  /** "Tentar de novo" devolve o foco do leitor de tela ao exercício (o painel com o botão some), como a web faz com o campo. */
  const [voltaAoExercicio, setVoltaAoExercicio] = useState(0);
  useEffect(() => {
    if (voltaAoExercicio === 0) return;
    const espera = setTimeout(() => {
      if (tituloEtapa.current) AccessibilityInfo.sendAccessibilityEvent(tituloEtapa.current, 'focus');
    }, 120);
    return () => clearTimeout(espera);
  }, [voltaAoExercicio]);

  async function enviar() {
    if (ocupado || !exercicio || avaliacao || !respostaCompleta(exercicio, resposta, iniciais[indice])) return;
    const resultado = await avaliar(resposta, indice);
    if (!resultado) return;
    // O som do resultado (spec 12); a reação do Stu no painel não tem som próprio.
    void tocaSons.tocarEfeito(resultado.correta ? 'acerto' : 'erro');
    setTentativas((soma) => soma + 1);
    setPrimeiras((atuais) => atuais.map((atual, posicao) => (posicao === indice ? atual ?? resultado.correta : atual)));
    if (!resultado.correta) setErrosSeguidos((soma) => soma + 1);
    setAvaliacoes((atuais) => atuais.map((atual, posicao) => (posicao === indice ? resultado : atual)));
    setComprovante(resultado.comprovante);
  }

  function tentarDeNovo() {
    // Da ponte em foco ("Voltar ao exercício"), o exercício reaparece do alto, com a pergunta à vista.
    if (pedidoPonte > 0) rolagem.current?.scrollTo({ y: 0, animated: false });
    // A ponte fecha: um novo erro mostra de novo o "Ver outro jeito de entender" (defeito a da rodada 4: o pedido antigo
    // reabria a ponte vencida, com o "Entendi!", logo depois do erro).
    setPedidoPonte(0);
    setPonteFeita(false);
    setAvaliacoes((atuais) => atuais.map((atual, posicao) => (posicao === indice ? null : atual)));
    setErrosAnteriores((atuais) => atuais.map((atual, posicao) => (posicao === indice ? avaliacao : atual)));
    // Fica o que estava certo (na aberta, o texto todo); o resto recomeça. Como na web. No ordenar, a ordem fica inteira (os
    // certos travam) e ela passa a ser a ordem com que a nova tentativa começou.
    if (exercicio && avaliacao) {
      const nova = respostaParaTentarDeNovo(exercicio, resposta, avaliacao);
      mudarResposta(nova);
      if (exercicio.tipo === 'ordenar') setIniciais((atuais) => atuais.map((atual, posicao) => (posicao === indice ? nova : atual)));
    }
    setVoltaAoExercicio((atual) => atual + 1);
  }

  /** A etapa de um exercício (pelo índice dele). */
  const etapaDoExercicio = (numero: number) => etapas.findIndex((item) => item.tipo === 'exercicio' && item.indice === numero);

  /** Volta aos exercícios sem acerto, limpando a resposta de cada um, para mais uma tentativa antes de concluir. */
  function revisar(pendentes: number[]) {
    setRodadaDeOpcoes((atual) => atual + 1);
    setRevisao(pendentes);
    setRevisaoTotal(pendentes.length);
    setErrosAnteriores((atuais) => atuais.map((atual, posicao) => (pendentes.includes(posicao) ? avaliacoes[posicao] ?? atual : atual)));
    setAvaliacoes((atuais) => atuais.map((atual, posicao) => (pendentes.includes(posicao) ? null : atual)));
    const novas = respostas.map((atual, posicao) => {
      const anterior = avaliacoes[posicao];
      if (!pendentes.includes(posicao)) return atual;
      // Na revisão, a lacuna volta vazia (a dica da tentativa anterior mostra o que foi escrito): com o texto errado de
      // volta, parecia que o "Pular" não tinha feito nada.
      if (exercicios[posicao].tipo === 'lacuna') return '';
      return anterior ? respostaParaTentarDeNovo(exercicios[posicao], atual, anterior) : respostaDoComeco(exercicios[posicao]);
    });
    setRespostas(novas);
    setIniciais((atuais) => atuais.map((atual, posicao) => (pendentes.includes(posicao) && exercicios[posicao].tipo === 'ordenar' ? novas[posicao] : atual)));
    setPasso(etapaDoExercicio(pendentes[0]));
  }

  async function avancar() {
    if (ocupado) return;
    posicoesDasEtapas.current[passo] = posicaoRolagem.current;
    if (revisao) {
      const resto = revisao.filter((numero) => numero !== indice);
      if (resto.length > 0) {
        setRevisao(resto);
        setPasso(etapaDoExercicio(resto[0]));
      } else {
        setRevisao(null);
        setPasso(passoDoEnsino);
      }
      return;
    }
    if (indice === exercicios.length - 1) {
      const pendentes = exercicios.map((_, numero) => numero).filter((numero) => !avaliacoes[numero]?.correta);
      if (pendentes.length > 0) {
        revisar(pendentes);
        return;
      }
    }
    if (!ultima) {
      setPasso((atual) => atual + 1);
      return;
    }
    if (!comprovante) return;
    const acertos = avaliacoes.filter((item) => item?.correta).length;
    const acertosDePrimeira = primeiras.filter((primeira) => primeira === true).length;
    const resumo: ResumoLicao = {
      segundos: Math.max(1, Math.round((Date.now() - inicio) / 1000)),
      tentativas,
      dePrimeira: acertosDePrimeira === exercicios.length,
      etapas: total,
      acertos,
      acertosDePrimeira,
      exercicios: exercicios.length,
      ...(autoAvaliacao ? { pratica: autoAvaliacao } : {}),
      // Vale rever: ficou exercício sem acerto, a maior parte saiu errada antes do acerto ou a prática não saiu (como o mapa).
      rever: acertos < exercicios.length || motivoParaRever({ acertosDePrimeira, exercicios: exercicios.length, pratica: autoAvaliacao }) !== null,
      ponteConstruida: Object.values(pontesPorExercicio).some(Boolean),
      ensinouStu: ensinou,
    };
    const conclusao = await concluir(comprovante, resumo, autoAvaliacao ?? undefined);
    if (conclusao === true) {
      andamentos.delete(licao.id);
      return;
    }
    if (conclusao !== 'avaliacao_invalida') return;
    setRevisao(null);
    setAvaliacoes((atuais) => atuais.map((atual, posicao) => (posicao === exercicios.length - 1 ? null : atual)));
    setPasso(ultimoExercicio(etapas));
  }

  /** Rodada 4D da web: com a ponte aberta, o exercício recolhe e o rodapé sai; a ponte fica sozinha na tela. */
  const ponteAberta = Boolean(avaliacao && !avaliacao.correta && pedidoPonte > 0);

  const topo = (
    <View style={licaoEstilos.topo}>
      {/* .aula-fechar .icone: 26 px com traço 3. */}
      {/* Rede lenta: durante a correção de uma resposta, dá para sair (a resposta fica no andamento); só a conclusão trava. */}
      <BotaoIcone icone="fechar" tamanho={26} traco={3} rotulo={t.voltar} testID="voltar-plano" desativado={ocupado && pendente !== 'avaliar'} acao={sair} />
      <View style={licaoEstilos.topoColuna}>
        <View style={licaoEstilos.andamento} accessible accessibilityRole="progressbar" accessibilityLabel={andamento}
          accessibilityValue={{ min: 0, max: total, now: revisao ? total : passo + 1 }}>
          {/* Fita, como a web: "ETAPA 3 DE 5" no olho mono, em cima do fio de contas (no lugar da barra). */}
          <Olho>{andamento}</Olho>
          <FioDeContas total={total} atual={passo} revisao={Boolean(revisao && exercicio)} certa={avaliacao?.correta === true} />
        </View>
        {/* Como na web (rodada 4B): o nome da lição fica pequeno no topo; no exercício, o título é a pergunta. */}
        <Text testID="titulo-topo" numberOfLines={1} style={licaoEstilos.tituloTopo}>{textoSemFormulas(licao.titulo)}</Text>
        <AvisoDemonstracao origem={licao.origem} />
      </View>
      {/* Spec 12: o som no alto, à direita do andamento (a folha e o botão moram em som.tsx). */}
      <BotaoSom />
    </View>
  );

  let rodape: ReactNode;
  if (avaliacao) {
    rodape = (
      <PainelRetorno avaliacao={avaliacao} reacao={reacaoDoStu} descricaoDaFigura={descricaoDoRetorno}
        // A pílula fica acima, com as margens de -6 e -2 e o vão de 10 do rodapé.
        reservaAcima={temAbaixo && etapa.tipo === 'exercicio' && alturaDaPilula > 0 ? alturaDaPilula - 6 - 2 + 10 : 0}
        titulo={avaliacao.correta
          ? avaliacao.criterios?.some(({ atendido }) => !atendido) ? t.quaseCompleta : tituloDoAcerto(`${licao.id}-${indice}`)
          : ponteFeita ? t.ponteFeita : acertouParte(avaliacao) ? t.errada : t.erradaLonge}
        iconeErro={ponteFeita ? 'lampada' : 'fechar'}
        extras={extrasDoRetorno(avaliacao, exercicio)} ocupado={ocupado} concluindo={pendente === 'concluir'} tentarDeNovo={tentarDeNovo}
        rotuloPular={revisao ? t.seguirSemAcertar : t.pular}
        avisoPular={revisao ? undefined : indice === exercicios.length - 1 && exercicios.every((_, numero) => numero === indice || avaliacoes[numero]?.correta) ? t.pularAvisoUltimo : t.pularAviso}
        verReforco={() => {
          // A ponte abre sozinha na tela (o exercício recolhe): começa do alto.
          rolagem.current?.scrollTo({ y: 0, animated: false });
          setPedidoPonte((atual) => atual + 1);
          void tocaSons.tocarEfeito('ponte_abrir');
        }}
        continuar={() => void avancar()} />
    );
  } else if (exercicio) {
    const falta = faltaParaVerificar(exercicio, resposta, iniciais[indice]);
    rodape = (
      <View style={{ gap: 8 }}>
        {falta && <Text testID="falta-para-verificar" accessibilityLiveRegion="polite" style={[estilos.legenda, licaoEstilos.notaRodape]}>{textoDaFalta(falta)}</Text>}
        <Botao plano testID="enviar-resposta" peso="900" rotulo={pendente === 'avaliar' ? t.avaliando : t.avaliar}
          desativado={ocupado || !respostaCompleta(exercicio, resposta, iniciais[indice])} ocupado={pendente === 'avaliar'} carregando={pendente === 'avaliar'}
          acao={() => void enviar()} />
      </View>
    );
  } else if (ensinando) {
    rodape = <View style={{ gap: 8 }}>
      {rodapeEnsino}
      <Botao plano testID="ensino-seguir" desativado={ocupado || ensinoOcupado}
        variante={ensinou && !rodapeEnsino ? 'primario' : 'secundario'}
        rotulo={ensinou ? (ultima ? 'Concluir lição' : 'Ir para a prática') : (ultima ? 'Pular e concluir' : 'Pular')}
        acao={() => void avancar()} />
    </View>;
  } else if (etapa.tipo === 'pratica') {
    rodape = (
      <View style={{ gap: 8 }}>
        {!autoAvaliacao && <Text style={[estilos.legenda, { textAlign: 'center' }]}>{t.pratica.escolha}</Text>}
        {autoAvaliacao === 'ainda_nao' && <Text style={[estilos.legenda, { textAlign: 'center' }]}>{t.pratica.aindaNaoNota}</Text>}
        {autoAvaliacao === 'ainda_nao' && (
          <Botao plano testID="praticar-mais" peso="900" rotulo={t.pratica.praticarMais} desativado={ocupado}
            acao={() => { setAutoAvaliacao(null); setVoltasPratica((atual) => atual + 1); mostrarComoFoi(); }} />
        )}
        {/* Sem contar como foi, o botão leva até a pergunta, em vez de ficar apagado sem explicação. Como na web. */}
        <Botao plano testID="concluir-pratica" peso="900"
          rotulo={pendente === 'concluir' ? t.concluindo : autoAvaliacao === 'ainda_nao' ? t.pratica.concluirAssim : t.pratica.concluir}
          variante={autoAvaliacao === 'ainda_nao' ? 'texto' : 'sucesso'}
          desativado={ocupado} esmaecido={!autoAvaliacao} dica={autoAvaliacao ? undefined : t.pratica.escolha}
          ocupado={pendente === 'concluir'} carregando={pendente === 'concluir'}
          acao={() => (autoAvaliacao ? void avancar() : mostrarComoFoi())} />
      </View>
    );
  } else if (etapa.tipo === 'exemplo' && resolva.ativo) {
    // O rodapé preso do "Resolva comigo": "Próximo passo", "Verificar", "Tentar de novo" ou "Agora é com você".
    rodape = resolva.rodape;
  } else if (temMais) {
    // Como .botao--ler-mais da web: a seta depois do texto, girada para baixo.
    rodape = <Botao plano testID="ler-mais" peso="900" rotulo={t.continuarLendo} icone="seta" giroIcone="90deg" acao={lerMais} />;
  } else {
    rodape = <Botao plano testID="avancar-licao" peso="900" rotulo={t.seguir} icone="seta" desativado={ocupado}
      acao={() => { posicoesDasEtapas.current[passo] = posicaoRolagem.current; setPasso((atual) => atual + 1); }} />;
  }
  if (temAbaixo && (etapa.tipo === 'exercicio' || etapa.tipo === 'pratica')) {
    rodape = (
      <>
        {/* Como .aula-mais-abaixo: a pílula branca com borda; o alvo de 48 dp cresce por fora (hitSlop), sem mudar o desenho (P8). */}
        <Pressable testID="mais-abaixo" accessibilityRole="button" accessibilityLabel={t.maisAbaixo} onPress={lerMais} hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
          onLayout={(evento) => setAlturaDaPilula(evento.nativeEvent.layout.height)}
          style={({ pressed }) => [licaoEstilos.maisAbaixoAlvo, licaoEstilos.maisAbaixo, pressed && { opacity: 0.7 }]}>
          {/* .aula-mais-abaixo .icone: 16 px, girada para baixo. */}
          <View style={{ transform: [{ rotate: '90deg' }] }}><Icone nome="seta" tamanho={16} cor={cores.tinta} /></View>
          <Text style={licaoEstilos.maisAbaixoTexto}>{t.maisAbaixo}</Text>
        </Pressable>
        {rodape}
      </>
    );
  }
  // Com a ponte aberta, o rodapé é o dela: a ação do passo ("Ver exemplo", "Ir para o desafio", "Verificar"…), spec 05.
  if (ponteAberta) rodape = rodapePonte ?? undefined;


  function campoDoExercicio(atual: ExercicioPublico): ReactNode {
    const respondido = avaliacao !== null;
    // Verdadeiro ou falso: cada parte (valor e porquê) com a sua cor depois da correção.
    const corDaParte = (parte: 'valor' | 'justificativa') => (retorno ? (avaliacao?.certos?.includes(parte) ? 'certa' : 'errada') : null);
    switch (atual.tipo) {
      case 'lacuna':
        return (
          <View>
            <Campo testID="resposta-licao" rotulo={t.resposta} value={resposta} onChangeText={mudarResposta}
              editable={!ocupado && !respondido} autoCorrect={false} autoCapitalize="none" returnKeyType="send"
              onSubmitEditing={() => void enviar()}
              style={[licaoEstilos.respostaCampo, retorno === 'certa' && licaoEstilos.respostaCerta, retorno === 'errada' && licaoEstilos.respostaErrada]} />
            {retorno === 'errada' && <Carimbo texto={t.erradaLonge} estilo={{ top: 16 }} />}
          </View>
        );
      case 'multipla_escolha':
        return (
          <View accessibilityRole="radiogroup" accessibilityLabel={t.resposta} style={licaoEstilos.opcoesGrupo}>
            <Text style={estilos.rotulo}>{t.resposta}</Text>
            <View style={licaoEstilos.opcoes}>
            {atual.opcoes.map((opcao, posicao) => (
              <Opcao key={opcao.id} id={opcao.id} letra={letras[posicao] ?? String(posicao + 1)} texto={opcao.texto}
                selecionada={opcao.id === resposta} retorno={opcao.id === resposta ? retorno : null}
                desativada={ocupado || respondido} apagada={respondido && opcao.id !== resposta} carimbo={t.erradaLonge}
                acao={() => { mudarResposta(opcao.id); void tocaSons.tocarEfeito('toque_opcao'); }} />
            ))}
            </View>
          </View>
        );
      case 'ordenar':
        return <Ordenar itens={atual.itens} valor={resposta} inicial={iniciais[indice]} mudar={mudarResposta} desativado={ocupado || respondido}
          certos={avaliacao?.certos} fixos={avaliacao ? undefined : errosAnteriores[indice]?.certos} />;
      case 'associar':
        return <Associar esquerda={atual.esquerda} direita={atual.direita} valor={resposta} mudar={mudarResposta}
          desativado={ocupado || respondido} certos={avaliacao?.certos} fixos={avaliacao ? undefined : errosAnteriores[indice]?.certos} />;
      case 'verdadeiro_falso':
        return (
          <VerdadeiroFalso afirmacao={atual.afirmacao} valor={resposta} mudar={mudarResposta} desativado={ocupado || respondido}
            retorno={corDaParte('valor')}
            justificativas={(escolhida, salvar) => (
              <View accessibilityRole="radiogroup" accessibilityLabel={t.verdadeiroFalso.porque} style={licaoEstilos.opcoes}>
                {atual.justificativas.map((opcao, posicao) => (
                  <Opcao key={opcao.id} id={`justificativa-${opcao.id}`} letra={letras[posicao] ?? String(posicao + 1)} texto={opcao.texto}
                    selecionada={opcao.id === escolhida} retorno={opcao.id === escolhida ? corDaParte('justificativa') : null}
                    desativada={ocupado || respondido} apagada={respondido && opcao.id !== escolhida}
                    carimbo={corDaParte('valor') === 'errada' ? undefined : t.erradaLonge}
                    acao={() => { salvar(opcao.id); void tocaSons.tocarEfeito('toque_opcao'); }} />
                ))}
              </View>
            )} />
        );
      case 'aberta':
        return <CampoAberta valor={resposta} mudar={mudarResposta} minimo={atual.minimo} desativado={ocupado || respondido} retorno={retorno} />;
    }
  }

  return (
    // A conferência da fala grava e manda para a rota de voz do servidor (no aparelho).
    <TranscritorContexto.Provider value={cliente.transcrever}>
    <Tela pagina={`licao-${licao.id}`} topo={topo} semLinha rodape={rodape} rolagem={rolagem}
      aoMedir={(altura) => { alturaVisivel.current = altura; medirMais(); }} aoRolar={(y) => { posicaoRolagem.current = y; medirMais(); }}
      // A altura real do conteúdo (iPhone, 20/11): a da caixa da rolagem, menos o espaço do fim, ficava velha numa etapa curta
      // com o rodapé de vidro do iOS 26. A caixa fica presa na altura da janela (flexGrow), o rodapé é medido depois e o
      // espaço do fim entra sem a caixa mudar de tamanho: sem evento novo, sobrava a altura do rodapé como "falta" e o
      // "Continuar lendo" ficava num conteúdo que não rola.
      aoMedirNatural={(altura) => { alturaConteudo.current = altura; medirMais(); }}
      estiloConteudo={licaoEstilos.conteudo} estiloRodapeConteudo={licaoEstilos.rodapeConteudo}
      estiloRodape={ponteAberta ? undefined : retorno === 'certa' ? licaoEstilos.rodapeCerto : retorno === 'errada' ? licaoEstilos.rodapeErrado : undefined}>
      {/* Com a ponte aberta, a etapa fica recolhida (sem desmontar: a resposta e as medidas continuam), como na web 4D. */}
      {/* Como na web: o erro (rede no Verificar, conclusão) fica no alto, logo depois da barra fixa, em foco, e a tela sobe até ele.
          O cartão de erro da web (3A), sem ação: na lição, a nova tentativa é o próprio botão do rodapé (Verificar, Concluir). */}
      {erro && <EstadoErro mensagem={erro} testID="erro-licao" foco />}
      <View style={ponteAberta ? licaoEstilos.recolhido : undefined}>
      {/* Como na web: na revisão rápida, a etapa entra de novo, mesmo com o mesmo exercício (o último, pulado agora). */}
      <EntradaDaEtapa key={`${passo}-${rodadaDeOpcoes}`} voltando={etapaVista.voltando}>
        {passo > 0 && !revisao && (
          <Pressable testID="etapa-anterior" accessibilityRole="button" disabled={ocupado || (ensinando && ensinoOcupado)} hitSlop={{ top: 10, bottom: 10, left: 0, right: 0 }}
            onPress={() => { voltandoEtapa.current = true; setPasso((atual) => Math.max(0, atual - 1)); }} style={licaoEstilos.voltarEtapa}>
            <View style={{ transform: [{ rotate: '180deg' }] }}><Icone nome="seta" tamanho={16} cor={cores.tinta} /></View>
            <Text style={licaoEstilos.voltarEtapaTexto}>{t.etapaAnterior}</Text>
          </Pressable>
        )}
        <View onLayout={evento => { topoDoRotulo.current = evento.nativeEvent.layout.y; }} style={[licaoEstilos.etapa, !(passo > 0 && !revisao) && licaoEstilos.etapaNoTopo]}>
          {/* Fita, como a web: a etapa no olho mono ("EXERCÍCIO 1 DE 2"), sem o ícone colorido. */}
          <Text ref={ensinando ? tituloEtapa : undefined} testID={ensinando ? 'titulo-ensino' : undefined}
            accessibilityRole={ensinando ? 'header' : undefined}
            accessibilityLabel={ensinando ? `${nomeEtapa}, ${mensagens.estudio.ensinoOpcional}` : undefined}
            style={[licaoEstilos.etapaTexto, caixaAlta]}>{nomeEtapa}</Text>
          {ensinando && <View style={licaoEstilos.marcaOpcional} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Text style={licaoEstilos.opcionalTexto}>{mensagens.estudio.ensinoOpcional}</Text>
          </View>}
        </View>
        {/* Rodada 4B da web: o nome da lição é o título no conceito e na prática; no exemplo, o título é "Exemplo" e, no
            exercício, a própria pergunta. O nome continua pequeno no topo. */}
        {(etapa.tipo === 'conceito' || etapa.tipo === 'pratica') && <Titulo testID="titulo-licao" foco={passo === 0} equilibrado estilo={licaoEstilos.tituloLicao}>{textoSemFormulas(licao.titulo)}</Titulo>}
        {avisoRetomada && (
          <View testID="aviso-retomada" accessibilityLiveRegion="polite" style={licaoEstilos.aviso}>
            <Text style={licaoEstilos.avisoTexto}>{confirmandoRecomeco ? t.recomecarPergunta : t.retomada}</Text>
            <Pressable testID={confirmandoRecomeco ? 'confirmar-recomeco' : 'recomecar-licao'} accessibilityRole="button" hitSlop={8} style={licaoEstilos.avisoLink}
              onPress={() => { if (confirmandoRecomeco) { setConfirmandoRecomeco(false); recomecarAgora(); } else setConfirmandoRecomeco(true); }}>
              <Text style={[licaoEstilos.avisoTexto, licaoEstilos.avisoAcao]}>{t.recomecarLicao}</Text>
            </Pressable>
            {confirmandoRecomeco && (
              <Pressable testID="cancelar-recomeco" accessibilityRole="button" hitSlop={8} style={licaoEstilos.avisoLink} onPress={() => setConfirmandoRecomeco(false)}>
                <Text style={[licaoEstilos.avisoTexto, licaoEstilos.avisoAcao]}>{mensagens.geracao.cancelar}</Text>
              </Pressable>
            )}
          </View>
        )}
        {revisao && exercicio && (
          <View testID="aviso-revisao" accessibilityLiveRegion="polite" style={[licaoEstilos.aviso, licaoEstilos.avisoRevisao]}>
            <Text style={[licaoEstilos.avisoTexto, { color: '#7A4A00' }]}>{t.revisaoRapida}</Text>
          </View>
        )}
        {stuDaEtapa !== null && (etapa.tipo === 'conceito' || etapa.tipo === 'exemplo') && <StuDaEtapa espaco={stuDaEtapa} comStu={comStuNaEtapa} />}
        {etapa.tipo === 'conceito' && (
          <>
            {licao.concluida && (
              <View style={licaoEstilos.revisao}>
                <Icone nome="check" tamanho={18} cor={cores.sucesso} />
                <Text style={licaoEstilos.revisaoTexto}>{mensagens.trilha.revisitando}</Text>
              </View>
            )}
            <TextoComFormulas texto={licao.objetivo} estilo={[estilos.introducao, licaoEstilos.textoLeitura]} />
            <ExplicacaoDoStu>
              <Text accessibilityRole="header" style={licaoEstilos.balaoTitulo}>{t.explicacaoDoStu}</Text>
              <TextoComFalas texto={licao.conceito} idioma={licao.falas?.[0]?.idioma} estilo={[estilos.texto, licaoEstilos.textoLeitura]} />
              {/* O marcador fica no bloco, não numa frase: a referência é da lição inteira (não garante o apoio de uma frase). */}
              {!!licao.referencias?.length && (
                <View style={licaoEstilos.marcadores}>
                  {/* Trilha recebida feita de material (spec 09): "Baseado no material de Ana", nunca "seu material", como na web. */}
                  <Text style={licaoEstilos.marcadoresTexto}>{licao.materialDe ? mensagens.compartilhar.baseadoMaterialDe(licao.materialDe) : mensagens.estudio.baseadoMaterial}</Text>
                  {licao.referencias.map((_, numero) => (
                    <Pressable key={numero} testID={`citacao-${numero + 1}`} accessibilityRole="link"
                      accessibilityLabel={`Ir para a fonte ${numero + 1}`}
                      onPress={() => mostrarCitacao(numero)}
                      hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
                      style={({ pressed }) => [licaoEstilos.marcador, citacaoAberta === numero && licaoEstilos.marcadorAberto, pressed && { opacity: 0.8 }]}>
                      <Text style={[licaoEstilos.marcadorTexto, citacaoAberta === numero && { color: cores.fundo }]}>[{numero + 1}]</Text>
                    </Pressable>
                  ))}
                </View>
              )}
              {/* Spec 08 (c20ed0f): o provedor de IA nunca aparece como fonte; os marcadores [n] do material continuam. */}
            </ExplicacaoDoStu>
            {citacaoAberta !== null && licao.referencias?.[citacaoAberta] && (
              <View onLayout={(evento) => { citacaoY.current = evento.nativeEvent.layout.y; }}>
                <CartaoFonte ref={cartaoCitacao} referencia={licao.referencias[citacaoAberta]} numero={citacaoAberta + 1} materialDe={licao.materialDe} />
              </View>
            )}
            {/* Spec 15 (seção 3): as fórmulas e figuras da lição ficam abertas, na largura do conteúdo, a fórmula antes do diagrama. */}
            {!!licao.visuais?.length && <View style={{ marginTop: 16 }}><VisuaisDaLicao visuais={licao.visuais} /></View>}
            {/* Como na web (rodada 4E): o recurso visual da lição também no conceito, de qualquer tipo. */}
            {licao.recurso && (
              <View style={{ marginTop: 16 }}><RecursoDaLicao recurso={licao.recurso} /></View>
            )}
          </>
        )}
        {etapa.tipo === 'exemplo' && resolva.ativo && <View style={{ marginTop: 10 }}>{resolva.corpo}</View>}
        {etapa.tipo === 'exemplo' && !resolva.ativo && (
          <View style={[licaoEstilos.quadro, respiroQuadro, licaoEstilos.quadroExemplo]}>
            {/* Como na web 4B: o título do quadro aparece ("Exemplo" ou "Demonstração") e recebe o foco. */}
            <Text ref={tituloEtapa} testID="titulo-etapa" accessible accessibilityRole="header" textBreakStrategy="balanced" style={[licaoEstilos.tituloQuadro, quebraEquilibrada]}>
              {licao.exemploTipo === 'demonstracao' ? t.demonstracao : t.exemplo}
            </Text>
            <TextoComFormulas texto={licao.exemplo} estilo={[estilos.texto, licaoEstilos.textoLeitura]} />
            <VisuaisDaLicao visuais={licao.visuais} testID="visual-exemplo" />
            {licao.recurso && <RecursoDaLicao recurso={licao.recurso} />}
            {licao.passos && <Passos passos={licao.passos} titulo={t.recursos.passos} />}
            {licao.falas && <Falas falas={licao.falas} />}
          </View>
        )}
        {exercicio && (
          <Animated.View style={[licaoEstilos.quadro, respiroQuadro, licaoEstilos.quadroNoPapel]}
            onLayout={(evento) => {
              exercicioY.current = evento.nativeEvent.layout.y;
              fimDoExercicio.current = evento.nativeEvent.layout.y + evento.nativeEvent.layout.height;
            }}>
            {/* Como na web 4B: a pergunta é o título do exercício (e recebe o foco); o selo no alto diz qual exercício é. */}
            <TextoComFormulas referencia={tituloEtapa} testID="pergunta-exercicio" accessible accessibilityRole="header" textBreakStrategy="balanced"
              estilo={[licaoEstilos.pergunta, exercicio.visual && licaoEstilos.perguntaComVisual, quebraEquilibrada]} texto={exercicio.enunciado} />
            {exercicio.contexto && <TextoComFormulas texto={exercicio.contexto} estilo={[estilos.texto, licaoEstilos.textoLeitura]} />}
            {/* Spec 15 (seção 3): enunciado, visual e opções, nessa ordem; a figura com até 200 de altura em 390. Depois do acerto,
                ela troca no lugar pela do retorno (o procurado vira resposta, entrando de leve); no erro, nada muda. A troca
                remonta o desenho (chave nova), e a entrada roda uma vez só. */}
            {/* Sem ponto procurado, a figura do retorno é a mesma do enunciado: fica a do enunciado, sem troca nem animação. */}
            {exercicio.visual && (avaliacao?.correta && avaliacao.visual && temProcurado(exercicio.visual) ? (
              <DesenhoDoVisual key="retorno" visual={avaliacao.visual} contexto={CONTEXTO_DO_RETORNO} testID="visual-retorno" caixa={caixaDaFigura}
                // A descrição nova vai na fala do retorno (uma frase só): a figura não anuncia de novo.
                rotulo={descricaoDoRetorno}
                opcoes={avaliacao.visual.tipo === 'formula' ? OPCOES_DA_FORMULA : { alturaMaxima: alturaDaFigura }} />
            ) : (
              <DesenhoDoVisual key="enunciado" visual={exercicio.visual} contexto={CONTEXTO_DO_ENUNCIADO} testID="visual-enunciado" entrada={false} caixa={caixaDaFigura}
                opcoes={exercicio.visual.tipo === 'formula' ? OPCOES_DA_FORMULA : { alturaMaxima: alturaDaFigura }} />
            ))}
            {exercicio.trecho && (
              <Trecho texto={exercicio.trecho} tipo={exercicio.trechoTipo} fala={exercicio.fala}
                preenchimento={exercicio.tipo === 'lacuna' ? resposta.trim().replace(/[.,;:!?…]+$/u, '') : undefined} />
            )}
            {!exercicio.trecho && exercicio.fala && <Escuta fala={exercicio.fala} acertou={avaliacao?.correta === true} />}
            <View style={licaoEstilos.formulario}>{campoDoExercicio(exercicio)}</View>
            {!avaliacao && errosAnteriores[indice] && (
              <View testID="dica-anterior" accessible accessibilityRole="text" style={licaoEstilos.dica}>
                <View style={licaoEstilos.dicaTopo}>
                  <Icone nome="lampada" tamanho={16} cor="#7A4A00" />
                  <Text style={[licaoEstilos.dicaTitulo, caixaAlta]}>{t.dicaAnterior}</Text>
                </View>
                <TextoComFormulas texto={errosAnteriores[indice]?.feedback ?? ''} estilo={licaoEstilos.dicaTexto} />
                {errosAnteriores[indice]?.observacao && <TextoComFormulas texto={errosAnteriores[indice]?.observacao ?? ''} estilo={licaoEstilos.dicaTexto} />}
              </View>
            )}
            {/* Para consultar, depois da resposta e recolhido para a pergunta ficar no alto: o acorde e a barra de fração (a
                linha do tempo entregaria a ordem). */}
            {exercicio && (
              <View style={licaoEstilos.consultaRecolhivel}>
                <Pressable testID="rever-explicacao" accessibilityRole="button" accessibilityState={{ expanded: explicacaoAberta }} aria-expanded={explicacaoAberta}
                  onPress={() => setExplicacaoAberta((atual) => !atual)} style={licaoEstilos.consultaBotao} hitSlop={6}>
                  <Chevron aberto={explicacaoAberta} cor="#8A5A00" />
                  <Text style={licaoEstilos.consultaBotaoTexto}>{explicacaoAberta ? t.recursos.esconder : t.reverExplicacao}</Text>
                </Pressable>
                {explicacaoAberta && (
                  <View style={licaoEstilos.consultaConteudo}>
                    <TextoComFormulas texto={licao.conceito} estilo={[estilos.texto, licaoEstilos.textoLeitura]} />
                    <Text style={[estilos.texto, licaoEstilos.textoLeitura]}><Text style={{ fontWeight: '800' }}>{t.exemplo}: </Text><TextoComFormulas texto={licao.exemplo} estilo={[estilos.texto, licaoEstilos.textoLeitura]} /></Text>
                    {resolva.metodo}
                  </View>
                )}
              </View>
            )}
            {licao.recurso && licao.recurso.tipo !== 'linha_do_tempo' && (
              <View style={licaoEstilos.consultaRecolhivel}
                onLayout={(evento) => {
                  // Aberta depois de um erro, a consulta fica atrás do painel: a tela leva o fim dela para cima.
                  if (!consultaAberta || !avaliacao) return;
                  const fim = exercicioY.current + evento.nativeEvent.layout.y + evento.nativeEvent.layout.height + 24 + 16;
                  const sobra = fim - (posicaoRolagem.current + alturaVisivel.current);
                  if (sobra > 0) rolagem.current?.scrollTo({ y: posicaoRolagem.current + sobra, animated: reduzir === false });
                }}>
                <Pressable testID="consultar-recurso" accessibilityRole="button" accessibilityState={{ expanded: consultaAberta }} aria-expanded={consultaAberta}
                  onPress={() => setConsultaAberta((atual) => !atual)} style={licaoEstilos.consultaBotao} hitSlop={6}>
                  <Chevron aberto={consultaAberta} cor="#8A5A00" />
                  <Text style={licaoEstilos.consultaBotaoTexto}>
                    {consultaAberta ? t.recursos.esconder
                      : licao.recurso.tipo === 'acorde'
                        ? licao.recurso.anterior
                          ? t.recursos.verTroca(licao.recurso.anterior.nome, licao.recurso.nome)
                          : licao.recurso.batida ? t.recursos.verBatida(licao.recurso.nome) : t.recursos.verAcorde(licao.recurso.nome)
                        : licao.recurso.tipo === 'imagem' ? t.recursos.verIlustracao : t.recursos.verFracao}
                  </Text>
                </Pressable>
                {consultaAberta && <View style={licaoEstilos.consultaConteudo}><RecursoDaLicao recurso={licao.recurso} /></View>}
              </View>
            )}
            {exercicio.tipo === 'aberta' && avaliacao && (
              <CorrecaoAberta avaliacao={avaliacao} mostrarModelo={avaliacao.correta || Boolean(errosAnteriores[indice])} />
            )}
          </Animated.View>
        )}
        {etapa.tipo === 'pratica' && licao.pratica && (
          <View style={[licaoEstilos.quadro, respiroQuadro, licaoEstilos.quadroPratica]} onLayout={(evento) => { praticaY.current = evento.nativeEvent.layout.y; }}>
            <Text ref={tituloEtapa} accessible accessibilityRole="header" style={estilos.subtitulo}>{t.pratica.titulo}</Text>
            <EtapaPratica pratica={licao.pratica} escolha={autoAvaliacao} recurso={licao.recurso}
              aoMedirComoFoi={(y) => { comoFoiY.current = y; }} aoAcabar={() => setTimeout(mostrarComoFoi, 120)} reinicio={voltasPratica}
              restanteInicial={praticaRestante.current} aoMudarRestante={(valor) => {
                praticaRestante.current = valor;
                const salvo = andamentos.get(licao.id);
                if (salvo) andamentos.set(licao.id, { ...salvo, praticaRestante: valor, salvoEm: Date.now() });
              }}
              escolher={(valor) => {
                setAutoAvaliacao(valor);
                // A resposta do Stu aparece embaixo das opções: rola até ela (a pergunta no alto da tela), para não ficar atrás
                // do rodapé. A consulta vem depois, então não vale rolar até o fim.
                setTimeout(() => rolagem.current?.scrollTo({ y: Math.max(0, 24 + praticaY.current + comoFoiY.current - 24), animated: reduzir === false }), 160);
              }}
              consulta={(licao.recurso || licao.passos || licao.falas) && (
                <View style={licaoEstilos.consulta}>
                  <Text style={[licaoEstilos.consultaRotulo, caixaAlta]}>{t.recursos.consultar}</Text>
                  {licao.recurso && <RecursoDaLicao recurso={licao.recurso} longa semBatida={licao.recurso.tipo === 'acorde' && licao.recurso.batida} />}
                  {licao.passos && <Passos passos={licao.passos} />}
                  {licao.falas && <Falas falas={licao.falas} />}
                </View>
              )} />
          </View>
        )}
      </EntradaDaEtapa>
      </View>
      {/* Como a web desde bf8cf37: o bloco de apoio vazio (sem reforço, origem nem Explique) não conta (40 entre o último
          conteúdo e o rodapé); com cartões, a margem do último cartão soma, como na web (64). */}
      {(exercicio || ensinando) && <View style={[licaoEstilos.apoio, ensinando && licaoEstilos.apoioEnsino, ponteAberta && licaoEstilos.apoioComPonte, apoioVazio && licaoEstilos.apoioVazio]}
        onLayout={(evento) => { apoioPosicao.current = evento.nativeEvent.layout.y; setApoioVazio(evento.nativeEvent.layout.height < 1); }}>
        <ApoioDaLicao key={indice} cliente={cliente} licao={licao} avaliacao={avaliacao} pedidoPonte={pedidoPonte}
        ensinoEmEtapa={ensinando} rascunhoEnsino={ensinando ? rascunhoEnsino : undefined}
        aoMudarRascunhoEnsino={ensinando ? setRascunhoEnsino : undefined}
        aoOcuparEnsino={ensinando ? setEnsinoOcupado : undefined} recuperarEnsino={ensinando && ensinou}
        aoVoltarExercicio={tentarDeNovo}
        aoConcluirPonte={() => { setPonteFeita(true); setPontesPorExercicio((atuais) => ({ ...atuais, [indice]: true })); }}
        aoEnsinar={() => setEnsinou(true)}
        ultimaResposta={exercicio ? respostaLegivel(exercicio, resposta) : undefined}
        // Na vitória, o alto do cartão (título, cena, "Isso!" e "Voltar ao exercício") vem para a vista antes da travessia.
        aoMostrarCena={(y) => rolagem.current?.scrollTo({ y: Math.max(0, apoioPosicao.current + y - 8), animated: reduzir === false })}
        // Ponte clara (spec 05, 62b964b): a ação de cada passo vem para o rodapé preso da aula.
        definirRodapePonte={setRodapePonte}
        definirRodapeEnsino={setRodapeEnsino}
        aoMostrarRetornoPonte={(y) => rolagem.current?.scrollTo({ y: Math.max(0, apoioPosicao.current + y - 220), animated: reduzir === false })}
        aoMostrarEnsino={(y) => rolagem.current?.scrollTo({ y: Math.max(0, apoioPosicao.current + y - 16), animated: reduzir === false })}
        // Voz ao vivo: o aviso e o painel vêm para o centro da tela (scrollIntoView center da web); com o aviso dos 30 s, os
        // controles ficam à vista, rolando só o que falta (nearest).
        aoMostrarVoz={(topo, base, modo) => {
          const inicio = apoioPosicao.current + topo;
          const fim = apoioPosicao.current + base;
          if (modo === 'centro') {
            rolagem.current?.scrollTo({ y: Math.max(0, (inicio + fim) / 2 - alturaVisivel.current / 2), animated: reduzir === false });
          } else if (fim > posicaoRolagem.current + alturaVisivel.current) {
            rolagem.current?.scrollTo({ y: Math.max(0, fim - alturaVisivel.current), animated: reduzir === false });
          } else if (inicio < posicaoRolagem.current) {
            rolagem.current?.scrollTo({ y: Math.max(0, inicio), animated: reduzir === false });
          }
        }} /></View>}
    </Tela>
    </TranscritorContexto.Provider>
  );
}

/**
 * Cada etapa entra deslizando, como na web: da direita ao avançar e da esquerda ao voltar a uma etapa anterior. Com
 * movimento reduzido, já aparece pronta. A direção fica a do momento em que a etapa montou.
 */
function EntradaDaEtapa({ children, voltando = false }: { children: ReactNode; voltando?: boolean }) {
  const entrada = useAparecer(0, 380);
  const [lado] = useState(() => (voltando ? -28 : 28));
  return (
    <Animated.View style={{
      opacity: entrada, transform: [{ translateX: entrada.interpolate({ inputRange: [0, 1], outputRange: [lado, 0] }) }],
    }}>
      {children}
    </Animated.View>
  );
}

/** Barra de andamento grossa, com brilho na faixa cheia, que avança com uma mola curta; verde depois do acerto. */
function BarraDaAula({ fracao, certa }: { fracao: number; certa: boolean }) {
  const reduzir = useMovimentoReduzido();
  const [largura] = useState(() => new Animated.Value(fracao));

  useEffect(() => {
    if (reduzir !== false) {
      largura.setValue(fracao);
      return;
    }
    const animacao = Animated.spring(largura, { toValue: fracao, friction: 7, tension: 70, useNativeDriver: false });
    animacao.start();
    return () => animacao.stop();
  }, [fracao, reduzir, largura]);

  return (
    <View style={licaoEstilos.trilha}>
      <Animated.View style={[licaoEstilos.preenchimento, certa && licaoEstilos.preenchimentoCerto, {
        width: largura.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
      }]}>

      </Animated.View>
    </View>
  );
}

/** O Stu explica o conceito num balão (spec 13): `stu-feliz` de 58 no halo lavanda, que se mexe uma vez quando a etapa entra. */
function ExplicacaoDoStu({ children }: { children: ReactNode }) {
  const balao = useAparecer(120, 420, true);
  return (
    <View style={licaoEstilos.explicacao}>
      <Stu nome="stu-marca-texto" tamanho={58} halo estilo={licaoEstilos.stu} />
      <Animated.View style={[licaoEstilos.balao, {
        opacity: balao, transform: [{ scale: balao.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
      }]}>
        <View style={licaoEstilos.balaoSeta} />
        {children}
      </Animated.View>
    </View>
  );
}

/** A reação do Stu no painel de retorno (spec 13, emenda de 19/11). */
type ReacaoDoStu = 'acerto' | 'primeira' | 'ponte' | 'erro' | 'carimbo';
/** Acerto feliz; de primeira comemorando (com o pulo); depois da ponte animado; erro encorajador (sem tremer). */
const expressaoDaReacao: Record<ReacaoDoStu, NomeStu> = {
  acerto: 'stu-feliz',
  primeira: 'stu-comemorando',
  ponte: 'stu-animado',
  erro: 'stu-encorajador',
  // Fita: o erro com o carimbo na opção (múltipla escolha, V/F, lacuna), parado.
  carimbo: 'stu-carimbo',
};
/** Borda de cima (2), respiro de cima (8) e de baixo (14) do rodapé da aula: o painel inteiro cabe em metade da janela. */
const MOLDURA_DO_RODAPE = 24;

let ultimoEsmaecer = 0;
/** O fim do texto que rola no painel: 24 px que esmaecem na cor do painel, enquanto ainda há texto embaixo. */
function EsmaecerTexto({ cor }: { cor: string }) {
  const [id] = useState(() => { ultimoEsmaecer += 1; return `esmaecer-retorno-${ultimoEsmaecer}`; });
  return (
    <View testID="retorno-esmaecer" pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
      style={licaoEstilos.retornoEsmaecer}>
      <Svg width="100%" height={24}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={cor} stopOpacity={0} />
            <Stop offset="1" stopColor={cor} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={24} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/**
 * A fonte da lição em destaque (o trecho exato do material, com página, parágrafo ou linha), como o cartão da web:
 * o número do marcador, o material, o selo de demonstração quando o material é simulado e a leitura por OCR.
 */
export function CartaoFonte({ referencia, numero, ref, titulo, parado = false, materialDe }: {
  referencia: NonNullable<LicaoDetalhe['referencias']>[number];
  /** Cópia de uma trilha feita de material (spec 09): "Fonte do material de Ana" no lugar de "Fonte do seu material". */
  materialDe?: string | null;
  numero: number;
  ref?: Ref<ComponentRef<typeof View>>;
  /** Título pronto no lugar de "material · página" (a apresentação usa o exemplo do contrato, "Frações.pdf · pág. 2"). */
  titulo?: string;
  /** Sem a entrada animada e sem a margem de cima: a ilustração parada da apresentação. */
  parado?: boolean;
}) {
  const entrada = useAparecer(0, 320, true);
  const m = mensagens.estudio;
  const fonte = materialDe ? mensagens.compartilhar.fonteMaterialDe(materialDe) : m.fonteMaterial;
  const onde = titulo ?? `${referencia.nome} · ${referencia.localizacao ?? m.pagina(referencia.pagina)}`;
  return (
    <Animated.View ref={ref} testID="cartao-fonte" accessible accessibilityRole="summary"
      accessibilityLabel={`${fonte} ${numero}. ${onde}. ${referencia.trecho || m.trechoNaoLocalizado}`}
      // .aula-citacao: borda de 2 (#c3cdf2) que fecha em volta e o degrau de 4 (gelo) por fora, como a sombra da web.
      style={[degrauFora(4, 20, cores.gelo), licaoEstilos.fonteFora, parado ? { marginTop: 0 }
        : { opacity: entrada, transform: [{ translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}>
      <View style={licaoEstilos.fonte}>
      {/* Como .aula-citacao da web: um selo só com o número e "Fonte do seu material", o material em 14 px/700, o selo de
          demonstração e o trecho em itálico, sem aspas, com a borda azul à esquerda sobre o branco. */}
      {/* .aula-citacao__topo: linha que quebra, com 8 entre as linhas (o cartão tem 10 entre os blocos). */}
      <View style={licaoEstilos.fonteTopo}>
        <View style={licaoEstilos.fonteSeloNumero}>
          <Text style={[licaoEstilos.fonteRotulo, caixaAlta]}>{`[${numero}] ${fonte}`}</Text>
        </View>
        <Text style={licaoEstilos.fonteOnde}>{onde}</Text>
        {referencia.leitura === 'demonstracao' && <SeloDemonstracao emLinha />}
      </View>
      {referencia.trecho ? (
        <View style={licaoEstilos.fonteTrecho}>
          <Text selectable style={[estilos.texto, licaoEstilos.fonteTrechoTexto]}>{referencia.trecho}</Text>
        </View>
      ) : <Text style={estilos.texto}>{m.trechoNaoLocalizado}</Text>}
      {referencia.leitura === 'ocr' && <Text style={estilos.legenda}>{m.ocr}</Text>}
      </View>
    </Animated.View>
  );
}

/**
 * Painel de retorno no rodapé: sobe com a cor do resultado; o ícone entra com um giro e, no acerto, solta confete.
 * No erro (rodada 4C da web), "Ver outro jeito de entender" é a ação principal, na largura toda; embaixo, "Tentar de novo"
 * (secundário) e "Pular por agora" (discreto), numa linha só, sem quebrar o rótulo em 360 px.
 * A reação do Stu mora aqui (spec 13, emenda de 19/11): 42 px na ponta direita da linha do título, subindo 8 px no respiro de
 * cima do rodapé (o painel não cresce), com o pop aos 160 ms e um ciclo. O
 * painel inteiro cabe em metade da janela: passando disso, só o texto rola, com o esmaecer de 24 no fim.
 */
function PainelRetorno({ avaliacao, titulo, extras, ocupado, concluindo, tentarDeNovo, continuar, verReforco, rotuloPular, avisoPular,
  iconeErro = 'fechar', reacao, reservaAcima = 0, descricaoDaFigura }: {
  /** No acerto com figura: a descrição dela, ouvida junto do retorno, numa frase só (spec 15, seção 12). */
  descricaoDaFigura?: string;
  /** A expressão do Stu na linha do título (acerto, de primeira, depois da ponte ou erro). */
  reacao?: ReacaoDoStu;
  /** O que mais divide o rodapé com o painel, acima dele (a pílula "Ver mais abaixo"), para o rodapé inteiro caber em metade da janela. */
  reservaAcima?: number;
  avaliacao: Avaliacao;
  titulo: string;
  /** No erro: o X; depois do reforço feito, a lâmpada (o painel convida a tentar de novo). */
  iconeErro?: 'fechar' | 'lampada';
  /** No erro (fora da revisão): o que acontece ao pular, o exercício volta no fim da lição. */
  avisoPular?: string;
  /** O botão de seguir no erro: "Pular por agora" ou, na revisão antes de concluir, "Seguir sem acertar". */
  rotuloPular: string;
  /** Linhas a mais: o aviso da correção e quantos itens já estão certos. */
  extras: string[];
  ocupado: boolean;
  concluindo: boolean;
  tentarDeNovo: () => void;
  verReforco: () => void;
  continuar: () => void;
}) {
  const certa = avaliacao.correta;
  const subida = useAparecer(0, 320, true);
  const icone = useAparecer(80, 460, true);
  const area = useRef<ComponentRef<typeof View>>(null);
  const comStu = reacao !== undefined;
  const janela = useWindowDimensions();
  const margens = useSafeAreaInsets();
  const alturaMaxima = Math.max(200, Math.floor(janela.height * 0.5) - MOLDURA_DO_RODAPE - margens.bottom - reservaAcima);
  // O texto que rola: só quando passa do que cabe; o esmaecer some no fim.
  const [alturaDoTexto, setAlturaDoTexto] = useState(0);
  const [janelaDoTexto, setJanelaDoTexto] = useState(0);
  const [noFim, setNoFim] = useState(false);
  const transborda = janelaDoTexto > 0 && alturaDoTexto > janelaDoTexto + 1;

  useEffect(() => {
    if (area.current) AccessibilityInfo.sendAccessibilityEvent(area.current, 'focus');
  }, []);

  return (
    <Animated.View testID="painel-retorno" style={[{ gap: 6, maxHeight: alturaMaxima, opacity: subida,
      transform: [{ translateY: subida.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]}>
      <BilheteDoRetorno certa={certa} estilo={licaoEstilos.encolhe}>
      <View ref={area} testID="feedback-licao" accessible accessibilityRole="alert"
        accessibilityLabel={`${titulo} ${certa ? mensagens.licao.correta : mensagens.licao.incorreta}. ${falarTextoComFormulas(avaliacao.feedback)} ${extras.map(falarTextoComFormulas).join(' ')}${certa && descricaoDaFigura ? ` ${descricaoDaFigura}` : ''}`}
        style={[licaoEstilos.retorno, licaoEstilos.encolhe]}>
        {/* Como na web: o ícone pequeno ao lado do título e o texto na largura toda, embaixo (o painel ocupava ~40% da tela). */}
        <View style={licaoEstilos.retornoCabecalho}>
          {/* .aula-retorno__icone no celular: círculo de 34 com o degrau de 3 por fora (sombra da web) e o ícone de 20 com traço 3,2. */}
          {certa && <Animated.View style={[degrauFora(3, 17, cores.tinta), {
            transform: [
              { scale: icone.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) },
              { rotate: icone.interpolate({ inputRange: [0, 1], outputRange: ['-30deg', '0deg'] }) },
            ],
          }]}>
            <View style={[licaoEstilos.retornoIcone, !certa && licaoEstilos.retornoIconeErrado]}>
              <Icone nome={certa ? 'check' : iconeErro} tamanho={20} cor={cores.fundo} traco={3.2} />
              {certa && <Confete quantidade={14} />}
            </View>
          </Animated.View>}
          <Text style={[licaoEstilos.retornoTitulo, !certa && licaoEstilos.retornoTituloErrado, { flex: 1 },
            comStu && licaoEstilos.retornoTituloComStu]}>{titulo}</Text>
          {comStu && (
            // Enfeite: o toque passa e o leitor de tela não lê (o anúncio é o do painel).
            <View testID="stu-do-retorno" pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
              style={licaoEstilos.retornoStu}>
              <Stu nome={expressaoDaReacao[reacao]} tamanho={42} animado="acontecimento" acontecimento={reacao} popAoMontar={160} />
            </View>
          )}
        </View>
          <View style={licaoEstilos.encolhe}>
            <ScrollView testID="retorno-texto" style={licaoEstilos.retornoRolagem} contentContainerStyle={licaoEstilos.retorno}
              scrollEnabled={transborda} bounces={false} showsVerticalScrollIndicator={transborda} scrollEventThrottle={32}
              onLayout={(evento) => setJanelaDoTexto(evento.nativeEvent.layout.height)}
              onContentSizeChange={(_largura, altura) => setAlturaDoTexto(altura)}
              onScroll={({ nativeEvent: { contentOffset, layoutMeasurement, contentSize } }) =>
                setNoFim(contentOffset.y + layoutMeasurement.height >= contentSize.height - 1)}>
              {/* .aula-retorno p no celular: 15 px com entrelinha 1,4. */}
              <TextoComFormulas texto={avaliacao.feedback} estilo={[estilos.texto, licaoEstilos.retornoTexto]} />
              {extras.map((linha) => <TextoComFormulas key={linha} texto={linha} estilo={licaoEstilos.retornoExtra} />)}
              {!certa && avisoPular && <Text style={licaoEstilos.avisoPular}>{avisoPular}</Text>}
            </ScrollView>
            {transborda && !noFim && <EsmaecerTexto cor={certa ? CORES_DO_PAINEL.certa : CORES_DO_PAINEL.errada} />}
          </View>
      </View>
      {!certa && <Botao plano testID="ver-outro-jeito" peso="900" rotulo={mensagens.estudio.verPonte} desativado={ocupado} acao={verReforco} />}
      <View style={licaoEstilos.retornoAcoes}>
        {!certa && (
          <View style={licaoEstilos.acaoTentar}>
            <Botao plano testID="tentar-de-novo" variante="secundario" peso="900" rotulo={mensagens.licao.tentarDeNovo} desativado={ocupado} acao={tentarDeNovo} />
          </View>
        )}
        <View style={certa ? licaoEstilos.metade : undefined}>
          <Botao plano testID="continuar-licao" rotulo={concluindo ? mensagens.licao.concluindo : certa ? mensagens.licao.continuar : rotuloPular}
            variante={certa ? 'sucesso' : 'texto'} peso="900" estilo={certa ? undefined : licaoEstilos.pular}
            desativado={ocupado} ocupado={concluindo} carregando={concluindo} acao={continuar} />
        </View>
      </View>
      </BilheteDoRetorno>
    </Animated.View>
  );
}

/** Opção do exercício: cartão com relevo e a letra; depois da resposta, a escolhida fica verde (pula) ou âmbar. */

/** O fundo do painel de retorno (o rodapé da aula depois da resposta) e o esmaecer do texto que rola. */
// Fita: o painel é um bilhete branco (a faixa no alto leva a cor do resultado); o rodapé fica no papel.
const CORES_DO_PAINEL = { certa: cores.fundo, errada: cores.fundo };

/** O Stu de 72 acima do cartão curto do Exemplo (spec 16, item 4), com 12 até o cartão. */
export const STU_DA_ETAPA = 72;
export const STU_DA_ETAPA_VAO = 12;

/**
 * O espaço acima do conjunto que o põe no meio da sobra, ou null sem folga. A decisão é a do contrato (`etapaTemFolga`, a
 * mesma da web: o conteúdo cabe e sobram 40% ou mais da área). No Exemplo, o stu-feliz entra acima do cartão e o espaço
 * desconta o lugar dele; no Conceito, o Stu já está ao lado do balão, então o conjunto só é centralizado (como a web).
 */
export function espacoDoStuDaEtapa(conteudo: number, visivel: number, comStu: boolean): number | null {
  if (!etapaTemFolga({ livre: visivel, usado: conteudo })) return null;
  return Math.max(0, Math.floor((visivel - conteudo - (comStu ? STU_DA_ETAPA + STU_DA_ETAPA_VAO : 0)) / 2));
}

function StuDaEtapa({ espaco, comStu }: { espaco: number; comStu: boolean }) {
  if (!comStu) return <View testID="folga-da-etapa" pointerEvents="none" style={{ height: espaco }} />;
  return (
    <View testID="stu-da-etapa" pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
      style={{ paddingTop: espaco, marginBottom: STU_DA_ETAPA_VAO, alignItems: 'center' }}>
      <Stu nome="stu-feliz" tamanho={STU_DA_ETAPA} />
    </View>
  );
}

const licaoEstilos = StyleSheet.create({
  textoLeitura: { fontSize: 17, lineHeight: 26 },
  // A aula da web tem 16 de respiro nos lados no celular (clamp(16px, 4vw, 48px) em aula.css), no alto, no meio e no
  // rodapé; as outras telas têm 20. A barra do alto vem da faixa comum (20), então ela avança 4 para cada lado.
  // .aula-topo no celular: 8 em cima e embaixo, começando 2 abaixo do topo (a margem de -12 sobre os 14 da página): o X fica
  // em 10 e a faixa mede 62.
  topo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: -4, marginTop: 2 },
  topoColuna: { flex: 1, minWidth: 0, gap: 2 },
  // Fita: o olho mono em cima do fio de contas.
  andamento: { gap: 6 },
  tituloTopo: { color: cores.textoSecundario, fontFamily: fontes.corpo, fontWeight: '700', fontSize: 14, lineHeight: 21 },
  /** A aula começa mais perto do topo (rodada 4B da web). */
  // 40 entre o último conteúdo e o rodapé fixo no fim da rolagem (bf8cf37: o vão de 22 do painel mais os 18 do rodapé).
  // 18 da faixa do alto até o primeiro bloco: com a faixa de 62, "Etapa anterior", a etiqueta do exercício e o título da ponte
  // ficam na altura da web (medido em 390). 40 até o rodapé no fim da rolagem.
  conteudo: { paddingTop: 18, paddingHorizontal: 16, paddingBottom: 40 },
  // .aula-rodape no celular: 10 em cima, contando a linha de 2 que a web desenha por dentro (::before); aqui a linha é a borda
  // de cima do rodapé, então o respiro é 8.
  rodapeConteudo: { paddingHorizontal: 16, paddingTop: 8 },
  /** Exercício recolhido enquanto a ponte está aberta (rodada 4D da web). */
  recolhido: { display: 'none' },
  // .aula-miolo h1 { margin-top: -6px } vale também para o título dentro do quadro (vence o .aula-pergunta).
  tituloQuadro: { color: cores.texto, fontFamily: fontes.titulo, fontWeight: '700', fontSize: 24, letterSpacing: -0.5, lineHeight: 28, marginTop: -6 },
  /** A pergunta como título do exercício, como `.aula-pergunta` da web: entrelinha de 27,6 e 6 embaixo. */
  // Fita: a pergunta grande e apertada (27, -0,035em), como a web.
  pergunta: { color: cores.tinta, fontFamily: fontes.titulo, fontWeight: '700', fontSize: 27, letterSpacing: -0.95, lineHeight: 30, marginTop: -6, marginBottom: 6 },
  /** Com visual, o enunciado desce para 22 (spec 15, seção 3): as opções começam na primeira tela. */
  perguntaComVisual: { fontSize: 22, lineHeight: 25.3, letterSpacing: -0.8 },
  /** O formulário da resposta: 4 em cima (.aula-quadro .formulario). */
  formulario: { marginTop: 4 },
  trilha: { flex: 1, height: 10, borderRadius: 5, backgroundColor: cores.gelo, overflow: 'hidden' },
  preenchimento: { height: '100%', minWidth: 10, borderRadius: 5, backgroundColor: cores.acao, overflow: 'hidden' },
  preenchimentoCerto: { backgroundColor: cores.sucessoClaro },
  brilho: { position: 'absolute', top: 4, left: 10, right: 10, height: 4, borderRadius: 2, backgroundColor: 'rgba(255, 255, 255, 0.34)' },
  // .aula-posicao: 14 px em 900.
  posicao: { color: cores.textoSecundario, fontFamily: fontes.corpo, fontWeight: '900', fontSize: 14, lineHeight: 20 },
  // .aula-rodape__nota no celular: 13 px em 700, centrada.
  notaRodape: { textAlign: 'center', fontSize: 14, lineHeight: 21, fontWeight: '700' },
  // O aviso de pular no painel do erro, como na web: 15 px em 700, na cor do texto.
  avisoPular: { alignSelf: 'stretch', textAlign: 'left', color: cores.texto, fontFamily: fontes.corpo, fontSize: 15, lineHeight: 21, fontWeight: '700' },
  retornoTexto: { fontSize: 15, lineHeight: 21, color: CORES_FITA_AULA.textoRetorno },
  // "Pular por agora" no painel do erro: botão de texto de 16 px, 44 de altura e 8 de respiro, sem quebrar.
  pular: { minHeight: 48, paddingHorizontal: 8 },
  etapa: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  etapaIcone: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  // Fita: o olho mono (12/16, 700, 0,14em) na tinta suave.
  etapaTexto: { flexShrink: 1, color: cores.tintaSuave, fontFamily: fontes.mono, fontWeight: '700', fontSize: 12, lineHeight: 16, letterSpacing: 1.68 },
  marcaOpcional: { marginLeft: 'auto', borderRadius: 999, borderWidth: 2, borderColor: cores.tinta, backgroundColor: cores.fundo, paddingHorizontal: 10, paddingVertical: 3 },
  opcionalTexto: { color: cores.tinta, fontFamily: fontes.mono, fontWeight: '700', fontSize: 11, lineHeight: 14, letterSpacing: 1.1, textTransform: 'uppercase' },
  // Como .aula-miolo h1 da web no celular: clamp(1,5rem, 4,6vw, 2rem) = 24 px, entrelinha 1,15.
  // .aula-miolo h1 no celular: 24 px na entrelinha de 1,15; com o vão de 14 da etapa e o -6 de cima, fica a 8 da etapa e a 14 do
  // objetivo (a introdução já tem 8 em cima).
  // Fita: o título 34/37, -1,4 (o h1 da web no celular).
  tituloLicao: { fontSize: 34, lineHeight: 37, letterSpacing: -1.4, marginTop: 4, marginBottom: 6 },
  revisao: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  // 48 dp de toque sem empurrar a etapa: as margens negativas devolvem o espaço que o visual de antes ocupava.
  // .aula-voltar-etapa: 4 de respiro em cima e embaixo (29 de altura), na largura da coluna, 6 embaixo mais o vão de 14 da grade;
  // o alvo de 48 cresce por fora (hitSlop), sem mudar o desenho (P8).
  // Fita: "Etapa anterior" com a cara da ação de texto comum (Botao variante="texto": tinta sublinhada, 16 px, alvo de 44+), como
  // a web (<Botao variante="texto">). Fica no Pressable porque a seta vem antes e virada, o que o Botao do app não faz.
  voltarEtapa: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 44, marginTop: 4, marginBottom: 16 },
  // .aula-miolo começa 4 abaixo do topo do conteúdo (a margem de cima do "Etapa anterior"): sem o link (primeira etapa e
  // revisão), o selo da etapa fica nesse mesmo ponto.
  etapaNoTopo: { marginTop: 4 },
  voltarEtapaTexto: { color: cores.tinta, fontFamily: fontes.corpo, fontWeight: '800', fontSize: 16, lineHeight: 24, textDecorationLine: 'underline', textDecorationColor: cores.tinta },
  marcadores: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 4 },
  marcadoresTexto: { color: cores.textoSecundario, fontFamily: fontes.corpo, fontWeight: '800', fontSize: 14, lineHeight: 21 },
  marcadorAlvo: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', marginVertical: -8 },
  // O selo [1] da web: 38 × 28, pílula; o alvo de 48 cresce por fora (hitSlop, P8).
  marcador: { minWidth: 38, minHeight: 28, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 999,
    borderWidth: 2, borderColor: cores.tinta, backgroundColor: cores.fundo },
  marcadorAberto: { borderColor: cores.acao, backgroundColor: cores.acao },
  marcadorTexto: { color: cores.acao, fontFamily: fontes.corpo, fontWeight: '900', fontSize: 13, lineHeight: 18 },
  fonteFora: { marginTop: 14 },
  fonte: { paddingVertical: 16, paddingHorizontal: 20, gap: 10, borderRadius: 20, borderWidth: 2, borderColor: cores.tinta, backgroundColor: '#F6F8FF' },
  fonteTopo: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', rowGap: 8, columnGap: 12 },
  fonteSeloNumero: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: '#E5EBFF' },
  fonteRotulo: { color: cores.acao, fontFamily: fontes.corpo, fontWeight: '900', fontSize: 12, lineHeight: 18, letterSpacing: 0.48 },
  fonteOnde: { color: cores.texto, fontFamily: fontes.corpo, fontWeight: '700', fontSize: 14, lineHeight: 21 },
  fonteTrecho: { borderLeftWidth: 4, borderColor: cores.acao, backgroundColor: cores.fundo, borderTopRightRadius: 12, borderBottomRightRadius: 12,
    paddingVertical: 10, paddingHorizontal: 14 },
  fonteTrechoTexto: { fontStyle: 'italic' },
  // .aula-stu-estado: raio de 20; o cartão da pergunta vem 14 abaixo (o vão de .aula-miolo; o cartão já tem 10 em cima).
  // .aula-mais-abaixo: margem -6 em cima e 8 embaixo; pílula com borda de 2, sombra de 2 (aqui, a borda de baixo) e texto de 14 px.
  maisAbaixoAlvo: { alignSelf: 'center', marginTop: -6, marginBottom: -2 },
  // .aula-mais-abaixo: borda de 2 em volta e o degrau de 2 por fora (box-shadow 0 2px 0 gelo).
  maisAbaixo: { alignSelf: 'center', minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 4,
    borderRadius: 999, borderWidth: 2, borderColor: cores.gelo, backgroundColor: cores.fundo, boxShadow: `0 2px 0 ${cores.gelo}` },
  // A pílula flutua sobre o conteúdo (precisa do fundo), mas o texto é a tinta da Fita, como as ações de texto (.aula-mais-abaixo).
  maisAbaixoTexto: { color: cores.tinta, fontFamily: fontes.corpo, fontWeight: '800', fontSize: 14, lineHeight: 21 },
  dica: { gap: 4, marginTop: 14, paddingVertical: 12, paddingHorizontal: 14, borderLeftWidth: 4, borderLeftColor: '#E0A92E', borderRadius: 12,
    backgroundColor: '#FFF8E6' },
  dicaTopo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dicaTitulo: { color: '#7A4A00', fontFamily: fontes.corpo, fontWeight: '900', fontSize: 12, lineHeight: 16, letterSpacing: 0.6 },
  dicaTexto: { color: '#5C3B00', fontFamily: fontes.corpo, fontWeight: '600', fontSize: 15, lineHeight: 21 },
  revisaoTexto: { flex: 1, color: cores.sucesso, fontFamily: fontes.corpo, fontWeight: '700', fontSize: 14, lineHeight: 20 },
  // .aula-explicacao: o vão de 14 da etapa (sem margem própria).
  explicacao: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginTop: 14 },
  stu: { marginTop: 6 },
  // .aula-balao: borda de 2 em volta e o degrau de 4 por fora (box-shadow 0 4px 0 gelo).
  // Fita: o balão como bilhete (contorno de 2 e degrau de 5 na tinta, como a web).
  balao: { flex: 1, gap: 10, padding: 16, borderRadius: 22, borderWidth: 2, borderColor: cores.tinta, backgroundColor: cores.fundo, boxShadow: `0 5px 0 ${cores.tinta}` },
  balaoSeta: { position: 'absolute', top: 24, left: -10, width: 16, height: 16, borderLeftWidth: 2, borderBottomWidth: 2, borderColor: cores.tinta,
    borderBottomLeftRadius: 3, backgroundColor: cores.fundo, transform: [{ rotate: '45deg' }] },
  balaoTitulo: { color: cores.texto, fontFamily: fontes.titulo, fontWeight: '700', fontSize: 18, lineHeight: 23.4, letterSpacing: -0.27 },
  // O primeiro cartão de apoio fica 113 px abaixo do último texto do exercício, como na web. Embaixo, a margem de 24 do último
  // cartão sai do bloco de apoio na web e soma com o vão do painel e a do rodapé (24 + 22 + 18 = 64 no fim da rolagem): aqui,
  // os 12 do cartão, mais 12 do bloco e os 40 do conteúdo. Sem cartões, o bloco não conta e sobram os 40.
  apoio: { marginTop: 27, marginBottom: 12 },
  apoioEnsino: { marginTop: 0 },
  apoioVazio: { marginTop: 0, marginBottom: 0 },
  // Com a ponte aberta, a etapa some (como na web) e o cartão da ponte é o primeiro bloco: sem o vão que vinha depois dela.
  // Com a ponte aberta, o rodapé some e a web deixa 40 do cartão até a borda (16 do painel + os 24 do cartão): aqui o bloco
  // devolve os 12 a mais.
  apoioComPonte: { marginTop: 16, marginBottom: -12 },
  // .aula-quadro: borda de 2 que fecha em volta e o degrau de 4 por fora (box-shadow 0 4px 0, na cor da borda); 14 da
  // etiqueta (o vão de .aula-miolo).
  // Fita: o quadro como bilhete; o exemplo e a prática com a faixa no alto (borda de cima grossa, ouro e lavanda).
  quadro: { marginTop: 10, gap: 12, padding: 18, borderRadius: 22, borderWidth: 2, borderColor: cores.tinta, backgroundColor: cores.fundo, boxShadow: `0 5px 0 ${cores.tinta}` },
  quadroExemplo: { borderTopWidth: 10, borderTopColor: cores.ouro },
  quadroPratica: { borderTopWidth: 10, borderTopColor: cores.ceu },
  // O exercício fica direto no papel, como a web: quem tem relevo são as opções.
  quadroNoPapel: { padding: 0, borderWidth: 0, borderRadius: 0, backgroundColor: 'transparent', boxShadow: 'none' },
  // .aula-consulta: 12 de respiro e vão de 10 (a consulta da prática).
  consulta: { gap: 10, padding: 12, borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: '#FFE3A3', backgroundColor: '#FFFAF0' },
  // .aula-consulta--recolhivel: sem respiro próprio; o resumo tem 48 com 10 × 14 (52 com a borda) e o conteúdo aberto fica a 12
  // das bordas.
  consultaRecolhivel: { borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: '#FFE3A3', backgroundColor: '#FFFAF0' },
  consultaConteudo: { gap: 10, marginHorizontal: 12, marginBottom: 12 },
  // .aula-aviso: 4 em cima e 14 embaixo, mais o vão de 14 da grade antes dele.
  aviso: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, marginTop: 14, marginBottom: 14, paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 14, backgroundColor: '#EEF2FF' },
  avisoRevisao: { backgroundColor: '#FFF6D9' },
  // O link do aviso ("Recomeçar do zero"): botão de 44 de altura com 4 de respiro nos lados, como na web.
  avisoLink: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  avisoTexto: { color: cores.acaoEscura, fontFamily: fontes.corpo, fontWeight: '800', fontSize: 16, lineHeight: 24 },
  // O link tem os 44 do botão (.aula-aviso: 88 de altura com o texto); o alvo cresce por fora (hitSlop de 8).
  avisoAcao: { textDecorationLine: 'underline', fontWeight: '900' },
  consultaBotao: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingVertical: 10, paddingHorizontal: 14 },
  consultaBotaoTexto: { color: '#8A5A00', fontFamily: fontes.corpo, fontWeight: '900', fontSize: 16 },
  consultaRotulo: { color: '#8A5A00', fontFamily: fontes.corpo, fontWeight: '900', fontSize: 12, lineHeight: 16, letterSpacing: 0.8 },
  respostaCampo: { minHeight: 58, fontSize: 20, lineHeight: 26, fontWeight: '700' },
  respostaCerta: { borderColor: cores.tinta, color: cores.sucesso, backgroundColor: CORES_FITA_AULA.certa },
  respostaErrada: { borderColor: cores.tinta, backgroundColor: CORES_FITA_AULA.errada },
  // Entre a pergunta e "Sua resposta", 22 na web: 6 da pergunta, o vão de 12 do cartão e 4 do formulário. As opções têm vão de
  // 12 (.opcoes) e a legenda fica a 8 da primeira.
  opcoes: { gap: 12 },
  opcoesGrupo: { gap: 8 },
  // Fita: o rodapé do retorno fica no papel; o bilhete do painel é que tem cor (a faixa).
  rodapeCerto: { borderTopColor: 'transparent', backgroundColor: cores.papel },
  rodapeErrado: { borderTopColor: 'transparent', backgroundColor: cores.papel },
  retorno: { gap: 2 },
  retornoCabecalho: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  retornoIcone: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: cores.sucessoClaro },
  retornoIconeErrado: { backgroundColor: '#E58A1F' },
  // Rodapé compacto (Explique ou reforço aberto): círculo de 32 e ícone de 18.
  // .aula-retorno h2 no celular: 1,1875rem com entrelinha de 34 px (a altura do ícone) e -0,015em.
  retornoTitulo: { color: cores.sucesso, fontFamily: fontes.titulo, fontWeight: '700', fontSize: 19, lineHeight: 34, letterSpacing: -0.285 },
  // Compacto: a web troca só o tamanho (1,0625rem); a entrelinha de 34 px continua, e o título fica a 16 do "Continuar".
  retornoTituloErrado: { color: cores.tinta },
  // Com o Stu: 52 de respiro à direita (o quadro de 42 mais 10), para o título nunca passar por baixo dele.
  retornoTituloComStu: { marginRight: 52 },
  // O quadro de 42 na ponta direita, alinhado pela base com a linha do título (34): sobe 8 no respiro de cima do rodapé.
  retornoStu: { position: 'absolute', right: 0, top: -8, width: 42, height: 42 },
  encolhe: { flexShrink: 1, minHeight: 0 },
  retornoRolagem: { flexGrow: 0, flexShrink: 1 },
  retornoEsmaecer: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 24 },
  retornoExtra: { color: cores.textoSecundario, fontFamily: fontes.corpo, fontWeight: '700', fontSize: 14, lineHeight: 20 },
  retornoAcoes: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: -2 },
  // A linha do acerto com o "Explique" aberto (item 24): título e "Continuar" lado a lado, 48 + 8 de cada lado = 64.
  metade: { flex: 1, minWidth: 0 },
  /** "Tentar de novo" ocupa o que sobra da linha; "Pular por agora" fica do tamanho do rótulo, discreto. */
  acaoTentar: { flex: 1, minWidth: 0 },
});
