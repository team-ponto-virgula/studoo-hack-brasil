import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import vm from 'node:vm';
import * as react from 'react';
import * as jsx from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { ErroStudoo } from '@studoo/contratos';

const compilar = async (caminho) =>
  ts.transpileModule(
    await readFile(new URL(`../${caminho}`, import.meta.url), 'utf8'),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
      },
    },
  ).outputText;
const textos = { exports: {} };
vm.runInNewContext(
  await compilar('packages/contratos/src/experiencia.ts'),
  textos,
);
const mensagens = textos.exports.mensagens;
// O indicador de passos do "Explique" (spec 16, item 25) é uma função pura do web: entra na caixa de areia como ela é.
const ensinoPassos = { exports: {} };
vm.runInNewContext(await compilar('src/app/ensino-passos.ts'), ensinoPassos);
const fontes = await Promise.all(
  ['src/app/estudio.tsx', 'apps/mobile/src/estudio-adaptativo.tsx'].map(
    compilar,
  ),
);
const fonteGravacao = await compilar('apps/mobile/src/gravacao-da-licao.ts');
const fonteFormatos = await compilar('apps/mobile/src/aula-formatos.tsx');
const adiado = () => {
  let resolve;
  let reject;
  const promise = new Promise((r, j) => {
    resolve = r;
    reject = j;
  });
  return { promise, resolve, reject };
};
const esperar = async () => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};

// Exercita handlers e efeitos reais dos componentes, sem câmera ou permissão física.
function montar(nativo, { carregar, permissao, preparar, atividade = () => true, plataforma = 'android', frase, voz = { liberada: false }, largura = 390, ponteConcluida = false,
  extras = {}, componente = 'ApoioDaLicao', clienteExtra = {} } = {}) {
  let cursor = 0;
  const slots = [];
  let efeitos = [];
  let arvore;
  const documento = {
    hidden: false,
    addEventListener() {},
    removeEventListener() {},
  };
  const ouvintes = new Set();
  const appState = {
    currentState: 'active',
    addEventListener(_evento, ouvir) {
      ouvintes.add(ouvir);
      return { remove: () => ouvintes.delete(ouvir) };
    },
    mudar(estado) { this.currentState = estado; ouvintes.forEach(ouvir => ouvir(estado)); },
  };
  const contagem = { construir: 0, gravar: 0, parar: 0, liberar: 0, pontes: 0, ensinos: [] };
  const modos = [];
  const gravador = {
    prepareToRecordAsync: () => preparar?.promise ?? Promise.resolve(),
    record() {
      contagem.gravar++;
    },
    async stop() {
      contagem.parar++;
    },
    release() { contagem.liberar++; },
    uri: 'file:///fala.m4a',
  };
  function construirGravador() {
    contagem.construir++;
    if (!atividade()) throw new Error('The current activity is no longer available');
    return gravador;
  }
  const midia = {
    getTracks: () => [
      {
        stop() {
          contagem.liberar++;
        },
      },
    ],
  };
  const ponte = {
    motivo: 'Reforço novo',
    conceito: 'Uma explicação nova.',
    exemplo: 'Um novo exemplo.',
    simulado: true,
    concluida: ponteConcluida,
    exercicio: {
      tipo: 'multipla_escolha',
      enunciado: 'Outra pergunta',
      opcoes: [
        { id: '0', texto: 'A' },
        { id: '1', texto: 'B' },
      ],
    },
  };
  const cliente = {
    apoioLicao: () =>
      carregar?.promise ??
      Promise.resolve({ erros: 1, ponte: null, ensino: null }),
    criarPonte: async () => {
      contagem.pontes++;
      return { erros: 1, ponte, ensino: null };
    },
    avaliarPonte: async () => ({ correta: true, feedback: 'Acertou', apoio: { erros: 1, ensino: null, ponte: { ...ponte, concluida: true } } }),
    ensinarStu: async (_id, texto) => {
      contagem.ensinos.push(texto);
      return { acertos: ['Ok'], lacuna: 'Nada', pergunta: 'E agora?', proximoPasso: 'Seguir', simulado: true };
    },
    configuracaoAcesso: async () => ({ ia: 'falsa' }),
    privacidade: async () => ({}),
    ...clienteExtra,
  };
  const hooks = {
    useState(initial) {
      const i = cursor++;
      slots[i] ??= {
        valor: typeof initial === 'function' ? initial() : initial,
      };
      return [
        slots[i].valor,
        (v) => {
          slots[i].valor = typeof v === 'function' ? v(slots[i].valor) : v;
        },
      ];
    },
    useRef(initial) {
      const i = cursor++;
      slots[i] ??= { current: initial };
      return slots[i];
    },
    useEffect(fn, deps) {
      const i = cursor++;
      const prev = slots[i];
      if (!prev || deps.some((d, j) => d !== prev.deps[j])) {
        slots[i] = { deps, cleanup: prev?.cleanup };
        efeitos.push(() => {
          slots[i].cleanup?.();
          slots[i].cleanup = fn();
        });
      }
    },
    useMemo(fn, deps) {
      const i = cursor++;
      const prev = slots[i];
      if (!prev || deps.some((d, j) => d !== prev.deps[j])) slots[i] = { deps, valor: fn() };
      return slots[i].valor;
    },
  };
  hooks.useLayoutEffect = hooks.useEffect;
  const jsx = (type, props) => ({ type, props });
  const imports = {
    react: hooks,
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    '@studoo/contratos': {
      CORES_DO_CODIGO: {},
      conferirFala: () => ({ acertos: 1 }),
      ErroStudoo,
      LIMITES_GERACAO: { objetivoMax: 800 },
      LIMITES_ESTUDIO: { arquivoBytes: 5 * 1024 * 1024 },
      estadoInicialVozAoVivo: () => ({ estado: 'pedindo_mic', mudo: false, segundos: 0, limiteSegundos: 180, avisoTempo: false, legendas: [], anuncioSr: '', erro: null }),
      formatarTempoVoz: (s) => `00:${String(s).padStart(2, '0')}`,
      prepararExplicacaoParaAvaliacao: (t) => t,
      textoErroVozAoVivo: () => 'erro',
      // A fala da fórmula marcada (P32): aqui, o próprio texto (a ponte do teste não tem fórmula).
      falarTextoComFormulas: (t) => t,
    },
    './consentimento-ia': { useConsentimentoIa: () => ({ garantir: async () => {} }) },
    './aceite-ia': { pedirAceiteIa: async () => true },
    '@studoo/contratos/privacidade': { consentimentoVigente: () => true },
    '../contratos/cliente-web': { clienteStudooWeb: cliente },
    '../mensagens/pt-BR': { mensagens },
    './mensagens': { mensagens },
    '../ui': { AcaoPrincipal: 'AcaoPrincipal', Botao: 'Botao', Stu: 'Stu' },
    '../ui/rodape-movel': { medirAcaoFixa() {} },
    './estudio.css': {},
    './ponte-reforco': { PonteReforco: 'PonteReforco' },
    // A espera viva (o Stu concentrado e a frase do que ele está fazendo): componente de apresentação, nas duas plataformas.
    '../ui/espera-viva': { EsperaViva: 'EsperaViva' },
    './espera-viva': { EsperaViva: 'EsperaViva' },
    './ensino-passos': ensinoPassos.exports,
    // A fórmula em linha do texto da lição (o objetivo no "Ensine o Stu"): componente de apresentação.
    './texto-com-formulas': { TextoComFormulas: 'TextoComFormulas' },
    'react-native': {
      AccessibilityInfo: { sendAccessibilityEvent() {}, announceForAccessibility() {} },
      Animated: { View: 'View', Value: class { setValue(v) { this.valor = v; } } },
      AppState: appState,
      Platform: { OS: plataforma, select: opcoes => opcoes[plataforma] ?? opcoes.default },
      Text: 'Text',
      TextInput: 'TextInput',
      View: 'View',
      Pressable: 'Pressable',
      ScrollView: 'ScrollView',
      StyleSheet: { create: (x) => x },
      useWindowDimensions: () => ({ width: largura, height: 800 }),
    },
    'expo-file-system': { File: class { async base64() { return 'YQ=='; } } },
    'expo-document-picker': {},
    'expo-image-picker': {},
    'expo-audio': {
      useAudioRecorder: () => hooks.useState(construirGravador)[0],
      AudioModule: { AudioRecorder: construirGravador },
      RecordingPresets: { HIGH_QUALITY: {} },
      requestRecordingPermissionsAsync: () =>
        permissao?.promise ?? Promise.resolve({ granted: true }),
      setAudioModeAsync: async (x) => {
        modos.push(x);
      },
    },
    // Movimento reduzido: a ponte clara troca o cartão do passo na hora (sem Animated.timing).
    './interface': { Botao: 'Botao', Campo: 'Campo', EstadoMensagem: 'EstadoMensagem', LinhaAbrir: 'LinhaAbrir', SeloDemonstracao: 'SeloDemonstracao', estilos: {}, useMovimentoReduzido: () => true },
    // O anel de foco dos botões do app segue :focus-visible (src/foco.ts); aqui, foco sempre visível.
    './foco': { focoVisivel: () => true },
    // Cartão de opção de múltipla escolha, o mesmo da aula (o desafio da ponte usa ele): componente de apresentação.
    './opcao': { Opcao: 'Opcao', letras: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] },
    // O texto com fórmula em linha (a ponte desenha a fórmula marcada): componente de apresentação.
    './texto-com-formulas': { TextoComFormulas: 'TextoComFormulas' },
    // Cenas do app (ponte, Stu aluno, ondas, caderno, página do material): componentes de apresentação, sem handlers.
    './estudio-cenas': {
      FaixaDaPonte: 'FaixaDaPonte', SeloDaPonte: 'SeloDaPonte', StuAluno: 'StuAluno', EtapasDoEnsino: 'EtapasDoEnsino', OndasDoVolume: 'OndasDoVolume',
      CadernoDoStu: 'CadernoDoStu', PaginaDoMaterial: 'PaginaDoMaterial',
    },
    './animacoes': { useAparecer: () => 0, estiloDeEntrada: () => ({}) },
    './tema': { cores: {}, fontes: {} },
    // O controlador da voz ao vivo (web e app): registra a conversa aberta para o teste mandar estados, quedas e o fim.
    './voz-ao-vivo': {
      suporteVozAoVivo: () => false,
      iniciarControladorVozAoVivo: (opcoes) => {
        voz.inicios = (voz.inicios ?? 0) + 1;
        voz.opcoes = opcoes;
        return {
          alternarMudo: () => false,
          encerrar: async () => voz.transcricao ?? '',
          descartar() { voz.descartes = (voz.descartes ?? 0) + 1; },
        };
      },
    },
    // App: as peças visuais da voz ao vivo (componentes de apresentação) e a elegibilidade decidida pelo teste.
    './voz-ao-vivo-painel': {
      EntradaVozAoVivo: 'EntradaVozAoVivo', PrivacidadeVozAoVivo: 'PrivacidadeVozAoVivo', PainelVozAoVivo: 'PainelVozAoVivo',
      provedorDaVozAoVivo: async () => (voz.liberada ? 'openai' : null),
      provedorDaGravacao: async () => null,
    },
    // Web: o toca-sons (os efeitos de gravação e o fundo); aqui só conta as entradas e saídas.
    './sons': {
      tocaSons: {
        tocarEfeito: async (id) => { voz.sons = [...(voz.sons ?? []), id]; },
        entrarEmGravacaoOuVoz() { voz.emGravacao = (voz.emGravacao ?? 0) + 1; },
        sairDeGravacaoOuVoz() { voz.emGravacao = (voz.emGravacao ?? 0) - 1; },
      },
    },
    './preferencias': {
      avisoVozVistoAgora: () => Boolean(voz.avisoVisto),
      lerAvisoVozVisto: async () => Boolean(voz.avisoVisto),
      marcarAvisoVozVisto: async () => { voz.marcado = true; voz.avisoVisto = true; },
    },
  };
  const contexto = {
    exports: {},
    require: (n) => {
      assert.ok(n in imports, n);
      return imports[n];
    },
    document: documento,
    navigator: {
      mediaDevices: {
        getUserMedia: () => permissao?.promise ?? Promise.resolve(midia),
      },
    },
    MediaRecorder: class {
      constructor() {
        contagem.gravar++;
      }
      start() {}
    },
    setInterval: () => 1,
    clearInterval() {},
    setTimeout, clearTimeout,
    requestAnimationFrame: () => 1,
    Blob,
    window: { requestAnimationFrame: () => 1, cancelAnimationFrame() {}, matchMedia: () => ({ matches: true }), setTimeout, clearTimeout },
  };
  const moduloGravacao = { ...contexto, exports: {} };
  vm.runInNewContext(fonteGravacao, moduloGravacao);
  imports['./gravacao-da-licao'] = moduloGravacao.exports;
  vm.runInNewContext(fontes[nativo ? 1 : 0], contexto);
  let falarNoAparelho;
  if (frase) {
    Object.assign(imports, { './estudio-adaptativo': contexto.exports, './icone': {}, './mascote': {}, './fita-aula': { CORES_FITA_AULA: {} }, 'expo-speech': {}, 'expo-router': {}, './api-nativa': {} });
    hooks.createContext = react.createContext;
    falarNoAparelho = vm.runInNewContext(fonteFormatos + '\nFalarNoAparelho', { ...contexto, exports: {} });
  }
  let rodapeEnsino = null;
  let rodapePonte = null;
  const props = {
    cliente,
    licao: { id: 'licao', objetivo: 'Entender a lição', exercicio: {} },
    avaliacao: { correta: false },
    pedidoPonte: 0,
    ...(nativo && { ensinoEmEtapa: true, ultimaResposta: 'A', definirRodapeEnsino: valor => { rodapeEnsino = valor; },
      definirRodapePonte: valor => { rodapePonte = valor; } }),
    ...extras,
  };
  function render() {
    cursor = 0;
    efeitos = [];
    arvore = frase ? falarNoAparelho(frase) : contexto.exports[componente](props);
    efeitos.forEach((f) => f());
    return arvore;
  }
  function buscar(no, nome) {
    if (!no) return null;
    if (Array.isArray(no)) {
      for (const filho of no) {
        const b = buscar(filho, nome);
        if (b) return b;
      }
      return null;
    }
    if (typeof no !== 'object') return null;
    // No app, as linhas de abrir e fechar (LinhaAbrir, como o <summary> da web) também contam como botão.
    if (
      (no.type === 'Botao' || no.type === 'LinhaAbrir') &&
      (no.props.rotulo === nome || no.props.children === nome)
    )
      return no;
    return buscar(no.props?.children, nome);
  }
  function buscarTipo(no, tipo) {
    if (!no) return null;
    if (Array.isArray(no)) {
      for (const filho of no) {
        const b = buscarTipo(filho, tipo);
        if (b) return b;
      }
      return null;
    }
    if (typeof no !== 'object') return null;
    if (no.type === tipo || no.type?.name === tipo) return no;
    return buscarTipo(no.props?.children, tipo);
  }
  function clicar(nome) {
    const b = buscar([arvore, rodapeEnsino, rodapePonte], nome);
    assert.ok(b, `Botão ${nome}`);
    return (b.props.onClick ?? b.props.acao ?? b.props.alternar)();
  }
  function conteudo(no) {
    if (Array.isArray(no)) return no.map(conteudo).join(' ');
    if (typeof no === 'string') return no;
    if (!no || typeof no !== 'object') return '';
    // O texto com fórmula em linha (TextoComFormulas) leva o texto na prop `texto`, não nos filhos.
    if (typeof no.props?.texto === 'string') return [no.props.texto, conteudo(no.props?.children)].join(' ');
    return conteudo(no.props?.children);
  }
  render();
  return {
    render,
    atualizar: (parciais) => { Object.assign(props, parciais); render(); },
    clicar,
    /** O "Ver outro exemplo" do painel de retorno: um pedido novo de reforço. */
    pedirPonte() {
      props.pedidoPonte += 1;
      render();
    },
    botao: (nome) => buscar([arvore, rodapeEnsino], nome),
    desmontar: () => slots.forEach(slot => slot.cleanup?.()),
    tipo: (nome) => buscarTipo(arvore, nome),
    texto: () => conteudo(arvore),
    documento,
    appState,
    contagem,
    modos,
    midia,
  };
}

test('web: a ponte aberta ocupa a etapa inteira e esconde o ensino opcional', async () => {
  const ui = montar(false);
  await esperar();
  ui.render();
  assert.ok(ui.tipo('summary'));
  ui.pedirPonte();
  await esperar();
  ui.render();
  assert.ok(ui.tipo('PonteReforco'));
  assert.equal(ui.tipo('summary'), null);
});

test('web (#206): o rascunho do Ensine ao Stu vem da lição e volta para ela a cada mudança; remontar (voltar uma etapa e avançar) não o apaga', async () => {
  const guardado = [];
  const extras = { avaliacao: null, ensinoDireto: true, rascunhoEnsino: 'WHERE seleciona linhas', aoMudarRascunhoEnsino: (texto) => guardado.push(texto) };
  const ui = montar(false, { extras });
  await esperar();
  ui.render();
  assert.equal(ui.tipo('textarea').props.value, 'WHERE seleciona linhas', 'o campo abre com o rascunho guardado pela lição');
  ui.tipo('textarea').props.onChange({ target: { value: 'WHERE seleciona linhas e >= inclui o limite' } });
  ui.render();
  assert.equal(guardado.at(-1), 'WHERE seleciona linhas e >= inclui o limite', 'cada mudança volta para a lição');
  ui.desmontar();
  const deNovo = montar(false, { extras: { ...extras, rascunhoEnsino: guardado.at(-1) } });
  await esperar();
  deNovo.render();
  assert.equal(deNovo.tipo('textarea').props.value, 'WHERE seleciona linhas e >= inclui o limite');
});

test('web (#206): a aula guarda o rascunho do Ensine ao Stu, passa ao apoio da etapa e o leva no andamento da lição', async () => {
  const aula = await readFile(new URL('../src/app/aula.tsx', import.meta.url), 'utf8');
  assert.match(aula, /<ApoioDaLicao key="ensino" [^>]*rascunhoEnsino=\{rascunhoEnsino\} aoMudarRascunhoEnsino=\{setRascunhoEnsino\}/);
  assert.match(aula, /useState\(\(\) => retomada\?\.rascunhoEnsino \?\? ''\)/);
  assert.match(aula, /\.\.\.\(rascunhoEnsino \? \{ rascunhoEnsino \} : \{\}\)/);
});

for (const nativo of [false, true]) {
  const plataforma = nativo ? 'app' : 'web';
  test(`${plataforma} #321: cada ajuste usa a mesma leitura e respostas antigas ficam sem efeito`, async (t) => {
    const leituras = [];
    const propostas = [];
    const abertas = [];
    const leitura = { id: 'leitura-1', nome: 'Frações · exemplo', paginas: [{ numero: 1, texto: 'Denominador' }],
      leitura: 'demonstracao', expiraEm: new Date(Date.now() + 60_000).toISOString() };
    let objetivo = 'Soma de frações';
    let material = null;
    let ui;
    const abrirPedido = () => montar(nativo, { componente: 'MaterialParaTrilha', extras: {
      ativo: true, material, objetivo, aoMudarMaterial: novo => { material = novo; }, aoMudarObjetivo: novo => { objetivo = novo; },
      onProposta: proposta => abertas.push(proposta),
    }, clienteExtra: {
      materialDemo: async () => {
        const nova = { ...leitura, id: `leitura-${leituras.length + 1}` };
        leituras.push(nova.id);
        return nova;
      },
      proporMaterial: (id, texto) => {
        const espera = adiado();
        propostas.push({ id, texto, ...espera });
        return espera.promise;
      },
      excluirMaterial: async () => null,
    } });
    t.after(() => ui?.desmontar());
    ui = abrirPedido();
    ui.clicar(mensagens.inicio.demo);
    await esperar();
    ui.atualizar({ material });

    for (const novo of ['Equivalência entre frações', 'Frações no caderno']) {
      assert.equal(ui.tipo(nativo ? 'Campo' : 'textarea').props.value, objetivo);
      assert.match(ui.texto(), /Frações · exemplo/);
      ui.clicar(mensagens.estudio.gerar);
      ui.clicar(mensagens.estudio.gerar);
      await esperar();
      propostas.at(-1).resolve({ titulo: 'Trilha' });
      await esperar();
      ui.desmontar();
      ui = abrirPedido();
      const campo = ui.tipo(nativo ? 'Campo' : 'textarea');
      if (nativo) campo.props.onChangeText(novo);
      else campo.props.onChange({ target: { value: novo } });
      ui.atualizar({ objetivo });
    }
    assert.deepEqual(leituras, ['leitura-1']);
    assert.deepEqual(propostas.map(({ id, texto }) => [id, texto]), [
      ['leitura-1', 'Soma de frações'], ['leitura-1', 'Equivalência entre frações'],
    ]);
    assert.equal(abertas.length, 2);

    ui.clicar(mensagens.estudio.gerar);
    await esperar();
    const modoAntigo = propostas.at(-1);
    ui.atualizar({ ativo: false });
    ui.atualizar({ ativo: true });
    modoAntigo.resolve({ titulo: 'Resposta de outro modo' });
    await esperar();
    ui.render();

    ui.clicar(mensagens.estudio.gerar);
    await esperar();
    const textoAntigo = propostas.at(-1);
    objetivo = 'Frações e porcentagens';
    ui.atualizar({ objetivo });
    textoAntigo.resolve({ titulo: 'Resposta de outro objetivo' });
    await esperar();
    ui.render();

    ui.clicar(mensagens.estudio.gerar);
    await esperar();
    const arquivoAntigo = propostas.at(-1);
    ui.clicar(mensagens.estudio.remover);
    await esperar();
    ui.atualizar({ material });
    assert.equal(material, null);
    ui.clicar(mensagens.inicio.demo);
    await esperar();
    ui.atualizar({ material });
    arquivoAntigo.resolve({ titulo: 'Resposta de outro arquivo' });
    await esperar();
    ui.render();
    assert.equal(abertas.length, 2);

    ui.clicar(mensagens.estudio.gerar);
    await esperar();
    assert.equal(propostas.at(-1).id, 'leitura-2');
    propostas.at(-1).reject(new ErroStudoo('nao_encontrado'));
    await esperar();
    ui.atualizar({ material });
    assert.equal(material, null);
    assert.ok(ui.texto().includes(mensagens.estudio.materialIndisponivel));
    assert.equal(ui.tipo(nativo ? 'Campo' : 'textarea').props.value, objetivo);
    assert.equal(nativo ? ui.tipo('BotaoArquivo').props.rotulo : ui.botao(mensagens.inicio.arquivo).props.children, mensagens.inicio.arquivo);
  });
}

test('web: o reforço em preparação, falho, pronto ou reaberto tem um só indicador e a ação do estado', async () => {
  const componentes = { Botao: 'button', Stu: () => null, Icone: () => null };
  const imports = { react, 'react/jsx-runtime': jsx, '../ui': componentes, '../mensagens/pt-BR': { mensagens }, './sons': {}, '../ui/espera-viva': { EsperaViva: () => null } };
  const contexto = { exports: {}, require: nome => imports[nome] };
  vm.runInNewContext(await compilar('src/app/ponte-reforco.tsx'), contexto);
  const base = { ocupado: false, erro: '', feedbackOriginal: '', tentativa: 'normal' };
  const dados = { motivo: 'A palavra descreve uma reação.', conceito: 'É automática.', exemplo: 'O coração acelera.', concluida: false };
  function quadro(props) {
    const html = renderToStaticMarkup(react.createElement(contexto.exports.PonteReforco, { ...base, ...props }));
    assert.equal((html.match(/<ol[ >]/g) ?? []).length, 1);
    assert.equal((html.match(/<li[ >]/g) ?? []).length, 3);
    return html;
  }
  assert.match(quadro({}), /disabled="">Ver exemplo/);
  assert.match(quadro({ erro: 'Tente outra vez.' }), /Tentar de novo/);
  const pronto = quadro({ ponte: dados });
  assert.match(pronto, /aria-current="step"/);
  assert.match(pronto, /Você respondeu “normal”/);
  assert.match(pronto, /A palavra descreve uma reação/);
  assert.doesNotMatch(pronto, /O coração acelera/);
  const reaberta = quadro({ ponte: { ...dados, concluida: true } });
  assert.match(reaberta, /O coração acelera/);
  assert.match(reaberta, /Voltar ao exercício/);
  assert.doesNotMatch(reaberta, /aria-current="step"/);
});

test('app: o pedido de microfone explica a gravação da explicação, a pronúncia e a conversa ao vivo', async () => {
  const { expo } = JSON.parse(await readFile(new URL('../apps/mobile/app.json', import.meta.url), 'utf8'));
  for (const nome of ['expo-audio', 'expo-image-picker']) {
    const texto = expo.plugins.find(plugin => Array.isArray(plugin) && plugin[0] === nome)?.[1].microphonePermission;
    for (const uso of ['explicação', 'pronúncia', 'ao vivo']) assert.ok(texto?.includes(uso), `${nome}: ${uso}`);
  }
});

for (const nativo of [false, true]) {
  const plataforma = nativo ? 'app' : 'web';
  test(`${plataforma}: resposta atrasada não apaga reforço novo; pedido duplicado só gera uma vez`, async () => {
    const carregar = adiado();
    const ui = montar(nativo, { carregar });
    assert.doesNotMatch(ui.texto(), new RegExp(mensagens.estudio.ponte), 'o cartão só aparece quando pedido');
    ui.pedirPonte();
    ui.pedirPonte();
    await esperar();
    ui.render();
    assert.equal(ui.contagem.pontes, 1);
    assert.match(nativo ? ui.texto() : ui.tipo('PonteReforco').props.ponte?.motivo, /Reforço novo/);
    carregar.resolve({ erros: 1, ponte: null, ensino: null });
    await esperar();
    ui.render();
    assert.match(nativo ? ui.texto() : ui.tipo('PonteReforco').props.ponte?.motivo, /Reforço novo/);
  });
  test(`${plataforma}: permissão que chega em segundo plano não inicia microfone`, async () => {
    const permissao = adiado();
    const ui = montar(nativo, { permissao });
    await esperar();
    ui.render();
    ui.clicar(mensagens.estudio.gravar);
    if (nativo) {
      ui.appState.currentState = 'background';
      permissao.resolve({ granted: true });
    } else {
      ui.documento.hidden = true;
      permissao.resolve(ui.midia);
    }
    await esperar();
    assert.equal(ui.contagem.gravar, 0);
    if (!nativo) assert.equal(ui.contagem.liberar, 1);
  });
}
test('Android #202: a lição abre sem Activity, avisa ao gravar e permite escrever ou tentar de novo', async () => {
  let disponivel = false;
  const ui = montar(true, { atividade: () => disponivel });
  await esperar();
  ui.render();
  assert.equal(ui.contagem.construir, 0);
  ui.clicar(mensagens.estudio.gravar);
  await esperar();
  ui.render();
  assert.equal(ui.contagem.construir, 1);
  assert.ok(ui.texto().includes(mensagens.estudio.vozErro));
  assert.equal(ui.tipo('Campo').props.editable, true);
  disponivel = true;
  ui.clicar(mensagens.estudio.gravar);
  await esperar();
  ui.render();
  assert.ok(ui.botao(mensagens.estudio.parar));
  ui.desmontar();
  await esperar();
  assert.equal(ui.contagem.parar, 1);
  assert.equal(ui.contagem.liberar, 1);
  assert.equal(ui.modos.at(-1).allowsRecording, false);
});

test('app: segundo plano durante preparo libera modo de gravação', async () => {
  const preparar = adiado();
  const ui = montar(true, { preparar });
  await esperar();
  ui.render();
  ui.clicar(mensagens.estudio.gravar);
  await esperar();
  ui.appState.currentState = 'background';
  preparar.resolve();
  await esperar();
  assert.equal(ui.contagem.gravar, 0);
  assert.equal(ui.contagem.parar, 1);
  assert.equal(ui.contagem.liberar, 1);
  assert.equal(ui.modos.at(-1).allowsRecording, false);
});

test('iPhone: o Expo continua dono do gravador ao iniciar e parar', async () => {
  const ui = montar(true, { plataforma: 'ios' });
  await esperar();
  ui.render();
  assert.equal(ui.contagem.construir, 1);
  ui.clicar(mensagens.estudio.gravar);
  await esperar();
  ui.render();
  ui.clicar(mensagens.estudio.parar);
  await esperar();
  assert.equal(ui.contagem.gravar, 1);
  assert.equal(ui.contagem.parar, 1);
  assert.equal(ui.contagem.liberar, 0);
  assert.equal(ui.modos.at(-1).allowsRecording, false);
  ui.desmontar();
});

test('Android #202: Falar recupera a Activity, descarta no segundo plano e transcreve a próxima tentativa', async () => {
  let disponivel = false;
  const envios = [];
  const frase = { fala: { texto: 'Hello', idioma: 'en-US' }, transcrever: async dados => { envios.push(dados); return { texto: 'Hello' }; } };
  const ui = montar(true, { atividade: () => disponivel, frase });
  const tocar = async () => { ui.tipo('Chip').props.acao(); await esperar(); ui.render(); };
  assert.equal(ui.contagem.construir, 0);
  await tocar();
  assert.equal(ui.tipo('ResultadoDaFala').props.erro, mensagens.licao.audio.semMicrofone);
  disponivel = true;
  await tocar();
  assert.equal(ui.tipo('Chip').props.rotulo, mensagens.licao.audio.ouvindo);
  ui.appState.mudar('background');
  await esperar();
  ui.appState.mudar('active');
  ui.render();
  assert.equal(ui.contagem.liberar, 1);
  assert.equal(envios.length, 0);
  await tocar();
  await tocar();
  assert.equal(envios.length, 1);
  assert.equal(envios[0].idioma, 'en-US');
  assert.equal(ui.contagem.parar, 2);
  assert.equal(ui.contagem.liberar, 2);
  assert.equal(ui.modos.at(-1).allowsRecording, false);
  ui.desmontar();
});

test('app: a largura decide as linhas do campo e se o motivo da ponte continua nos passos 2, 3 e na vitória', async () => {
  const m = mensagens.estudio;
  for (const largura of [360, 390, 600, 601]) {
    const ui = montar(true, { largura });
    assert.equal(ui.tipo('Campo').props.numberOfLines, largura <= 600 ? 3 : 4);
    assert.ok(ui.botao(m.enviar));
    ui.pedirPonte();
    await esperar();
    ui.render();
    const motivo = m.ponteMotivoResposta('A');
    assert.ok(ui.texto().includes(motivo));
    for (const acao of [m.ponteVerExemplo, m.ponteIrDesafio]) {
      ui.clicar(acao);
      ui.render();
      assert.equal(ui.texto().includes(motivo), largura > 600);
    }
    ui.tipo('Opcao').props.acao();
    ui.render();
    ui.clicar(m.verificar);
    await esperar();
    ui.render();
    assert.ok(ui.texto().includes(m.ponteVencida));
    assert.equal(ui.texto().includes(motivo), largura > 600);
    ui.desmontar();
  }
  const reaberta = montar(true, { largura: 360, ponteConcluida: true });
  reaberta.pedirPonte();
  await esperar();
  reaberta.render();
  assert.ok(reaberta.texto().includes(m.ponteReabertaAviso));
  reaberta.desmontar();
});

for (const nativo of [false, true])
  test(`${nativo ? 'app' : 'web'}: gravação bloqueia requisição de reforço concorrente`, async () => {
    const ui = montar(nativo);
    await esperar();
    ui.render();
    ui.clicar(mensagens.estudio.gravar);
    await esperar();
    ui.render();
    ui.pedirPonte();
    await esperar();
    assert.equal(ui.contagem.pontes, 0, 'o reforço espera a gravação acabar');
    assert.ok(ui.botao(mensagens.estudio.parar));
  });

// ---------- Voz ao vivo no app (spec 08, parte B) ----------
const mv = mensagens.estudio.vozAoVivo;
const estadoVoz = (mudanca) => ({ estado: 'pedindo_mic', mudo: false, segundos: 0, limiteSegundos: 180, avisoTempo: false, legendas: [], anuncioSr: '', erro: null, ...mudanca });

test('app: sem a voz liberada (aparelho ou visitante sem a flag), o Explique fica como antes', async () => {
  const ui = montar(true, { voz: { liberada: false } });
  await esperar();
  ui.render();
  await esperar();
  ui.render();
  assert.equal(ui.tipo('EntradaVozAoVivo'), null);
  assert.equal(ui.tipo('PainelVozAoVivo'), null);
  assert.equal(ui.tipo('EtapasDoEnsino').props.primeira, undefined);
  assert.ok(ui.botao(mensagens.estudio.gravar));
});

test('app: com a voz liberada, entrada → aviso → conversa; queda leva a fala ao campo; encerrar envia ao Stu', async () => {
  const voz = { liberada: true, avisoVisto: false };
  const ui = montar(true, { voz });
  await esperar();
  ui.render();
  await esperar();
  ui.render();
  assert.ok(ui.tipo('EntradaVozAoVivo'), 'cartão "Conversar com o Stu"');
  assert.equal(ui.tipo('EtapasDoEnsino').props.primeira, mv.passoComVoz);

  // Primeira vez: o aviso de privacidade antes; aceitar marca como visto e abre a conversa.
  ui.tipo('EntradaVozAoVivo').props.aoAbrir();
  ui.render();
  assert.ok(ui.tipo('PrivacidadeVozAoVivo'));
  assert.equal(voz.inicios ?? 0, 0);
  ui.tipo('PrivacidadeVozAoVivo').props.aoAceitar();
  ui.render();
  assert.equal(voz.marcado, true);
  assert.equal(voz.inicios, 1);
  assert.ok(ui.tipo('PainelVozAoVivo'));
  assert.equal(ui.tipo('EntradaVozAoVivo'), null);
  // Durante a conversa, o campo, o Gravar e o Enviar esperam, como na web.
  assert.equal(ui.tipo('Campo').props.editable, false);
  assert.equal(ui.botao(mensagens.estudio.gravar).props.desativado, true);
  assert.equal(ui.botao(mensagens.estudio.enviar).props.desativado, true);

  // O estado do controlador chega ao painel e ao Stu.
  voz.opcoes.aoMudar(estadoVoz({ estado: 'ouvindo' }));
  ui.render();
  assert.equal(ui.tipo('PainelVozAoVivo').props.estado.estado, 'ouvindo');
  assert.equal(ui.tipo('StuAluno').props.estado, 'ouvindo');
  assert.equal(ui.tipo('StuAluno').props.fala, mv.estados.ouvindo);
  voz.opcoes.aoMudar(estadoVoz({ estado: 'stu_falando' }));
  ui.render();
  assert.equal(ui.tipo('StuAluno').props.estado, 'falando');

  // A conversa caiu com fala: ela vai para o campo, com o aviso, e a entrada volta.
  voz.opcoes.aoErroFatal('rede', 'O WHERE filtra somente as linhas que cumprem a condição.');
  ui.render();
  assert.equal(ui.tipo('PainelVozAoVivo'), null);
  assert.ok(ui.tipo('EntradaVozAoVivo'));
  assert.equal(ui.tipo('Campo').props.value, 'O WHERE filtra somente as linhas que cumprem a condição.');
  assert.match(ui.texto(), new RegExp(mv.parcialNoCampo));

  // Segunda vez: o aviso já visto vai direto para a conversa; "Encerrar e ver retorno" manda a fala ao Stu.
  voz.transcricao = 'Explicação dita na conversa ao vivo, longa o bastante.';
  ui.tipo('EntradaVozAoVivo').props.aoAbrir();
  ui.render();
  assert.equal(voz.inicios, 2);
  assert.equal(ui.tipo('PrivacidadeVozAoVivo'), null);
  assert.doesNotMatch(ui.texto(), new RegExp(mv.parcialNoCampo), 'o aviso anterior sai');
  ui.tipo('PainelVozAoVivo').props.aoEncerrar();
  await esperar();
  ui.render();
  assert.deepEqual(ui.contagem.ensinos, ['Explicação dita na conversa ao vivo, longa o bastante.']);
  assert.equal(ui.tipo('PainelVozAoVivo'), null);

  // "Prefiro escrever ou gravar" e fechar o Explique descartam a conversa aberta.
  ui.tipo('EntradaVozAoVivo').props.aoAbrir();
  ui.render();
  ui.tipo('PainelVozAoVivo').props.aoTrocar();
  ui.render();
  assert.equal(ui.tipo('PainelVozAoVivo'), null);
  const descartesAntes = voz.descartes ?? 0;
  ui.tipo('EntradaVozAoVivo').props.aoAbrir();
  ui.render();
  ui.desmontar();
  assert.ok((voz.descartes ?? 0) > descartesAntes, 'sair da etapa de ensino desliga a conversa');
});

// Especificidade de um seletor (a, b, c), com :is/:has/:not pelo argumento mais forte e :where zerado.
function especificidade(seletor) {
  const soma = [0, 0, 0];
  let resto = seletor;
  const funcoes = /:(is|has|not|where)\(/g;
  let m;
  while ((m = funcoes.exec(resto))) {
    let nivel = 1;
    let i = m.index + m[0].length;
    for (; i < resto.length && nivel; i++) nivel += resto[i] === '(' ? 1 : resto[i] === ')' ? -1 : 0;
    const dentro = resto.slice(m.index + m[0].length, i - 1);
    if (m[1] !== 'where') {
      const maior = dividirLista(dentro).map(especificidade).sort(compararEspecificidade).at(-1);
      for (let k = 0; k < 3; k++) soma[k] += maior[k];
    }
    resto = `${resto.slice(0, m.index)} ${resto.slice(i)}`;
    funcoes.lastIndex = m.index;
  }
  resto = resto.replace(/\[[^\]]*\]/g, () => { soma[1] += 1; return ' '; });
  resto = resto.replace(/::[\w-]+/g, () => { soma[2] += 1; return ' '; });
  resto = resto.replace(/#[\w-]+/g, () => { soma[0] += 1; return ' '; });
  resto = resto.replace(/[.:][\w-]+/g, () => { soma[1] += 1; return ' '; });
  resto.replace(/(^|[\s>+~])([a-z][\w-]*)/gi, () => { soma[2] += 1; return ' '; });
  return soma;
}
function dividirLista(lista) {
  const partes = [];
  let nivel = 0;
  let atual = '';
  for (const ch of lista) {
    if (ch === '(') nivel++;
    if (ch === ')') nivel--;
    if (ch === ',' && nivel === 0) { partes.push(atual.trim()); atual = ''; } else atual += ch;
  }
  if (atual.trim()) partes.push(atual.trim());
  return partes;
}
const compararEspecificidade = (x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2];

test('desafio da ponte: depois de Verificar, a cor do retorno (errada e certa) vence a da seleção, também na letra', async () => {
  const css = (await readFile(new URL('../src/app/aula.css', import.meta.url), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
  // Regras na ordem do arquivo (as de @media entram no lugar onde aparecem).
  const regras = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    for (const seletor of dividirLista(m[1].trim())) regras.push({ seletor, corpo: m[2], ordem: regras.length });
  }
  const valeNoDesafio = (s) => s.includes('.estudio-desafio') && /\.opcoes\s+label/.test(s);
  const maisForte = (filtro) => regras.filter((r) => valeNoDesafio(r.seletor) && filtro(r))
    .sort((x, y) => compararEspecificidade(especificidade(x.seletor), especificidade(y.seletor)) || x.ordem - y.ordem).at(-1);
  for (const naTecla of [false, true]) {
    const temTecla = (r) => r.seletor.includes('.opcao-tecla') === naTecla && /background/.test(r.corpo);
    const selecao = maisForte((r) => temTecla(r) && r.seletor.includes('input:checked') && !r.seletor.includes('data-retorno'));
    assert.ok(selecao, 'regra da seleção no desafio');
    for (const retorno of ['errada', 'certa']) {
      const regra = maisForte((r) => temTecla(r) && r.seletor.includes(`[data-retorno='${retorno}']`));
      assert.ok(regra, `regra do retorno ${retorno} no desafio${naTecla ? ' (letra)' : ''}`);
      const comparacao = compararEspecificidade(especificidade(regra.seletor), especificidade(selecao.seletor));
      assert.ok(comparacao > 0 || (comparacao === 0 && regra.ordem > selecao.ordem),
        `"${regra.seletor}" perde para "${selecao.seletor}" no desafio da ponte (${retorno}${naTecla ? ', letra' : ''})`);
    }
  }
  // O calculador em si: o :has(input:checked) pesa mais que um atributo sozinho.
  assert.deepEqual(especificidade(":is(.aula-quadro, .estudio-desafio) .opcoes label:has(input:checked)"), [0, 3, 2]);
  assert.deepEqual(especificidade(":is(.aula-quadro, .estudio-desafio) .opcoes label[data-retorno='errada']"), [0, 3, 1]);
});

test('X22: no Ensine ao Stu, abaixo de 20 caracteres o campo diz o mínimo (aria-describedby) e o "Enviar" fica desativado; no mínimo, o aviso some', async () => {
  const fonte = await readFile(new URL('../src/app/estudio.tsx', import.meta.url), 'utf8');
  const aula = await readFile(new URL('../src/app/aula.tsx', import.meta.url), 'utf8');
  const { mensagens } = await import('@studoo/contratos/experiencia');
  assert.equal(mensagens.estudio.minimoExplicacao, 'Escreva pelo menos 20 caracteres.');
  assert.match(fonte, /const abaixoDoMinimo = texto\.trim\(\)\.length < 20;/);
  assert.match(fonte, /id="ensino-texto"[\s\S]{0,400}?aria-describedby=\{abaixoDoMinimo \? 'ensino-minimo' : undefined\}/s, 'o campo aponta o aviso só enquanto ele aparece');
  assert.match(fonte, /\{abaixoDoMinimo && <p id="ensino-minimo" className="estudio-legenda ensino-minimo">\{m\.minimoExplicacao\}<\/p>\}/);
  assert.match(fonte, /const envioDesativado = ensinoOcupado \|\| abaixoDoMinimo;/);
  assert.match(aula, /type="submit" form="ensino-formulario" disabled=\{ocupado \|\| envioEnsino\.desativado\}[\s\S]*?Pular e concluir/,
    'o botão associado ao formulário usa o mesmo limite e precede Pular e concluir');
  // O mesmo mínimo do servidor: 19 caracteres não passam, 20 passam.
  assert.match(await readFile(new URL('../src/servidor/estudio/apoio.ts', import.meta.url), 'utf8'), /explicacao\.trim\(\)\.length < 20/);
});

for (const nativo of [false, true]) {
  test(`${nativo ? 'app' : 'web'} #321: envio no rodapé valida o texto, bloqueia duplicação e permite nova tentativa`, async () => {
    const requests = [];
    let envioWeb;
    const ui = montar(nativo, { extras: {
      avaliacao: null, ensinoDireto: true, aoMudarEnvioEnsino: valor => { envioWeb = valor; },
    }, clienteExtra: {
      ensinarStu: (_id, texto) => {
        const espera = adiado();
        requests.push({ texto, ...espera });
        return espera.promise;
      },
    } });
    const botao = () => ui.botao(mensagens.estudio.enviar);
    const mudar = (valor) => {
      if (nativo) ui.tipo('Campo').props.onChangeText(valor);
      else ui.tipo('textarea').props.onChange({ target: { value: valor } });
      ui.render();
    };
    const enviar = () => {
      if (nativo) return ui.clicar(mensagens.estudio.enviar);
      assert.equal(botao(), null, 'o componente do formulário não repete o envio do rodapé');
      ui.tipo('form').props.onSubmit({ preventDefault() {} });
    };
    mudar(`  ${'a'.repeat(19)}  `);
    assert.ok(ui.texto().includes(mensagens.estudio.minimoExplicacao));
    assert.equal(nativo ? botao().props.desativado : envioWeb.desativado, true);
    enviar();
    assert.equal(requests.length, 0);

    const explicacao = 'a'.repeat(20);
    mudar(`  ${explicacao}  `);
    assert.equal(nativo ? botao().props.desativado : envioWeb.desativado, false);
    assert.ok(!ui.texto().includes(mensagens.estudio.minimoExplicacao));
    enviar();
    enviar();
    assert.equal(requests.length, 1);
    ui.render();
    assert.equal(nativo ? ui.botao(mensagens.estudio.pensando).props.desativado : envioWeb.desativado, true);
    requests[0].reject(new ErroStudoo('rede'));
    await esperar();
    ui.render();
    assert.equal(ui.tipo(nativo ? 'Campo' : 'textarea').props.value, `  ${explicacao}  `);
    assert.equal(nativo ? botao().props.desativado : envioWeb.desativado, false);
    enviar();
    assert.deepEqual(requests.map(p => p.texto), [explicacao, explicacao]);
    requests[1].resolve({ acertos: ['Acertou'], lacuna: 'Nada', pergunta: 'E agora?', proximoPasso: 'Seguir', simulado: true });
    await esperar();
    ui.render();
    assert.equal(nativo ? botao() : envioWeb.visivel, nativo ? null : false);
    assert.ok(nativo ? ui.tipo('CadernoDoStu') : ui.texto().includes('Seguir'));
    ui.desmontar();
  });
}
