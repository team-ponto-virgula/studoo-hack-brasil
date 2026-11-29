import { useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, StyleSheet, Text, View } from 'react-native';
import { Icone } from './icone';
import { cores } from './tema';
import { Picote } from './fita';
import { Marcado, Sobe, estilosContas } from './fita-contas';
import { criarClienteNativo } from './api-nativa';
import { esquecerEmailDoCodigo, lembrarEmailDoCodigo } from './codigo-do-link';
import { Botao, BotaoIcone, Campo, EstadoErro, Tela, Titulo, estilos } from './interface';
import { mensagemDeErro, mensagens } from './mensagens';
import { ouvirVoltar } from './voltar';
import { BotaoPrecisaDeAjuda } from './seguranca';

const m = mensagens.acesso;
/** Pelo botão do e-mail (link universal ou App Link), a tela já abre no passo da nova senha, com o código do link. */
export function RecuperarAcesso({ emailInicial, codigoInicial, voltar }: { emailInicial: string; codigoInicial?: string; voltar: () => void }) {
  const [etapa, setEtapa] = useState<'email' | 'codigo' | 'pronto'>(codigoInicial ? 'codigo' : 'email');
  const [email, setEmail] = useState(emailInicial);
  const [codigo, setCodigo] = useState(codigoInicial ?? '');
  /** O código veio do link do e-mail: com o e-mail lembrado neste aparelho ou sem ele. */
  const [doLink, setDoLink] = useState<'com-email' | 'sem-email' | null>(codigoInicial ? (emailInicial ? 'com-email' : 'sem-email') : null);
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [erro, setErro] = useState<string>();
  const [ocupado, setOcupado] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [espera, setEspera] = useState(0);
  const emCurso = useRef(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const evento = ouvirVoltar(() => { if (!emCurso.current) voltar(); return true; });
    return () => evento.remove();
  }, [voltar]);
  useEffect(() => {
    if (!espera) return;
    const timer = setTimeout(() => setEspera(s => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(timer);
  }, [espera]);
  function emailValido() { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()); }
  async function executar(acao: () => Promise<void>) {
    if (emCurso.current) return;
    emCurso.current = true; setOcupado(true); setErro(undefined); Keyboard.dismiss();
    try { await acao(); } catch (e) { setErro(mensagemDeErro(e)); }
    finally { emCurso.current = false; setOcupado(false); }
  }
  function enviar() {
    if (!emailValido()) { setErro(m.emailInvalido); return; }
    void executar(async () => {
      await criarClienteNativo().recuperarSenha(email.trim(), true);
      void lembrarEmailDoCodigo(email.trim());
      setEtapa('codigo'); setEnviado(true); setEspera(60); setDoLink(null);
    });
  }
  function salvar() {
    if (!emailValido()) { setErro(m.emailInvalido); return; }
    if (!/^\d{6}$/.test(codigo)) { setErro(m.codigoInvalido); return; }
    if (senha.length < 8 || senha.length > 256) { setErro(m.senhaInvalida); return; }
    if (senha !== confirmacao) { setErro(m.senhasDiferentes); return; }
    void executar(async () => {
      await criarClienteNativo().redefinirSenha(email.trim(), codigo, senha, true);
      void esquecerEmailDoCodigo();
      setSenha(''); setConfirmacao(''); setCodigo(''); setEtapa('pronto');
    });
  }
  return <Tela pagina={`recuperar-${etapa}`} acoes={<Botao variante="texto" compacto rotulo={mensagens.voltar} desativado={ocupado} acao={voltar} />}
    rodape={<Botao rotulo={etapa === 'pronto' ? m.entrar : etapa === 'email' ? ocupado ? m.enviando : m.enviar : ocupado ? m.salvando : m.salvar}
      testID="recuperar-enviar" ocupado={ocupado} carregando={ocupado} acao={etapa === 'pronto' ? voltar : etapa === 'email' ? enviar : salvar} />}>
    <Sobe estilo={[estilosContas.bilhete, visual.ingresso]}>
    <View style={visual.simbolo} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Icone nome={etapa === 'pronto' ? 'check' : 'cadeado'} tamanho={28} cor={cores.tinta} /></View>
    <Titulo key={etapa} foco><Marcado texto={etapa === 'pronto' ? m.sucesso : m.recuperar} /></Titulo>
    <Text style={estilos.introducao}>{etapa === 'pronto' ? m.sucessoTexto : etapa === 'email' ? m.instrucao : m.validade}</Text>
    {etapa !== 'pronto' && <View style={{ gap: 20, marginTop: 24 }}>
      <Campo rotulo={m.email} testID="recuperar-email" value={email} onChangeText={v => { setEmail(v); setEnviado(false); setErro(undefined); }}
        autoCapitalize="none" keyboardType="email-address" autoComplete="email" maxLength={254} editable={!ocupado} />
      {enviado && <Text accessibilityLiveRegion="polite" style={[estilos.texto, visual.aviso]}>{m.enviado}</Text>}
      {doLink && <Text testID="recuperar-do-link" accessibilityLiveRegion="polite" style={[estilos.texto, visual.aviso]}>
        {doLink === 'com-email' ? m.codigoDoLink : m.codigoDoLinkSemEmail}</Text>}
      {etapa === 'codigo' && <>
        <Campo rotulo={m.codigo} testID="recuperar-codigo" value={codigo} onChangeText={v => { setCodigo(v.replace(/\D/g, '')); setErro(undefined); }}
          keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" maxLength={6} editable={!ocupado} />
        <Campo rotulo={m.novaSenha} testID="recuperar-senha" value={senha} onChangeText={setSenha} secureTextEntry={!mostrar}
          autoCapitalize="none" autoCorrect={false} autoComplete="new-password" maxLength={256} editable={!ocupado}
          acessorio={<BotaoIcone icone={mostrar ? 'olhoFechado' : 'olho'} rotulo={mensagens.entrada.mostrarSenha} selecionado={mostrar} desativado={ocupado} acao={() => setMostrar(v => !v)} />} />
        <Text style={estilos.legenda}>{m.dicaSenha}</Text>
        <Campo rotulo={m.confirmarSenha} testID="recuperar-confirmacao" value={confirmacao} onChangeText={setConfirmacao}
          secureTextEntry={!mostrar} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" maxLength={256} editable={!ocupado} />
      </>}
      {/* Fita: o picote separa o canhoto; a ação principal fica no rodapé fixo do app. */}
      <Picote recuo={20} />
    </View>}
    {erro && <EstadoErro mensagem={erro} foco />}
    {/* O canhoto junto e compacto (pedido do Miguel, 28/11): a ação da etapa e o suporte (spec 14) numa linha que quebra. */}
    <View style={[estilos.acoesTexto, etapa !== 'pronto' && { marginTop: 8 }]}>
      {etapa === 'email' ? <Botao plano variante="texto" rotulo={m.tenhoCodigo} desativado={ocupado} acao={() => { setEtapa('codigo'); setErro(undefined); }} />
        : etapa === 'codigo' ? <Botao plano variante="texto" rotulo={espera ? m.aguarde(espera) : m.reenviar} desativado={ocupado || espera > 0} acao={enviar} /> : null}
      <BotaoPrecisaDeAjuda desativado={ocupado} testID="recuperar-ajuda" />
    </View>
    </Sobe>
  </Tela>;
}

const visual = StyleSheet.create({
  // Fita: o cartão é um ingresso (bilhete com respiro de 20); o símbolo, contorno de 2 na tinta sobre a lavanda (#E9E7FF,
  // a --lavanda da web); o aviso, tracejado de 1,5 na tinta sobre o papel (.recuperar-simbolo e .recuperar-aviso da web).
  ingresso: { padding: 20, marginTop: 8 },
  simbolo: { width: 56, height: 56, borderRadius: 18, borderWidth: 2, borderColor: cores.tinta, backgroundColor: '#E9E7FF', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  aviso: { padding: 14, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: cores.tinta, backgroundColor: cores.papel },
});
