import { codigoAceito, lerConfiguracaoAcesso, normalizarEmailEntrada, senhaAceita } from '@studoo/contratos/autenticacao';
import { CAMINHO_POLITICA } from '@studoo/contratos/privacidade';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, StyleSheet, Text, View } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { criarClienteNativo, origemConfigurada } from './api-nativa';
import { lembrarEmailDoCodigo } from './codigo-do-link';
import { appleDisponivelNoAparelho } from './apple-nativo';
import { googleNoAparelho } from './google-nativo';
import { LOGO_GOOGLE } from './marca-google';
import { Icone } from './icone';
import { Botao, BotaoIcone, Campo, EstadoErro, Tela, Titulo, estilos } from './interface';
import { mensagemDeErro, mensagens } from './mensagens';
import { abrirNoNavegador } from './social';
import { cores } from './tema';
import Svg, { Line } from 'react-native-svg';
import { Olho, Picote } from './fita';
import { Marcado, Sobe, estilosContas } from './fita-contas';
import { ouvirVoltar } from './voltar';

const m = mensagens.cadastro;

/** A política pública do Studoo (web, sem login) na origem do piloto; null sem origem configurada. */
export function enderecoDaPoliticaPublica() {
  try {
    return new URL(CAMINHO_POLITICA, origemConfigurada()).toString();
  } catch {
    return null;
  }
}

/**
 * Criar conta (igual à web, /cadastro): e-mail → código de 6 dígitos (prova que o e-mail é da pessoa) + senha → entra
 * na hora com a sessão do app. Mesmo desenho da recuperação de senha. Pedir código responde sempre "enviado" (o
 * servidor não revela quais e-mails já têm conta). Erros nos campos e do servidor no cartão de erro, sem janelas nativas.
 * Pelo botão do e-mail (link universal ou App Link), a tela já abre no segundo passo com o código; sem o e-mail lembrado
 * neste aparelho, o campo do e-mail fica aberto ali mesmo.
 */
export function CriarConta({ emailInicial, codigoInicial, voltar, criar, google, apple }: {
  emailInicial: string;
  /** O código que veio no link do e-mail (codigo-do-link.ts). */
  codigoInicial?: string;
  voltar: () => void;
  /** "Continuar com Google" no topo do primeiro passo, antes do e-mail, quando o servidor e o build o oferecem (spec 06). */
  google?: () => Promise<void>;
  /** "Continuar com a Apple" acima do Google, como na entrada (App Review 4.8): só no iPhone, com `apple: true`. */
  apple?: () => Promise<void>;
  /** Cria a conta e entra (guarda a sessão no aparelho). */
  criar: (email: string, codigo: string, senha: string) => Promise<void>;
}) {
  const [etapa, setEtapa] = useState<'email' | 'codigo'>(codigoInicial ? 'codigo' : 'email');
  const [email, setEmail] = useState(emailInicial);
  const [codigo, setCodigo] = useState(codigoInicial ?? '');
  /** O código veio do link do e-mail: com o e-mail lembrado neste aparelho ou sem ele (aí o campo fica aberto). */
  const [doLink, setDoLink] = useState<'com-email' | 'sem-email' | null>(codigoInicial ? (emailInicial ? 'com-email' : 'sem-email') : null);
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [erro, setErro] = useState<string>();
  const [ocupado, setOcupado] = useState(false);
  const [espera, setEspera] = useState(0);
  const emCurso = useRef(false);
  const politica = enderecoDaPoliticaPublica();
  // Os provedores, como na entrada: só o que o servidor oferece (e o aparelho permite) aparece; nada apagado.
  const [provedores, setProvedores] = useState({ google: false, apple: false });
  useEffect(() => {
    let ativo = true;
    // Com novas tentativas, como na entrada: uma falha de rede ao abrir não some com o Google e a Apple de vez.
    void Promise.all([lerConfiguracaoAcesso(() => criarClienteNativo().configuracaoAcesso(), { ativo: () => ativo }), appleDisponivelNoAparelho()])
      .then(([c, appleNoAparelho]) => { if (ativo && c) setProvedores({ google: Boolean(google) && c.google && googleNoAparelho(), apple: Boolean(apple) && c.apple === true && appleNoAparelho }); });
    return () => { ativo = false; };
  }, [Boolean(google), Boolean(apple)]); // as funções nascem de novo a cada desenho da raiz; só a presença conta
  const comProvedor = etapa === 'email' && (provedores.google || provedores.apple);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const evento = ouvirVoltar(() => { if (!emCurso.current) voltar(); return true; });
    return () => evento.remove();
  }, [voltar]);
  useEffect(() => {
    if (!espera) return;
    const timer = setTimeout(() => setEspera((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(timer);
  }, [espera]);

  async function executar(acao: () => Promise<void>) {
    if (emCurso.current) return;
    emCurso.current = true; setOcupado(true); setErro(undefined); Keyboard.dismiss();
    try { await acao(); } catch (e) { setErro(mensagemDeErro(e)); }
    finally { emCurso.current = false; setOcupado(false); }
  }
  function enviar() {
    const normalizado = normalizarEmailEntrada(email);
    if (!normalizado) { setErro(m.emailInvalido); return; }
    void executar(async () => {
      await criarClienteNativo().pedirCodigoCadastro(normalizado, true);
      void lembrarEmailDoCodigo(normalizado);
      setEtapa('codigo'); setEspera(60); setDoLink(null);
    });
  }
  function concluir() {
    const normalizado = normalizarEmailEntrada(email);
    if (!normalizado) { setErro(m.emailInvalido); return; }
    if (!codigoAceito(codigo)) { setErro(m.codigoInvalido); return; }
    if (!senhaAceita(senha)) { setErro(m.senhaInvalida); return; }
    if (senha !== confirmacao) { setErro(m.senhasDiferentes); return; }
    void executar(async () => {
      await criar(normalizado, codigo, senha);
    });
  }

  return <Tela pagina={`cadastro-${etapa}`} acoes={<Botao variante="texto" compacto rotulo={mensagens.voltar} desativado={ocupado} acao={voltar} />}
    rodape={<Botao rotulo={etapa === 'email' ? ocupado ? m.enviando : m.enviar : ocupado ? m.criando : m.criar}
      testID="cadastro-enviar" ocupado={ocupado} carregando={ocupado} acao={etapa === 'email' ? enviar : concluir} />}>
    <Sobe estilo={[estilosContas.bilhete, visual.ingresso]}>
    <View style={visual.simbolo} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Icone nome="cadeado" tamanho={28} cor={cores.tinta} /></View>
    <Titulo key={etapa} foco testID="titulo-cadastro"><Marcado texto={m.titulo} /></Titulo>
    {/* Spec 06 (4e944df): com o Google, a instrução desce para logo acima do campo, depois do divisor. */}
    {!comProvedor && <Text testID="cadastro-instrucao" style={estilos.introducao}>{etapa === 'email' ? m.instrucao : m.validade}</Text>}
    <View style={{ gap: 20, marginTop: 24 }}>
      {/* Spec 06: no primeiro passo, os provedores no topo, na ordem da entrada (Apple, Google), e o "ou" antes do e-mail. */}
      {comProvedor && provedores.apple && apple && (
        <View testID="cadastro-apple" pointerEvents={ocupado ? 'none' : 'auto'} style={ocupado ? { opacity: 0.5 } : null} accessibilityState={{ disabled: ocupado }}>
          <AppleAuthentication.AppleAuthenticationButton buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK} cornerRadius={16} style={visual.apple}
            onPress={() => void executar(apple)} />
        </View>
      )}
      {comProvedor && provedores.google && google && (
        <Botao rotulo={mensagens.acesso.google} testID="cadastro-google" variante="secundario" imagemAntes={LOGO_GOOGLE} desativado={ocupado}
          acao={() => void executar(google)} />
      )}
      {comProvedor && (
        <View style={visual.divisor}><Tracejado /><Olho>{m.ou}</Olho><Tracejado /></View>
      )}
      {comProvedor && <Text testID="cadastro-instrucao" style={[estilos.introducao, { marginTop: 0 }]}>{m.instrucao}</Text>}
      <Campo rotulo={m.email} testID="cadastro-email" value={email} onChangeText={(v) => { setEmail(v); setErro(undefined); }}
        autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" maxLength={254}
        editable={!ocupado && (etapa === 'email' || doLink === 'sem-email')} returnKeyType="send" onSubmitEditing={etapa === 'email' ? enviar : undefined} />
      {etapa === 'codigo' && <>
        <Text testID="cadastro-enviado" accessibilityLiveRegion="polite" style={[estilos.texto, visual.aviso]}>{doLink === 'com-email' ? m.codigoDoLink : doLink === 'sem-email' ? m.codigoDoLinkSemEmail : m.enviado}</Text>
        <Campo rotulo={m.codigo} testID="cadastro-codigo" value={codigo} onChangeText={(v) => { setCodigo(v.replace(/\D/g, '')); setErro(undefined); }}
          keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" maxLength={6} editable={!ocupado} />
        <Campo rotulo={m.senha} testID="cadastro-senha" value={senha} onChangeText={(v) => { setSenha(v); setErro(undefined); }} secureTextEntry={!mostrar}
          autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" maxLength={256} editable={!ocupado}
          acessorio={<BotaoIcone icone={mostrar ? 'olhoFechado' : 'olho'} rotulo={mensagens.entrada.mostrarSenha} selecionado={mostrar} desativado={ocupado} acao={() => setMostrar((v) => !v)} />} />
        <Text style={estilos.legenda}>{m.dicaSenha}</Text>
        <Campo rotulo={m.confirmarSenha} testID="cadastro-confirmacao" value={confirmacao} onChangeText={(v) => { setConfirmacao(v); setErro(undefined); }}
          secureTextEntry={!mostrar} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" maxLength={256}
          editable={!ocupado} returnKeyType="go" onSubmitEditing={concluir} />
        {/* Fita, ações de texto (pedido do Miguel, 28/11): as duas ações de texto numa linha centrada que quebra. */}
        <View style={estilos.acoesTexto}>
          <Botao plano variante="texto" testID="cadastro-reenviar" rotulo={espera ? m.aguarde(espera) : m.reenviar} desativado={ocupado || espera > 0} acao={enviar} />
          <Botao plano variante="texto" testID="cadastro-trocar-email" rotulo={m.trocarEmail} desativado={ocupado}
            acao={() => { setEtapa('email'); setCodigo(''); setDoLink(null); setErro(undefined); }} />
        </View>
      </>}
      {erro && <EstadoErro mensagem={erro} foco />}
      {/* Fita: o picote separa o canhoto (política e "Já tenho conta"); a ação principal fica no rodapé fixo do app. */}
      <Picote recuo={20} />
      <Text style={estilos.legenda}>{m.avisoIdade}</Text>
      {/* O canhoto junto e compacto (pedido do Miguel, 28/11): a política e "Já tenho conta" numa linha que quebra, como
          ações de texto comuns com o papel de link. */}
      <View style={estilos.acoesTexto}>
        {politica && <Botao plano variante="texto" papel="link" testID="cadastro-politica" rotulo={m.politica} acao={() => abrirNoNavegador(politica)} />}
        <Botao plano variante="texto" papel="link" testID="cadastro-ja-tenho-conta" rotulo={mensagens.acesso.jaTenhoConta} desativado={ocupado} acao={voltar} />
      </View>
    </View>
    </Sobe>
  </Tela>;
}

/** O tracejado de 2 na tinta ao lado do "ou", em SVG (o tracejado de um lado só não é confiável no iOS). */
function Tracejado() {
  return <View style={visual.linha}><Svg width="100%" height={2}><Line x1="0" y1="1" x2="100%" y2="1" stroke={cores.tinta} strokeWidth={2} strokeDasharray="6 5" /></Svg></View>;
}

const visual = StyleSheet.create({
  divisor: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  linha: { flex: 1, height: 2 },
  apple: { width: '100%', height: 52 },
  // Fita: o cartão é um ingresso (bilhete com respiro de 20); o símbolo, contorno de 2 na tinta sobre a lavanda (#E9E7FF,
  // a --lavanda da web); o aviso, tracejado de 1,5 na tinta sobre o papel (.recuperar-simbolo e .recuperar-aviso da web).
  ingresso: { padding: 20, marginTop: 8 },
  simbolo: { width: 56, height: 56, borderRadius: 18, borderWidth: 2, borderColor: cores.tinta, backgroundColor: '#E9E7FF', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  aviso: { padding: 14, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: cores.tinta, backgroundColor: cores.papel },
});
