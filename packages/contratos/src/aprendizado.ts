import type { EstudoNoPerfil, PassoDiagnostico, PerfilDiagnostico, RascunhoDiagnostico } from './diagnostico';
import type { EstadoCriacao } from './pedido-criacao';
export * from './diagnostico';
export * from './assuntos-stu';
import { assuntoValido, type AssuntoDoStu } from './assuntos-stu';
import type { ArquivoEstudo, MaterialEstudo, ReferenciaMaterial, ApoioEstudo, FeedbackEnsino, SessaoVozAoVivo } from './estudio';
import type { MotivoRever } from './licao';
import type { LinkCompartilhado, MarcasCompartilhar, Perfil, PerfilPublico, PreviaCompartilhar, TrilhaAdicionada, TrilhaCompartilhada, CorPerfil, Tema } from './compartilhar';
import type { ConfiguracoesTrilha, MotivoDenuncia, MudancaConfiguracoes, Novidades, PaginaExplorar, ResultadoSeguir, ResultadoValeu, Visibilidade } from './comunidade';
import type { EstadoPrivacidade } from './privacidade';
import type { Resolucao, Visual } from './visuais';
export * from './estudio';
export * from './visuais';
export * from './formula';
export { conferirConta, resultadoDaFormula, type ResultadoConta, type ResultadoDaFormula } from './formula-conta';
export { acharVazamento, alvosDoSuaVez, motivoDoVazamento, type AlvoDoSuaVez, type ContextoDoVazamento, type Vazamento } from './resolucao-vazamento';
export * from './visuais-validacao';
export * from './funcao-expressao';
export * from './resolucao-publica';
export { TAMANHO_MAXIMO_DA_DESCRICAO, comDescricaoDaResposta, descricaoDaFigura } from './visuais-descricao';
export * from './formula-no-texto';
export {
  comAlturaMinima, comporDesenhos, dentroDoTeto, desenharFormula, desenharFormulaEmLinha, desenharPlano, desenharRetaNumerica, desenharVisual, desenhoParaSvg,
  numeroParaTela, rotuloDoPonto, type OpcoesDaFigura, type OpcoesDaFormula, type OpcoesDoSvg,
} from './motor-visuais';
export { ALTURA_DA_LINHA_EM_EM, LARGURA_MAXIMA_EM_LINHA, PISO_EM_LINHA, formulaCabeNaLinha, semGlifoNaFormula } from './motor-formula';
export { caminhoValido, larguraDoTexto, semGlifo, temGlifo } from './texto-vetorial';
export * from './licao';
export * from './codigo-realce';
export * from './impressora';
export * from './som';
export { fundoUnicoDaPreferencia } from './catalogo-sons';
export * from './fala';
export * from './voz-ao-vivo';
export * from './compartilhar';
export { perfilComLink, linksPublicosNoPerfil } from './perfil-estado';
export * from './comunidade';
export * from './codigo-studoo';
export * from './espera-geracao';
export * from './transicao-de-tela';
export * from './espera-viva';
export * from './pedido-criacao';
export * from './preparo-licoes';
export * from './conceito';
export * from './aula-regras';
export * from './catalogo-mascote';
export interface Progresso {
  concluidas: number;
  total: number;
  percentual: number | null;
}

export interface PropostaPlano {
  diagnostico?: PerfilDiagnostico;
  token: string;
  /**
   * A identidade do aceite: o id que o `token` já carrega e que vira o id da trilha. Serve para consultar o que houve com o aceite (`consultarCriacao`) se a resposta se perder; sem a conta
   * dona, não diz nada. Falta em propostas de servidores anteriores à retomada (spec 04, Retomada da criação): o cliente segue como antes, sem consulta.
   */
  pedidoId?: string;
  /** Por quanto tempo, contado a partir de agora, o `token` ainda vale (o relógio do servidor não importa). Falta nas propostas de servidores anteriores. */
  validaPorMs?: number;
  titulo: string;
  objetivo: string;
  origem: string;
  /**
   * `resumo`: o que a lição ensina, numa frase curta, para a prévia (opcional: trilhas antigas não têm). `assunto`: a pose do Stu
   * do catálogo por assunto (assuntos-stu.ts), escolhida pela IA; sem ela, a prévia tira das palavras (`assuntoDaLicao`).
   */
  fluxos: { titulo: string; licoes: { titulo: string; resumo?: string; assunto?: AssuntoDoStu }[] }[];
}

export interface PlanoResumo extends MarcasCompartilhar {
  diagnostico?: PerfilDiagnostico;
  id: string;
  titulo: string;
  progresso: Progresso;
  /** Capa da galeria escolhida nas configurações (lote 4); sem ela, o cartão fica com a ilustração de sempre. */
  capa?: string | null;
  tema?: Tema | null;
}

export interface PlanoDetalhe extends PlanoResumo {
  preparo?: "gerando" | "interrompido";
  objetivo: string;
  origem: string;
  fluxos: {
    id: string;
    titulo: string;
    progresso: Progresso;
    proximaLicaoId: string | null;
    /** `rever`: por que vale rever a lição concluída (`motivoParaRever`); o mapa marca "Vale rever" e diz o motivo.
     * `assunto`: a pose do Stu gravada na criação; sem ela (trilhas antigas, demos), o mapa tira das palavras (`assuntoDaLicao`). */
    licoes: { id: string; titulo: string; assunto?: AssuntoDoStu; concluida: boolean; emPreparo?: true; ponte?: { concluida: boolean }; rever?: MotivoRever }[];
  }[];
  /** Somas das lições concluídas com resumo: tempo e exercícios de primeira (para o fim da trilha). */
  estatisticas?: { segundos: number; acertosDePrimeira: number; exercicios: number };
}

/** O resumo de uma lição concluída, guardado para o total da trilha. */
export interface ResumoConclusao {
  segundos: number;
  acertosDePrimeira: number;
  exercicios: number;
}

/**
 * Como o trecho de um exercício aparece. Só `codigo` usa fonte monoespaçada; uma frase em inglês, uma citação histórica,
 * uma fórmula ou o passo a passo de uma receita têm cada um o seu visual.
 */
export const TIPOS_TRECHO = ["codigo", "frase", "citacao", "formula", "passos"] as const;
export type TipoTrecho = (typeof TIPOS_TRECHO)[number];

/**
 * Algo para ouvir em voz alta (pronúncia, diálogo): texto, idioma BCP 47 (como `en-US`), a tradução e, se houver, a
 * pronúncia escrita do jeito que se lê em português (`ek-SKIÚZ mi`), para quem está sem voz no aparelho.
 */
export interface Fala {
  texto: string;
  idioma: string;
  traducao?: string;
  pronuncia?: string;
}

/**
 * Recurso visual da lição, mostrado no exemplo. O acorde, a linha do tempo e a barra de fração são desenhados pelo
 * próprio app (e o acorde também toca); a imagem é a foto do material que a pessoa enviou.
 * - `fracao`: uma barra com `denominador` partes iguais, `numerador` delas pintadas, e um rótulo opcional (como "2/4 = 1/2").
 * - `acorde.casas`: 6 números, da 6ª corda (mi grave) à 1ª (mi agudo): -1 não toca, 0 solta, n = casa apertada.
 * - `acorde.dedos`: o dedo de cada corda (1 indicador, 2 médio, 3 anelar, 4 mínimo; 0 nenhum).
 * - `acorde.batida`: a lição é de ritmo; o app também toca o acorde numa batida para baixo e para cima.
 */
export type Recurso =
  /** `anterior`: o acorde de onde a troca parte, desenhado ao lado para comparar (Am → C). */
  | { tipo: "acorde"; nome: string; casas: number[]; dedos?: number[]; batida?: boolean; anterior?: { nome: string; casas: number[]; dedos?: number[] } }
  | { tipo: "linha_do_tempo"; eventos: { quando: string; texto: string }[] }
  | { tipo: "fracao"; numerador: number; denominador: number; rotulo?: string }
  /** `fonte`: de onde vem a imagem (sem ela, é a página do material da pessoa). */
  | { tipo: "imagem"; src: string; descricao: string; fonte?: string };

/** Prática no mundo real (instrumento, cozinha, fala): a tarefa, o tempo do cronômetro e, se houver, passos e uma dica. */
export interface Pratica {
  tarefa: string;
  minutos: number;
  passos?: string[];
  dica?: string;
  /** Um som de referência para a prática (a 6ª corda solta, para afinar), tocado pelo app: o rótulo e as casas. */
  som?: { rotulo: string; casas: number[] };
}

/** Como a pessoa diz que foi a prática, na volta do cronômetro. */
export const AUTOAVALIACOES = ["consegui", "quase", "ainda_nao"] as const;
export type AutoAvaliacao = (typeof AUTOAVALIACOES)[number];

export interface Opcao {
  id: string;
  texto: string;
}

interface Enunciado {
  enunciado: string;
  contexto?: string;
  trecho?: string;
  /** Visual do trecho; sem ele, o app trata o trecho como frase. */
  trechoTipo?: TipoTrecho;
  /** Áudio do exercício (ouça e responda). Sem trecho, o texto fica escondido até a pessoa pedir para ler. */
  fala?: Fala;
  /**
   * Figura da pergunta (plano, reta numérica) ou fórmula (spec 15). Só vai com `visuais@1` no cabeçalho `X-Studoo-Capacidades`,
   * e sem a posição do ponto procurado (`visualParaEnunciado`): a resposta chega em `Avaliacao.visual`.
   */
  visual?: Visual;
}

/**
 * Exercício como a pessoa vê, sem gabarito. A resposta vai sempre como texto (veja `codificarResposta`):
 * - `lacuna`: o que a pessoa escreveu (a correção tolera acento, maiúscula e um deslize de digitação em palavras longas);
 * - `multipla_escolha`: o id da opção;
 * - `ordenar`: os ids na ordem escolhida (os itens chegam embaralhados);
 * - `associar`: os pares esquerda=direita (a coluna da direita chega embaralhada);
 * - `verdadeiro_falso`: o valor e o id da justificativa;
 * - `aberta`: a explicação, com pelo menos `minimo` caracteres.
 */
export type ExercicioPublico = Enunciado & (
  /** `tituloEntrega`: o título da lição diz a resposta da lacuna, e a tela não mostra o título durante ela (X10). */
  | { tipo: "lacuna"; tituloEntrega?: true }
  | { tipo: "multipla_escolha"; opcoes: Opcao[] }
  | { tipo: "ordenar"; itens: Opcao[] }
  | { tipo: "associar"; esquerda: Opcao[]; direita: Opcao[] }
  | { tipo: "verdadeiro_falso"; afirmacao: string; justificativas: Opcao[] }
  | { tipo: "aberta"; minimo: number }
);
export type TipoExercicio = ExercicioPublico["tipo"];

export interface LicaoDetalhe {
  referencias?: ReferenciaMaterial[];
  id: string;
  planoId: string;
  fluxoId: string;
  titulo: string;
  objetivo: string;
  conceito: string;
  exemplo: string;
  /** `demonstracao` nas habilidades práticas: o exemplo vira um passo a passo para fazer junto. */
  exemploTipo?: "exemplo" | "demonstracao";
  passos?: string[];
  recurso?: Recurso;
  /**
   * Fórmulas e figuras da lição, até 3 (spec 15). Só vão com `visuais@1` no cabeçalho `X-Studoo-Capacidades`; sem ele (build 3,
   * site antigo) o servidor omite este campo e põe o desenho num PNG em `recurso`, nas lições de matemática.
   */
  visuais?: Visual[];
  /**
   * "Resolva comigo": o exemplo resolvido passo a passo, com o "Sua vez". Só vai com `resolucao@1` no cabeçalho, e só até o passo
   * do "Sua vez", sem a resposta dele (`resolucaoParaCliente`); o resto vem de `POST /api/aprendizado/licoes/[id]/resolucao`.
   */
  resolucao?: Resolucao;
  /** Frases para ouvir e repetir, no exemplo. */
  falas?: Fala[];
  origem: string;
  /** O primeiro exercício (clientes antigos usam só este). */
  exercicio: ExercicioPublico;
  /** Todos os exercícios, na ordem: de 1 a 3. */
  exercicios: ExercicioPublico[];
  /** Prática no mundo real, depois dos exercícios. */
  pratica?: Pratica;
  concluida: boolean;
  /** Lição de material numa trilha recebida: o nome de quem compartilhou ("Baseado no material de Ana"). */
  materialDe?: string;
}

export interface Avaliacao {
  correta: boolean;
  feedback: string;
  comprovante: string;
  /** Um aviso a mais: aceitou com um deslize de digitação, acertou o valor mas não a justificativa… */
  observacao?: string;
  /** Ordenar e associar: os ids dos itens (ou dos pares, pela esquerda) que já estão certos. */
  certos?: string[];
  /** Resposta aberta: o que a correção procurou e se a resposta trouxe. */
  criterios?: { texto: string; atendido: boolean }[];
  /** Resposta aberta: um exemplo de boa resposta. */
  modelo?: string;
  /** A correção da resposta aberta foi a do modo demonstração (ideias-chave, sem IA). */
  simulado?: boolean;
  /**
   * Exercício com figura, depois do acerto: o visual completo, com o ponto procurado virado em resposta (só com
   * `visuais@1`). Quem erra não recebe a posição.
   */
  visual?: Visual;
}

export interface Conclusao {
  concluidaEm: string;
  plano: PlanoDetalhe;
}

const codigosErro = [
  "material_invalido", "material_ilegivel", "material_equacao", "reforco_indisponivel", "limite_estudio",
  "voz_indisponivel", "voz_vazia", "voz_tempo", "voz_falha",
  "google_indisponivel",
  "google_invalido",
  "google_conta_existente",
  "recuperacao_indisponivel",
  "codigo_invalido",
  "limite_recuperacao",

  "invalido",
  "nao_autenticado",
  "nao_encontrado",
  "origem_invalida",
  "falha",
  "proposta_invalida",
  "avaliacao_invalida",
  "credenciais_invalidas",
  "limite_login",
  "limite_visitante",
  "ia_indisponivel",
  "conteudo_nocivo",
  "limite_geracoes",
  "link_inativo",
  "limite_compartilhar",
  "perfil_incompleto",
  "compartilhar_visitante",
  "trilha_em_preparo",
  "trilha_recebida",
  "trilha_propria",
  "foto_invalida",
  "limite_foto",
  "explorar_material",
  "limite_comunidade",
  "seguir_invalido",
  "conteudo_recusado",
  "consentimento_ia",
  "confirmacao_invalida",
  "cadastro_indisponivel",
  "limite_cadastro",
  "email_nao_permitido",
  "apple_indisponivel",
  "apple_invalido",
  "apple_conta_existente",
] as const;

export type CodigoErro = typeof codigosErro[number];

export class ErroStudoo extends Error {
  /** `corpo`: o JSON de erro como veio (no 428 "consentimento_ia" traz `privacidade`; ver privacidadeDoErro). */
  constructor(public readonly codigo: CodigoErro, public readonly corpo?: unknown) {
    super(codigo);
    this.name = "ErroStudoo";
  }
}

export const LIMITES_GERACAO = { objetivoMin: 3, objetivoMax: 500 } as const;

/** Uma linha da resposta NDJSON de POST /api/aprendizado/propostas/ao-vivo. */
export type EventoGeracao =
  | { tipo: "plano"; titulo: string; objetivo: string }
  | { tipo: "fluxo"; fluxo: number; titulo: string }
  | { tipo: "licao"; fluxo: number; licao: number; titulo: string; resumo?: string; assunto?: AssuntoDoStu }
  | { tipo: "pronto"; proposta: PropostaPlano }
  | { tipo: "erro"; codigo: CodigoErro; privacidade?: EstadoPrivacidade };

function texto(valor: unknown): valor is string {
  return typeof valor === "string" && valor.length > 0;
}

function indice(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 0;
}

/** Valida uma linha NDJSON. Devolve null para linha vazia ou fora do contrato. */
export function interpretarEventoGeracao(linha: string): EventoGeracao | null {
  if (!linha.trim()) return null;
  let dado: Record<string, unknown>;
  try {
    const bruto: unknown = JSON.parse(linha);
    if (typeof bruto !== "object" || bruto === null) return null;
    dado = bruto as Record<string, unknown>;
  } catch {
    return null;
  }
  switch (dado.tipo) {
    case "plano":
      return texto(dado.titulo) && texto(dado.objetivo)
        ? { tipo: "plano", titulo: dado.titulo, objetivo: dado.objetivo }
        : null;
    case "fluxo":
      return indice(dado.fluxo) && texto(dado.titulo)
        ? { tipo: "fluxo", fluxo: dado.fluxo, titulo: dado.titulo }
        : null;
    case "licao":
      return indice(dado.fluxo) && indice(dado.licao) && texto(dado.titulo)
        ? {
          tipo: "licao", fluxo: dado.fluxo, licao: dado.licao, titulo: dado.titulo,
          ...(texto(dado.resumo) && dado.resumo.length <= 200 ? { resumo: dado.resumo } : {}),
          ...(assuntoValido(dado.assunto) ? { assunto: dado.assunto } : {}),
        }
        : null;
    case "pronto": {
      const proposta = dado.proposta as PropostaPlano | undefined;
      // Cada trecho e cada lição precisam de título (lições nulas quebravam o .map dos clientes); o assunto fora do catálogo
      // sai, como na linha da lição.
      if (!proposta || !texto(proposta.token) || !Array.isArray(proposta.fluxos) || !proposta.fluxos.every((fluxo) =>
        typeof fluxo === "object" && fluxo !== null && texto(fluxo.titulo) && Array.isArray(fluxo.licoes) &&
        fluxo.licoes.every((licao) => typeof licao === "object" && licao !== null && texto(licao.titulo)))) return null;
      for (const fluxo of proposta.fluxos) for (const licao of fluxo.licoes) if ("assunto" in licao && !assuntoValido(licao.assunto)) delete licao.assunto;
      return { tipo: "pronto", proposta };
    }
    case "erro": {
      const codigo = codigosErro.find((valor) => valor === dado.codigo);
      const privacidade = typeof dado.privacidade === "object" && dado.privacidade !== null
        ? dado.privacidade as EstadoPrivacidade
        : undefined;
      return { tipo: "erro", codigo: codigo ?? "falha", ...(privacidade ? { privacidade } : {}) };
    }
    default:
      return null;
  }
}

/** `conta`: um identificador opaco e estável da conta (não é o id dela), para o aparelho guardar o que é de cada conta (a criação pendente). */
type Autenticacao = { autenticado: true; visitante?: boolean; conta?: string };

export interface SessaoNativa {
  token: string;
  expiraEm: string;
}

export type TransporteStudoo = (
  caminho: string,
  opcoes: { method: string; headers?: Record<string, string>; body?: string },
) => Promise<{ status: number; ok: boolean; json(): Promise<unknown> }>;

export function criarClienteStudoo(transporte: TransporteStudoo) {
  async function solicitar<T>(caminho: string, metodo = "GET", dados?: object): Promise<T> {
    const resposta = await transporte(`/api${caminho}`, {
      method: metodo,
      ...(dados && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados),
      }),
    });
    if (resposta.status === 204) return null as T;
    const corpo = await resposta.json().catch(() => null);
    if (!resposta.ok || corpo === null) {
      const codigoRecebido = typeof corpo === "object" && corpo !== null && "codigo" in corpo
        ? corpo.codigo
        : undefined;
      const codigo = codigosErro.find((valor) => valor === codigoRecebido);
      throw new ErroStudoo(codigo ?? "falha", corpo ?? undefined);
    }
    return corpo as T;
  }

  return {
    /** Privacidade (revisão Apple; ver `@studoo/contratos/privacidade`): o aceite do envio a IA de terceiros. */
    privacidade: () => solicitar<EstadoPrivacidade>("/privacidade"),
    aceitarIa: (versao: string) => solicitar<EstadoPrivacidade>("/privacidade/consentimento-ia", "POST", { versao }),
    revogarIa: () => solicitar<EstadoPrivacidade>("/privacidade/consentimento-ia", "DELETE"),
    /** "Baixar meus dados" (LGPD art. 18): o JSON com os dados da própria conta. */
    exportarDados: () => solicitar<unknown>("/privacidade/exportar"),
    /** Exclui a conta e tudo dela, no ato e em todos os aparelhos (a tela pede para digitar EXCLUIR antes). */
    excluirConta: () => solicitar<null>("/conta", "DELETE", { confirmacao: "EXCLUIR" }),
    enviarMaterial: (arquivo: ArquivoEstudo) => solicitar<MaterialEstudo>('/estudio/materiais', 'POST', arquivo),
    materialDemo: () => solicitar<MaterialEstudo>('/estudio/materiais/demo', 'POST', {}),
    excluirMaterial: (id: string) => solicitar<null>(`/estudio/materiais/${encodeURIComponent(id)}`, 'DELETE'),
    proporMaterial: (id: string, objetivo: string) => solicitar<PropostaPlano>(`/estudio/materiais/${encodeURIComponent(id)}/proposta`, 'POST', { objetivo }),
    apoioLicao: (id: string) => solicitar<ApoioEstudo>(`/estudio/licoes/${encodeURIComponent(id)}`),
    criarPonte: (id: string) => solicitar<ApoioEstudo>(`/estudio/licoes/${encodeURIComponent(id)}/ponte`, 'POST', {}),
    avaliarPonte: (id: string, resposta: string) => solicitar<{ correta: boolean; feedback: string; apoio: ApoioEstudo }>(`/estudio/licoes/${encodeURIComponent(id)}/ponte/avaliar`, 'POST', { resposta }),
    ensinarStu: (id: string, texto: string) => solicitar<FeedbackEnsino>(`/estudio/licoes/${encodeURIComponent(id)}/ensinar`, 'POST', { texto }),
    iniciarVozAoVivo: (id: string, sdp: string) => solicitar<SessaoVozAoVivo>(`/estudio/licoes/${encodeURIComponent(id)}/voz-ao-vivo`, 'POST', { sdp }),
    encerrarVozAoVivo: (id: string, chamadaId: string) => solicitar<null>(`/estudio/licoes/${encodeURIComponent(id)}/voz-ao-vivo/encerrar`, 'POST', { chamadaId }),
    transcrever: (arquivo: ArquivoEstudo & { idioma?: string }) => solicitar<{ texto: string }>('/estudio/voz', 'POST', arquivo),
    login: (email: string, senha: string) => solicitar<Autenticacao>("/login", "POST", { email, senha }),
    entrarVisitante: () => solicitar<Autenticacao>("/visitante", "POST"),
    entrarVisitanteNativo: () => solicitar<SessaoNativa>("/mobile/visitante", "POST"),
    loginNativo: (email: string, senha: string) => solicitar<SessaoNativa>("/mobile/sessao", "POST", { email, senha }),
    /** Criar conta por e-mail (ver `@studoo/contratos/autenticacao`): primeiro o código, depois o cadastro. */
    pedirCodigoCadastro: (email: string, mobile = false) => solicitar<{ enviado: boolean }>(`${mobile ? '/mobile' : ''}/cadastro/codigo`, 'POST', { email }),
    cadastrar: (email: string, codigo: string, senha: string) => solicitar<Autenticacao>('/cadastro', 'POST', { email, codigo, senha }),
    cadastrarNativo: (email: string, codigo: string, senha: string) => solicitar<SessaoNativa>('/mobile/cadastro', 'POST', { email, codigo, senha }),
    /** Iniciar sessão com a Apple (iPhone): nonce de uso único e depois a troca pelo token da Apple. */
    nonceApple: () => solicitar<{ nonce: string; expiraEm: string }>('/mobile/apple/nonce', 'POST', {}),
    entrarApple: (pedido: { identityToken: string; authorizationCode: string; nonce: string; nome?: { givenName?: string | null; familyName?: string | null } | null }) =>
      solicitar<SessaoNativa>('/mobile/apple', 'POST', pedido),
    configuracaoAcesso: () => solicitar<{ google: boolean; recuperacao: boolean; cadastro?: boolean; apple?: boolean; ia: ProvedorIa; visitante: boolean; vozAoVivo?: boolean; vozAoVivoVisitante?: boolean; transcricao?: boolean; compartilhar?: boolean; comunidade?: boolean }>("/auth/config"),
    recuperarSenha: (email: string, mobile = false) => solicitar<{ enviado: boolean }>(`${mobile ? '/mobile' : ''}/senha/recuperar`, 'POST', { email }),
    redefinirSenha: (email: string, codigo: string, senha: string, mobile = false) => solicitar<{ alterada: boolean }>(`${mobile ? '/mobile' : ''}/senha/redefinir`, 'POST', { email, codigo, senha }),
    trocarCodigoGoogle: (codigo: string, verificador: string) => solicitar<SessaoNativa>('/mobile/google', 'POST', { codigo, verificador }),
    sessao: () => solicitar<Autenticacao>("/sessao"),
    logout: () => solicitar<null>("/sessao", "DELETE"),
    gerarProposta: (objetivo: string) => solicitar<PropostaPlano>("/aprendizado/propostas", "POST", { objetivo }),
    aceitarProposta: (token: string) => solicitar<PlanoDetalhe>("/aprendizado/planos", "POST", { token, preparoProgressivo: true }),
    /**
     * O que houve com o aceite de uma proposta (spec 04, Retomada da criação): não recebido, em preparo, pronto (com o plano) ou falha confirmada. Nunca chama a IA nem inicia lote. Se a própria consulta falhar,
     * o estado é desconhecido para o cliente (`estadoDaConsultaQueFalhou`), nunca "não recebido".
     */
    consultarCriacao: (pedidoId: string) => solicitar<EstadoCriacao>(`/aprendizado/pedidos/${encodeURIComponent(pedidoId)}`),
    listarPlanos: () => solicitar<PlanoResumo[]>("/aprendizado/planos"),
    obterPlano: (id: string) => solicitar<PlanoDetalhe>(`/aprendizado/planos/${encodeURIComponent(id)}`),
    retomarLicoes: (id: string) => solicitar<PlanoDetalhe>(`/aprendizado/planos/${encodeURIComponent(id)}`, "POST"),
    /** Apaga a trilha, com as lições e o progresso dela. */
    apagarPlano: (id: string) => solicitar<{ apagado: true }>(`/aprendizado/planos/${encodeURIComponent(id)}`, "DELETE"),
    /** Configurações da trilha (lote 4): só a dona; trilha de outra pessoa responde `nao_encontrado`. */
    obterConfiguracoes: (id: string) => solicitar<ConfiguracoesTrilha>(`/aprendizado/planos/${encodeURIComponent(id)}/configuracoes`),
    salvarConfiguracoes: (id: string, mudanca: MudancaConfiguracoes) => solicitar<ConfiguracoesTrilha>(`/aprendizado/planos/${encodeURIComponent(id)}/configuracoes`, "PATCH", mudanca),
    /** Capa com foto (lote 4): o retângulo 2:1 já recortado, em base64 (JPEG, PNG ou WebP, até 2 MB). */
    enviarCapa: (id: string, base64: string) => solicitar<ConfiguracoesTrilha>(`/aprendizado/planos/${encodeURIComponent(id)}/capa`, "PUT", { base64 }),
    removerCapa: (id: string) => solicitar<ConfiguracoesTrilha>(`/aprendizado/planos/${encodeURIComponent(id)}/capa`, "DELETE"),
    /** Perfil e compartilhar trilha (spec 09; com `compartilhar` no config). */
    estudoNoPerfil: () => solicitar<EstudoNoPerfil>("/perfil/estudo"),
    obterPerfil: () => solicitar<Perfil>("/perfil"),
    /** Sem `resumo` ou `interesses`, o que já existe fica como está. */
    salvarPerfil: (nome: string, cor: CorPerfil, extra?: { resumo?: string; interesses?: Tema[] }) => solicitar<Perfil>("/perfil", "PUT", { nome, cor, ...extra }),
    /** Foto já recortada (quadrada), em base64: JPEG, PNG ou WebP até 2 MB. Troca a anterior (e o endereço dela). */
    enviarFoto: (base64: string) => solicitar<Perfil>("/perfil/foto", "PUT", { base64 }),
    removerFoto: () => solicitar<Perfil>("/perfil/foto", "DELETE"),
    previaCompartilhar: (planoId: string) => solicitar<PreviaCompartilhar>(`/aprendizado/planos/${encodeURIComponent(planoId)}/compartilhar`),
    /** Cria o link da trilha (ou devolve o que já existe). */
    criarLink: (planoId: string) => solicitar<LinkCompartilhado>(`/aprendizado/planos/${encodeURIComponent(planoId)}/compartilhar`, "POST", {}),
    alterarLink: (codigo: string, noPerfil: boolean) => solicitar<LinkCompartilhado>(`/compartilhar/${encodeURIComponent(codigo)}`, "PATCH", { noPerfil }),
    /** Comunidade (spec 10, etapa B; com `comunidade` no config). "explorar" pede o tema; a legenda é opcional. */
    definirVisibilidade: (codigo: string, visibilidade: Visibilidade, publicacao?: { tema: Tema; legenda?: string }) =>
      solicitar<LinkCompartilhado>(`/compartilhar/${encodeURIComponent(codigo)}`, "PATCH", { visibilidade, ...publicacao }),
    explorar: (filtro: { tema?: Tema | null; cursor?: string | null; seguindo?: boolean; busca?: string | null } = {}) => {
      const busca = new URLSearchParams();
      if (filtro.seguindo) busca.set("seguindo", "1");
      if (filtro.tema) busca.set("tema", filtro.tema);
      if (filtro.busca?.trim()) busca.set("q", filtro.busca.trim());
      if (filtro.cursor) busca.set("cursor", filtro.cursor);
      const texto = busca.toString();
      return solicitar<PaginaExplorar>(`/explorar${texto ? `?${texto}` : ""}`);
    },
    bloqueados: () => solicitar<{ itens: { id: string; nome: string; perfilId: string | null }[] }>('/bloqueios'),
    bloquear: (alvoTipo: 'perfil' | 'trilha', alvo: string) => solicitar<{ bloqueado: true; id: string }>('/bloqueios', 'POST', { alvoTipo, alvo }),
    desbloquear: (id: string) => solicitar<null>(`/bloqueios/${encodeURIComponent(id)}`, 'DELETE'),
    /** Seguir ou deixar de seguir um perfil público (etapa C2). */
    seguir: (perfilId: string, ativo: boolean) => solicitar<ResultadoSeguir>(`/perfis/${encodeURIComponent(perfilId)}/seguir`, "POST", { ativo }),
    /** As Novidades da própria pessoa (últimos 7 dias). */
    novidades: () => solicitar<Novidades>("/perfil/novidades"),
    valeu: (codigo: string, ativo: boolean) => solicitar<ResultadoValeu>(`/compartilhar/${encodeURIComponent(codigo)}/valeu`, "POST", { ativo }),
    denunciar: (alvoTipo: "trilha" | "perfil", alvo: string, motivo: MotivoDenuncia) => solicitar<{ registrada: true; protocolo: string }>("/denuncias", "POST", { alvoTipo, alvo, motivo }),
    /** Encerra o link; as cópias de quem já adicionou continuam. */
    encerrarLink: (codigo: string) => solicitar<{ encerrado: true }>(`/compartilhar/${encodeURIComponent(codigo)}`, "DELETE"),
    trilhaCompartilhada: (codigo: string) => solicitar<TrilhaCompartilhada>(`/compartilhar/${encodeURIComponent(codigo)}`),
    adicionarTrilha: (codigo: string) => solicitar<TrilhaAdicionada>(`/compartilhar/${encodeURIComponent(codigo)}/adicionar`, "POST", {}),
    perfilPublico: (perfilId: string) => solicitar<PerfilPublico>(`/perfis/${encodeURIComponent(perfilId)}`),
    iniciarDiagnostico: (objetivo: string, guardarRascunho = false) =>
      solicitar<PassoDiagnostico>('/aprendizado/diagnostico', 'POST', { objetivo, ...(guardarRascunho && { guardarRascunho }) }),
    retomarDiagnostico: (id: string) => solicitar<RascunhoDiagnostico>(`/aprendizado/diagnostico?id=${encodeURIComponent(id)}`),
    responderDiagnostico: (id: string, perguntaId: string, opcaoId: string) =>
      solicitar<PassoDiagnostico>('/aprendizado/diagnostico', 'POST', { id, perguntaId, opcaoId }),
    obterLicao: (id: string) => solicitar<LicaoDetalhe>(`/aprendizado/licoes/${encodeURIComponent(id)}`),
    /** `indice`: qual exercício da lição (0 é o primeiro). */
    avaliarLicao: (id: string, resposta: string, indice = 0) => solicitar<Avaliacao>(`/aprendizado/licoes/${encodeURIComponent(id)}/avaliar`, "POST", { resposta, indice }),
    /** `pratica`: como foi a prática no mundo real, quando a lição tem uma. */
    concluirLicao: (id: string, comprovante: string, pratica?: AutoAvaliacao, resumo?: ResumoConclusao) =>
      solicitar<Conclusao>(`/aprendizado/licoes/${encodeURIComponent(id)}/concluir`, "POST", { comprovante, ...(pratica ? { pratica } : {}), ...(resumo ? { resumo } : {}) }),
  };
}

export type ProvedorIa = "falsa" | "openai";

function normalizarAssuntoTrilha(titulo: string): string {
  return titulo.split(':')[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** Indica se duas trilhas tratam do mesmo assunto (assunto antes dos dois-pontos, normalizado). */
export function trilhaRepetida(tituloExistente: string, tituloProposto: string): boolean {
  const existente = normalizarAssuntoTrilha(tituloExistente);
  const proposto = normalizarAssuntoTrilha(tituloProposto);
  return existente.length > 0 && existente === proposto;
}
