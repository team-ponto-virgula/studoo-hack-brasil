import { limparAndamentosDaSessao } from './licao';
import { ErroStudoo } from '@studoo/contratos';
import { ACESSO_SEM_CONFIGURACAO, lerConfiguracaoAcesso } from '@studoo/contratos/autenticacao';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Animated, AppState, Keyboard, LayoutAnimation, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type TextInput } from 'react-native';
import { useTremor } from './animacoes';
import { apagarToken, criarClienteNativo, guardarToken, lerToken, sessaoInvalida, type ClienteNativo } from './api-nativa';
import { entrarComGoogle, googleNoAparelho } from './google-nativo';
import { LOGO_GOOGLE } from './marca-google';
import { appleDisponivelNoAparelho, entrarComApple } from './apple-nativo';
import * as AppleAuthentication from 'expo-apple-authentication';
import { entrarComoVisitante } from './visitante-nativo';
import { BoasVindasMobile, LogoAcesso } from './acesso-mobile';
import { Apresentacao } from './apresentacao';
import { RecuperarAcesso } from './recuperar';
import { CriarConta, enderecoDaPoliticaPublica } from './cadastro';
import { emailDoCodigo, esquecerEmailDoCodigo, type AcessoPeloLink } from './codigo-do-link';
import { BotaoPrecisaDeAjuda } from './seguranca';
import { abrirNoNavegador } from './social';
import { Estudo, type DestinoPublico } from './estudo';
import { AvisoDoApp, Botao, BotaoIcone, Campo, EstadoErro, Tela, Titulo, estilos, useAvisoDoAppRaiz, useMovimentoReduzido } from './interface';
import { ESPERA_DA_MEDIDA_MS, ESTADO_INICIAL_DA_ENTRADA, ILUSTRACAO_MAXIMA, MARGEM_DA_ILUSTRACAO, proximoEstadoDaEntrada, type EstadoDaEntrada } from './entrada-medidas';
import { SkeletonTrilha } from './caminho';
import { NavegacaoContexto } from './navegacao';
import { apagarPreferenciasDaConta, apagarTinhaTrilhas, guardarRetornoDaTrilha, lerTinhaTrilhas } from './preferencias';
import { ConsentimentoIa } from './consentimento-ia';
import { apagarCriacoesNoAparelho } from './criacoes-no-aparelho';
import { tomarRascunho } from './rascunho';
import { mensagemDeErro, mensagens } from './mensagens';
import { Paisagem } from './mundo';
import { Stu } from './mascote';
import { tocaSons } from './sons';
import { useAvisoDaMusica } from './som';
import { cores, fontes } from './tema';
import Svg, { Line } from 'react-native-svg';
import { Olho, Picote } from './fita';
import { Marcado, Sobe, estilosContas } from './fita-contas';

const formatoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type EntradaDaSessao = { tipo: 'entrada'; erro?: string; email?: string };

type Sessao =
  | { tipo: 'verificando' }
  | { tipo: 'boasVindas' }
  | EntradaDaSessao
  | { tipo: 'recuperar'; email: string; codigo?: string }
  | { tipo: 'cadastro'; email: string; codigo?: string }
  | { tipo: 'falha'; erro: string }
  | { tipo: 'ativa'; cliente: ClienteNativo; visitante?: boolean };

/**
 * Sem sessão no aparelho, o link do e-mail abre a tela dele (codigo-do-link.ts): entrar, criar conta ou recuperar a
 * senha, com o código do link e o e-mail que pediu o código, se o app lembrar dele. Sem link, a entrada de sempre.
 */
async function telaDoLink(acesso?: AcessoPeloLink, entrada: EntradaDaSessao = { tipo: 'entrada' }): Promise<Sessao> {
  if (!acesso) return entrada;
  const email = (await emailDoCodigo()) ?? '';
  const codigo = acesso.codigo ?? undefined;
  if (acesso.tela === 'cadastro') return { tipo: 'cadastro', email, codigo };
  if (acesso.tela === 'recuperar') return { tipo: 'recuperar', email, codigo };
  return { ...entrada, email };
}

export function AppMobile({ destino, acesso }: { destino?: DestinoPublico; acesso?: AcessoPeloLink } = {}) {
  const [sessao, setSessao] = useState<Sessao>({ tipo: 'verificando' });
  const [tentativa, setTentativa] = useState(0);
  const cancelarRestauracao = useRef<(() => void) | null>(null);
  const [tinhaTrilhas, setTinhaTrilhas] = useState(false);
  useEffect(() => {
    void lerTinhaTrilhas().then(setTinhaTrilhas);
  }, []);
  // O som (spec 12, uma música só): as preferências ao abrir; o Lo-fi começa no primeiro toque em qualquer tela, já na
  // entrada (login ou visitante), e segue o mesmo ao entrar, sair da conta e trocar de tela, sem recomeçar.
  useEffect(() => {
    void tocaSons.carregarPreferencias();
  }, []);
  // O aviso do app mora aqui, na raiz, para valer também na entrada: o da primeira vez que a música toca, com "Desligar".
  const avisoDoApp = useAvisoDoAppRaiz();
  useAvisoDaMusica(avisoDoApp.avisar);

  useEffect(() => {
    let ativo = true;
    const cancelar = () => { ativo = false; };
    cancelarRestauracao.current = cancelar;

    async function restaurarSessao() {
      try {
        const token = await lerToken();
        if (!ativo) return;
        if (!token) {
          const inicial = await telaDoLink(acesso);
          if (ativo) setSessao(inicial);
          return;
        }

        const cliente = criarClienteNativo(token);
        const dados = await cliente.sessao();
        if (ativo) setSessao({ tipo: 'ativa', cliente, visitante: dados.visitante });
      } catch (erro) {
        if (!ativo) return;
        if (sessaoInvalida(erro)) {
          const entrada = await encerrarNoAparelho(mensagens.erros.nao_autenticado);
          const inicial = await telaDoLink(acesso, entrada);
          if (ativo) setSessao(inicial);
        } else {
          setSessao({ tipo: 'falha', erro: mensagemDeErro(erro) });
        }
      }
    }

    void restaurarSessao();
    return cancelar;
  }, [tentativa]);

  async function entrar(email: string, senha: string) {
    const { token } = await criarClienteNativo().loginNativo(email, senha);
    await abrirSessao(token);
  }

  /** Criar conta por e-mail: a conta nasce já com a sessão do app (201 + SessaoNativa). */
  async function cadastrar(email: string, codigo: string, senha: string) {
    const { token } = await criarClienteNativo().cadastrarNativo(email, codigo, senha);
    await abrirSessao(token);
    void esquecerEmailDoCodigo();
  }

  /** Guarda o token novo no aparelho e abre o estudo; sem conseguir guardar, encerra a sessão no servidor. */
  async function abrirSessao(token: string) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new ErroStudoo('falha');

    const cliente = criarClienteNativo(token);
    try {
      await guardarToken(token);
    } catch (erro) {
      await cliente.logout().catch(() => undefined);
      throw erro;
    }
    void tocaSons.tocarEfeito('entrar');
    setSessao({ tipo: 'ativa', cliente });
  }

  async function sair(cliente: ClienteNativo, cadastro = false) {
    try {
      await cliente.logout();
    } catch (erro) {
      if (!sessaoInvalida(erro)) throw erro;
    }
    setSessao({ tipo: 'verificando' });
    const entrada = await encerrarNoAparelho();
    setSessao(cadastro && !entrada.erro ? { tipo: 'cadastro', email: '' } : entrada);
  }

  /** Conta excluída no servidor: o aparelho esquece a sessão e o que guardava dela, e a entrada mostra o aviso. */
  async function aoExcluida() {
    tomarRascunho();
    await apagarPreferenciasDaConta();
    setSessao({ tipo: 'verificando' });
    setSessao(await encerrarNoAparelho());
    avisoDoApp.avisar(mensagens.privacidade.excluida, { icone: 'check' });
  }

  /** Google e Apple entram do mesmo jeito na entrada e no primeiro passo do cadastro (spec 06). */
  async function continuarComGoogle() {
    const token = await entrarComGoogle();
    if (!token) return;
    void tocaSons.tocarEfeito('entrar');
    setSessao({ tipo: 'ativa', cliente: criarClienteNativo(token) });
  }
  async function continuarComApple() {
    const token = await entrarComApple();
    if (!token) return;
    void tocaSons.tocarEfeito('entrar');
    setSessao({ tipo: 'ativa', cliente: criarClienteNativo(token) });
  }

  async function expirar() {
    setSessao({ tipo: 'verificando' });
    setSessao(await encerrarNoAparelho(mensagens.erros.nao_autenticado));
  }

  return <AvisoDoApp.Provider value={avisoDoApp}>{tela()}</AvisoDoApp.Provider>;

  function tela() {
  switch (sessao.tipo) {
    case 'ativa':
      return (
        <ConsentimentoIa cliente={sessao.cliente} aoExcluida={aoExcluida}>
          {(cliente) => <Estudo cliente={cliente} visitante={sessao.visitante === true} destino={destino} sair={(cadastro) => sair(sessao.cliente, cadastro)} expirar={expirar} />}
        </ConsentimentoIa>
      );
    case 'boasVindas':
      return <BoasVindasMobile entrar={() => setSessao({ tipo: 'entrada' })} criarConta={() => setSessao({ tipo: 'cadastro', email: '' })} />;
    case 'entrada':
      return <Entrada erroInicial={sessao.erro} emailInicial={sessao.email} boasVindas={() => setSessao({ tipo: 'boasVindas' })} entrar={entrar}
        google={continuarComGoogle}
        apple={continuarComApple}
        criarConta={(email) => setSessao({ tipo: 'cadastro', email })}
        visitante={async () => {
          const token = await entrarComoVisitante();
          void tocaSons.tocarEfeito('entrar');
          setSessao({ tipo: 'ativa', cliente: criarClienteNativo(token), visitante: true });
        }}
        recuperar={(email) => setSessao({ tipo: 'recuperar', email })} />;
    case 'recuperar':
      return <RecuperarAcesso emailInicial={sessao.email} codigoInicial={sessao.codigo} voltar={() => setSessao({ tipo: 'entrada' })} />;
    case 'cadastro':
      return <CriarConta emailInicial={sessao.email} codigoInicial={sessao.codigo} voltar={() => setSessao({ tipo: 'entrada' })} criar={cadastrar}
        google={continuarComGoogle} apple={continuarComApple} />;
    case 'falha':
      return (
        // Como na web (3A): o erro fica num cartão com o Stu e a ação dentro dele, em vez de uma tela só com o rodapé.
        <Tela pagina="falha">
          <Titulo>{mensagens.entrada.titulo}</Titulo>
          <EstadoErro mensagem={sessao.erro} foco acao={{ rotulo: mensagens.tentar, testID: 'tentar-sessao', acao: () => {
            setSessao({ tipo: 'verificando' });
            setTentativa((anterior) => anterior + 1);
          } }} />
        </Tela>
      );
    case 'verificando':
      // Como o esqueleto da web na primeira carga: a barra com "Sair", as barras e o mapa, e as abas só se havia trilhas.
      return (
        <NavegacaoContexto.Provider value={tinhaTrilhas ? { atual: 'planos', ocupado: true, planos: () => undefined, criar: () => undefined } : null}>
          <Tela pagina="verificando" acoes={<Botao rotulo={mensagens.sair} testID="sair" compacto variante="texto"
            acao={() => void (async () => {
              cancelarRestauracao.current?.();
              const token = await lerToken().catch(() => null);
              if (token) await criarClienteNativo(token).logout().catch(() => undefined);
              setSessao(await encerrarNoAparelho());
            })()} />}>
            <SkeletonTrilha />
          </Tela>
        </NavegacaoContexto.Provider>
      );
  }
  }
}

async function encerrarNoAparelho(erro?: string): Promise<EntradaDaSessao> {
  limparAndamentosDaSessao();
  // Como a web ao sair ou com a sessão vencida: some a marca de "tinha trilhas" (o próximo esqueleto fica sem abas).
  await Promise.all([apagarTinhaTrilhas(), guardarRetornoDaTrilha(null)]);
  // A expiração permite entrar de novo na mesma conta. A saída voluntária e a exclusão esquecem os pedidos.
  if (!erro) await apagarCriacoesNoAparelho().catch(() => undefined);
  try {
    await apagarToken();
    return { tipo: 'entrada', erro };
  } catch (falha) {
    return { tipo: 'entrada', erro: mensagemDeErro(falha) };
  }
}

/**
 * O Stu na paisagem (spec 13): `stu-acolhida` com a sombra de contato, acenando em laço (emenda E1); para quando um campo
 * recebe foco (a parte de cima recolhe) e com movimento reduzido fica a imagem parada.
 */
function StuAcenando({ largura, esquerda, pausado }: { largura: number; esquerda: number; pausado: boolean }) {
  return (
    <View style={{ position: 'absolute', bottom: '7%', left: esquerda }}>
      <Stu nome="stu-acolhida" tamanho={largura} animado="laco" pausado={pausado} sombra />
    </View>
  );
}


/**
 * A parte de cima da entrada: a ilustração na altura que sobra (recortada de cima, com as colinas e o Stu embaixo), o
 * título e a descrição. Com o teclado aberto ou o foco no formulário, recolhe (fica montada, sem altura e escondida do
 * leitor de tela), para E-mail, Senha e "Entrar" ficarem juntos na tela.
 */
function TopoDaEntrada({ ilustracao, nivel, recolher, respiro }: { ilustracao: number; nivel: number; recolher: boolean; respiro: number }) {
  // A conta de hoje, com o teto de 76 da spec 13 (A2).
  const stu = Math.max(28, Math.min(76, Math.round((ilustracao - 14) / 1.1)));
  const { width: largura } = useWindowDimensions();
  return (
    <View testID="entrada-topo" style={recolher ? entradaEstilos.recolhido : respiro > 0 ? { marginTop: respiro } : null}
      importantForAccessibility={recolher ? 'no-hide-descendants' : 'auto'}
      accessibilityElementsHidden={recolher}>
      {ilustracao > 0 && (
        <View testID="entrada-ilustracao" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
          style={[entradaEstilos.banner, { height: ilustracao }]}>
          <View style={{ marginTop: ilustracao - ILUSTRACAO_MAXIMA }}>
            <Paisagem altura={ILUSTRACAO_MAXIMA} compacta estilo={entradaEstilos.paisagem}>
              {(l) => <StuAcenando largura={stu} esquerda={l / 2 - stu / 2} pausado={recolher} />}
            </Paisagem>
          </View>
        </View>
      )}
      {/* Fita: o Stu do título é o stu-bilhete (a entrada é um ingresso), como na web.
          Spec 16, item 10: sem a paisagem (o celular comum), o stu-acolhida de 72 acena à direita do título, alinhado ao topo
          dele; o título encolhe para dar lugar (até 3 linhas em 360). Com movimento reduzido, o Stu fica parado. */}
      {ilustracao > 0 ? (
        <Titulo foco testID="titulo-entrada" estilo={nivel >= 2 ? entradaEstilos.tituloCompacto : undefined}><Marcado texto={mensagens.entrada.titulo} /></Titulo>
      ) : (
        <View style={entradaEstilos.tituloComStu}>
          <View style={entradaEstilos.tituloComStuTexto}>
            {/* Como a web (item 10): 26/32 ao lado do Stu, 22/28 em 320, até 3 linhas. */}
            <Titulo foco testID="titulo-entrada" estilo={estiloDoTituloComStu(largura)}><Marcado texto={mensagens.entrada.titulo} /></Titulo>
          </View>
          <View testID="entrada-stu" style={entradaEstilos.stuDoTitulo} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Stu nome="stu-bilhete" tamanho={STU_DO_TITULO} animado="laco" pausado={recolher} />
          </View>
        </View>
      )}
      {/* Nível 3 (só em tela muito baixa): a descrição é a última a ceder e sai; o título e "Ver como funciona" ficam. */}
      {nivel < 3 && <Text testID="entrada-descricao" style={[estilos.introducao, nivel >= 2 && entradaEstilos.textoCompacto]}>{mensagens.entrada.texto}</Text>}
    </View>
  );
}

function Entrada({ boasVindas, erroInicial, emailInicial, entrar, google, apple, criarConta, visitante, recuperar }: {
  google: () => Promise<void>;
  /** "Continuar com a Apple" (App Review 4.8): só no iPhone e só com `apple: true` em /api/auth/config. */
  apple: () => Promise<void>;
  /** "Criar conta" por e-mail: só com `cadastro: true` em /api/auth/config. */
  criarConta: (email: string) => void;
  /** "Experimentar sem conta" (rodada 4.3): só aparece quando o servidor oferece o visitante. */
  visitante: () => Promise<void>;
  recuperar: (email: string) => void;
  boasVindas: () => void;
  erroInicial?: string;
  /** O e-mail que pediu um código neste aparelho, quando a entrada abre pelo link "Entrar no Studoo" do e-mail. */
  emailInicial?: string;
  entrar: (email: string, senha: string) => Promise<void>;
}) {
  // Como na web (rodada 4A): o Google e o "Esqueci minha senha" só aparecem quando o servidor os oferece; nada apagado.
  // No beta do iPhone (spec 07, P27), o build pode desligar o Google: aí ele não aparece, mesmo com o servidor oferecendo.
  const [googleDisponivel, setGoogleDisponivel] = useState(false);
  const [recuperacaoDisponivel, setRecuperacaoDisponivel] = useState(false);
  const [visitanteDisponivel, setVisitanteDisponivel] = useState(false);
  const [cadastroDisponivel, setCadastroDisponivel] = useState(false);
  const [appleDisponivel, setAppleDisponivel] = useState(false);
  const [experimentando, setExperimentando] = useState(false);
  /** "Ver como funciona" (rodada 4.4 da web): a apresentação sem sessão, aberta da própria entrada. */
  const [vendoApresentacao, setVendoApresentacao] = useState(false);
  const linkComoFunciona = useRef<ComponentRef<typeof Pressable>>(null);
  const devolverFoco = useRef(false);
  // Ao fechar a apresentação, o foco do leitor de tela volta ao link (depois de a entrada montar de novo).
  useEffect(() => {
    if (vendoApresentacao || !devolverFoco.current) return;
    devolverFoco.current = false;
    const espera = setTimeout(() => {
      if (linkComoFunciona.current) AccessibilityInfo.sendAccessibilityEvent(linkComoFunciona.current, 'focus');
      // Na prévia web, o foco do teclado também volta para o link.
      (linkComoFunciona.current as unknown as { focus?: () => void } | null)?.focus?.();
    }, 150);
    return () => clearTimeout(espera);
  }, [vendoApresentacao]);
  const [configuracaoCarregada, setConfiguracaoCarregada] = useState(false);
  // Uma falha de rede ao abrir não pode esconder "Criar conta" e "Experimentar sem conta": tenta de novo e, sem resposta,
  // mostra o mínimo (ACESSO_SEM_CONFIGURACAO) e volta a buscar quando o app retorna ao primeiro plano.
  useEffect(() => {
    let ativo = true;
    let lida = false;
    let buscando = false;
    async function carregar() {
      if (lida || buscando) return;
      buscando = true;
      const [doServidor, appleNoAparelho] = await Promise.all([
        lerConfiguracaoAcesso(() => criarClienteNativo().configuracaoAcesso(), { ativo: () => ativo }),
        appleDisponivelNoAparelho(),
      ]);
      buscando = false;
      if (!ativo) return;
      lida = doServidor !== null;
      const c = doServidor ?? ACESSO_SEM_CONFIGURACAO;
      setGoogleDisponivel(c.google && googleNoAparelho()); setRecuperacaoDisponivel(c.recuperacao); setVisitanteDisponivel(c.visitante === true);
      setCadastroDisponivel(c.cadastro === true); setAppleDisponivel(c.apple === true && appleNoAparelho);
      setConfiguracaoCarregada(true);
    }
    void carregar();
    const retorno = AppState.addEventListener('change', (estado) => { if (estado === 'active') void carregar(); });
    return () => { ativo = false; retorno.remove(); };
  }, []);
  const [email, setEmail] = useState(emailInicial ?? '');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState(erroInicial);
  const [erroEmail, setErroEmail] = useState<string | undefined>();
  const [erroSenha, setErroSenha] = useState<string | undefined>();
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  /** Conta os erros: a cada um, o formulário treme de novo, como na web. */
  const [erros, setErros] = useState(0);
  const tremor = useTremor(erros);
  const emEnvio = useRef(false);
  const campoEmail = useRef<ComponentRef<typeof TextInput>>(null);
  const campoSenha = useRef<ComponentRef<typeof TextInput>>(null);
  const limiteVisitante = visitanteDisponivel && erro === mensagens.erros.limite_visitante;
  const podeEntrar = !ocupado;
  const politica = enderecoDaPoliticaPublica();

  // Entrada sem rolar (regra do dono, spec 04): tudo cabe de uma vez. Cede, nesta ordem: a ilustração (da altura que
  // sobra até 140; abaixo de 44, sai), os espaços (nível 1), o tamanho do título e da descrição (nível 2) e a descrição
  // (nível 3).
  const reduzirMovimento = useMovimentoReduzido();
  const janela = useWindowDimensions();
  const [medidas, setMedidas] = useState({ visivel: 0, conteudo: 0 });
  // Nível, ilustração e respiro (entrada-medidas.ts): o respiro é o que sobra quando a ilustração sai (abaixo de 44 pt) ou
  // já está no máximo (140), metade acima do título e metade acima do formulário, em vez de um vão só embaixo.
  const [{ nivel, ilustracao, respiro }, setEstado] = useState<EstadoDaEntrada>(ESTADO_INICIAL_DA_ENTRADA);
  const [tecladoAberto, setTecladoAberto] = useState(false);
  const [focoNoFormulario, setFocoNoFormulario] = useState(false);
  const recolher = tecladoAberto || focoNoFormulario;
  const animarTroca = () => {
    if (Platform.OS === 'ios' && reduzirMovimento === false) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  };
  useEffect(() => {
    const abriu = Keyboard.addListener('keyboardDidShow', () => { animarTroca(); setTecladoAberto(true); });
    const fechou = Keyboard.addListener('keyboardDidHide', () => { animarTroca(); setTecladoAberto(false); });
    return () => { abriu.remove(); fechou.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Tela mais alta (outro aparelho, janela que cresceu): recomeça do nível 0.
  useEffect(() => { setEstado(ESTADO_INICIAL_DA_ENTRADA); }, [janela.height]);
  useEffect(() => {
    if (recolher || !medidas.visivel || !medidas.conteudo) return;
    // Decide só com as medidas paradas (a primeira passada de layout ainda mexe): sem isso, uma medida de passagem subia o
    // nível sem precisar, e o nível não volta sozinho.
    const espera = setTimeout(() => setEstado((atual) => proximoEstadoDaEntrada(medidas.visivel, medidas.conteudo, atual)), ESPERA_DA_MEDIDA_MS);
    return () => clearTimeout(espera);
  }, [medidas, recolher, nivel, ilustracao, respiro]);

  async function abrirGoogle() {
    if (emEnvio.current) return;
    emEnvio.current = true; setOcupado(true); setErro(undefined); Keyboard.dismiss();
    try { await google(); }
    catch (e) { setErro(mensagemDeErro(e)); }
    finally { emEnvio.current = false; setOcupado(false); }
  }

  async function abrirApple() {
    if (emEnvio.current) return;
    emEnvio.current = true; setOcupado(true); setErro(undefined); Keyboard.dismiss();
    try { await apple(); }
    catch (e) { setErro(mensagemDeErro(e)); setErros((total) => total + 1); }
    finally { emEnvio.current = false; setOcupado(false); }
  }

  /** Entra como visitante: o mesmo bloqueio do login (um envio por vez) e o erro no cartão, com o tremor. */
  async function experimentar() {
    if (emEnvio.current) return;
    emEnvio.current = true; setOcupado(true); setExperimentando(true); setErro(undefined); Keyboard.dismiss();
    try { await visitante(); }
    catch (e) { setErro(mensagemDeErro(e)); setErros((total) => total + 1); }
    finally { emEnvio.current = false; setOcupado(false); setExperimentando(false); }
  }

  if (vendoApresentacao) {
    return (
      <Apresentacao primeiraVez={false} semSessao
        rotuloFinalUltimo={visitanteDisponivel ? mensagens.acesso.experimentar : undefined}
        concluir={(_area, concluiuFinal) => {
          // Com o visitante ligado, o último passo já entra como visitante; senão ("Entendi", "Pular", voltar), volta à entrada.
          if (concluiuFinal && visitanteDisponivel) {
            setVendoApresentacao(false);
            void experimentar();
            return;
          }
          devolverFoco.current = true;
          setVendoApresentacao(false);
        }} />
    );
  }

  async function enviar() {
    if (emEnvio.current || !podeEntrar) return;
    const emailInvalido = !formatoEmail.test(email.trim());
    const senhaVazia = !senha;
    setErroEmail(emailInvalido ? mensagens.entrada.emailInvalido : undefined);
    setErroSenha(senhaVazia ? mensagens.entrada.senhaVazia : undefined);
    if (emailInvalido || senhaVazia) {
      setErros(total => total + 1);
      (emailInvalido ? campoEmail : campoSenha).current?.focus();
      return;
    }
    Keyboard.dismiss();
    emEnvio.current = true;
    setOcupado(true);
    setErro(undefined);

    try {
      await entrar(email.trim(), senha);
    } catch (falha) {
      setErro(mensagemDeErro(falha));
      setErros((total) => total + 1);
      if (falha instanceof ErroStudoo && falha.codigo === 'credenciais_invalidas') setSenha('');
    } finally {
      emEnvio.current = false;
      setOcupado(false);
    }
  }

  return (
    <Tela pagina="entrada" marca={<Pressable accessibilityRole="button" accessibilityLabel="Studoo. Conheça o aplicativo" onPress={boasVindas}><LogoAcesso /></Pressable>} estiloRodapeConteudo={entradaEstilos.rodape} estiloConteudo={[entradaEstilos.conteudo, nivel >= 1 && entradaEstilos.conteudoCompacto]}
      aoMedir={(visivel) => setMedidas((atual) => (atual.visivel === visivel ? atual : { ...atual, visivel }))}
      aoMedirNatural={(conteudo) => setMedidas((atual) => (atual.conteudo === conteudo ? atual : { ...atual, conteudo }))}
      // Como na web: com o visitante oferecido, "Experimentar sem conta" é a ação principal e "Entrar" fica secundário.
      rodape={<Botao rotulo={ocupado && !experimentando ? mensagens.entrada.entrando : mensagens.entrada.entrar}
        variante={configuracaoCarregada && visitanteDisponivel ? 'secundario' : 'primario'}
        testID="entrar" desativado={!podeEntrar} ocupado={ocupado && !experimentando} carregando={ocupado && !experimentando} acao={() => void enviar()} />}>
      <TopoDaEntrada ilustracao={ilustracao} nivel={nivel} recolher={recolher} respiro={respiro} />
      {/* Como na web 4.4: "Ver como funciona" abre a apresentação sem sessão, em quatro passos. */}
      {/* Fita, ações de texto (pedido do Miguel, 28/11): a ação de texto comum, alinhada ao texto da introdução. */}
      <Botao plano variante="texto" referencia={linkComoFunciona} testID="ver-como-funciona" desativado={ocupado}
        rotulo={mensagens.acesso.verComoFunciona} acao={() => setVendoApresentacao(true)} estilo={entradaEstilos.link} />
      <Animated.View style={[entradaEstilos.formulario, nivel >= 1 && entradaEstilos.formularioCompacto, !recolher && respiro > 0 && { marginTop: (nivel >= 1 ? 16 : 28) + respiro },
        { transform: [{ translateX: tremor }] }]}>
        {/* Fita: o formulário é um ingresso (bilhete); depois da senha, o picote separa o canhoto (esqueci, ajuda, criar
            conta). No app o "Entrar" fica no rodapé fixo, então o picote vem logo depois da senha. */}
        <Sobe estilo={[estilosContas.bilhete, entradaEstilos.ingresso, nivel >= 1 && entradaEstilos.ingressoCompacto]}>
        {/* Rodada 4.3: a conta temporária, só quando /api/auth/config devolve visitante: true. */}
        {configuracaoCarregada && visitanteDisponivel && (
          <View testID="acesso-visitante" style={entradaEstilos.visitante}>
            <Botao rotulo={mensagens.acesso.experimentar} testID="experimentar-sem-conta" desativado={ocupado} ocupado={experimentando}
              carregando={experimentando} acao={() => void experimentar()} />
            <Text testID="aviso-visitante" style={estilos.legenda}>{mensagens.acesso.experimentarAvisoApp}</Text>
            {limiteVisitante && <EstadoErro mensagem={erro!} />}
          </View>
        )}
        {/* Apple acima do Google, com o botão oficial da Apple (Human Interface Guidelines), na altura dos outros botões. */}
        {configuracaoCarregada && appleDisponivel && (
          <View testID="login-apple" pointerEvents={ocupado ? 'none' : 'auto'} style={ocupado ? { opacity: 0.5 } : null}
            accessibilityState={{ disabled: ocupado }}>
            <AppleAuthentication.AppleAuthenticationButton buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK} cornerRadius={16} style={entradaEstilos.apple}
              onPress={() => void abrirApple()} />
          </View>
        )}
        {configuracaoCarregada && googleDisponivel && (
          <Botao rotulo={mensagens.acesso.google} testID="login-google" variante="secundario" imagemAntes={LOGO_GOOGLE} desativado={ocupado} acao={() => void abrirGoogle()} />
        )}
        {configuracaoCarregada && (visitanteDisponivel || googleDisponivel || appleDisponivel) && (
          <View style={entradaEstilos.divisor}><Tracejado /><Olho>{mensagens.acesso.ou}</Olho><Tracejado /></View>
        )}
        <Campo testID="login-email" rotulo={mensagens.entrada.email} value={email} campoRef={campoEmail} erro={erroEmail}
          onChangeText={(valor) => { setEmail(valor); setErro(undefined); setErroEmail(undefined); }}
          autoCapitalize="none" autoCorrect={false} keyboardType="email-address" returnKeyType="next"
          textContentType={Platform.OS === 'ios' ? 'username' : undefined}
          autoComplete={Platform.OS === 'android' ? 'email' : undefined}
          onFocus={() => { animarTroca(); setFocoNoFormulario(true); }} onBlur={() => { animarTroca(); setFocoNoFormulario(false); }}
          editable={!ocupado} onSubmitEditing={() => campoSenha.current?.focus()} />
        <Campo testID="login-senha" rotulo={mensagens.entrada.senha} value={senha} campoRef={campoSenha} erro={erroSenha}
          onChangeText={(valor) => { setSenha(valor); setErro(undefined); setErroSenha(undefined); }} secureTextEntry={!mostrarSenha} returnKeyType="go"
          autoCapitalize="none" autoCorrect={false}
          textContentType={Platform.OS === 'ios' ? 'password' : undefined}
          autoComplete={Platform.OS === 'android' ? 'current-password' : undefined}
          onFocus={() => { animarTroca(); setFocoNoFormulario(true); }} onBlur={() => { animarTroca(); setFocoNoFormulario(false); }}
          editable={!ocupado} onSubmitEditing={() => void enviar()}
          acessorio={<BotaoIcone icone={mostrarSenha ? 'olhoFechado' : 'olho'} testID="alternar-senha" selecionado={mostrarSenha}
            rotulo={mensagens.entrada.mostrarSenha} desativado={ocupado}
            acao={() => setMostrarSenha((atual) => !atual)} />} />
        <Picote recuo={20} corDoFuro={cores.papel} />
        {/* O canhoto, junto e compacto (pedido do Miguel, 28/11, como .entrada-canhoto da web): "Esqueci minha senha" e o
            suporte numa linha que quebra, e "Ainda não tem conta? Criar conta" logo abaixo. Ações de texto comuns (tinta
            sublinhada, alvo de 44), com o papel de link. */}
        <View testID="entrada-canhoto">
          <View style={estilos.acoesTexto}>
            {configuracaoCarregada && recuperacaoDisponivel && (
              <Botao plano variante="texto" papel="link" rotulo={mensagens.acesso.esqueci} testID="esqueci-senha" desativado={ocupado}
                acao={() => recuperar(email)} />
            )}
            {/* Spec 14: o suporte do Studoo (abre /suporte no navegador do sistema). */}
            <BotaoPrecisaDeAjuda desativado={ocupado} />
          </View>
          {/* Como na web: "Ainda não tem conta? Criar conta", só quando o servidor oferece o cadastro. */}
          {configuracaoCarregada && cadastroDisponivel && (
            <View style={entradaEstilos.criar}>
              <Text style={entradaEstilos.ajudaTexto}>{mensagens.acesso.semConta}</Text>
              <Botao plano variante="texto" papel="link" rotulo={mensagens.acesso.criarConta} testID="criar-conta" desativado={ocupado}
                acao={() => criarConta(email)} estilo={entradaEstilos.criarAcao} />
            </View>
          )}
        </View>
        {erro && !limiteVisitante && <EstadoErro mensagem={erro} estilo={entradaEstilos.erro} />}
        </Sobe>
        {/* Política pública (revisão Apple), ao alcance antes de criar conta ou entrar como visitante. */}
        {politica && (
          <Botao plano variante="texto" papel="link" testID="entrada-privacidade" desativado={ocupado}
            rotulo={mensagens.privacidade.politica} acao={() => abrirNoNavegador(politica)} />
        )}
      </Animated.View>
    </Tela>
  );
}

/** Fita: o tracejado de 2 na tinta (6 de traço, 5 de vão) ao lado de "ou entre com e-mail", como .acesso-divisor da web.
 * Em SVG porque o `borderStyle: 'dashed'` de um lado só não é confiável no iOS. */
function Tracejado() {
  return <View style={entradaEstilos.linha}><Svg width="100%" height={2}><Line x1="0" y1="1" x2="100%" y2="1" stroke={cores.tinta} strokeWidth={2} strokeDasharray="6 5" /></Svg></View>;
}

/** O Stu ao lado do título da entrada no celular (spec 16, item 10; spec 13). */
const STU_DO_TITULO = 72;

/** O título ao lado do Stu, como a web: 26/32 e, até 320 de largura, 22/28 (cabe em 3 linhas em 390, 360 e 320). */
export function tamanhoDoTituloComStu(largura: number) {
  return largura <= 320 ? { fontSize: 22, lineHeight: 28 } : { fontSize: 26, lineHeight: 32 };
}
function estiloDoTituloComStu(largura: number) {
  return [entradaEstilos.tituloCompacto, tamanhoDoTituloComStu(largura)];
}

const entradaEstilos = StyleSheet.create({
  tituloComStu: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  tituloComStuTexto: { flex: 1, minWidth: 0 },
  stuDoTitulo: { width: STU_DO_TITULO, flexShrink: 0 },
  divisor: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  // Fita: "ou entre com e-mail" no olho mono entre dois tracejados de 2 na tinta (.acesso-divisor da web).
  linha: { flex: 1, height: 2 },
  // O ingresso: respiro de 20 e o mesmo vão do formulário (o formulário de fora só posiciona e treme).
  ingresso: { gap: 20, padding: 20 },
  ingressoCompacto: { gap: 12 },
  // A ilustração recortada: a caixa tem a altura que sobra e mostra a parte de baixo da paisagem de 140.
  banner: { overflow: 'hidden', borderRadius: 24, marginBottom: MARGEM_DA_ILUSTRACAO },
  paisagem: { borderRadius: 0 },
  recolhido: { height: 0, overflow: 'hidden', opacity: 0 },
  formulario: { gap: 20, marginTop: 28 },
  // Nível 1 (não coube nem sem a ilustração): espaços menores.
  conteudoCompacto: { paddingTop: 16 },
  formularioCompacto: { gap: 12, marginTop: 16 },
  // Nível 2: título de 26/32 (até duas linhas) e descrição de 15/22.
  tituloCompacto: { fontSize: 26, lineHeight: 32, letterSpacing: -0.6 },
  textoCompacto: { fontSize: 15, lineHeight: 22 },
  // .entrada-conteudo deixa 96 embaixo e o rodapé fixo cobre 76: sobram 20 entre o último item e o rodapé.
  conteudo: { paddingBottom: 20 },
  visitante: { gap: 8, padding: 16, borderRadius: 16, borderWidth: 1.5, borderColor: cores.destaqueBorda, backgroundColor: cores.nevoa },
  // "Ver como funciona": a ação de texto comum, à esquerda, com o texto rente ao da introdução (alvo de 52 de altura).
  link: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  // .estado-erro não tem margem própria: o vão de 20 do formulário já separa o cartão do link.
  erro: { marginTop: 0 },
  ajudaTexto: { color: cores.tintaSuave, fontFamily: fontes.corpo, fontWeight: '400', fontSize: 16, lineHeight: 24, textAlign: 'center' },
  // "Ainda não tem conta?" e a ação "Criar conta" lado a lado, centrados, quebrando se faltar lugar (como .entrada-criar).
  criar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' },
  criarAcao: { paddingHorizontal: 6 },
  // O botão da Apple na altura dos botões do Studoo (52 com o degrau).
  apple: { width: '100%', height: 52 },
  // A web deixa 24 px nas laterais do "Entrar" (342 px em 390).
  rodape: { paddingHorizontal: 24 },
});
