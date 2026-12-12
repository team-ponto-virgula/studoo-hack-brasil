export const linhasDoTitulo = ['Seu caderno', 'vira lição.'] as const;

export const textos = {
  pagina: {
    titulo: `Studoo — ${linhasDoTitulo.join(' ')}`,
    descricao: 'Estude grátis pelo celular. A IA do Studoo cria lições a partir de uma foto do caderno, PDF ou tema. Resolva uma questão com o Stu sem criar conta.',
  },
  pular: 'Pular para o conteúdo',
  cabecalho: { entrar: 'Entrar', abrir: 'Abrir o Studoo', instalar: 'Instalar', comecar: 'Experimentar grátis' },
  visitante: 'Experimentar sem conta',
  /** O mesmo convite no cabeçalho fixo do celular, onde "sem conta" não cabe ao lado de "Entrar" (#156). */
  visitanteCurto: 'Experimentar',
  visitanteIndisponivel: 'Entrar',
  heroi: {
    titulo: linhasDoTitulo.join(' '),
    subtitulo: 'Estuda sozinho pelo celular? Envie uma foto do caderno, um PDF ou só o assunto. A IA do Studoo cria exercícios e explica de outro jeito quando você erra.',
    /** O que o Stu diz ao lado do título: é ele quem recebe a pessoa. */
    ola: 'Oi! Eu sou o Stu.',
    /** As três entradas do Studoo, nas fichas que flutuam ao lado do Stu. */
    entradas: ['Foto do caderno', 'PDF ou documento', 'Só o assunto'],
    comecar: { selo: 'Começar', rotulo: 'Veja uma lição nascer' },
  },
  acoes: {
    android: {
      rotulo: 'Baixar para Android',
      /** Começa pelo texto visível (WCAG 2.5.3) e diz, a quem usa leitor de tela, o que o botão é. */
      rotuloLeitor: 'Baixar para Android, versão de teste do Studoo',
      apoio: (tamanho: string | null) => (tamanho
        ? `Versão de teste para Android 7 ou mais novo, com ${tamanho}. O arquivo instala direto, sem loja.`
        : 'Versão de teste para Android 7 ou mais novo. O arquivo instala direto, sem loja.'),
      baixando: 'Baixando…',
      comoInstalar: 'Abra o arquivo baixado para instalar. Se o Android pedir, permita instalar apps deste navegador.',
    },
    iphoneEmBreve: {
      rotulo: 'Usar no iPhone agora',
      rotuloLeitor: 'Usar no iPhone agora, o Studoo na Tela de Início',
      apoio: 'Adicione o Studoo pelo Safari para abrir pela Tela de Início.',
      disponibilidade: 'O convite público do TestFlight ainda não está disponível.',
    },
    /** O iPad (o app nativo é só de iPhone, supportsTablet: false): o caminho é sempre a Tela de Início pelo Safari, também depois do TestFlight. */
    ipad: {
      rotulo: 'Usar no iPad agora',
      rotuloLeitor: 'Usar no iPad agora, o Studoo na Tela de Início',
      apoio: 'No iPad, o Studoo fica na Tela de Início e abre em tela cheia, como um app.',
    },
    iphoneTestflight: {
      rotulo: 'Instalar no iPhone',
      rotuloLeitor: 'Instalar no iPhone, pelo TestFlight',
      apoio: 'Versão de teste pelo TestFlight, o app de testes da Apple.',
    },
    computador: {
      instalarNoCelular: 'Instalar no celular',
    },
  },
  qr: {
    titulo: 'Instale no celular',
    alt: 'Código QR para baixar o Studoo no celular',
    legenda: 'Aponte a câmera do celular',
    arquivo: (tamanho: string | null) => (tamanho ? `Baixar o arquivo para Android (${tamanho})` : 'Baixar o arquivo para Android'),
    conviteIphone: 'Abrir convite do TestFlight',
  },
  /** A página /baixar: os dois cartões (Android e iPhone), o QR de cada um no computador e a saída sem instalar. */
  baixar: {
    titulo: 'Baixe o Studoo',
    subtitulo: 'Escolha o seu celular. A versão de teste é gratuita.',
    tituloMeta: 'Baixar o Studoo',
    descricao: 'Baixe o Studoo no Android (APK, sem loja) ou no iPhone (convite do TestFlight) e estude com trilhas curtas montadas a partir do seu material.',
    android: 'Android',
    iphone: 'iPhone',
    ipad: 'iPad',
    seuAparelho: 'Seu aparelho',
    /** Os passos do TestFlight com o nome do botão desta página. */
    testflightPassos: [
      'Instale o TestFlight, o app de testes da Apple, pela App Store.',
      'Toque em “Abrir convite do TestFlight”, nesta página.',
      'No TestFlight, toque em Instalar e abra o Studoo.',
    ],
    /** No computador o QR fica embaixo dos passos, dentro do cartão (na página de apresentação ele fica ao lado). */
    androidNoComputador: [
      'Aponte a câmera do Android para o código abaixo.',
      'Toque no link que aparecer e abra o arquivo baixado. Se o Android pedir, permita instalar deste navegador.',
      'Abra o Studoo e entre com a sua conta, ou experimente sem conta.',
    ],
    testflightNoComputador: [
      'Instale o TestFlight, o app de testes da Apple, pela App Store.',
      'Aponte a câmera do iPhone para o código abaixo e abra o convite.',
      'No TestFlight, toque em Instalar e abra o Studoo.',
    ],
    iphoneNoComputador: [
      'Leia o código abaixo com a câmera do iPhone. Na página que abrir no Safari, toque em “Usar no iPhone agora”.',
      'Toque em Compartilhar e escolha “Adicionar à Tela de Início”.',
      'Toque em Adicionar. O Studoo fica com os seus apps.',
    ],
    qrAndroid: 'Código QR para baixar o Studoo no Android',
    qrIphone: 'Código QR para abrir o Studoo no iPhone',
    passos: 'Como instalar',
    semInstalar: 'Prefere não instalar?',
    politica: 'Política de privacidade',
  },
  folhaIphone: {
    titulo: 'Use o Studoo no iPhone hoje',
    tituloIpad: 'Use o Studoo no iPad hoje',
    texto: 'Abra o app pelo botão abaixo. No Safari, siga estes passos para adicioná-lo à Tela de Início.',
    foraDoSafari: 'Copie o endereço do app e abra-o no Safari para adicionar à Tela de Início.',
    passos: [
      'Com o app aberto, toque em Compartilhar na barra do Safari.',
      'Escolha “Adicionar à Tela de Início”.',
      'Toque em Adicionar. O Studoo fica com os seus apps.',
    ],
    entendi: 'Entendi',
    abrirApp: 'Abrir o app para adicionar',
    fechar: 'Fechar',
  },
  /** O nome que o leitor de tela ouve antes de cada fala do Stu. */
  falaDoStu: 'O Stu diz: ',
  trilha: {
    rotulo: 'Paradas desta página',
    menu: 'Menu de navegação',
    parada: (numero: number, total: number) => `Parada ${numero} de ${total}`,
  },
  /**
   * A página é uma trilha: cada parada é uma região do mundo do Studoo (as mesmas do mapa do app) e mostra um momento de uma lição só, a de frações,
   * do caderno à chegada. `atalho` é o nome curto da trilha do cabeçalho; `lugar`, o nome da região no marco; `fala`, o que o Stu diz ali.
   */
  paradas: [
    {
      id: 'material', regiao: 'floresta', atalho: 'Como funciona', lugar: 'Floresta das Anotações',
      titulo: 'De onde veio essa explicação?',
      linha: 'O Studoo procura o trecho citado na página do seu arquivo. Se não encontrar, ele avisa. Confira um exemplo com o material que usamos no teste.',
      fala: 'Toque no [1] e confira o trecho no seu material.',
    },
    {
      id: 'ponte', regiao: 'lago', atalho: 'Lição interativa', lugar: 'Lago da Ponte',
      titulo: 'Errar não tira ponto. Vira ponte.',
      linha: 'O Stu explica a mesma ideia por outro caminho, em 3 passos curtos, e você tenta de novo.',
      fala: 'Eu também erro. Por isso ando com tábuas na mochila.',
    },
    {
      id: 'ensinar', regiao: 'montanhas', atalho: 'Ensine ao Stu', lugar: 'Pico do Entendi',
      titulo: 'Entendeu? Ensine ao Stu.',
      linha: 'Conte ao Stu o que entendeu. Ele mostra o que fez sentido e o que vale revisar.',
      fala: 'Me explica como se eu tivesse faltado na aula.',
    },
    {
      id: 'assuntos', regiao: 'vila', atalho: 'Assuntos', lugar: 'Vila dos Assuntos',
      titulo: 'O que você quer aprender?',
      linha: 'Comece por uma ideia pronta ou escreva a sua.',
      fala: 'Já estudei violão, frações e receita de bolo. Qual é o seu?',
    },
    {
      id: 'baixar', regiao: 'nuvens', atalho: 'Baixar app', lugar: 'Acima das Nuvens',
      titulo: 'Leve o Stu no celular',
      linha: 'Com uma conta, a sua trilha é a mesma no site e no app. Você continua de onde parou.',
      fala: 'Me leva no bolso?',
    },
  ],
  material: {
    le: 'O Studoo lê',
    formatos: ['Foto', 'PDF', 'DOCX', 'CSV'],
    ouAssunto: 'ou só o assunto',
    anotacao: {
      legenda: 'Material do teste · página 1',
      titulo: 'Frações',
      /** A frase marcada é a que a lição cita em [1]. */
      marcada: 'O número de baixo, chamado denominador, indica em quantas partes iguais o inteiro foi dividido. O número de cima, chamado numerador, indica quantas dessas partes foram consideradas.',
    },
    vira: 'vira',
    licao: {
      legenda: 'Explicação adaptada para a demonstração. A citação vem do arquivo original.',
      selo: 'Conceito',
      titulo: 'O que uma fração representa',
      quem: 'O Stu explica',
      texto: 'Divida uma barra de chocolate em 6 pedaços iguais. Se você pegar 2, pegou 2/6 da barra. O 6 conta todos os pedaços e o 2 conta os que você pegou.',
      baseado: 'Baseado no seu material',
      fonte: 'Fonte do seu material',
      origem: 'Página 1',
    },
    noApp: {
      legenda: 'No app, com um PDF de verdade',
      alt: 'Lição de fotografia no Android com a explicação do Stu e a referência [1] ao material usado',
      pdf: { rotulo: 'Abrir PDF de exemplo', rotuloLeitor: 'Abrir PDF de exemplo em nova aba' },
    },
  },
  ponte: {
    selo: 'Sua vez',
    pergunta: 'Que fração do retângulo está pintada?',
    figura: 'Retângulo dividido em oito partes iguais. Três estão pintadas com listras.',
    escolha: 'Escolha uma resposta.',
    respostas: [
      { fracao: '3/5', nome: 'três quintos', pista: 'O número de baixo conta o retângulo inteiro. Inclua as partes pintadas e as partes em branco.' },
      { fracao: '3/8', nome: 'três oitavos', pista: 'Três das oito partes iguais estão pintadas. Essa parte do retângulo é três oitavos.' },
      { fracao: '5/8', nome: 'cinco oitavos', pista: 'Você encontrou a parte em branco. Para achar a parte pintada, conte só os pedaços com listras.' },
    ],
    certa: '3/8',
    acerto: 'Mandou bem! ',
    pista: 'Uma pista do Stu. ',
    /** A ponte do reforço, como no app: de onde a pessoa travou, três tábuas, de volta ao exercício. */
    outroJeito: 'Outro jeito de entender',
    ondeTravou: 'Onde travou',
    exercicio: 'Exercício',
    passos: [
      'Pense numa barra de chocolate com 8 quadradinhos iguais.',
      'O número de baixo conta a barra inteira: 8.',
      'O de cima conta só os pedaços que você separou.',
    ],
    passosPorErro: {
      '3/5': [
        'Imagine uma caixa com 3 lápis azuis e 5 amarelos.',
        'Para saber quantos lápis há na caixa, some os dois grupos.',
        'Na fração de lápis azuis, coloque 3 em cima e o total embaixo.',
      ],
      '5/8': [
        'Imagine uma pizza com 8 fatias iguais. Sobraram 5.',
        'Para descobrir quantas fatias foram comidas, tire as 5 que sobraram do total.',
        'Escreva quantas foram comidas em cima e mantenha o 8 embaixo.',
      ],
    },
    /** Dito junto da pista (o leitor de tela ouve onde está o reforço). */
    vejaAPonte: 'Logo abaixo, o Stu montou outro jeito de entender.',
    tenteDeNovo: 'Agora volte ao retângulo e tente de novo.',
    atravessou: 'O Stu atravessou a ponte com você.',
    /** O que o Stu diz ao lado do lago quando a ponte muda (no começo vale a fala da parada). */
    falas: { montada: 'Três tábuas e a gente chega do outro lado.', atravessada: 'Chegamos! Errar fazia parte do caminho.' },
    verPonte: 'Ver a ponte mesmo assim',
    dePrimeira: 'De primeira! Se errasse, o Stu montaria uma ponte de 3 passos.',
    seguir: 'Ensinar ao Stu',
    refazer: 'Refazer',
    semScript: { resumo: 'Ver a resposta', texto: 'Três das oito partes estão pintadas. A resposta é 3/8.' },
    noApp: { legenda: 'No app, a ponte é assim', alt: 'A ponte do Studoo: outro jeito de entender, em 3 passos' },
  },
  ensinar: {
    seguir: 'Escolher meu assunto',
    legenda: 'Escolha uma explicação de exemplo',
    explicacoes: [
      {
        rotulo: 'Com exemplo',
        texto: 'O número de baixo é em quantas partes iguais o inteiro foi dividido. O de cima é quantas eu peguei. Numa pizza de 8 fatias, 3 fatias são 3/8.',
        fezSentido: ['Você disse o que cada número conta.', 'Você usou um exemplo, e isso ajuda a lembrar.'],
        revisar: ['Nenhuma ideia importante ficou de fora.'],
      },
      {
        rotulo: 'Bem curta',
        texto: 'Fração é um número em cima do outro.',
        fezSentido: ['Você lembrou que a fração tem dois números.'],
        revisar: ['Faltou dizer o que cada número conta.', 'Um exemplo ajuda: tente com uma pizza ou uma barra de chocolate.'],
      },
    ],
    vazio: 'Escolha uma explicação e veja o que o Stu responde.',
    ouvindo: 'O Stu está ouvindo…',
    fezSentido: 'O que fez sentido',
    revisar: 'O que revisar',
    aviso: 'Aqui, as respostas são exemplos. No app, você pode explicar por texto ou voz.',
    noApp: { legenda: 'No app, o retorno do Stu', alt: 'O retorno do Stu à sua explicação' },
  },
  assuntos: {
    noApp: { legenda: 'É assim que a trilha chega no app', alt: 'Tela do Studoo com a trilha pronta' },
  },
  sincronia: {
    selo: 'Progresso salvo agora',
    /** A aba da janela de navegador: o nome do site, sem endereço inventado. */
    janelaAba: 'Studoo',
    janelaAlt: 'A mesma trilha no site, aberta no navegador do computador',
    celularAlt: 'O mapa da trilha no app',
  },
  ampliar: { app: 'Ampliar tela do app', site: 'Ampliar tela do site', tituloApp: 'Tela do app', tituloSite: 'Tela do site' },
  s3: {
    lista: 'Ideias para começar',
    campo: 'Seu assunto de estudo',
    exemplo: 'Ex.: astronomia',
  },
  s4: {
    abas: 'Escolha o seu aparelho',
    android: {
      aba: 'Android',
      passos: [
        'Toque em “Baixar para Android”.',
        'Abra o arquivo baixado. Se o Android pedir, permita instalar deste navegador.',
        'Abra o Studoo e entre com a sua conta, ou experimente sem conta.',
      ],
      /** No computador, com o cartão do QR ao lado (spec 18, seção 3): os passos falam do celular, e o botão "Baixar para Android" não existe ali. */
      passosNoComputador: [
        'Aponte a câmera do Android para o código ao lado.',
        'Toque no link que aparecer e abra o arquivo baixado. Se o Android pedir, permita instalar deste navegador.',
        'Abra o Studoo e entre com a sua conta, ou experimente sem conta.',
      ],
    },
    /** A aba do iOS para quem está num iPad: os passos da Tela de Início. */
    ipad: { aba: 'iPad' },
    iphone: {
      aba: 'iPhone',
      testflightPassos: [
        'Instale o TestFlight, o app de testes da Apple, pela App Store.',
        'Toque em “Instalar no iPhone”, nesta página.',
        'No TestFlight, toque em Instalar e abra o Studoo.',
      ],
      /** No computador, antes do TestFlight (spec 18, seção 3): o QR leva o iPhone à página, no Safari, e dali à Tela de Início. */
      passosNoComputador: [
        'Leia o código com a câmera do iPhone. No Safari, toque em “Abrir o app para adicionar”.',
        'Toque em Compartilhar e escolha “Adicionar à Tela de Início”.',
        'Toque em Adicionar. O Studoo fica com os seus apps.',
      ],
      /** No computador, com o TestFlight (spec 18, seção 3). */
      testflightPassosNoComputador: [
        'Instale o TestFlight, o app de testes da Apple, pela App Store.',
        'Aponte a câmera do iPhone para o código ao lado e abra o convite.',
        'No TestFlight, toque em Instalar e abra o Studoo.',
      ],
    },
  },
  s5: { lugar: 'Chegada', titulo: 'Qual vai ser a sua primeira lição?' },
  s6: {
    linha: 'Feito para o Hack Brasil 2026, trilha Acesso à educação.',
    codigo: 'Código no GitHub',
    privacidade: 'Política de privacidade',
    suporte: 'Suporte',
  },
} as const;
