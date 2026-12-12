'use client';

import { acompanharPreparo, assuntoDaLicao, falaDePreparoNoMapa, textosPreparo } from '@studoo/contratos';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  ErroStudoo,
  direcaoDaTroca,
  mesmoDiagnostico,
  estadoDoCompartilhamento,
  recebidaTemNome,
  trilhaRepetida,
  type AutoAvaliacao,
  type LicaoDetalhe,
  type MaterialEstudo,
  type LinkCompartilhado,
  type Perfil,
  type PlanoDetalhe,
  type PlanoResumo,
  type Progresso,
  type PropostaPlano,
  type RascunhoDiagnostico,
} from '@studoo/contratos';
import { clienteStudooWeb as cliente, clienteOnboardingWeb, responderSuaVez } from '../contratos/cliente-web';
import type { AcaoOnboarding, MetaLicoesDia, RespostaOnboarding, ResumoRetencao } from '@studoo/contratos/onboarding';
import { invalidarElegibilidadeVozAoVivo } from './estudio';
import { mensagens, textoParaRever } from '../mensagens/pt-BR';
import {
  AcaoPrincipal,
  Botao,
  Caminho,
  Desenho,
  EstadoErro,
  EstadoVazio,
  Icone,
  Logo,
  Mascote,
  Skeleton,
  SkeletonTrilha,
  coresDaRegiao,
  regiaoDoTrecho,
  type NoCaminho,
} from '../ui';
import { Apresentacao, marcarApresentacaoVista } from './apresentacao';
import { aplicarEvento, gerarTrilhaAoVivo, type TrilhaEmGeracao } from './geracao-ao-vivo';
import { apagarAndamentosVencidos, ultimoEncerramentoLocal } from './dados-da-sessao';
import { FrasesDaLicao, Licao, formatarTempo, temAndamento, temAndamentoNoPlano, type ResumoLicao } from './aula';
import { TextoComFormulas } from './texto-com-formulas';
import { medirPassagem, PreviaTrilha, type EstadoAceite, type PassagemCriada } from './previa-trilha';
import { criarControladorDeCriacoes, type ControladorDeCriacoes, type CriacaoEmCurso } from './criacao-retomada';
import { apresentarCriacao, type AcaoDaCriacaoNaTela } from './criacao-textos';
import { CriacoesEmCurso } from './criacoes-em-curso';
import { ACAO_ABANDONAVEL, criarVezes, podeSairDaLicao } from './pedido-em-curso';
import { Pedido, type IdTema } from './pedido';
import { useCabecalhoPreso } from './cabecalho-preso';
import { AdicionarPorLink, Avatar, FolhaCompartilhar, caminhoDepoisDoLogin, planoParaAbrir } from './compartilhar';
import { TelaPerfil } from './perfil';
import { PostarNoPerfil, usePostarNoPerfil } from './postar-no-perfil';
import { perfilComLink } from './postar-estado';
import { CapaDaTrilha, TelaConfiguracoes } from './configuracoes';
import { Explorar } from './comunidade';
import {
  lerFiltroExplorarDaUrl,
  lerRotaDaUrl,
  proximaDoCaminho,
  tituloDaTelaWeb,
  urlDaTelaWeb,
  type EstadoRotaWeb,
  type FiltroExplorarUrl,
  abrirRotaDaLicao,
} from './navegacao-web';
import { useAtualizacaoComunidade } from './seguranca-comunidade';
import { tocaSons } from './sons';
import { trocarTelaComTransicao } from './troca-de-tela';
import { medirAcaoFixa, medirIlha } from '../ui/rodape-movel';
import './aula.css';
import './trilha.css';
import './clareza.css';
import './fita-pedido.css';
import './fita-trilha.css';
import './fita-aula.css';
import { Marcado } from './fita-contas';
import './fita-contas.css';
import { DiagnosticoDoPedido, ResumoDiagnostico } from './diagnostico';
import { MetaDiariaDoEstudo, PrepararPrimeiroEstudo, type PreparacaoPrimeiroEstudo } from './onboarding/jornada';
import { CenaStuOnboarding, estiloVisualOnboarding } from './onboarding/visual';
import { PRIMEIRA_VITORIA_VISUAL } from '@studoo/contratos/onboarding-visual';
import { SemMusica } from './conheca/ilhas/sem-musica';

type Tela =
  | { tipo: 'preparacao-onboarding' }
  | { tipo: 'diagnostico-onboarding' }
  | { tipo: 'apresentacao'; primeiraVez: boolean }
  | { tipo: 'planos' }
  | { tipo: 'objetivo'; focarCampo?: boolean; material?: boolean; retomada?: { vez: number; rascunho: RascunhoDiagnostico } }
  | { tipo: 'geracao' }
  | { tipo: 'abrindo-criada'; plano: PlanoDetalhe }
  /** `concluida`: a lição que a pessoa acabou de concluir, para o caminho comemorar no nó dela. */
  | { tipo: 'plano'; plano: PlanoDetalhe; origem?: string; liberadas?: string[]; concluida?: string; aviso?: string }
  | { tipo: 'perfil'; focoNome?: number }
  | { tipo: 'explorar' }
  /** Configurações da trilha (lote 4): `volta` é de onde a pessoa veio (o mapa ou Minhas trilhas). */
  | { tipo: 'configuracoes'; planoId: string; volta: 'planos' | 'plano' }
  | { tipo: 'licao'; plano: PlanoDetalhe; licao: LicaoDetalhe }
  | { tipo: 'concluida'; plano: PlanoDetalhe; antes: Progresso; licao: LicaoDetalhe; liberadas: string[]; resumo?: ResumoLicao; primeiroEstudo?: boolean; primeiraVitoria?: boolean; retencao?: ResumoRetencao };

type TelaPlano = Extract<Tela, { tipo: 'plano' }>;
type Acao = 'plano' | 'abrir' | 'avaliar' | 'concluir' | 'sair' | 'apagar';
type Resultado<T> = { ok: true; dados: T } | { ok: false; codigo: string };
type Sincronia = { estado: 'atualizando' | 'atualizado' | 'offline'; em: number | null };

function textoSincronia(s: Sincronia, agora: number, temProgresso: boolean) {
  if (s.estado === 'atualizando') return mensagens.sincronia.atualizando;
  if (s.estado === 'offline') return temProgresso ? mensagens.sincronia.offline : mensagens.sincronia.offlineCurto;
  if (!s.em) return mensagens.sincronia.salvo;
  const min = Math.floor((agora - s.em) / 60_000);
  if (min < 1) return mensagens.sincronia.agora;
  return mensagens.sincronia.minutos(min);
}

function SeloSincronia({ sincronia, agora, temProgresso }: { sincronia: Sincronia; agora: number; temProgresso: boolean }) {
  return (
    <span className="selo-sincronia" data-estado={sincronia.estado} role="status" aria-live="polite">
      <span className="selo-sincronia__ponto" aria-hidden="true" />
      <span>{textoSincronia(sincronia, agora, temProgresso)}</span>
    </span>
  );
}

/**
 * Volta ao topo da página. Repete no quadro seguinte porque uma rolagem suave ainda em curso (o caminho mostrando a
 * chegada quando a trilha fica pronta) dá mais um passo depois da primeira volta e deixaria a tela nova rolada.
 */
function voltarAoTopo() {
  window.scrollTo(0, 0);
  window.requestAnimationFrame(() => window.scrollTo(0, 0));
}

export function ExplorarComSessao({ filtroInicial }: { filtroInicial?: FiltroExplorarUrl } = {}) {
  const { versao } = useAtualizacaoComunidade();
  return <Estudo key={versao} abrirNoExplorar filtroExplorarInicial={filtroInicial} />;
}

function rotaDaTela(tela: Tela, filtroExplorar: FiltroExplorarUrl): EstadoRotaWeb | null {
  switch (tela.tipo) {
    case 'planos': return { tipo: 'planos' };
    case 'objetivo': return { tipo: 'objetivo' };
    case 'perfil': return { tipo: 'perfil' };
    case 'explorar': return { tipo: 'explorar', filtro: filtroExplorar };
    case 'plano': return { tipo: 'plano', planoId: tela.plano.id };
    case 'configuracoes': return { tipo: 'configuracoes', planoId: tela.planoId };
    case 'licao': return { tipo: 'licao', planoId: tela.plano.id, licaoId: tela.licao.id };
    default: return null;
  }
}

type MarcaHistorico = { studooPosicao?: number; studooLicao?: string };

function voltaAoMapa(tela: Extract<Tela, { tipo: 'licao' | 'concluida' }>): TelaPlano {
  return { tipo: 'plano', plano: tela.plano, origem: tela.licao.id,
    ...(tela.tipo === 'concluida' ? { liberadas: tela.liberadas, concluida: tela.licao.id } : {}) };
}

export function Estudo({ abrirNoExplorar = false, filtroExplorarInicial, iniciarOnboarding = false }: { abrirNoExplorar?: boolean; filtroExplorarInicial?: FiltroExplorarUrl; iniciarOnboarding?: boolean }) {
  const [encerramentoAoAbrir] = useState(ultimoEncerramentoLocal);
  // Ao abrir o Studoo, o andamento vencido de qualquer lição sai do navegador (#266).
  useEffect(() => { apagarAndamentosVencidos(); }, []);
  const [inicio, setInicio] = useState<'carregando' | 'pronto' | 'falha'>('carregando');
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [tela, setTela] = useState<Tela>({ tipo: 'planos' });
  const emPreparo = tela.tipo === 'plano' && tela.plano.preparo === 'gerando' ? tela.plano.id : null;
  useEffect(() => {
    if (!emPreparo) return;
    return acompanharPreparo(emPreparo, cliente.obterPlano, plano => {
      setTela(atual => atual.tipo === 'plano' && atual.plano.id === plano.id ? { ...atual, plano } : atual);
    });
  }, [emPreparo]);

  const [filtroExplorar, setFiltroExplorar] = useState<FiltroExplorarUrl>(() =>
    filtroExplorarInicial ?? (typeof window !== 'undefined' && window.location.pathname === '/explorar'
      ? lerFiltroExplorarDaUrl(window.location.search)
      : { aba: 'todos', tema: null, busca: '' }),
  );
  const telaRef = useRef(tela);
  telaRef.current = tela;
  const filtroExplorarRef = useRef(filtroExplorar);
  filtroExplorarRef.current = filtroExplorar;
  const navegandoPorHistorico = useRef(false);
  const ultimaUrlSincronizada = useRef('');
  const posicaoHistorico = useRef(0);
  const versaoHistorico = useRef(0);
  const restaurandoLicao = useRef<{ destino: number; foco: HTMLElement | null } | null>(null);
  const saidaAutorizada = useRef<number | null>(null);
  const listaVersao = useRef(0);
  const [planos, setPlanos] = useState<PlanoResumo[]>([]);
  const [tinhaTrilhas, setTinhaTrilhas] = useState(false);
  const [puloVazio, setPuloVazio] = useState(0);
  const [objetivo, setObjetivo] = useState('');
  const [materialDoPedido, setMaterialDoPedido] = useState<MaterialEstudo | null>(null);
  /** Área escolhida no fim da apresentação: o pedido abre com as ideias dela. */
  const [areaInicial, setAreaInicial] = useState<IdTema | undefined>();
  const [pendente, setPendente] = useState<Acao | null>(null);
  const [abrindo, setAbrindo] = useState<string | null>(null);
  const [geracao, setGeracao] = useState<TrilhaEmGeracao | null>(null);
  const geracaoRef = useRef<TrilhaEmGeracao | null>(null);
  geracaoRef.current = geracao;
  const [aceite, setAceite] = useState<EstadoAceite>('livre');
  const [passagem, setPassagem] = useState<PassagemCriada | null>(null);
  const aceiteAtual = useRef<AbortController | null>(null);
  // A retomada da criação (spec 04, Retomada da criação): o controlador guarda, envia e consulta o pedido; o que muda na tela vem dele. Os ganchos passam por uma ref para não ficarem velhos.
  const [criacoes, setCriacoes] = useState<CriacaoEmCurso[]>([]);
  const [online, setOnline] = useState(true);
  const controlador = useRef<ControladorDeCriacoes | null>(null);
  const painelDaPrevia = useRef<HTMLElement | null>(null);
  const sinalDoSomDoAceite = useRef<AbortSignal | undefined>(undefined);
  const fasesAnunciadas = useRef(new Map<string, string>());
  const ganchosDaCriacao = useRef<{ aoMudar: (lista: readonly CriacaoEmCurso[]) => void; aoPronta: (c: CriacaoEmCurso) => void; aoRecusada: (c: CriacaoEmCurso) => void }>({
    aoMudar: () => undefined, aoPronta: () => undefined, aoRecusada: () => undefined,
  });
  const montado = useRef(true);
  const [falhaGeracao, setFalhaGeracao] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; trilhaId?: string } | null>(null);
  const [anuncio, setAnuncio] = useState('');
  const [sincronia, setSincronia] = useState<Sincronia>({ estado: 'atualizando', em: null });
  const [agora, setAgora] = useState(() => Date.now());
  const [confirmacao, setConfirmacao] = useState<{
    mensagem: string;
    confirmarRotulo: string;
    cancelarRotulo?: string;
    destrutivo?: boolean;
    saidaDaLicao?: boolean;
    aoConfirmar: () => Promise<void>;
  } | null>(null);
  const origemConfirmacao = useRef<HTMLElement | null>(null);
  const emExecucao = useRef(false);
  // A vez de cada pedido de `executar` e a ação em curso: um pedido abandonado (a pessoa saiu da lição durante a correção) não mexe mais na tela quando termina.
  const vezes = useRef(criarVezes<Acao>()).current;
  const ultimaBusca = useRef(0);
  const geracaoAtiva = useRef<AbortController | null>(null);
  const ultimoPedido = useRef<{ texto: string; diagnosticoId?: string } | null>(null);
  const cacheLicoes = useRef<Map<string, Promise<LicaoDetalhe>>>(new Map());
  const principal = useRef<HTMLElement>(null);
  const objetivoRef = useRef(objetivo);
  objetivoRef.current = objetivo;
  const abriuComRascunho = useRef(false);
  const chaveDoRascunho = useRef<string | null>(null);
  const idDoRascunho = useRef<string | null>(null);
  const [temRascunho, setTemRascunho] = useState(false);
  const [retomandoRascunho, setRetomandoRascunho] = useState(false);
  const [erroDoRascunho, setErroDoRascunho] = useState<string | null>(null);
  const vezDaRetomada = useRef(0);
  const [visitante, setVisitante] = useState(false);
  const [jornada, setJornada] = useState<RespostaOnboarding | null>(null);
  const jornadaRef = useRef(jornada);
  jornadaRef.current = jornada;
  const [onboardingAtivo, setOnboardingAtivo] = useState(false);
  const [jornadaPendente, setJornadaPendente] = useState(false);
  const jornadaEmCurso = useRef(false);
  const intencaoOnboarding = useRef(iniciarOnboarding);
  const requisicaoJornada = useRef(0);
  const filaJornada = useRef<Promise<unknown>>(Promise.resolve());
  const [erroJornada, setErroJornada] = useState<string | null>(null);
  const [falhaRetencao, setFalhaRetencao] = useState(false);
  const destinoAposOnboarding = useRef<string | null>(null);
  /** Os recursos sociais do Perfil dependem do compartilhamento. */
  const [cadastroDisponivel, setCadastroDisponivel] = useState(false);
  const [compartilhar, setCompartilhar] = useState(false);
  /** Comunidade (spec 10, etapa B): Explorar, publicar, Valeu e Denunciar; só com `comunidade` no config. */
  const [comunidade, setComunidade] = useState(false);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [folha, setFolha] = useState<string | null>(null);
  // Muda quando a folha de compartilhar fecha: a tela de configurações relê "Quem pode ver".
  const [versaoFolha, setVersaoFolha] = useState(0);
  const guardaSaida = useRef<((continuar: () => void) => boolean) | null>(null);
  const registrarGuarda = useCallback((guarda: ((continuar: () => void) => boolean) | null) => { guardaSaida.current = guarda; }, []);

  useEffect(() => {
    try {
      setTinhaTrilhas(localStorage.getItem('studoo.tinhaTrilhas') === '1');
      const salvo = sessionStorage.getItem('studoo.rascunho.objetivo');
      if (salvo) {
        abriuComRascunho.current = true;
        setObjetivo(salvo);
        sessionStorage.removeItem('studoo.rascunho.objetivo');
      }
    } catch { /* Sem armazenamento local: segue sem rascunho. */ }
  }, []);

  useEffect(() => {
    if (inicio !== 'pronto') return;
    const tem = planos.length > 0;
    setTinhaTrilhas(tem);
    try {
      localStorage.setItem('studoo.tinhaTrilhas', tem ? '1' : '0');
    } catch { /* Sem armazenamento local. */ }
  }, [inicio, planos.length]);

  const irParaLogin = useCallback((expirada = false, destino = '/login') => {
    invalidarElegibilidadeVozAoVivo();
    setMaterialDoPedido(null);
    setInicio('carregando');
    setTinhaTrilhas(false);
    try { localStorage.removeItem('studoo.tinhaTrilhas'); } catch {}
    if (expirada) {
      try {
        if (objetivoRef.current.trim()) sessionStorage.setItem('studoo.rascunho.objetivo', objetivoRef.current);
      } catch { /* Sem armazenamento local: segue sem rascunho. */ }
    }
    router.replace(expirada ? '/login?erro=nao_autenticado' : destino);
    router.refresh();
  }, [router]);

  /** Com a conta da sessão, nasce o controlador da retomada e os pedidos guardados no aparelho (desta conta) voltam a ser acompanhados, sem enviar nada. */
  const iniciarControlador = useCallback((conta: string | undefined) => {
    if (!conta || controlador.current) return;
    let armazenamento: Storage | null = null;
    try { armazenamento = window.localStorage; } catch { armazenamento = null; }
    controlador.current = criarControladorDeCriacoes({
      cliente, conta, armazenamento, estaOnline: () => navigator.onLine,
      aoMudar: (lista) => ganchosDaCriacao.current.aoMudar(lista),
      aoPronta: (criacao) => ganchosDaCriacao.current.aoPronta(criacao),
      aoRecusada: (criacao) => ganchosDaCriacao.current.aoRecusada(criacao),
      aoSessaoVencida: () => irParaLogin(true),
    });
    controlador.current.retomar();
  }, [irParaLogin]);
  const abrirCheckpointOnboarding = useCallback(async (dados: RespostaOnboarding, cancelado: () => boolean = () => false) => {
    const estado = dados.onboarding;
    if (!estado || estado.concluidoEm) return false;
    if (estado.planoId) {
      const plano = await cliente.obterPlano(estado.planoId);
      const id = proximaDoCaminho(plano);
      const licao = id ? await cliente.obterLicao(id) : null;
      if (cancelado()) return false;
      setOnboardingAtivo(true);
      setTela(licao ? { tipo: 'licao', plano, licao } : { tipo: 'plano', plano });
    } else {
      if (cancelado()) return false;
      setOnboardingAtivo(true);
      setObjetivo(estado.objetivo ?? '');
      setTela(estado.etapa === 'trilha' && estado.objetivo
        ? estado.modo === 'material' ? { tipo: 'objetivo', material: true } : { tipo: 'diagnostico-onboarding' }
        : { tipo: 'preparacao-onboarding' });
      // A URL conserva a intenção numa recarga; o checkpoint continua pertencendo à conta no servidor.
      window.history.replaceState(window.history.state, '', '/onboarding');
    }
    setErroJornada(null);
    voltarAoTopo();
    return true;
  }, []);

  const carregar = useCallback(async (cancelado: () => boolean) => {
    invalidarElegibilidadeVozAoVivo();
    setSincronia((anterior) => ({ estado: 'atualizando', em: anterior.em }));
    try {
      const sessao = await cliente.sessao();
      // O convite só é consumido quando for entregue. Conta recém-criada pode passar primeiro pelo onboarding.
      const depois = abrirNoExplorar ? null : caminhoDepoisDoLogin(false);
      const [ativos, config, dadosJornada] = await Promise.all([
        cliente.listarPlanos(), cliente.configuracaoAcesso().catch(() => null),
        sessao.visitante ? Promise.resolve(null) : clienteOnboardingWeb.obterOnboarding().catch(falha => {
          if (intencaoOnboarding.current) throw falha;
          return null;
        }),
      ]);
      if (cancelado()) return;
      setPlanos(ativos);
      setVisitante(Boolean(sessao.visitante));
      // Só agora: a trilha que a retomada confirmar entra numa lista que já está carregada (e não é apagada por ela).
      iniciarControlador(sessao.conta);
      chaveDoRascunho.current = sessao.conta ? `studoo.diagnostico.${sessao.conta}` : null;
      try {
        idDoRascunho.current = chaveDoRascunho.current ? localStorage.getItem(chaveDoRascunho.current) : null;
      } catch { /* Sem armazenamento local. */ }
      setTemRascunho(Boolean(idDoRascunho.current));
      setJornada(dadosJornada);
      setFalhaRetencao(!sessao.visitante && !dadosJornada);
      const comCompartilhar = Boolean(config?.compartilhar);
      setCadastroDisponivel(Boolean(config?.cadastro));
      setCompartilhar(comCompartilhar);
      setComunidade(comCompartilhar && Boolean(config?.comunidade));
      if (comCompartilhar) void cliente.obterPerfil().then((dados) => { if (!cancelado()) setPerfil(dados); }).catch(() => undefined);
      const momento = Date.now();
      ultimaBusca.current = momento;
      setAgora(momento);
      setSincronia({ estado: 'atualizado', em: momento });
      const rota = lerRotaDaUrl(window.location.pathname, window.location.search);
      if (rota?.tipo === 'licao') {
        const destino = await abrirRotaDaLicao(rota, cliente);
        if (cancelado()) return;
        if (dadosJornada?.onboarding?.planoId === rota.planoId && !dadosJornada.onboarding.concluidoEm) {
          setOnboardingAtivo(true);
          destinoAposOnboarding.current = depois;
        }
        navegandoPorHistorico.current = destino.tipo !== 'licao';
        setTela(destino);
        if (destino.tipo === 'planos') setErro('nao_encontrado');
        setInicio('pronto');
        return;
      }
      if (dadosJornada?.onboarding && !dadosJornada.onboarding.concluidoEm
        && (intencaoOnboarding.current || dadosJornada.iniciarAutomaticamente)) {
        destinoAposOnboarding.current = depois;
        const assumida = await gravarJornada({ acao: dadosJornada.iniciarAutomaticamente ? 'iniciar' : 'retomar' });
        if (cancelado()) return;
        setJornada(assumida);
        if (await abrirCheckpointOnboarding(assumida, cancelado)) {
          intencaoOnboarding.current = false;
          if (!cancelado()) setInicio('pronto');
          return;
        }
      }
      if (depois) {
        caminhoDepoisDoLogin();
        router.replace(depois);
        return;
      }
      if (window.location.pathname === '/onboarding') window.history.replaceState(window.history.state, '', '/');
      // Compatibilidade com abas abertas antes de a lição ganhar endereço próprio.
      const marcada = (window.history.state as MarcaHistorico | null)?.studooLicao;
      if (marcada) {
        try {
          const licao = await cliente.obterLicao(marcada);
          const plano = await cliente.obterPlano(licao.planoId);
          if (cancelado()) return;
          setTela({ tipo: 'licao', plano, licao });
          setInicio('pronto');
          return;
        } catch {
          // A lição não existe mais (trilha apagada): segue para a trilha em andamento.
        }
      }
      if (abrirNoExplorar && config?.comunidade) {
        const filtro = filtroExplorarInicial ?? lerFiltroExplorarDaUrl(window.location.search);
        setFiltroExplorar(filtro);
        setTela({ tipo: 'explorar' });
        setInicio('pronto');
        return;
      }
      // Chegou da página de um link (adicionou ou já tinha a trilha): abre essa trilha, com o aviso.
      const pedido = planoParaAbrir();
      if (pedido) {
        try {
          const plano = await cliente.obterPlano(pedido.id);
          if (cancelado()) return;
          setTela({ tipo: 'plano', plano, ...(pedido.aviso ? { aviso: pedido.aviso } : {}) });
          if (pedido.aviso) setAnuncio(pedido.aviso);
          setInicio('pronto');
          return;
        } catch {
          // A trilha não existe mais: segue o caminho de sempre.
        }
      }
      // Recarregar a página (F5) ou abrir link interno mantém a tela e os filtros que estão na URL.
      if (rota && !abriuComRascunho.current) {
        if (rota.tipo === 'explorar' && config?.comunidade) {
          setFiltroExplorar(rota.filtro);
          setTela({ tipo: 'explorar' });
          setInicio('pronto');
          return;
        }
        if (rota.tipo === 'planos' || rota.tipo === 'objetivo' || rota.tipo === 'perfil') {
          setTela({ tipo: rota.tipo });
          setInicio('pronto');
          return;
        }
        if (rota.tipo === 'configuracoes') {
          setTela({ tipo: 'configuracoes', planoId: rota.planoId, volta: 'planos' });
          setInicio('pronto');
          return;
        }
        if (rota.tipo === 'plano') {
          try {
            const plano = await cliente.obterPlano(rota.planoId);
            if (cancelado()) return;
            setTela({ tipo: 'plano', plano });
            setInicio('pronto');
            return;
          } catch {
            // Trilha não existe mais: cai no caminho padrão abaixo.
          }
        }
      }
      // Com planos salvos, abre direto na trilha em andamento, exceto se voltou com um rascunho de pedido salvo.
      if (ativos.length === 0 || abriuComRascunho.current) {
        // Até 1023 px o campo não ganha o foco sozinho (só no computador, ou com um rascunho salvo): com um campo de texto em foco o site esconde a cápsula de abas (teclado aberto), e quem
        // chega sem trilha, como o visitante, ficaria sem Minhas trilhas, Explorar e Perfil na primeira tela (spec 16, item 33). O foco vai para o título, como nas outras telas.
        setTela({ tipo: 'objetivo' });
      } else {
        const inicial = planoInicial(ativos);
        if (inicial) {
          // Sem o detalhe da trilha (servidor lento ou fora do ar), a falha não é engolida: antes, a pessoa ficava em "Minhas trilhas" sem erro nem botão. Ela cai no catch
          // de baixo, que leva ao login se a sessão venceu e, nos outros casos, mostra o cartão de erro com "Tentar novamente" (busca a lista e abre a trilha de novo).
          const plano = await cliente.obterPlano(inicial.id);
          if (cancelado()) return;
          setTela({ tipo: 'plano', plano });
        }
      }
      setInicio('pronto');
    } catch (falha) {
      if (cancelado()) return;
      const codigo = falha instanceof ErroStudoo ? falha.codigo : 'rede';
      if (codigo === 'nao_autenticado') {
        irParaLogin(true);
        return;
      }
      setErro(codigo);
      setSincronia((anterior) => ({ estado: 'offline', em: anterior.em }));
      setInicio('falha');
    }
  }, [abrirNoExplorar, filtroExplorarInicial, irParaLogin, iniciarControlador, iniciarOnboarding, abrirCheckpointOnboarding, router]);

  const sincronizarAgora = useCallback(async () => {
    if (emExecucao.current || inicio !== 'pronto') return;
    if (tela.tipo !== 'planos' && tela.tipo !== 'plano') return;
    if (Date.now() - ultimaBusca.current < 5_000) return;
    setSincronia((anterior) => ({ estado: 'atualizando', em: anterior.em }));
    const versao = ++listaVersao.current;
    const leituraJornada = ++requisicaoJornada.current;
    try {
      const [ativos, dadosJornada] = await Promise.all([
        cliente.listarPlanos(), visitante ? Promise.resolve(null) : clienteOnboardingWeb.obterOnboarding().catch(() => null),
      ]);
      if (!montado.current || versao !== listaVersao.current) return;
      setPlanos(ativos);
      if (leituraJornada === requisicaoJornada.current) {
        if (dadosJornada) { setJornada(dadosJornada); setFalhaRetencao(false); }
        else if (!visitante) setFalhaRetencao(true);
      }
      if (tela.tipo === 'plano') {
        const atualizado = await cliente.obterPlano(tela.plano.id);
        if (!montado.current || versao !== listaVersao.current) return;
        setTela((atual) => (atual.tipo === 'plano' && atual.plano.id === atualizado.id ? { ...atual, plano: atualizado } : atual));
      }
      const momento = Date.now();
      ultimaBusca.current = momento;
      setAgora(momento);
      setSincronia({ estado: 'atualizado', em: momento });
    } catch {
      if (versao === listaVersao.current) setSincronia((anterior) => ({ estado: 'offline', em: anterior.em }));
    }
  }, [inicio, tela, visitante]);

  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const aoFocar = () => {
      if (document.visibilityState === 'visible') void sincronizarAgora();
    };
    window.addEventListener('focus', aoFocar);
    document.addEventListener('visibilitychange', aoFocar);
    return () => {
      window.removeEventListener('focus', aoFocar);
      document.removeEventListener('visibilitychange', aoFocar);
    };
  }, [sincronizarAgora]);

  useEffect(() => {
    let cancelado = false;
    void carregar(() => cancelado);

    function aoExibir(evento: PageTransitionEvent) {
      if (!evento.persisted) return;
      controlador.current?.acordar();
      geracaoAtiva.current?.abort();
      geracaoAtiva.current = null;
      aceiteAtual.current?.abort();
      aceiteAtual.current = null;
      setAceite('livre');
      setPassagem(null);
      setGeracao(null);
      setFalhaGeracao(null);
      setAviso(null);
      setInicio('carregando');
      setTela({ tipo: 'planos' });
      setObjetivo('');
      setMaterialDoPedido(null);
      setPlanos([]);
      setErro(null);
      void carregar(() => cancelado);
    }

    window.addEventListener('pageshow', aoExibir);
    return () => {
      cancelado = true;
      window.removeEventListener('pageshow', aoExibir);
    };
  }, [carregar]);

  useEffect(() => {
    if (inicio !== 'pronto') return;
    document.title = tituloDaTelaWeb(tela.tipo, {
      planoTitulo: 'plano' in tela ? tela.plano.titulo : tela.tipo === 'configuracoes' ? planos.find((p) => p.id === tela.planoId)?.titulo : undefined,
      licaoTitulo: 'licao' in tela ? tela.licao.titulo : undefined,
      tema: tela.tipo === 'explorar' ? filtroExplorar.tema : null,
      aba: tela.tipo === 'explorar' ? filtroExplorar.aba : undefined,
    });
  }, [inicio, tela, planos, filtroExplorar]);

  useEffect(() => {
    if (inicio !== 'pronto') return;
    const rota = rotaDaTela(tela, filtroExplorar);
    if (!rota) return;
    const destino = urlDaTelaWeb(rota);
    const atual = `${window.location.pathname}${window.location.search}`;
    const estado = window.history.state as MarcaHistorico | null;
    const registrar = (url: string, substituir: boolean, licao?: string) => {
      if (!substituir) posicaoHistorico.current += 1;
      const marca = { ...window.history.state, studooPosicao: posicaoHistorico.current, studooLicao: licao ?? null };
      if (substituir) window.history.replaceState(marca, '', url);
      else window.history.pushState(marca, '', url);
    };
    posicaoHistorico.current = estado?.studooPosicao ?? 0;
    if (rota.tipo === 'licao') {
      const mapa = urlDaTelaWeb({ tipo: 'plano', planoId: rota.planoId });
      const anterior = lerRotaDaUrl(window.location.pathname, window.location.search);
      if (estado?.studooPosicao !== undefined && estado.studooLicao && anterior?.tipo === 'licao' && anterior.planoId === rota.planoId) {
        // Na recarga, a entrada já existe. Da conclusão para a próxima lição, o mapa continua sendo a entrada anterior.
        if (atual !== destino) registrar(destino, true, rota.licaoId);
      } else {
        if (atual !== mapa || estado?.studooPosicao === undefined) registrar(mapa, atual === '/' || atual === destino || Boolean(estado?.studooLicao));
        registrar(destino, false, rota.licaoId);
      }
    } else if (atual !== destino || estado?.studooPosicao === undefined || estado.studooLicao) {
      registrar(destino, navegandoPorHistorico.current || atual === destino || atual === '/' || Boolean(estado?.studooLicao)
        || (window.location.pathname === '/explorar' && destino.startsWith('/explorar')));
    }
    navegandoPorHistorico.current = false;
    ultimaUrlSincronizada.current = destino;
  }, [inicio, tela, filtroExplorar]);

  useEffect(() => {
    if (inicio !== 'pronto') return;
    async function aoNavegarHistorico(evento: PopStateEvent) {
      const atual = `${window.location.pathname}${window.location.search}`;
      const posicao = (evento.state as MarcaHistorico | null)?.studooPosicao ?? posicaoHistorico.current - 1;
      const origem = telaRef.current;
      if (restaurandoLicao.current) {
        if (posicao !== posicaoHistorico.current) {
          window.history.go(posicaoHistorico.current - posicao);
          return;
        }
        const { destino, foco } = restaurandoLicao.current;
        restaurandoLicao.current = null;
        if (origem.tipo === 'licao' && podeSairDaLicao(vezes.acao())) {
          origemConfirmacao.current = foco;
          setConfirmacao({ mensagem: mensagens.licao.sairPergunta, confirmarRotulo: mensagens.sair, saidaDaLicao: true, aoConfirmar: async () => {
            if (restaurandoLicao.current || !podeSairDaLicao(vezes.acao())) return;
            saidaAutorizada.current = destino;
            window.history.go(destino - posicaoHistorico.current);
          } });
        }
        return;
      }
      if (telaRef.current.tipo === 'concluida' && atual === ultimaUrlSincronizada.current) return;
      const rota = lerRotaDaUrl(window.location.pathname, window.location.search);
      if (origem.tipo === 'licao' && saidaAutorizada.current !== posicao) {
        const restaurar = posicaoHistorico.current - posicao;
        if (!restaurar) return;
        restaurandoLicao.current = { destino: posicao, foco: document.activeElement instanceof HTMLElement ? document.activeElement : null };
        window.history.go(restaurar);
        return;
      }
      saidaAutorizada.current = null;
      if (origem.tipo === 'licao') abandonarCorrecao();
      const versao = ++versaoHistorico.current;
      let destino: Tela = { tipo: 'planos' };
      let falhaRota: string | null = null;
      try {
        if (rota?.tipo === 'explorar' && comunidade) {
          setFiltroExplorar(rota.filtro);
          destino = { tipo: 'explorar' };
        } else if (rota?.tipo === 'objetivo' || rota?.tipo === 'perfil') {
          destino = rota.tipo === 'objetivo' ? { tipo: 'objetivo', material: geracaoRef.current?.deMaterial } : { tipo: 'perfil' };
        } else if (rota?.tipo === 'configuracoes') destino = { ...rota, volta: 'planos' };
        else if (rota?.tipo === 'plano') {
          destino = (origem.tipo === 'licao' || origem.tipo === 'concluida') && origem.plano.id === rota.planoId
            ? voltaAoMapa(origem) : { tipo: 'plano', plano: await cliente.obterPlano(rota.planoId) };
        } else if (rota?.tipo === 'licao') {
          destino = await abrirRotaDaLicao(rota, cliente);
          if (destino.tipo === 'planos') falhaRota = 'nao_encontrado';
        }
      } catch (falha) {
        falhaRota = falha instanceof ErroStudoo ? falha.codigo : 'rede';
      }
      if (!montado.current || versao !== versaoHistorico.current) return;
      if (falhaRota === 'nao_autenticado') { irParaLogin(true); return; }
      navegandoPorHistorico.current = true;
      if (destino.tipo !== 'objetivo') setMaterialDoPedido(null);
      pararGeracao();
      setAviso(null);
      setFalhaGeracao(null);
      setErro(falhaRota);
      setConfirmacao(null);
      voltarAoTopo();
      telaRef.current = destino;
      setTela(destino);
    }
    window.addEventListener('popstate', aoNavegarHistorico);
    return () => window.removeEventListener('popstate', aoNavegarHistorico);
  }, [inicio, comunidade, irParaLogin, vezes]);

  useEffect(() => {
    const vaiFocarCampo = tela.tipo === 'objetivo' && (tela.focarCampo || window.innerWidth >= 1024 || Boolean(objetivoRef.current.trim()));
    if (inicio === 'pronto' && !vaiFocarCampo && document.activeElement?.id !== 'objetivo') {
      (principal.current?.querySelector<HTMLHeadingElement>('.painel--aula h1') ?? principal.current?.querySelector('h1'))?.focus();
    }
  }, [inicio, tela]);

  useEffect(() => {
    if (erro || falhaGeracao) principal.current?.querySelector('.estado-erro')?.scrollIntoView({ block: 'nearest' });
  }, [erro, falhaGeracao]);

  useEffect(() => {
    montado.current = true;
    function abandonar() {
      geracaoAtiva.current?.abort();
      aceiteAtual.current?.abort();
    }
    window.addEventListener('pagehide', abandonar);
    return () => { montado.current = false; abandonar(); window.removeEventListener('pagehide', abandonar); controlador.current?.parar(); controlador.current = null; };
  }, []);
  // A rede volta ou a página reaparece: os pedidos que esperam consultam já (não esperam o próximo intervalo).
  useEffect(() => {
    setOnline(navigator.onLine);
    const aoVoltar = () => { setOnline(true); controlador.current?.acordar(); };
    const aoCair = () => setOnline(false);
    const aoVisivel = () => { if (document.visibilityState === 'visible') controlador.current?.acordar(); };
    window.addEventListener('online', aoVoltar);
    window.addEventListener('offline', aoCair);
    document.addEventListener('visibilitychange', aoVisivel);
    return () => {
      window.removeEventListener('online', aoVoltar);
      window.removeEventListener('offline', aoCair);
      document.removeEventListener('visibilitychange', aoVisivel);
    };
  }, []);
  useEffect(() => {
    if (!passagem) return;
    const fim = window.setTimeout(() => setPassagem(null), passagem.reduzida ? 150 : 470);
    return () => window.clearTimeout(fim);
  }, [passagem]);

  /** Texto para o leitor de tela; repetir o mesmo texto ainda é anunciado. */
  function anunciar(texto: string) {
    setAnuncio((anterior) => anterior === texto ? `${texto}\u00a0` : texto);
  }

  function pararGeracao() {
    geracaoAtiva.current?.abort();
    geracaoAtiva.current = null;
    setGeracao(null);
  }

  /**
   * Troca de tela. Sair da geração ao vivo cancela o pedido em andamento. Uma tela nova começa do topo (no celular,
   * cancelar no fim da trilha não deixa o pedido rolado); o caminho ainda rola até a lição certa depois de desenhar.
   */
  function navegar(destino: Tela, opcoes: { animar?: boolean; depois?: () => void } = {}) {
    // Saindo do Perfil com os dados abertos e alteração não salva: a confirmação do app pergunta antes.
    if (guardaSaida.current?.(() => { guardaSaida.current = null; navegar(destino, opcoes); })) return;
    if (destino.tipo === 'planos' && tela.tipo === 'planos' && planos.length === 0 && inicio === 'pronto') {
      voltarAoTopo();
      setPuloVazio(pulo => pulo + 1);
      return;
    }
    const aplicar = () => {
      versaoHistorico.current += 1;
      setPuloVazio(0);
      aceiteAtual.current?.abort();
      aceiteAtual.current = null;
      setAceite('livre');
      setPassagem(null);
      tocaSons.descartarEfeitosPendentes();
      if (destino.tipo !== 'geracao') pararGeracao();
      if (destino.tipo !== 'objetivo' && destino.tipo !== 'geracao') setMaterialDoPedido(null);
      if (destino.tipo !== tela.tipo) voltarAoTopo();
      setErro(null);
      setFalhaGeracao(null);
      setAviso(null);
      // "Nenhuma trilha ainda" não se anuncia com uma criação em curso: a tela mostra o aviso dela, não o convite da biblioteca vazia.
      setAnuncio(destino.tipo === 'planos' && planos.length === 0 && criacoes.length === 0 ? `${mensagens.planos.vazioTitulo}.` : '');
      telaRef.current = destino;
      setTela(destino);
      opcoes.depois?.();
    };
    // Troca por um toque (abas, abrir a trilha ou a lição, concluir, voltar): a tela anda para o lado de quem avança ou volta.
    if (opcoes.animar) trocarTelaComTransicao(direcaoDaTroca(tela.tipo, destino.tipo), aplicar);
    else aplicar();
  }

  /** Troca de tela por um toque, com a animação de direção (contrato `transicao-de-tela.ts`). */
  const irPara = (destino: Tela) => navegar(destino, { animar: true });

  function registrarRascunho(id: string, encerrar = false) {
    if (encerrar && idDoRascunho.current !== id) return;
    idDoRascunho.current = encerrar ? null : id;
    setTemRascunho(!encerrar);
    setErroDoRascunho(null);
    const chave = chaveDoRascunho.current;
    if (!chave) return;
    try {
      if (encerrar) {
        if (localStorage.getItem(chave) === id) localStorage.removeItem(chave);
      } else localStorage.setItem(chave, id);
    } catch { /* Sem armazenamento local. */ }
  }

  async function retomarRascunho() {
    const id = idDoRascunho.current;
    if (!id || retomandoRascunho || emExecucao.current) return;
    const origem = telaRef.current;
    setRetomandoRascunho(true);
    setErroDoRascunho(null);
    try {
      const rascunho = await cliente.retomarDiagnostico(id);
      if (!montado.current || telaRef.current !== origem || idDoRascunho.current !== id) return;
      setObjetivo(rascunho.objetivo);
      navegar({ tipo: 'objetivo', retomada: { vez: ++vezDaRetomada.current, rascunho } });
    } catch (falha) {
      if (!montado.current || idDoRascunho.current !== id) return;
      if (falha instanceof ErroStudoo && falha.codigo === 'nao_autenticado') irParaLogin(true);
      else if (falha instanceof ErroStudoo && falha.codigo === 'nao_encontrado') {
        registrarRascunho(id, true);
        setErroDoRascunho(mensagens.pedido.rascunhoVencido);
      } else setErroDoRascunho(mensagens.pedido.falhaRascunho);
    } finally {
      if (montado.current) setRetomandoRascunho(false);
    }
  }

  async function executar<T>(acao: Acao, operacao: () => Promise<T>): Promise<Resultado<T>> {
    if (emExecucao.current) return { ok: false, codigo: 'falha' };
    emExecucao.current = true;
    const vez = vezes.comecar(acao);
    setPendente(acao);
    setErro(null);

    try {
      return { ok: true, dados: await operacao() };
    } catch (falha) {
      const codigo = falha instanceof ErroStudoo ? falha.codigo : 'rede';
      // Pedido abandonado (a pessoa saiu da lição durante a correção): a falha que chega depois não vira erro, nem leva ao login, em outra tela.
      if (!vezes.ehAtual(vez)) return { ok: false, codigo };
      if (codigo === 'nao_autenticado') irParaLogin(true);
      else setErro(codigo);
      return { ok: false, codigo };
    } finally {
      if (vezes.terminar(vez)) {
        setPendente(null);
        emExecucao.current = false;
      }
    }
  }

  /**
   * Rede lenta: sair da lição durante a correção de uma resposta (até uns 30 s parada em "Verificando…"). Só a correção pode ser abandonada: a resposta continua no andamento guardado no
   * navegador e é corrigida de novo na volta. A conclusão não (ela grava o progresso e leva à festa). O pedido abandonado segue no ar, mas deixa de valer: não solta a trava de outro
   * pedido nem mostra erro em outra tela. Devolve se abandonou, e então a trava já está solta para o pedido seguinte (abrir a trilha).
   */
  function abandonarCorrecao() {
    if (!vezes.abandonar(ACAO_ABANDONAVEL)) return false;
    emExecucao.current = false;
    setPendente(null);
    return true;
  }

  /** Apaga uma trilha depois da confirmação; o cartão sai da lista (sem trilhas, a tela volta ao pedido). */
  function apagarPlano(plano: PlanoResumo, depois?: () => void) {
    origemConfirmacao.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setConfirmacao({
      mensagem: `${mensagens.planos.apagarPergunta(plano.titulo, mensagens.planos.contagem(plano.progresso.concluidas, plano.progresso.total))}${plano.link ? ` ${mensagens.compartilhar.apagarAviso}` : ''}`,
      confirmarRotulo: mensagens.planos.apagar,
      destrutivo: true,
      aoConfirmar: async () => {
        const resultado = await executar('apagar', () => cliente.apagarPlano(plano.id));
        if (!resultado.ok) return;
        void tocaSons.tocarEfeito('apagar');
        listaVersao.current++;
        setPlanos((anteriores) => anteriores.filter((item) => item.id !== plano.id));
        anunciar(mensagens.planos.apagada(plano.titulo));
        depois?.();
      },
    });
  }

  function atualizarPlano(plano: PlanoDetalhe) {
    listaVersao.current++;
    setPlanos((anteriores) => {
      const resumo: PlanoResumo = {
        id: plano.id, titulo: plano.titulo, progresso: plano.progresso,
        ...(plano.diagnostico && { diagnostico: plano.diagnostico }),
        ...(plano.capa ? { capa: plano.capa } : {}), ...(plano.tema ? { tema: plano.tema } : {}),
        ...(plano.link ? { link: plano.link } : {}), ...(plano.recebida ? { recebida: plano.recebida } : {}),
      };
      return anteriores.some((item) => item.id === plano.id)
        ? anteriores.map((item) => item.id === plano.id ? resumo : item)
        : [resumo, ...anteriores];
    });
  }

  /**
   * Geração ao vivo: a tela troca para a trilha vazia e cada evento do fluxo entra no caminho assim que chega.
   * Um erro, antes ou durante a geração, volta ao pedido com o texto mantido e a mensagem do código.
   */
  async function gerar(texto: string, diagnosticoId?: string) {
    if (emExecucao.current || geracaoAtiva.current) return;
    const controle = new AbortController();
    geracaoAtiva.current = controle;
    ultimoPedido.current = { texto, diagnosticoId };
    let trilha: TrilhaEmGeracao = { objetivo: texto, diagnosticoId, titulo: null, fluxos: [], proposta: null };
    navegar({ tipo: 'geracao' });
    setGeracao(trilha);

    try {
      for await (const evento of gerarTrilhaAoVivo(texto, controle.signal, diagnosticoId)) {
        if (controle.signal.aborted) return;
        if (evento.tipo === 'erro') throw new ErroStudoo(evento.codigo);
        trilha = aplicarEvento(trilha, evento);
        setGeracao(trilha);
        if (evento.tipo === 'plano') anunciar(mensagens.geracao.anuncioTitulo(evento.titulo));
        if (evento.tipo === 'pronto') return;
      }
      throw new ErroStudoo('falha');
    } catch (falha) {
      if (controle.signal.aborted) return;
      const codigo = falha instanceof ErroStudoo ? falha.codigo : 'rede';
      if (codigo === 'nao_autenticado') {
        irParaLogin(true);
        return;
      }
      navegar({ tipo: 'objetivo' });
      setFalhaGeracao(codigo);
    } finally {
      if (geracaoAtiva.current === controle) geracaoAtiva.current = null;
    }
  }

  function repetirGeracao() {
    const pedido = ultimoPedido.current;
    if (pedido?.texto === objetivo.trim()) void gerar(pedido.texto, pedido.diagnosticoId);
  }

  function cancelarGeracao() {
    navegar({ tipo: 'objetivo', material: geracao?.deMaterial });
    setAviso({ texto: mensagens.pedido.cancelada });
    anunciar(mensagens.pedido.cancelada);
  }

  /**
   * "Começar a lição 1" e "Salvar para depois" (spec 04, Retomada da criação): o pedido é guardado por conta ANTES de o aceite sair, e o controlador o envia e o acompanha. Se a resposta se perder
   * (rede, segundo plano, página fechada), o servidor é consultado sem IA, sem erro prematuro e sem reenviar sozinho. Sem `pedidoId` na proposta, ou sem `conta` na sessão, vale o aceite de sempre.
   */
  async function comecar(painel: HTMLElement, iniciar = true) {
    const proposta = geracao?.proposta;
    if (proposta?.pedidoId && controlador.current) {
      if (criacoes.some((c) => c.pendente.pedidoId === proposta.pedidoId && (c.fase === 'enviando' || c.fase === 'em_preparo'))) return;
      painelDaPrevia.current = painel;
      sinalDoSomDoAceite.current = tocaSons.sinalDosEfeitos;
      anunciar(iniciar ? mensagens.geracao.anuncioPreparando : mensagens.geracao.anuncioSalvandoSuaTrilha);
      controlador.current.iniciar(proposta, iniciar ? 'comecar' : 'salvar');
      return;
    }
    return comecarDireto(painel, iniciar);
  }

  function vincularPlanoDaJornada(plano: PlanoDetalhe) {
    if (onboardingAtivo && jornadaRef.current?.onboarding && !jornadaRef.current.onboarding.concluidoEm) {
      // O plano já foi salvo. O checkpoint não bloqueia a primeira aula e pode ser reconciliado pelo servidor se a rede cair.
      void gravarJornada({ acao: 'vincular-plano', planoId: plano.id }).then(dados => {
        if (montado.current) setJornada(atual => atual?.onboarding?.concluidoEm ? atual : dados);
      }).catch(() => { if (montado.current) setFalhaRetencao(true); });
    }
  }

  /** O fim de um aceite que a pessoa acompanhou na própria prévia: leva a Minhas trilhas (salvar) ou abre a lição 1, com a passagem (começar). */
  async function finalizarAceite(plano: PlanoDetalhe, iniciar: boolean, painel: HTMLElement) {
    vincularPlanoDaJornada(plano);
    setMaterialDoPedido(null);
    const somDoAceite = sinalDoSomDoAceite.current;
    if (!iniciar) {
      navegar({ tipo: 'planos' });
      setObjetivo('');
      const texto = visitante
        ? 'Trilha salva em Minhas trilhas. Disponível por até 24 h a partir da entrada neste navegador.'
        : 'Trilha salva em Minhas trilhas. Comece quando quiser.';
      setAviso({ texto, trilhaId: plano.id });
      anunciar('Trilha salva em Minhas trilhas.');
      return;
    }
    const primeira = proximaDoCaminho(plano);
    const atual = geracaoRef.current;
    if (!primeira || !atual) { navegar({ tipo: 'plano', plano }); return; }
    const busca = obterLicaoComCache(primeira);
    void tocaSons.tocarEfeito('geracao_pronta', somDoAceite);
    setPassagem(medirPassagem(atual, painel));
    setGeracao(null);
    setObjetivo('');
    setTela({ tipo: 'abrindo-criada', plano });
    voltarAoTopo();
    try {
      const licao = await busca;
      if (!montado.current || telaRef.current.tipo !== 'abrindo-criada') return;
      setTela({ tipo: 'licao', plano, licao });
      anunciar(mensagens.geracao.anuncioCriada(licao.titulo));
    } catch (falha) {
      if (!montado.current || telaRef.current.tipo !== 'abrindo-criada') return;
      const codigo = falha instanceof ErroStudoo ? falha.codigo : 'rede';
      if (codigo === 'nao_autenticado') { irParaLogin(true); return; }
      // A trilha JÁ está salva: só a lição não abriu. O mapa dela abre com o aviso, e tocar na lição 1 tenta abrir de novo (não recria nada).
      navegar({ tipo: 'plano', plano, aviso: mensagens.geracao.licaoNaoAbriu });
      anunciar(mensagens.geracao.licaoNaoAbriu);
    }
  }

  /** O controlador confirmou a trilha (pela resposta do envio ou pela consulta). Na prévia que a pessoa acompanha, o fluxo segue como no toque original; fora dela, ou depois de uma falha que ela viu, o aviso espera a pessoa. */
  function concluirCriacao(criacao: CriacaoEmCurso) {
    const plano = criacao.plano;
    if (!plano || !montado.current) return;
    atualizarPlano(plano);
    const momento = Date.now();
    ultimaBusca.current = momento;
    setSincronia({ estado: 'atualizado', em: momento });
    const pedidoId = criacao.pendente.pedidoId;
    const painel = painelDaPrevia.current;
    const naPrevia = telaRef.current.tipo === 'geracao' && geracaoRef.current?.proposta?.pedidoId === pedidoId && !!painel?.isConnected;
    if (!naPrevia || !painel) return;
    if (geracaoRef.current?.deMaterial) setMaterialDoPedido(null);
    // Depois de uma falha que a pessoa viu (o limite com prazo), a aula não abre sozinha: a prévia mostra "Abrir lição 1" e o anúncio de "pronta" sai de aoMudarCriacoes.
    if (criacao.aposFalha) return;
    controlador.current?.descartar(pedidoId);
    void finalizarAceite(plano, criacao.pendente.intencao === 'comecar', painel);
  }

  /** A triagem de segurança recusou o pedido: na prévia, volta ao pedido com o texto mantido, como sempre; fora dela, o aviso fica com o motivo. */
  function recusarCriacao(criacao: CriacaoEmCurso) {
    const pedidoId = criacao.pendente.pedidoId;
    const naPrevia = telaRef.current.tipo === 'geracao' && geracaoRef.current?.proposta?.pedidoId === pedidoId;
    if (!montado.current || !naPrevia) return;
    controlador.current?.descartar(pedidoId);
    navegar({ tipo: 'objetivo', material: geracaoRef.current?.deMaterial });
    setFalhaGeracao('conteudo_nocivo');
  }

  /**
   * O aceite SEM a retomada: a proposta de um servidor que ainda não manda o `pedidoId` (ou uma sessão sem `conta`). O token identifica o aceite no servidor, inclusive se a resposta se perder
   * e houver nova tentativa, mas aqui o cliente não sabe consultar o que houve.
   */
  async function comecarDireto(painel: HTMLElement, iniciar = true) {
    if (aceiteAtual.current || !geracao?.proposta) return;
    const tentativa = new AbortController();
    const somDoAceite = tocaSons.sinalDosEfeitos;
    aceiteAtual.current = tentativa;
    setAceite(iniciar ? 'iniciando' : 'salvando');
    anunciar(iniciar ? mensagens.geracao.anuncioCriando : mensagens.geracao.anuncioSalvando);
    let plano: PlanoDetalhe;
    try {
      // O cliente pode sair, mas o pedido já enviado continua no servidor.
      plano = await cliente.aceitarProposta(geracao.proposta.token);
    } catch (falha) {
      if (tentativa.signal.aborted) return;
      aceiteAtual.current = null;
      const codigo = falha instanceof ErroStudoo ? falha.codigo : 'rede';
      if (codigo === 'nao_autenticado') { irParaLogin(true); return; }
      if (codigo === 'conteudo_nocivo') {
        navegar({ tipo: 'objetivo', material: geracao.deMaterial });
        setFalhaGeracao(codigo);
        return;
      }
      setAnuncio('');
      setAceite(codigo === 'proposta_invalida' ? 'expirada' : iniciar ? 'erro' : 'erro-salvar');
      return;
    }
    if (!montado.current) return;
    atualizarPlano(plano);
    vincularPlanoDaJornada(plano);
    const salvoEm = Date.now();
    ultimaBusca.current = salvoEm;
    setSincronia({ estado: 'atualizado', em: salvoEm });
    if (tentativa.signal.aborted) return;
    setMaterialDoPedido(null);
    if (!iniciar) {
      navegar({ tipo: 'planos' });
      setObjetivo('');
      const texto = visitante
        ? 'Trilha salva em Minhas trilhas. Disponível por até 24 h a partir da entrada neste navegador.'
        : 'Trilha salva em Minhas trilhas. Comece quando quiser.';
      setAviso({ texto, trilhaId: plano.id });
      anunciar('Trilha salva em Minhas trilhas.');
      return;
    }
    const primeira = proximaDoCaminho(plano);
    if (!primeira) { navegar({ tipo: 'plano', plano }); return; }
    const busca = obterLicaoComCache(primeira);
    void tocaSons.tocarEfeito('geracao_pronta', somDoAceite);
    setPassagem(medirPassagem(geracao, painel));
    setGeracao(null);
    setObjetivo('');
    setTela({ tipo: 'abrindo-criada', plano });
    voltarAoTopo();
    try {
      const licao = await busca;
      if (tentativa.signal.aborted) return;
      setTela({ tipo: 'licao', plano, licao });
      anunciar(mensagens.geracao.anuncioCriada(licao.titulo));
    } catch (falha) {
      if (tentativa.signal.aborted) return;
      const codigo = falha instanceof ErroStudoo ? falha.codigo : 'rede';
      if (codigo === 'nao_autenticado') { irParaLogin(true); return; }
      navegar({ tipo: 'plano', plano });
      setErro(codigo);
    } finally {
      if (aceiteAtual.current === tentativa) aceiteAtual.current = null;
    }
  }

  async function retomarPreparo(id: string) {
    const resultado = await executar('plano', () => cliente.retomarLicoes(id));
    if (resultado.ok) setTela(atual => atual.tipo === 'plano' && atual.plano.id === id ? { ...atual, plano: resultado.dados } : atual);
  }

  async function abrirPlano(id: string, origem?: string, aviso?: string) {
    if (emExecucao.current) return;
    if (tela.tipo === 'geracao') navegar({ tipo: 'planos' });
    const resultado = await executar('plano', () => cliente.obterPlano(id));
    if (resultado.ok) {
      atualizarPlano(resultado.dados);
      navegar({ tipo: 'plano', plano: resultado.dados, origem, ...(aviso ? { aviso } : {}) }, { animar: true, depois: aviso ? () => anunciar(aviso) : undefined });
    }
  }

  /** O link de uma trilha mudou (criado, alterado ou encerrado): a lista e o mapa mostram o selo certo. */
  function mudarLink(planoId: string, link: LinkCompartilhado | null) {
    setPerfil(atual => atual && perfilComLink(atual, planoId, link));
    const marca = link ? { codigo: link.codigo, noPerfil: link.noPerfil } : undefined;
    setPlanos((anteriores) => anteriores.map((item) => (item.id === planoId ? { ...item, link: marca } : item)));
    setTela((atual) => ('plano' in atual && atual.plano.id === planoId ? { ...atual, plano: { ...atual.plano, link: marca } } : atual));
  }

  /** Trilha adicionada pelo link (ou já tinha): abre o mapa dela, com o aviso de quem compartilhou. */
  async function aoAdicionarPorLink(planoId: string, nomeDono: string, jaTinha: boolean) {
    try {
      const versao = ++listaVersao.current;
      const atual = await cliente.listarPlanos();
      if (montado.current && versao === listaVersao.current) setPlanos(atual);
    } catch { /* A lista se atualiza na próxima sincronia. */ }
    void abrirPlano(planoId, undefined, jaTinha ? undefined : mensagens.compartilhar.adicionada(nomeDono));
  }

  function obterLicaoComCache(id: string) {
    const existente = cacheLicoes.current.get(id);
    if (existente) return existente;
    const promessa = cliente.obterLicao(id).catch((erro) => {
      cacheLicoes.current.delete(id);
      throw erro;
    });
    cacheLicoes.current.set(id, promessa);
    return promessa;
  }

  async function abrirLicao(plano: PlanoDetalhe, id: string) {
    if (emExecucao.current) return;
    const navegacao = versaoHistorico.current;
    setAbrindo(id);
    const resultado = await executar('abrir', () => obterLicaoComCache(id));
    setAbrindo(null);
    if (resultado.ok && navegacao === versaoHistorico.current && resultado.dados.planoId === plano.id) {
      navegar({ tipo: 'licao', plano, licao: resultado.dados }, { animar: true });
    }
  }

  function voltarDaAulaOuConclusao(origem: Extract<Tela, { tipo: 'licao' | 'concluida' }>) {
    if (!podeSairDaLicao(vezes.acao()) || restaurandoLicao.current || saidaAutorizada.current !== null) return;
    const marca = window.history.state as MarcaHistorico | null;
    if (marca?.studooLicao === origem.licao.id && marca.studooPosicao !== undefined) {
      saidaAutorizada.current = marca.studooPosicao - 1;
      window.history.back();
    } else {
      abandonarCorrecao();
      irPara(voltaAoMapa(origem));
    }
  }

  async function concluir(plano: PlanoDetalhe, licao: LicaoDetalhe, comprovante: string, resumo?: ResumoLicao, pratica?: AutoAvaliacao): Promise<true | string> {
    requisicaoJornada.current += 1;
    const estavaNoPrimeiroEstudo = Boolean(jornadaRef.current?.onboarding && !jornadaRef.current.onboarding.concluidoEm);
    const resultado = await executar('concluir', () => cliente.concluirLicao(licao.id, comprovante, pratica,
      resumo && { segundos: resumo.segundos, acertosDePrimeira: resumo.acertosDePrimeira, exercicios: resumo.exercicios }));
    if (resultado.ok) {
      cacheLicoes.current.delete(licao.id);
      const atualizado = resultado.dados.plano;
      // A última lição fecha a trilha: o som é o da trilha inteira (só na primeira vez que ela fecha).
      const fechada = (p: PlanoDetalhe['progresso']) => p.total > 0 && p.concluidas === p.total;
      void tocaSons.tocarEfeito(fechada(atualizado.progresso) && !fechada(plano.progresso) ? 'concluir_trilha' : 'concluir_licao');
      atualizarPlano(atualizado);
      const momento = Date.now();
      ultimaBusca.current = momento;
      setAgora(momento);
      setSincronia({ estado: 'atualizado', em: momento });
      navegar({ tipo: 'concluida', plano: atualizado, antes: plano.progresso, licao, liberadas: liberadasEntre(plano, atualizado), primeiroEstudo: estavaNoPrimeiroEstudo, resumo }, { animar: true });
      if (!visitante) {
        // Não mostrar o contador anterior (0 de 1) ao lado de uma conclusão confirmada. A meta só volta com a leitura real.
        setJornada(null);
        void atualizarJornadaAgora();
      }
      return true;
    }
    // A aula decide pelo código: só a confirmação vencida (avaliacao_invalida) a devolve ao último exercício.
    return resultado.codigo;
  }

  function sair(destino: '/login' | '/cadastro' = '/login') {
    // Sair fica no alto, onde muita gente procura "voltar": pergunta antes de encerrar a sessão.
    origemConfirmacao.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setConfirmacao({
      mensagem: visitante ? mensagens.sairVisitantePergunta : mensagens.sairPergunta,
      confirmarRotulo: mensagens.sair,
      cancelarRotulo: mensagens.ficar,
      aoConfirmar: async () => {
        const resultado = await executar('sair', () => cliente.logout());
        if (resultado.ok) { controlador.current?.esquecerTudo(); irParaLogin(false, destino); }
      },
    });
  }

  /** A prévia de um pedido está na tela agora (a pessoa o acompanha ali)? */
  function estaNaPrevia(pedidoId: string) {
    return telaRef.current.tipo === 'geracao' && geracaoRef.current?.proposta?.pedidoId === pedidoId;
  }

  /** O controlador mudou algo: a lista vai para a tela, e cada fase nova é anunciada UMA vez (sem mover o foco). Na prévia que a pessoa acompanha, o fim é anunciado pelo próprio fluxo. */
  function aoMudarCriacoes(lista: readonly CriacaoEmCurso[]) {
    if (!montado.current) return;
    setCriacoes([...lista]);
    const vistos = new Set<string>();
    for (const criacao of lista) {
      const id = criacao.pendente.pedidoId;
      vistos.add(id);
      // A mesma situação não é anunciada duas vezes (o prazo que cai a cada consulta não conta); a falha que o servidor liberou é uma situação nova (o botão vira "Tentar de novo").
      const situacao = criacao.fase === 'falha' ? `falha:${criacao.falha?.causa}:${criacao.falha?.repetivel ? 'liberada' : 'bloqueada'}` : criacao.fase;
      const anterior = fasesAnunciadas.current.get(id);
      if (anterior === situacao) continue;
      fasesAnunciadas.current.set(id, situacao);
      if (criacao.fase === 'pronta' && estaNaPrevia(id) && !criacao.aposFalha) continue;
      let anuncio = apresentarCriacao(criacao, { agora: Date.now(), online: navigator.onLine }).anuncio;
      // Voltou a preparar depois de uma dúvida ou de uma falha (a conexão voltou, o pedido foi reenviado): a mudança é dita uma vez, em vez de deixar na região viva o texto antigo.
      const preparando = criacao.fase === 'enviando' || criacao.fase === 'em_preparo';
      if (!anuncio && preparando && anterior !== undefined && anterior !== 'enviando' && anterior !== 'em_preparo') {
        anuncio = criacao.pendente.intencao === 'salvar' ? mensagens.geracao.anuncioSalvandoSuaTrilha : mensagens.geracao.anuncioPreparando;
      }
      if (anuncio) anunciar(anuncio);
    }
    for (const id of [...fasesAnunciadas.current.keys()]) if (!vistos.has(id)) fasesAnunciadas.current.delete(id);
  }
  ganchosDaCriacao.current = { aoMudar: aoMudarCriacoes, aoPronta: concluirCriacao, aoRecusada: recusarCriacao };

  /** A prévia de um pedido guardado, redesenhada do que ficou no aparelho: a mesma proposta (mesmo token e mesmo pedidoId). */
  function propostaDoPedido(criacao: CriacaoEmCurso): PropostaPlano | null {
    const { pendente } = criacao;
    if (!pendente.previa) return null;
    return {
      token: pendente.token, pedidoId: pendente.pedidoId, titulo: pendente.titulo, objetivo: pendente.previa.objetivo, origem: pendente.previa.origem, fluxos: pendente.previa.fluxos,
      ...(pendente.previa.diagnostico ? { diagnostico: pendente.previa.diagnostico } : {}),
    };
  }

  /** O que cada botão de um aviso de criação faz. Nenhum deles inicia geração nova: verificar consulta, reenviar repete o MESMO pedido, e o resto só leva a pessoa ao que já existe. */
  function aoAcionarCriacao(pedidoId: string, acao: AcaoDaCriacaoNaTela) {
    const criacao = criacoes.find((item) => item.pendente.pedidoId === pedidoId);
    const ctl = controlador.current;
    if (!criacao || !ctl) return;
    if (acao === 'verificar') { ctl.verificar(pedidoId); return; }
    if (acao === 'reenviar') {
      // O anúncio ("Preparando sua trilha.") sai de aoMudarCriacoes, quando o pedido volta a preparar: uma vez só.
      sinalDoSomDoAceite.current = tocaSons.sinalDosEfeitos;
      ctl.reenviar(pedidoId);
      return;
    }
    if (acao === 'fechar') { ctl.descartar(pedidoId); return; }
    if (acao === 'montar') {
      const objetivo = criacao.pendente.previa?.objetivo;
      ctl.descartar(pedidoId);
      if (objetivo) void gerar(objetivo);
      return;
    }
    if (acao === 'ver') {
      if (criacao.fase === 'pronta') {
        ctl.descartar(pedidoId);
        if (criacao.plano) navegar({ tipo: 'planos' });
        if (criacao.plano) setAviso({ texto: visitante ? 'Trilha salva em Minhas trilhas. Disponível por até 24 h a partir da entrada neste navegador.' : 'Trilha salva em Minhas trilhas. Comece quando quiser.', trilhaId: criacao.plano.id });
        return;
      }
      const proposta = propostaDoPedido(criacao);
      if (!proposta) { navegar({ tipo: 'planos' }); return; }
      painelDaPrevia.current = null;
      navegar({ tipo: 'geracao' });
      setGeracao(aplicarEvento({ objetivo: proposta.objetivo, titulo: null, fluxos: [], proposta: null }, { tipo: 'pronto', proposta }));
      return;
    }
    if (acao === 'abrir' && criacao.plano) {
      const plano = criacao.plano;
      ctl.descartar(pedidoId);
      const painel = principal.current?.querySelector<HTMLElement>('section.painel--geracao') ?? null;
      if (estaNaPrevia(pedidoId) && painel) { void finalizarAceite(plano, true, painel); return; }
      const primeira = proximaDoCaminho(plano);
      if (primeira) void abrirLicao(plano, primeira);
      else navegar({ tipo: 'plano', plano });
    }
  }

  /** Fim da apresentação (concluída ou pulada): não aparece mais neste navegador e o pedido abre. */
  function concluirApresentacao(area?: IdTema) {
    marcarApresentacaoVista();
    if (area) setAreaInicial(area);
    navegar({ tipo: 'objetivo' });
  }

  async function atualizarJornadaAgora() {
    // Conclusão/leitura vê os checkpoints já enviados; uma leitura anterior a uma escrita não pode desfazer a meta confirmada.
    await filaJornada.current.catch(() => undefined);
    const vez = ++requisicaoJornada.current;
    try {
      const dados = await clienteOnboardingWeb.obterOnboarding();
      if (!montado.current || vez !== requisicaoJornada.current) return null;
      setJornada(dados);
      setFalhaRetencao(false);
      if (dados.onboarding?.concluidoEm) setOnboardingAtivo(false);
      const atual = telaRef.current;
      if (atual.tipo === 'concluida' && atual.primeiroEstudo && !atual.primeiraVitoria && dados.onboarding?.concluidoEm) {
        anunciar(`${PRIMEIRA_VITORIA_VISUAL.titulo} ${PRIMEIRA_VITORIA_VISUAL.descricao}`);
      }
      setTela(atual => atual.tipo === 'concluida'
        ? { ...atual, primeiraVitoria: Boolean(atual.primeiroEstudo && dados.onboarding?.concluidoEm), retencao: dados.retencao } : atual);
      return dados;
    } catch (falha) {
      if (!montado.current || vez !== requisicaoJornada.current) return null;
      if (falha instanceof ErroStudoo && falha.codigo === 'nao_autenticado') irParaLogin(true);
      else setFalhaRetencao(true);
      return null;
    }
  }

  function gravarJornada(acao: AcaoOnboarding) {
    requisicaoJornada.current += 1;
    const operacao = filaJornada.current.catch(() => undefined).then(async () => {
      if (!montado.current) throw new ErroStudoo('nao_autenticado');
      requisicaoJornada.current += 1;
      try { return await clienteOnboardingWeb.atualizarOnboarding(acao); }
      finally { requisicaoJornada.current += 1; }
    });
    filaJornada.current = operacao;
    return operacao;
  }

  async function salvarMetaDiaria(metaLicoesDia: MetaLicoesDia) {
    try {
      const dados = await gravarJornada({ acao: 'definir-meta', metaLicoesDia,
        fuso: Intl.DateTimeFormat().resolvedOptions().timeZone });
      if (montado.current) {
        setJornada(dados); setFalhaRetencao(false);
        setTela(atual => atual.tipo === 'concluida' ? { ...atual, retencao: dados.retencao } : atual);
      }
    } catch (falha) {
      if (falha instanceof ErroStudoo && falha.codigo === 'nao_autenticado' && montado.current) irParaLogin(true);
      throw falha;
    }
  }

  function entregarDestinoPendente() {
    const destino = caminhoDepoisDoLogin() ?? destinoAposOnboarding.current;
    destinoAposOnboarding.current = null;
    if (!destino) return false;
    router.replace(destino);
    return true;
  }

  async function prepararPrimeiroEstudo(preparacao: PreparacaoPrimeiroEstudo) {
    if (jornadaEmCurso.current) return;
    jornadaEmCurso.current = true;
    setJornadaPendente(true); setErroJornada(null);
    try {
      const dados = await gravarJornada({ acao: 'preparar',
        objetivo: preparacao.objetivo, metaLicoesDia: preparacao.metaLicoesDia,
        modo: preparacao.material ? 'material' : 'assunto',
        fuso: Intl.DateTimeFormat().resolvedOptions().timeZone });
      if (!montado.current) return;
      setJornada(dados);
      setOnboardingAtivo(true);
      setObjetivo(preparacao.objetivo);
      navegar(preparacao.material ? { tipo: 'objetivo', material: true } : { tipo: 'diagnostico-onboarding' });
    } catch (falha) {
      if (!montado.current) return;
      if (falha instanceof ErroStudoo && falha.codigo === 'nao_autenticado') irParaLogin(true);
      else setErroJornada('Não foi possível salvar seu começo. Tente novamente.');
    } finally {
      jornadaEmCurso.current = false;
      if (montado.current) setJornadaPendente(false);
    }
  }

  async function adiarPrimeiroEstudo() {
    if (jornadaEmCurso.current) return;
    jornadaEmCurso.current = true;
    setJornadaPendente(true); setErroJornada(null);
    try {
      const dados = await gravarJornada({ acao: 'adiar' });
      if (!montado.current) return;
      setJornada(dados);
      setOnboardingAtivo(false);
      intencaoOnboarding.current = false;
      if (!entregarDestinoPendente()) navegar(planos.length ? { tipo: 'planos' } : { tipo: 'objetivo' });
    } catch (falha) {
      if (!montado.current) return;
      if (falha instanceof ErroStudoo && falha.codigo === 'nao_autenticado') irParaLogin(true);
      else setErroJornada('Não foi possível guardar seu ponto de partida. Tente novamente.');
    } finally {
      jornadaEmCurso.current = false;
      if (montado.current) setJornadaPendente(false);
    }
  }

  async function retomarPrimeiroEstudo() {
    if (jornadaEmCurso.current) return;
    jornadaEmCurso.current = true;
    setJornadaPendente(true); setErroJornada(null);
    try {
      const dados = await gravarJornada({ acao: 'retomar' });
      if (!montado.current) return;
      setJornada(dados);
      destinoAposOnboarding.current ??= caminhoDepoisDoLogin(false);
      await abrirCheckpointOnboarding(dados, () => !montado.current);
    } catch (falha) {
      if (!montado.current) return;
      if (falha instanceof ErroStudoo && falha.codigo === 'nao_autenticado') irParaLogin(true);
      else setErroJornada('Não foi possível retomar seu primeiro estudo. Tente novamente.');
    } finally {
      jornadaEmCurso.current = false;
      if (montado.current) setJornadaPendente(false);
    }
  }

  async function continuarProximoPasso() {
    const proximo = jornadaRef.current?.retencao.proximoPasso;
    if (!proximo || emExecucao.current) return;
    const resultado = await executar('plano', () => cliente.obterPlano(proximo.planoId));
    if (resultado.ok) {
      atualizarPlano(resultado.dados);
      await abrirLicao(resultado.dados, proximo.licaoId);
    }
  }

  const ocupado = pendente !== null;
  const planoAtual = 'plano' in tela ? tela.plano.id : null;
  const carregandoTrilha = pendente === 'plano';
  const carregandoLicao = (pendente === 'abrir' && tela.tipo !== 'plano') || tela.tipo === 'abrindo-criada';
  const previa = passagem?.geracao ?? (tela.tipo === 'geracao' ? geracao : null);
  // A criação do pedido que a prévia mostra (spec 04, Retomada da criação): o estado "preparando" usa o visual de sempre; os outros (sem conexão, sem confirmação, não chegou, pronta, falha)
  // aparecem como texto e ação principal perto do botão.
  const pedidoDaPrevia = previa?.proposta?.pedidoId;
  const criacaoDaPrevia = pedidoDaPrevia ? criacoes.find((item) => item.pendente.pedidoId === pedidoDaPrevia) : undefined;
  const preparandoNaPrevia = !!criacaoDaPrevia && (criacaoDaPrevia.fase === 'enviando' || criacaoDaPrevia.fase === 'em_preparo');
  const propostaVencida = criacaoDaPrevia?.fase === 'falha' && criacaoDaPrevia.falha?.causa === 'proposta_expirada';
  const aceiteDaPrevia: EstadoAceite = !criacaoDaPrevia ? aceite
    : preparandoNaPrevia ? (criacaoDaPrevia.pendente.intencao === 'salvar' ? 'salvando' : 'iniciando')
      : propostaVencida ? 'expirada' : 'livre';
  const apresentacaoDaPrevia = criacaoDaPrevia && !preparandoNaPrevia && !propostaVencida
    ? apresentarCriacao(criacaoDaPrevia, { agora: Date.now(), online }) : null;
  const retomadaDaPrevia = apresentacaoDaPrevia && criacaoDaPrevia ? {
    texto: apresentacaoDaPrevia.texto, tom: apresentacaoDaPrevia.tom,
    ...(apresentacaoDaPrevia.acoes[0] && apresentacaoDaPrevia.acoes[0].id !== 'fechar'
      ? { acao: { rotulo: apresentacaoDaPrevia.acoes[0].rotulo, ...(apresentacaoDaPrevia.acoes[0].desabilitada ? { desabilitada: true } : {}) } } : {}),
    aoAcionar: () => { const id = apresentacaoDaPrevia.acoes[0]?.id; if (id) aoAcionarCriacao(criacaoDaPrevia.pendente.pedidoId, id); },
  } : undefined;
  const dicaDaPrevia = criacaoDaPrevia && preparandoNaPrevia ? apresentarCriacao(criacaoDaPrevia, { agora: Date.now(), online }).dica : undefined;
  // Os avisos de criação: todos os pedidos, menos o que a prévia da tela já mostra, e nunca dentro da aula.
  const avisosDeCriacao = tela.tipo === 'licao' || tela.tipo === 'abrindo-criada' ? [] : criacoes.filter((item) => item.pendente.pedidoId !== pedidoDaPrevia);
  // Uma trilha confirmada que ainda espera a pessoa no aviso ("Abrir lição 1", "Ver em Minhas trilhas") tem UMA entrada só: o aviso. Enquanto ele existe, ela não repete na lista nem no menu; depois de
  // aberta ou fechada, volta à lista normal, uma vez.
  const idsComAvisoPronto = new Set(avisosDeCriacao.filter((item) => item.fase === 'pronta').map((item) => item.pendente.pedidoId));
  const planosNaLista = idsComAvisoPronto.size > 0 ? planos.filter((plano) => !idsComAvisoPronto.has(plano.id)) : planos;
  const visivel = !carregandoTrilha && !carregandoLicao;
  const naAula = visivel && tela.tipo === 'licao';
  const comNavegacao = ((inicio === 'carregando' && tinhaTrilhas) || (inicio === 'pronto' && ['planos', 'objetivo', 'plano', 'perfil', 'explorar', 'configuracoes'].includes(tela.tipo))) && visivel;
  const abaNovaTrilha = tela.tipo === 'objetivo';
  const abrirFolha = compartilhar ? (planoId: string) => setFolha(planoId) : undefined;

  const acaoDoErro = (codigoErro: string) =>
    codigoErro === 'limite_geracoes' || codigoErro === 'limite_estudio' ? (
      <Botao variante="secundario" onClick={() => { setErro(null); setInicio('pronto'); navegar({ tipo: 'planos' }); }}>
        {mensagens.pedido.verPlanos}
      </Botao>
    ) : (
      <Botao variante="secundario" onClick={() => {
        if (inicio === 'falha') setInicio('carregando');
        setErro(null);
        void carregar(() => false);
      }}>
        {mensagens.tentarNovamente}
      </Botao>
    );
  const cartaoDeErro = erro && <EstadoErro codigo={erro}>{acaoDoErro(erro)}</EstadoErro>;
  const ofertaRetomar = inicio === 'pronto' && !onboardingAtivo && jornada?.onboarding && !jornada.onboarding.concluidoEm
    ? <div className="retencao-retomar" data-testid="retomar-primeiro-estudo">
      <p>Seu primeiro estudo está guardado. Continue de onde parou.</p>
      <button type="button" className="botao botao--texto" data-testid="retomar-primeiro-estudo-acao" disabled={jornadaPendente || ocupado}
        onClick={() => void retomarPrimeiroEstudo()}>Continuar primeiro estudo</button>
      {erroJornada && <p role="alert" className="jornada-erro">{erroJornada}</p>}
    </div> : null;

  const ofertaRascunho = (temRascunho || erroDoRascunho) && <div className="estudio-acoes">
    {erroDoRascunho && <p role="alert" className="aviso-erro">{erroDoRascunho}</p>}
    {temRascunho && <Botao variante="texto" disabled={ocupado || retomandoRascunho}
      onClick={() => void retomarRascunho()}>{retomandoRascunho ? mensagens.pedido.retomandoPerguntas : mensagens.pedido.retomarPerguntas}</Botao>}
  </div>;

  if (inicio === 'pronto' && tela.tipo === 'preparacao-onboarding' && jornada?.onboarding) {
    return <PrepararPrimeiroEstudo estado={jornada.onboarding} ocupado={jornadaPendente} erro={erroJornada}
      preparar={dados => void prepararPrimeiroEstudo(dados)} adiar={() => void adiarPrimeiroEstudo()} />;
  }
  if (inicio === 'pronto' && tela.tipo === 'diagnostico-onboarding') {
    return <main className="jornada-preparo jornada-preparo--diagnostico" id="conteudo-principal" data-sem-musica>
      <SemMusica />
      <header className="jornada-marca"><img src="/marca/logo-com-sorriso.png" width={144} height={47} alt="Studoo" /></header>
      <DiagnosticoDoPedido objetivo={objetivo} ativo aoRascunho={registrarRascunho} continuar={id => void gerar(objetivo, id)}
        cancelar={() => { setErroJornada(null); navegar({ tipo: 'preparacao-onboarding' }); }}
        aoRecusar={() => { navegar({ tipo: 'preparacao-onboarding' }); setErroJornada(mensagens.erros.conteudo_nocivo); }}
        aoDesconectar={() => irParaLogin(true)} />
      {erroJornada && <p className="jornada-erro" role="alert">{erroJornada}</p>}
      <button className="botao botao--texto jornada-adiar" type="button" disabled={jornadaPendente}
        data-testid="onboarding-adiar" onClick={() => void adiarPrimeiroEstudo()}>Mais tarde</button>
    </main>;
  }

  return (
    <PostarNoPerfil ativo={inicio === 'pronto' && comunidade && !visitante} planos={planos} perfil={perfil}
      atualizarPerfil={setPerfil} mudarLink={mudarLink} novaTrilha={() => irPara({ tipo: 'objetivo' })} editarNome={() => irPara({ tipo: 'perfil', focoNome: Date.now() })}>
    <div className="estudo" data-direcao="clareza" data-onboarding={onboardingAtivo || undefined} data-navegacao={comNavegacao || undefined}>
      <a className="pular" href="#conteudo-principal">{mensagens.pular}</a>
      <aside className="barra-lateral" inert={!!passagem}>
        <div className="barra-marca"><Logo /></div>
        <nav className="navegacao" aria-label={mensagens.navegacao}>
          <Botao variante="texto" className="navegacao-item" onClick={() => irPara({ tipo: 'planos' })} disabled={ocupado} aria-current={tela.tipo === 'planos' ? 'page' : undefined}>
            <Icone nome="livro" />{mensagens.planos.titulo}
          </Botao>
          {planosNaLista.length > 0 && <ul className="navegacao-planos">
            {planosNaLista.slice(0, 5).map((plano) => (
              <li key={plano.id}>
                <Botao variante="texto" className="navegacao-plano" onClick={() => void abrirPlano(plano.id)} disabled={ocupado} aria-current={plano.id === planoAtual ? 'page' : undefined}>
                  {plano.titulo}
                </Botao>
              </li>
            ))}
          </ul>}
          <Botao variante="texto" className="navegacao-item navegacao-novo" aria-current={abaNovaTrilha ? 'page' : undefined} onClick={() => irPara({ tipo: 'objetivo' })} disabled={ocupado}>
            <Icone nome="novo" />{mensagens.planos.novo}
          </Botao>
          {comunidade && (
            <Botao variante="texto" className="navegacao-item navegacao-explorar" onClick={() => irPara({ tipo: 'explorar' })} disabled={ocupado} aria-current={tela.tipo === 'explorar' ? 'page' : undefined}>
              <Icone nome="bussola" />{mensagens.comunidade.navegacao}
            </Botao>
          )}
        </nav>
        <div className="navegacao-rodape">
          <Botao variante="texto" onClick={() => irPara({ tipo: 'apresentacao', primeiraVez: false })} disabled={ocupado}>
            {mensagens.pedido.comoFunciona}
          </Botao>
          <button type="button" className="navegacao-item navegacao-perfil" disabled={ocupado} aria-current={tela.tipo === 'perfil' ? 'page' : undefined}
            onClick={() => irPara({ tipo: 'perfil' })}>
            <Icone nome="pessoa" />
            <span>{mensagens.perfil.navegacao}</span>
          </button>
        </div>
      </aside>

      <div className="estudo-pagina">
        {/* No computador, a faixa só aparece quando mostra o progresso salvo. */}
        <header className="estudo-cabecalho" data-tela={tela.tipo} data-vazia-no-computador={!(inicio === 'pronto' && ((tela.tipo === 'planos' && planos.length > 0) || tela.tipo === 'plano')) || undefined}>
          <span className="estudo-identificacao">
            <span className="estudo-identificacao__contexto">
              {tela.tipo === 'objetivo' ? mensagens.planos.novo : tela.tipo === 'explorar' ? mensagens.comunidade.titulo : tela.tipo === 'plano' ? tela.plano.titulo : mensagens.planos.titulo}
            </span>
            {inicio === 'pronto' && ((tela.tipo === 'planos' && planos.length > 0) || tela.tipo === 'plano') && (
              <SeloSincronia sincronia={sincronia} agora={agora} temProgresso={planos.length > 0} />
            )}
          </span>
          <div className="estudo-marca"><Logo /></div>
          <div className="estudo-conta">
            {inicio === 'pronto' && (
              <Botao variante="texto" className="planos-movel" onClick={() => irPara({ tipo: 'planos' })} disabled={ocupado}>{mensagens.planos.titulo}</Botao>
            )}
            <Botao variante="texto" className="perfil-cabecalho" onClick={() => irPara({ tipo: 'perfil' })} disabled={ocupado}>{mensagens.perfil.navegacao}</Botao>
          </div>
        </header>

        <main id="conteudo-principal" className="estudo-principal" tabIndex={-1} ref={principal} aria-busy={ocupado}>
          <p className="somente-leitor" role="status">{anuncio}</p>
          {/* Na lição, o cartão entra logo depois da barra presa da aula (não acima dela, empurrando-a para baixo), e o "Tentar
              novamente" dele repete a correção ou a conclusão que falhou (Licao, prop erro), em vez de recarregar a lista. */}
          {!naAula && cartaoDeErro}
          {inicio === 'pronto' && tela.tipo !== 'planos' && <CriacoesEmCurso criacoes={avisosDeCriacao} agora={agora} online={online} aoAcionar={aoAcionarCriacao} />}
          {inicio === 'carregando' && <SkeletonTrilha />}
          {inicio === 'pronto' && carregandoTrilha && <SkeletonTrilha />}
          {inicio === 'pronto' && carregandoLicao && <SkeletonLicao texto={mensagens.licao.carregando} />}
          {visivel && tela.tipo === 'apresentacao' && (
            <Apresentacao primeiraVez={tela.primeiraVez} concluir={concluirApresentacao} />
          )}
          {inicio === 'pronto' && visivel && tela.tipo === 'objetivo' && (
            <Pedido key={tela.retomada?.vez} rascunho={tela.retomada?.rascunho} ofertaRascunho={ofertaRascunho} aoRascunho={registrarRascunho}
              visitante={visitante} criarConta={cadastroDisponivel ? () => sair('/cadastro') : undefined} onProposta={p => {
                if (telaRef.current.tipo !== 'objetivo') return;
                navegar({ tipo: 'geracao' });
                setGeracao({ objetivo: p.objetivo, titulo: p.titulo, fluxos: p.fluxos.map(f => ({ titulo: f.titulo, licoes: f.licoes.map(l => l.titulo) })), proposta: p, deMaterial: true });
              }} objetivo={objetivo} ocupado={ocupado} aviso={aviso?.texto ?? null} falha={falhaGeracao} temPlanos={planos.length > 0} areaInicial={areaInicial}
              material={materialDoPedido} aoMudarMaterial={setMaterialDoPedido}
              modoInicial={tela.material ? 'material' : 'ideia'}
              focarCampo={tela.focarCampo} aoMudar={texto => { setObjetivo(texto); setFalhaGeracao(null); }} anunciar={anunciar} gerar={(texto, id) => void gerar(texto, id)}
              repetirGeracao={repetirGeracao}
              verPlanos={() => irPara({ tipo: 'planos' })}
              comoFunciona={() => irPara({ tipo: 'apresentacao', primeiraVez: false })}
              aoDesconectar={() => irParaLogin(true)}
              porLink={compartilhar ? <>
                <AdicionarPorLink ocupado={ocupado} aoAdicionar={(id, nome, ja) => void aoAdicionarPorLink(id, nome, ja)} abrirPlano={(id) => void abrirPlano(id)} />
                {comunidade && <button type="button" className="por-link__abrir" disabled={ocupado} onClick={() => irPara({ tipo: 'explorar' })}><Icone nome="bussola" />{mensagens.comunidade.irAoExplorar}</button>}
              </> : undefined} />
          )}
          {inicio === 'pronto' && visivel && tela.tipo === 'planos' && planos.length === 0 && (
            <section className="painel planos-sem-trilhas" aria-labelledby="planos-vazio-titulo">
              <h1 tabIndex={-1} id="planos-vazio-titulo">{mensagens.planos.titulo}</h1>
              <CriacoesEmCurso criacoes={avisosDeCriacao} agora={agora} online={online} aoAcionar={aoAcionarCriacao} />
              {ofertaRascunho}
              {/* Com uma criação em curso, o convite "Nenhuma trilha ainda" sairia contraditório: só o título e o aviso. */}
              {avisosDeCriacao.length === 0 && <div className="planos-vazio" data-testid="planos-vazio">
                <div className="planos-vazio__halo" aria-hidden="true">
                  <span key={puloVazio} data-pular={puloVazio > 0 || undefined}><Mascote expressao="stu-pilha" tamanho={96} animado="laco" /></span>
                </div>
                <hr className="picote" aria-hidden="true" />
                <h2>{mensagens.planos.vazioTitulo}</h2>
                <p>{mensagens.planos.vazioTexto}</p>
                <Botao onClick={() => irPara({ tipo: 'objetivo', focarCampo: true })}>{mensagens.planos.vazioAcao}</Botao>
              </div>}
            </section>
          )}
          {/* Com a abertura falha (o cartão de erro acima), a lista não aparece junto: o "Tentar novamente" busca tudo de novo. */}
          {visivel && inicio !== 'falha' && tela.tipo === 'planos' && planos.length > 0 && (() => {
            const salvo = aviso?.trilhaId ? planosNaLista.find(p => p.id === aviso.trilhaId) : undefined;
            const proximo = jornada?.retencao.proximoPasso;
            const destaque = salvo ?? planosNaLista.find(p => p.id === proximo?.planoId) ?? planoInicial(planosNaLista);
            const restantes = destaque ? planosNaLista.filter((item) => item.id !== destaque.id) : planosNaLista;
            // Revisão da Garça: a ordem do DOM (leitura e foco) segue a visual, como no app (PilhaDeTrilhas): na pilha, as de trás
            // vêm antes da carta da frente; com mais de duas, a pilha desfaz e elas vêm depois (fita-trilha.css). O título
            // "Outras trilhas" é só para leitor de tela e nomeia a lista.
            const pilhaSolta = restantes.length > 2;
            const outras = restantes.length > 0 && (
              <>
                <h2 className="planos-secao-titulo" id="outras-trilhas">{mensagens.planos.outrasTrilhas}</h2>
                <ul className="planos-ativos" aria-labelledby="outras-trilhas">
                  {restantes.map((plano, indice) => (
                    <li key={plano.id} style={{ '--ordem': indice } as CSSProperties}>
                      <CartaoPlano plano={plano} regiao={planos.findIndex((p) => p.id === plano.id)} ocupado={ocupado}
                        secundario abrir={() => void abrirPlano(plano.id)} apagar={() => apagarPlano(plano)}
                        compartilhar={abrirFolha && !plano.recebida ? () => abrirFolha(plano.id) : undefined}
                        configurar={() => irPara({ tipo: 'configuracoes', planoId: plano.id, volta: 'planos' })} />
                    </li>
                  ))}
                </ul>
              </>
            );
            return (
              <section className="painel painel--planos">
                <div className="planos-cabeca">
                  <h1 tabIndex={-1}>{mensagens.planos.titulo}</h1>
                </div>
                <CriacoesEmCurso criacoes={avisosDeCriacao} agora={agora} online={online} aoAcionar={aoAcionarCriacao} />
                {ofertaRascunho}
                {salvo && aviso ? <p className="trilha-aviso" role="status">{aviso.texto}</p>
                  : <p className="introducao">{mensagens.planos.subtitulo}</p>}
                {/* Fita: a pilha. "Seu próximo passo" fica na frente; as outras trilhas ficam atrás, inclinadas, cada uma tocável e
                    com o seu "•••". A leitura segue o que se vê: as de trás primeiro (de cima para baixo) e depois a da frente. */}
                <div className="fita-pilha" style={{ '--cartas': restantes.length } as CSSProperties}>
                <span className="fita-pilha__stu" aria-hidden="true"><Mascote expressao="stu-pilha" tamanho={96} animado="laco" /></span>
                {!pilhaSolta && outras}
                {destaque && (
                  <CartaoDestaque plano={destaque} regiao={planos.findIndex((p) => p.id === destaque.id)}
                    ocupado={ocupado} abrir={() => void (proximo?.planoId === destaque.id ? continuarProximoPasso() : abrirPlano(destaque.id))} apagar={() => apagarPlano(destaque)}
                    retencao={!visitante ? jornada?.retencao : undefined} salvarMeta={salvarMetaDiaria}
                    verCaminho={proximo?.planoId === destaque.id ? () => void abrirPlano(destaque.id) : undefined}
                    compartilhar={abrirFolha && !destaque.recebida ? () => abrirFolha(destaque.id) : undefined}
                    configurar={() => irPara({ tipo: 'configuracoes', planoId: destaque.id, volta: 'planos' })} />
                )}
                {pilhaSolta && outras}
                </div>
                <Botao variante="secundario" className="planos-nova" disabled={ocupado} onClick={() => irPara({ tipo: 'objetivo' })}>
                  <span aria-hidden="true">+</span> {mensagens.planos.novo}
                </Botao>
              </section>
            );
          })()}
          {previa && (
            <PreviaTrilha geracao={previa} aceite={aceiteDaPrevia} passagem={passagem} retomada={retomadaDaPrevia} dica={dicaDaPrevia}
              cancelar={cancelarGeracao} sair={() => irPara({ tipo: 'planos' })} ajustar={() => irPara({ tipo: 'objetivo', material: previa.deMaterial })}
              aceitar={painel => void comecar(painel)} salvar={painel => void comecar(painel, false)}
              visitante={visitante} remontar={() => {
                if (pedidoDaPrevia) controlador.current?.descartar(pedidoDaPrevia);
                if (previa.deMaterial) irPara({ tipo: 'objetivo', material: true });
                else void gerar(previa.objetivo, previa.diagnosticoId);
              }}
              existente={previa.proposta ? planos.find(plano => plano.id !== previa.proposta!.pedidoId && trilhaRepetida(plano.titulo, previa.proposta!.titulo) && mesmoDiagnostico(plano.diagnostico, previa.proposta!.diagnostico)) : undefined}
              abrirExistente={id => void abrirPlano(id)} />
          )}
          {visivel && tela.tipo === 'plano' && (
            <Plano tela={tela} ocupado={ocupado} abrindo={abrindo} retencao={!visitante ? jornada?.retencao : undefined} retomarPrimeiroEstudo={ofertaRetomar}
              selo={inicio === 'pronto' ? <SeloSincronia sincronia={sincronia} agora={agora} temProgresso={planos.length > 0} /> : null}
              retomar={() => void retomarPreparo(tela.plano.id)}
              precarregarLicao={(id) => { void obterLicaoComCache(id).catch(() => undefined); }}
              abrirLicao={(id) => void abrirLicao(tela.plano, id)}
              novoPlano={() => irPara({ tipo: 'objetivo' })}
              compartilhar={abrirFolha && !tela.plano.recebida ? () => abrirFolha(tela.plano.id) : undefined}
              configurar={() => irPara({ tipo: 'configuracoes', planoId: tela.plano.id, volta: 'plano' })} />
          )}
          {visivel && tela.tipo === 'configuracoes' && (() => {
            const resumo = planos.find((item) => item.id === tela.planoId);
            const voltarDaqui = () => (tela.volta === 'plano' ? void abrirPlano(tela.planoId) : irPara({ tipo: 'planos' }));
            return (
              <TelaConfiguracoes key={tela.planoId} planoId={tela.planoId} compartilhar={Boolean(abrirFolha)} versao={versaoFolha}
                recebidaDe={resumo?.recebida ? resumo.recebida.nome : null}
                voltar={voltarDaqui}
                aoMudar={(conf) => setPlanos((anteriores) => anteriores.map((item) => (item.id === conf.planoId
                  ? { ...item, titulo: conf.titulo, capa: conf.capa, tema: conf.tema }
                  : item)))}
                mudarCompartilhamento={() => abrirFolha?.(tela.planoId)}
                apagar={() => { if (resumo) apagarPlano(resumo, () => navegar({ tipo: 'planos' })); }} />
            );
          })()}
          {visivel && tela.tipo === 'perfil' && (() => {
            const retomar = planos.find(plano => plano.progresso.concluidas < plano.progresso.total
              && (temAndamentoNoPlano(plano.id) || plano.progresso.concluidas > 0));
            return <TelaPerfil continuarEstudo={retomar ? () => void abrirPlano(retomar.id) : undefined} focoNome={tela.focoNome} perfil={compartilhar ? perfil : null} compartilhar={compartilhar} visitante={visitante} aoMudarPerfil={setPerfil} aoMudarLink={mudarLink} anunciar={anunciar}
              abrirPlano={(id) => void abrirPlano(id)} registrarGuarda={registrarGuarda} sair={() => void sair()}
              comunidade={comunidade} aoAdicionado={(id, nome, ja) => void aoAdicionarPorLink(id, nome, ja)} irParaTrilhas={() => irPara({ tipo: 'planos' })} />
         })()}
          {visivel && tela.tipo === 'explorar' && comunidade && (
            <Explorar logado visitante={visitante} aoSair={() => void sair()}
              temaInicial={filtroExplorar.tema} abaInicial={filtroExplorar.aba} buscaInicial={filtroExplorar.busca}
              aoMudarFiltro={setFiltroExplorar}
              aoAbrir={(id) => void abrirPlano(id)} irParaTrilhas={() => irPara({ tipo: 'planos' })}
              aoAdicionado={(id, nome, ja) => void aoAdicionarPorLink(id, nome, ja)} />
          )}
          {visivel && tela.tipo === 'licao' && (
            <Licao key={tela.licao.id} licao={tela.licao} pendente={pendente} erro={erro} encerramentoAoAbrir={encerramentoAoAbrir}
              aoDesconectar={() => irParaLogin(true)}
              avaliar={async (resposta, indice) => {
                const resultado = await executar('avaliar', () => cliente.avaliarLicao(tela.licao.id, resposta, indice));
                return resultado.ok ? resultado.dados : null;
              }}
              concluir={(comprovante, resumo, pratica) => concluir(tela.plano, tela.licao, comprovante, resumo, pratica)}
              voltar={() => voltarDaAulaOuConclusao(tela)}
              responderSuaVez={(escolha) => responderSuaVez(tela.licao.id, escolha)} />
          )}
          {visivel && tela.tipo === 'concluida' && (
            <LicaoConcluida plano={tela.plano} antes={tela.antes} licao={tela.licao} liberadas={tela.liberadas} resumo={tela.resumo} ocupado={ocupado} visitante={visitante}
              primeiraVitoria={tela.primeiraVitoria} retencao={tela.retencao}
              destinoCompartilhado={destinoAposOnboarding.current ? () => { entregarDestinoPendente(); } : undefined}
              abrirLicao={(id) => void abrirLicao(tela.plano, id)}
              voltar={() => voltarDaAulaOuConclusao(tela)}
              novoAssunto={() => irPara({ tipo: 'objetivo' })}
              compartilhar={abrirFolha && !tela.plano.recebida ? () => abrirFolha(tela.plano.id) : undefined} />
          )}
          {inicio === 'pronto' && visivel && !visitante && ['planos', 'objetivo', 'plano', 'concluida'].includes(tela.tipo) && falhaRetencao && (
            <p className="retencao-falha" role="status">Não foi possível atualizar sua meta.
              <button type="button" className="botao botao--texto" onClick={() => void atualizarJornadaAgora()}>Tentar novamente</button>
            </p>
          )}
          {visivel && ['planos', 'objetivo'].includes(tela.tipo) && ofertaRetomar}
        </main>
        {comNavegacao && <nav className="navegacao-mobile" aria-label={mensagens.navegacao} ref={medirIlha}>
          <button type="button" disabled={ocupado} aria-current={!abaNovaTrilha && !['perfil', 'explorar'].includes(tela.tipo) ? 'page' : undefined}
            onClick={() => irPara({ tipo: 'planos' })}><Icone nome="livro" />{mensagens.planos.titulo}</button>
          <button type="button" disabled={ocupado} aria-current={abaNovaTrilha ? 'page' : undefined}
            onClick={() => irPara({ tipo: 'objetivo' })}><Icone nome="novo" />{mensagens.planos.novo}</button>
          {comunidade && <button type="button" disabled={ocupado} aria-current={tela.tipo === 'explorar' ? 'page' : undefined}
            onClick={() => irPara({ tipo: 'explorar' })}><Icone nome="bussola" />{mensagens.comunidade.navegacao}</button>}
          <button type="button" disabled={ocupado} aria-current={tela.tipo === 'perfil' ? 'page' : undefined}
            onClick={() => irPara({ tipo: 'perfil' })}><Icone nome="pessoa" />{mensagens.perfil.navegacao}</button>
        </nav>}
      </div>
      {folha && (
        <FolhaCompartilhar planoId={folha} visitante={visitante} entrar={() => { setFolha(null); sair(); }} comunidade={comunidade} anunciar={anunciar}
          aoFechar={() => { setFolha(null); setVersaoFolha((n) => n + 1); }} aoMudarLink={mudarLink} aoMudarPerfil={setPerfil} />
      )}
      {confirmacao && (
        <ConfirmacaoModal
          mensagem={confirmacao.mensagem}
          confirmarRotulo={confirmacao.confirmarRotulo}
          cancelarRotulo={confirmacao.cancelarRotulo}
          destrutivo={confirmacao.destrutivo}
          ocupado={ocupado && !(confirmacao.saidaDaLicao && pendente === 'avaliar')}
          aoCancelar={() => {
            setConfirmacao(null);
            window.requestAnimationFrame(() => origemConfirmacao.current?.focus());
          }}
          aoConfirmar={() => {
            const acao = confirmacao.aoConfirmar;
            setConfirmacao(null);
            void acao();
          }}
        />
      )}
    </div>
    </PostarNoPerfil>
  );
}

/**
 * Barra de progresso do plano. Enche com uma animação curta ao aparecer: do zero ou, com `de`, a partir do progresso
 * anterior (na lição concluída). O leitor de tela ouve a contagem ("1 de 5 lições concluídas").
 */
function BarraProgresso({ progresso, comPercentual = false, de }: { progresso: Progresso; comPercentual?: boolean; de?: Progresso }) {
  if (progresso.percentual === null) return <span className="progresso-vazio">{mensagens.planos.semProgresso}</span>;

  const texto = mensagens.planos.contagem(progresso.concluidas, progresso.total);
  const estilo = { '--valor': `${progresso.percentual}%`, '--de': `${de?.percentual ?? 0}%` } as CSSProperties;

  return (
    <div className="progresso">
      <div className="barra" role="progressbar" aria-label={texto} aria-valuemin={0} aria-valuemax={progresso.total}
        aria-valuenow={progresso.concluidas} style={estilo}>
        <span className="barra__preenchimento" />
      </div>
      <span className="progresso__legenda">
        <span>{texto}</span>
        {comPercentual && <span className="progresso__percentual" aria-hidden="true">{mensagens.trilha.percentual(progresso.percentual)}</span>}
      </span>
    </div>
  );
}

/**
 * Cartão de um plano em Meus planos: uma faixa do mundo (cada plano numa região, para os cartões não ficarem iguais),
 * o título, o progresso e a ação que cabe: começar, continuar ou rever a trilha concluída.
 */
/** "Compartilhada" (selo da dona) ou "Compartilhada por Ana" (trilha recebida; o nome abre o perfil público). */
function MarcaCompartilhar({ plano }: { plano: PlanoResumo }) {
  if (plano.recebida) {
    const { nome, perfilId, foto } = plano.recebida;
    if (!recebidaTemNome(plano.recebida)) return null;
    const texto = mensagens.compartilhar.compartilhadaPor(nome);
    return (
      <p className="marca-recebida">
        {foto && <Avatar nome={nome} cor="azul" foto={foto} />}
        {perfilId ? <>{texto.slice(0, texto.length - nome.length)}<Link href={`/p/${perfilId}`}>{nome}</Link></> : texto}
      </p>
    );
  }
  // Um estado só, curto (spec 16, item 31): "Compartilhada", "Em revisão" (neutro) ou "Não publicada" (âmbar). O texto longo fica no Perfil e na folha.
  if (plano.link) {
    const estado = estadoDoCompartilhamento(plano.link);
    return <p className="selo-compartilhada" data-estado={estado}><Icone nome="compartilhar" />{rotuloDoEstado(estado)}</p>;
  }
  return null;
}

/** O texto curto de cada estado do compartilhamento: os mesmos do app (compartilhar.entrada, compartilhar.selo, seguranca.seloEmRevisao e seguranca.seloNaoPublicada). */
function rotuloDoEstado(estado: ReturnType<typeof estadoDoCompartilhamento>): string {
  switch (estado) {
    case 'em-revisao': return mensagens.seguranca.seloEmRevisao;
    case 'nao-publicada': return mensagens.seguranca.seloNaoPublicada;
    case 'compartilhada': return mensagens.compartilhar.selo;
    default: return mensagens.compartilhar.entrada;
  }
}

function CartaoDestaque({ plano, regiao, ocupado, abrir, apagar, compartilhar, configurar, retencao, salvarMeta, verCaminho }: {
  plano: PlanoResumo;
  regiao: number;
  ocupado: boolean;
  abrir: () => void;
  apagar: () => void;
  compartilhar?: () => void;
  configurar?: () => void;
  retencao?: ResumoRetencao;
  salvarMeta: (meta: MetaLicoesDia) => Promise<void>;
  verCaminho?: () => void;
}) {
  const { concluidas, total } = plano.progresso;
  const concluido = total > 0 && concluidas === total;
  let acao: string = mensagens.planos.continuar;
  if (concluido) acao = mensagens.planos.rever;
  else if (concluidas === 0 && !temAndamentoNoPlano(plano.id)) acao = mensagens.planos.comecar;
  const enfeites = regiaoDoTrecho(Math.max(0, regiao)).enfeites;

  return (
    <>
    <article className="plano-destaque">
      <MenuCartao plano={plano} ocupado={ocupado} apagar={apagar} compartilhar={compartilhar} configurar={configurar} />
      <div className="plano-destaque__cena" style={coresDaRegiao(Math.max(0, regiao))} aria-hidden="true">
        {/* Com capa escolhida nas configurações, ela entra no lugar da ilustração; sem capa, tudo como sempre. */}
        {plano.capa ? <CapaDaTrilha semente={plano.id} tema={plano.tema ?? null} capa={plano.capa} className="plano-destaque__capa" /> : <>
          <span className="plano-cartao__colina" />
          <Desenho nome={enfeites[0]} />
          <Desenho nome={enfeites[2]} />
        </>}
      </div>
      <div className="plano-destaque__corpo">
        <div className="plano-destaque__topo">
          <span className="plano-destaque__rotulo">{concluido ? mensagens.retomada.concluido : mensagens.retomada.titulo}</span>
        </div>
        <h2>{plano.titulo}</h2>
        <span className="plano-destaque__placar" aria-hidden="true">{concluidas}<small>/{total}</small></span>
        <MarcaCompartilhar plano={plano} />
        <BarraProgresso progresso={plano.progresso} comPercentual />
        {total > 0 && <SegmentosDaTrilha concluidas={concluidas} total={total} />}
      </div>
      <div className="plano-destaque__acoes">
        <Botao variante="primario" aria-label={`${acao}: ${plano.titulo}`} disabled={ocupado} onClick={abrir}>
          {acao}<Icone nome="seta" />
        </Botao>
      </div>
    </article>
    {/* Fita: a Jornada Azul (#153) fica embaixo da carta da frente, num bilhete (no azul, o texto escuro e o link azul não
        tinham contraste), como estudoEstilos.destaqueJornada no app: a meta do dia, a próxima lição e "Meu caminho". */}
    {(retencao || verCaminho) && <div className="plano-destaque__jornada">
      {retencao && <MetaDiariaDoEstudo resumo={retencao} salvar={salvarMeta} />}
      {retencao?.proximoPasso?.planoId === plano.id && <p className="plano-destaque__proxima">Próxima: {retencao.proximoPasso.licaoTitulo}</p>}
      {verCaminho && <button className="botao botao--texto plano-destaque__caminho" type="button" disabled={ocupado} onClick={verCaminho}>Meu caminho</button>}
    </div>}
    </>
  );
}

/** Fita: o progresso do próximo passo em segmentos, um por lição (até 12; acima disso, cada um vale uma fração). */
function SegmentosDaTrilha({ concluidas, total }: { concluidas: number; total: number }) {
  const quantos = Math.min(total, 12);
  const feitos = Math.round((concluidas / total) * quantos);
  return (
    <span className="plano-destaque__segmentos" aria-hidden="true" style={{ '--n': quantos } as CSSProperties}>
      {Array.from({ length: quantos }, (_, indice) => <i key={indice} data-feito={indice < feitos || undefined} />)}
    </span>
  );
}

/** Menu discreto no cartão de trilha: fecha com Esc ou clique fora. */
function MenuCartao({ plano, ocupado, apagar, compartilhar, configurar }: { plano: PlanoResumo; ocupado: boolean; apagar: () => void; compartilhar?: () => void; configurar?: () => void }) {
  const { titulo } = plano;
  const post = usePostarNoPerfil()?.menu(plano);
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function aoClicarFora(evento: PointerEvent) {
      const el = detailsRef.current;
      if (el?.open && evento.target instanceof Node && !el.contains(evento.target)) el.open = false;
    }
    function aoTeclar(evento: KeyboardEvent) {
      const el = detailsRef.current;
      if (el?.open && evento.key === 'Escape') {
        evento.preventDefault();
        el.open = false;
        el.querySelector('summary')?.focus();
      }
    }
    document.addEventListener('pointerdown', aoClicarFora);
    window.addEventListener('keydown', aoTeclar);
    return () => {
      document.removeEventListener('pointerdown', aoClicarFora);
      window.removeEventListener('keydown', aoTeclar);
    };
  }, []);

  return (
    <details className="plano-cartao__menu" ref={detailsRef}>
      <summary aria-label={mensagens.planos.maisOpcoesRotulo(titulo)}>•••</summary>
      {/* Compartilhar, Configurações e Apagar, num menu do próprio app (sem folha do sistema). */}
      <div className="plano-cartao__opcoes">
        {compartilhar && (
          <button type="button" className="plano-cartao__compartilhar" aria-label={mensagens.compartilhar.entradaRotulo(titulo)} disabled={ocupado}
            onClick={() => { if (detailsRef.current) detailsRef.current.open = false; compartilhar(); }}>
            {mensagens.compartilhar.entrada}
          </button>
        )}
        {post && <button type="button" className="plano-cartao__compartilhar" disabled={ocupado} onClick={() => {
          if (detailsRef.current) { detailsRef.current.open = false; detailsRef.current.querySelector('summary')?.focus(); }
          post.executar();
        }}>{post.texto}</button>}
        {configurar && (
          <button type="button" className="plano-cartao__compartilhar" aria-label={mensagens.configuracoes.entradaRotulo(titulo)} disabled={ocupado}
            onClick={() => { if (detailsRef.current) detailsRef.current.open = false; configurar(); }}>
            {mensagens.configuracoes.entrada}
          </button>
        )}
        <button type="button" className="plano-cartao__apagar" aria-label={mensagens.planos.apagarRotulo(titulo)} disabled={ocupado}
          onClick={() => { if (detailsRef.current) detailsRef.current.open = false; apagar(); }}>
          {mensagens.planos.apagar}
        </button>
      </div>
    </details>
  );
}

function CartaoPlano({ plano, regiao, ocupado, secundario = false, abrir, apagar, compartilhar, configurar }: {
  plano: PlanoResumo;
  regiao: number;
  ocupado: boolean;
  secundario?: boolean;
  abrir: () => void;
  apagar: () => void;
  compartilhar?: () => void;
  configurar?: () => void;
}) {
  const { concluidas, total } = plano.progresso;
  const concluido = total > 0 && concluidas === total;
  let acao: string = mensagens.planos.continuar;
  if (concluido) acao = mensagens.planos.rever;
  else if (concluidas === 0 && !temAndamentoNoPlano(plano.id)) acao = mensagens.planos.comecar;
  const enfeites = regiaoDoTrecho(Math.max(0, regiao)).enfeites;

  return (
    <article className="plano-cartao">
      <MenuCartao plano={plano} ocupado={ocupado} apagar={apagar} compartilhar={compartilhar} configurar={configurar} />
      <div className="plano-cartao__cena" style={coresDaRegiao(Math.max(0, regiao))} aria-hidden="true">
        {plano.capa ? <CapaDaTrilha semente={plano.id} tema={plano.tema ?? null} capa={plano.capa} className="plano-cartao__capa" /> : <>
          <span className="plano-cartao__colina" />
          <Desenho nome={enfeites[0]} />
          <Desenho nome={enfeites[1]} />
          <Desenho nome={enfeites[3]} />
          <Desenho nome={enfeites[2]} />
        </>}
        {concluido && <span className="plano-cartao__selo"><Icone nome="trofeu" />{mensagens.planos.concluido}</span>}
      </div>
      <div className="plano-cartao__corpo">
        <div>
          <h2>{plano.titulo}</h2>
          <span className="plano-cartao__contagem" aria-hidden="true">{mensagens.planos.contagemCurta(concluidas, total)}</span>
          <MarcaCompartilhar plano={plano} />
          <BarraProgresso progresso={plano.progresso} />
        </div>
        <Botao variante={concluido || secundario ? 'secundario' : 'primario'} aria-label={`${acao}: ${plano.titulo}`} disabled={ocupado} onClick={abrir}>
          {acao}<Icone nome="seta" />
        </Botao>
      </div>
    </article>
  );
}

/**
 * Geração ao vivo: a trilha vazia recebe primeiro o título e depois cada lição como nó do caminho, na ordem em que chegam.
 * O botão da esquerda é o mesmo do começo ao fim: Cancelar enquanto a IA monta e Ajustar pedido no fim; os dois voltam
 * ao pedido sem salvar nada. Começar aparece em outro lugar, então um toque atrasado em Cancelar não aceita a trilha.
 */
/** Carregando a lição: a forma da aula (topo, título, quadro e rodapé), sem spinner (DESIGN §7). */
function SkeletonLicao({ texto }: { texto: string }) {
  return (
    <div className="painel painel--aula skeleton-licao" role="status">
      <p className="somente-leitor">{texto}</p>
      <div className="aula-topo" aria-hidden="true">
        <span className="skeleton-licao__fechar" />
        <span className="skeleton-licao__progresso" />
      </div>
      <div className="aula-miolo" aria-hidden="true">
        <span className="skeleton-licao__titulo" />
        <span className="skeleton-licao__linha" />
        <div className="aula-quadro skeleton-licao__quadro">
          <span /><span /><span /><span />
        </div>
        {/* Spec 19 (M4): se a lição demora mais de 2 s, a espera ganha palavras à vista (o leitor de tela já ouviu a linha de cima, uma vez só). */}
        <p className="skeleton-licao__espera">{texto}…</p>
      </div>
      <div className="aula-rodape" aria-hidden="true">
        <div className="aula-rodape__conteudo"><span className="skeleton-licao__botao" /></div>
      </div>
    </div>
  );
}

/** Lição que a conclusão liberou no caminho, para o nó animar quando a pessoa volta à trilha. */
function liberadasEntre(antes: PlanoDetalhe, depois: PlanoDetalhe) {
  const proxima = proximaDoCaminho(depois);
  return proxima && proxima !== proximaDoCaminho(antes) ? [proxima] : [];
}

/**
 * Achata os trechos num caminho único, na ordem da trilha. Só a próxima lição fica disponível (atual);
 * as pendentes depois dela ficam bloqueadas e as concluídas podem ser refeitas.
 */
function montarTrilha(plano: PlanoDetalhe) {
  const atual = proximaDoCaminho(plano);
  const daTrilha = `${plano.titulo} ${plano.objetivo}`;
  const nos = plano.fluxos.flatMap((fluxo, trecho) => fluxo.licoes.map((licao): NoCaminho => {
    let estado: NoCaminho['estado'] = 'bloqueada';
    if (licao.concluida) estado = 'concluida';
    else if (licao.id === atual) estado = 'atual';
    // A pose gravada na criação; sem ela (trilhas antigas, demos), a das palavras, como na prévia.
    const assunto = assuntoDaLicao(licao, daTrilha);
    return {
      id: licao.id, titulo: licao.titulo, estado, trecho, ...(assunto && { assunto }), ...(licao.emPreparo && { emPreparo: true as const }), ponte: licao.ponte,
      ...(estado === 'atual' && temAndamento(licao.id) ? { andamento: true } : {}),
      ...(licao.rever ? { rever: licao.rever } : {}),
    };
  }));
  const indice = nos.findIndex((no) => no.estado === 'atual');
  const proximo = indice >= 0 ? { no: nos[indice], posicao: mensagens.trilha.posicao(indice + 1, nos.length) } : null;
  return { nos, proximo };
}

export function Plano({ retomar, tela, selo, ocupado, abrindo, precarregarLicao, abrirLicao, novoPlano, compartilhar, configurar, retencao, retomarPrimeiroEstudo }: {
  retomar: () => void;
  tela: TelaPlano;
  /** O selo de sincronia, que no celular (até 767 px) sai da barra da marca e fica no cabeçalho da trilha (spec 16, item 15). */
  selo: ReactNode;
  ocupado: boolean;
  abrindo: string | null;
  precarregarLicao: (id: string) => void;
  abrirLicao: (id: string) => void;
  novoPlano: () => void;
  compartilhar?: () => void;
  configurar?: () => void;
  retencao?: ResumoRetencao;
  retomarPrimeiroEstudo?: ReactNode;
}) {
  const { plano, origem, liberadas = [] } = tela;
  const topoDoMapa = useRef<HTMLElement>(null);
  useCabecalhoPreso(topoDoMapa);
  const { nos, proximo } = useMemo(() => montarTrilha(plano), [plano]);
  // Ao abrir (ou recarregar), a tela vai até a lição atual; na volta de uma lição, até a liberada.
  const rolarPara = origem ? liberadas[0] ?? proximo?.no.id ?? origem : proximo?.no.id ?? null;
  const concluidas = nos.filter((no) => no.estado === 'concluida').length;
  let falaStu: string | undefined = mensagens.trilha.stuMeio;
  if (!proximo) falaStu = plano.preparo ? falaDePreparoNoMapa(plano.preparo) : mensagens.trilha.stuFim;
  else if (concluidas === 0 && proximo.no.andamento) falaStu = mensagens.trilha.stuInicioEmAndamento;
  else if (concluidas === 0) falaStu = mensagens.trilha.stuInicio;

  useEffect(() => {
    if (proximo?.no.id) precarregarLicao(proximo.no.id);
  }, [proximo?.no.id, precarregarLicao]);

  return (
    <section className="painel painel--trilha">
      {plano.diagnostico && <ResumoDiagnostico perfil={plano.diagnostico} />}
      {plano.capa && <CapaDaTrilha semente={plano.id} tema={plano.tema ?? null} capa={plano.capa} className="trilha-capa" grande />}
      <header className="trilha-topo" ref={topoDoMapa}>
        <div className="trilha-topo__texto">
          {/* Spec 16, item 15: até 767 px a barra da marca sai do mapa e o selo de sincronia vem para cá, na linha do rótulo (com texto, ele não cabe ao lado do anel); de 768 px em diante ele fica na barra. */}
          <div className="trilha-topo__linha">
            <p className="trilha-topo__rotulo">{mensagens.trilha.suaTrilha}</p>
            {selo && <div className="trilha-topo__selo">{selo}</div>}
          </div>
          <h1 tabIndex={-1}>{plano.titulo}</h1>
          {retencao && <p className="trilha-topo__meta" data-testid="meta-diaria-mapa">{retencao.metaAtingida
            ? `Meta atingida · ${retencao.licoesHoje} ${retencao.licoesHoje === 1 ? 'lição' : 'lições'} hoje`
            : `Hoje: ${retencao.licoesHoje} de ${retencao.metaLicoesDia} ${retencao.metaLicoesDia === 1 ? 'lição' : 'lições'}`}</p>}
          {/* Sem o nome de quem compartilhou (conta excluída, link parado) não há "Esta trilha é de …": a linha some, e só sobra o link original, se ainda existir. */}
          {plano.recebida && (recebidaTemNome(plano.recebida) || plano.recebida.codigoAtivo) ? (
            <p className="trilha-recebida">
              {plano.recebida.foto && <Avatar nome={plano.recebida.nome} cor="azul" foto={plano.recebida.foto} />}
              {recebidaTemNome(plano.recebida) && <span>{plano.recebida.perfilId
                ? <>{mensagens.compartilhar.recebidaDe(plano.recebida.nome).slice(0, -plano.recebida.nome.length)}<Link href={`/p/${plano.recebida.perfilId}`}>{plano.recebida.nome}</Link></>
                : mensagens.compartilhar.recebidaDe(plano.recebida.nome)}</span>}
              {plano.recebida.codigoAtivo && <Link href={`/t/${plano.recebida.codigoAtivo}`}>{mensagens.compartilhar.verOriginal}</Link>}
            </p>
          ) : null}
          <div className="trilha-topo__acoes">
            {/* Spec 16, item 26: "Compartilhar" (ou o estado curto) e a engrenagem sempre à vista, como no app; o "•••" sozinho escondia as duas ações mais usadas (o "Postar no meu perfil" fica no "•••" dos cartões de Minhas trilhas e na folha de compartilhar). */}
            {!plano.recebida && compartilhar && (
              <Botao variante="secundario" className="trilha-compartilhar" data-estado={estadoDoCompartilhamento(plano.link)} disabled={ocupado}
                aria-label={estadoDoCompartilhamento(plano.link) === 'sem-link' ? mensagens.compartilhar.entradaRotulo(plano.titulo) : `${mensagens.compartilhar.entradaRotulo(plano.titulo)} (${rotuloDoEstado(estadoDoCompartilhamento(plano.link))})`}
                title={rotuloDoEstado(estadoDoCompartilhamento(plano.link))} onClick={compartilhar}>
                <Icone nome="compartilhar" />{rotuloDoEstado(estadoDoCompartilhamento(plano.link))}
              </Botao>
            )}
            {/* A engrenagem leva às configurações da trilha (capa, nome, descrição, tema, quem pode ver, apagar). */}
            {configurar && (
              <Botao variante="secundario" className="trilha-configurar" disabled={ocupado} aria-label={mensagens.configuracoes.entradaRotulo(plano.titulo)} onClick={configurar}>
                <Icone nome="engrenagem" />
              </Botao>
            )}
          </div>
          {tela.aviso && <p className="trilha-aviso" role="status">{tela.aviso}</p>}
        </div>
        <AnelProgresso progresso={plano.progresso} />
      </header>
      {retomarPrimeiroEstudo}
      {plano.preparo && <div>
        <p role="status">{textosPreparo[plano.preparo]}</p>
        {plano.preparo === 'interrompido' && <Botao disabled={ocupado} onClick={retomar}>{textosPreparo.retomar}</Botao>}
      </div>}
      {nos.length > 0 && !proximo && !plano.preparo && (
        <div className="trilha-concluida">
          <p className="trilha-concluida__titulo"><Icone nome="trofeu" />{mensagens.trilha.concluido}</p>
          <p>{mensagens.trilha.concluidoTexto}</p>
          <Botao disabled={ocupado} onClick={novoPlano}>{mensagens.planos.novo}</Botao>
          {compartilhar && <Botao variante="secundario" disabled={ocupado} onClick={compartilhar}><Icone nome="compartilhar" />{mensagens.compartilhar.concluidaAcao}</Botao>}
        </div>
      )}
      {nos.length > 0 ? (
        <Caminho nos={nos} stu={falaStu} ocupado={ocupado} abrindo={abrindo} liberadas={liberadas} rolarPara={rolarPara}
          recemConcluida={tela.concluida ?? null}
          aoAbrir={(no) => abrirLicao(no.id)} aoRetomarPreparo={plano.preparo === 'interrompido' ? retomar : undefined} />
      ) : (
        <div className="trilha-vazia">
          <EstadoVazio>{mensagens.trilha.semLicoes}</EstadoVazio>
          <AcaoPrincipal ref={medirAcaoFixa}><Botao disabled={ocupado} onClick={novoPlano}>{mensagens.planos.novo}</Botao></AcaoPrincipal>
        </div>
      )}
      {proximo && (
        <ProximoPasso titulo={proximo.no.titulo} detalhe={proximo.posicao} abrindo={abrindo === proximo.no.id} andamento={proximo.no.andamento}
          ocupado={ocupado} aoAbrir={() => abrirLicao(proximo.no.id)} />
      )}
    </section>
  );
}

/** Anel de progresso do plano: enche em volta do número de lições concluídas. */
function AnelProgresso({ progresso }: { progresso: Progresso }) {
  const texto = mensagens.planos.contagem(progresso.concluidas, progresso.total);
  const valor = progresso.percentual ?? 0;
  return (
    <div className="anel" role="progressbar" aria-label={texto} aria-valuemin={0} aria-valuemax={progresso.total}
      aria-valuenow={progresso.concluidas} style={{ '--valor': `${valor}%` } as CSSProperties}>
      <span className="anel__numero" aria-hidden="true">{progresso.concluidas}<small>/{progresso.total}</small></span>
      {/* Fita: o placar "1/6 LIÇÕES" (o rótulo mono embaixo do número), sem pontos nem XP (D16). */}
      <span className="anel__rotulo" aria-hidden="true">{mensagens.trilha.placar(progresso.total)}</span>
    </div>
  );
}

/** Plano para abrir ao entrar: o que está em andamento, senão o primeiro ainda não concluído, senão o mais recente. */
function planoInicial(planos: PlanoResumo[]) {
  return planos.find(({ progresso: p }) => p.concluidas > 0 && p.concluidas < p.total)
    ?? planos.find(({ progresso: p }) => p.concluidas < p.total)
    ?? planos[0] ?? null;
}

/** Próxima lição do plano; no celular vira o rodapé fixo da tela. */
function ProximoPasso({ titulo, detalhe, abrindo, ocupado, aoAbrir, andamento = false }: {
  titulo: string;
  detalhe: string;
  andamento?: boolean;
  abrindo: boolean;
  ocupado: boolean;
  aoAbrir: () => void;
}) {
  const idTitulo = useId();
  const nome = abrindo ? mensagens.trilha.abrindo : andamento ? mensagens.trilha.continuarLicao : mensagens.trilha.comecarLicao;

  return (
    <div className="trilha-proximo" ref={medirAcaoFixa}>
      <p className="trilha-proximo__rotulo">{mensagens.trilha.proxima}</p>
      <p className="trilha-proximo__titulo" id={idTitulo}>{titulo}</p>
      <p className="trilha-proximo__detalhe">{detalhe}</p>
      <Botao disabled={ocupado || abrindo} aria-busy={abrindo} aria-label={nome} aria-describedby={idTitulo} onClick={aoAbrir}>
        {abrindo ? mensagens.trilha.abrindo : andamento ? mensagens.trilha.continuarNo : mensagens.trilha.comecar}
      </Botao>
    </div>
  );
}

/**
 * Número que conta de zero até o valor, uma vez; com movimento reduzido, já mostra o valor. Fita (M8): rola em 600 ms,
 * `atraso` depois de montar (o recibo sai da fenda primeiro).
 */
function Contador({ valor, formatar, atraso = 0 }: { valor: number; formatar: (valor: number) => string; atraso?: number }) {
  // O valor final por padrão (movimento reduzido, ou antes do navegador responder); só rola do zero sem a preferência.
  const [atual, setAtual] = useState(() => typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : valor);

  useEffect(() => {
    const midia = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (midia.matches) {
      setAtual(valor);
      return;
    }
    const comeco = performance.now() + atraso;
    let quadro = 0;
    function passo(agora: number) {
      const fracao = Math.max(0, Math.min(1, (agora - comeco) / 600));
      setAtual(Math.round(valor * (1 - (1 - fracao) ** 3)));
      if (fracao < 1) quadro = window.requestAnimationFrame(passo);
    }
    // A preferência ligada no meio da contagem interrompe o quadro e põe o valor final.
    function aoMudar() {
      if (!midia.matches) return;
      window.cancelAnimationFrame(quadro);
      setAtual(valor);
    }
    midia.addEventListener('change', aoMudar);
    quadro = window.requestAnimationFrame(passo);
    return () => { window.cancelAnimationFrame(quadro); midia.removeEventListener('change', aoMudar); };
  }, [valor, atraso]);

  return <>{formatar(atual)}</>;
}

/**
 * Lição concluída: progresso confirmado, aprendizado e próximo passo primeiro; detalhes da prática depois.
 * A presença do Stu é uma única reação ao acontecimento, sem camadas de movimento concorrendo com a leitura.
 */
function LicaoConcluida({ plano, antes, licao, liberadas, resumo, ocupado, visitante, abrirLicao, voltar, novoAssunto, compartilhar, primeiraVitoria = false, retencao, destinoCompartilhado }: {
  plano: PlanoDetalhe;
  antes: Progresso;
  licao: LicaoDetalhe;
  liberadas: string[];
  resumo?: ResumoLicao;
  ocupado: boolean;
  visitante: boolean;
  abrirLicao: (id: string) => void;
  voltar: () => void;
  novoAssunto: () => void;
  compartilhar?: () => void;
  primeiraVitoria?: boolean;
  retencao?: ResumoRetencao;
  destinoCompartilhado?: () => void;
}) {
  const proxima = proximaDoCaminho(plano);
  const liberada = plano.fluxos.flatMap((fluxo) => fluxo.licoes).find((item) => item.id === liberadas[0]);
  const textos = mensagens.licao.resumo;
  // A última lição fecha a trilha: a comemoração é da trilha inteira.
  const trilhaFeita = plano.progresso.total > 0 && plano.progresso.concluidas === plano.progresso.total;
  const paraRever = trilhaFeita ? plano.fluxos.flatMap(fluxo => fluxo.licoes).find(item => item.rever) : undefined;
  const comConquista = Boolean(resumo?.ponteConstruida || resumo?.ensinouStu);
  const tituloDaProxima = proxima ? plano.fluxos.flatMap((fluxo) => fluxo.licoes).find((item) => item.id === proxima)?.titulo : undefined;


  return (
    <section className="painel painel--concluida">
      {/* Fita (s6-b): o Stu acima do recibo; o recibo sai da fenda (M8) com o título, só as linhas que a lição teve (sem pontos
          nem medalha, D16), o picote, a próxima lição e o código de barras de enfeite. */}
      {/* Primeira vitória (#153): o cabeçalho próprio entra no lugar do Stu e do título; o recibo continua com os números. */}
      {primeiraVitoria ? <header className="primeira-vitoria" data-testid="primeira-vitoria" style={estiloVisualOnboarding}>
        <CenaStuOnboarding nome="stu-celebrando" compacto />
        <h1 tabIndex={-1}><Marcado texto={PRIMEIRA_VITORIA_VISUAL.titulo} /></h1>
        <p>{PRIMEIRA_VITORIA_VISUAL.descricao}</p>
      </header> : (
      <div className="conclusao-cena" aria-hidden="true" data-trilha={trilhaFeita || undefined}>
        <Mascote expressao={trilhaFeita ? 'stu-celebrando' : resumo && (resumo.acertos < resumo.exercicios || resumo.pratica === 'ainda_nao') ? 'stu-encorajador' : 'stu-comemorando'}
          tamanho={110} sombra prioridade animado="acontecimento" acontecimento={licao.id} ciclos={1} className="stu" />
        <span className="conclusao-selo"><Icone nome="check" /></span>
      </div>
      )}
      <div className="conclusao-recibo" data-trilha={trilhaFeita || undefined}>
        {/* Na primeira vitória o título fica no cabeçalho; o recibo abre só com o nome da lição (o app faz igual). */}
        {primeiraVitoria ? <p className="conclusao-licao">{licao.titulo}</p> : <div className="conclusao-heroi">
          <h1 tabIndex={-1}>{trilhaFeita ? mensagens.licao.trilhaConcluida : mensagens.licao.concluida}</h1>
          <p className="conclusao-licao">{licao.titulo}</p>
        </div>}
        {resumo && trilhaFeita && <p className="conclusao-numeros__legenda">{textos.ultimaLicao}</p>}
        {resumo && (
          <ul className="conclusao-numeros" aria-label={trilhaFeita ? `${textos.titulo}: ${textos.ultimaLicao}` : textos.titulo}>
            <li data-tipo="tempo">
              <span className="conclusao-numeros__rotulo"><Icone nome="relogio" />{textos.tempo}</span>
              <span className="conclusao-numeros__valor"><Contador valor={resumo.segundos} formatar={formatarTempo} atraso={360} /></span>
            </li>
            <li data-tipo="acerto" data-primeira={resumo.dePrimeira || undefined}>
              <span className="conclusao-numeros__rotulo"><Icone nome="alvo" />{textos.acerto}</span>
              <span className="conclusao-numeros__valor">
                <Contador valor={resumo.acertosDePrimeira} formatar={(valor) => textos.acertos(valor, resumo.exercicios)} atraso={440} />
              </span>
            </li>
            <li data-tipo="etapas">
              <span className="conclusao-numeros__rotulo"><Icone nome="check" />{textos.etapas}</span>
              <span className="conclusao-numeros__valor">{textos.etapasFeitas(resumo.etapas)}</span>
            </li>
            {resumo.pratica && (
              <li data-tipo="pratica" data-valor={resumo.pratica}>
                <span className="conclusao-numeros__rotulo"><Icone nome="relogio" />{textos.pratica}</span>
                <span className="conclusao-numeros__valor">{mensagens.licao.pratica.opcoes[resumo.pratica]}</span>
              </li>
            )}
            {resumo.ponteConstruida && (
              <li data-tipo="ponte">
                <span className="conclusao-numeros__rotulo"><Icone nome="check" />{textos.ponte}</span>
                <span className="conclusao-numeros__valor">{textos.ponteAtravessada} ✓</span>
              </li>
            )}
          </ul>
        )}
        <div className="picote" aria-hidden="true" />
        {trilhaFeita
          ? <p className="conclusao-trilha"><Icone nome="trofeu" />{mensagens.licao.trilhaResumo(plano.progresso.total, plano.fluxos.length, plano.estatisticas)}</p>
          : tituloDaProxima && <p className="conclusao-proxima">{mensagens.trilha.proxima} → {tituloDaProxima}</p>}
        <span className="conclusao-barras" aria-hidden="true" />
      </div>
      {retencao && <div className="primeira-vitoria__estado"><MetaDiariaDoEstudo resumo={retencao} compacto /></div>}
      <div className="conclusao-nucleo">
        <div className="conclusao-progresso">
          <h2>{mensagens.planos.progressoPlano}</h2>
          <BarraProgresso progresso={plano.progresso} de={antes} comPercentual />
        </div>
        {/* O que a pessoa fez nesta lição (ponte, explicação ao Stu) vem logo depois do progresso: aparece sem rolar. */}
        {comConquista && <ul className="conclusao-historia" aria-label={mensagens.licao.historia.titulo}>
          {resumo?.ponteConstruida && (
            <li data-tipo="ponte">
              <Icone nome="check" />
              <strong>{mensagens.licao.historia.ponteTitulo}</strong>
              <p>{mensagens.licao.historia.ponteTexto}</p>
            </li>
          )}
          {resumo?.ensinouStu && (
            <li data-tipo="ensino">
              <Icone nome="lapis" />
              <strong>{mensagens.licao.historia.ensinoTitulo}</strong>
              <p>{mensagens.licao.historia.ensinoTexto}</p>
            </li>
          )}
        </ul>}
        <p className="conclusao-sincronia">
          {!visitante && <Icone nome="check" />}
          {visitante ? mensagens.licao.historia.sincroniaVisitante : mensagens.licao.historia.sincronia}
        </p>
        {liberada && <p className="conclusao-liberada"><Icone nome="livro" />{mensagens.trilha.liberadaNaTrilha(liberada.titulo)}</p>}
        <div className="conclusao-aprendizado">
          <strong>{mensagens.licao.historia.praticou}</strong>
          <TextoComFormulas como="p" texto={licao.objetivo} />
        </div>
        {resumo?.rever && (
          <p className="conclusao-rever">
            <Icone nome="revisao" />
            {textoParaRever(resumo)}
          </p>
        )}
      </div>
      {/* Com uma conquista à vista, a frase genérica de comemoração sai; a da trilha concluída fica. */}
      {(trilhaFeita || !comConquista) && <p className="conclusao-texto">{trilhaFeita ? mensagens.licao.trilhaConcluidaTexto(plano.titulo) : mensagens.licao.comemoracao}</p>}
      {/* Lição de idioma: as frases que a pessoa aprendeu, logo depois do resumo (no fim, ficavam atrás dos botões fixos). */}
      {licao.falas && licao.falas.length > 0 && <FrasesDaLicao falas={licao.falas} />}
      {trilhaFeita && compartilhar && (
        <Botao variante="secundario" className="conclusao-compartilhar" disabled={ocupado} onClick={compartilhar}><Icone nome="compartilhar" />{mensagens.compartilhar.concluidaAcao}</Botao>
      )}
      <div className="acoes-tela">
        <AcaoPrincipal>
          {/* Com uma próxima lição, seguir é a ação principal; voltar à trilha fica como alternativa. */}
          {proxima && <Botao disabled={ocupado} onClick={() => abrirLicao(proxima)}>{mensagens.licao.avancar}</Botao>}
          {trilhaFeita && <Botao disabled={ocupado} onClick={paraRever ? () => abrirLicao(paraRever.id) : novoAssunto}>
            {paraRever ? 'Rever uma lição' : 'Começar outra trilha'}
          </Botao>}
          <Botao variante={proxima || trilhaFeita ? 'secundario' : 'primario'} disabled={ocupado} onClick={voltar}>
            {trilhaFeita ? 'Ver mapa da trilha' : mensagens.licao.voltar}
          </Botao>
          {destinoCompartilhado && <Botao variante="secundario" disabled={ocupado} onClick={destinoCompartilhado}>Ver conteúdo compartilhado</Botao>}
        </AcaoPrincipal>
      </div>
    </section>
  );
}

/** Diálogo de confirmação no próprio produto: foco preso, Esc cancela e devolve o foco ao botão de origem. */
function ConfirmacaoModal({ mensagem, confirmarRotulo, cancelarRotulo = mensagens.geracao.cancelar, destrutivo = false, ocupado, aoCancelar, aoConfirmar }: {
  mensagem: string;
  confirmarRotulo: string;
  cancelarRotulo?: string;
  destrutivo?: boolean;
  ocupado: boolean;
  aoCancelar: () => void;
  aoConfirmar: () => void;
}) {
  const tituloId = useId();
  const acoesRef = useRef<HTMLDivElement>(null);
  const aoCancelarRef = useRef(aoCancelar);
  aoCancelarRef.current = aoCancelar;

  useEffect(() => {
    const botoesIniciais = Array.from(acoesRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
    botoesIniciais[0]?.focus();
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        aoCancelarRef.current();
        return;
      }
      if (evento.key !== 'Tab') return;
      const botoes = Array.from(acoesRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
      if (botoes.length < 2) return;
      const atual = document.activeElement;
      if (evento.shiftKey && atual === botoes[0]) {
        evento.preventDefault();
        botoes[botoes.length - 1].focus();
      } else if (!evento.shiftKey && atual === botoes[botoes.length - 1]) {
        evento.preventDefault();
        botoes[0].focus();
      }
    }
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, []);

  return (
    <div className="modal-fundo" role="presentation" onClick={(e) => { if (e.target === e.currentTarget && !ocupado) aoCancelar(); }}>
      <div className="modal-cartao" role="dialog" aria-modal="true" aria-labelledby={tituloId}>
        <p id={tituloId} className="modal-mensagem">{mensagem}</p>
        <div className="modal-acoes" ref={acoesRef}>
          <Botao variante="secundario" disabled={ocupado} onClick={aoCancelar}>
            {cancelarRotulo}
          </Botao>
          <Botao variante={destrutivo ? 'secundario' : 'primario'} className={destrutivo ? 'modal-confirmar--destrutivo' : undefined} disabled={ocupado} onClick={aoConfirmar}>
            {confirmarRotulo}
          </Botao>
        </div>
      </div>
    </div>
  );
}
