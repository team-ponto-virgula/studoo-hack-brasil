/**
 * Poses do Stu por assunto (catálogo fixo, sem imagem gerada por lição): a IA escolhe uma chave para cada lição ao montar a
 * trilha e, quando ela não manda (demos, trilhas antigas, API anterior), a chave sai das palavras da lição e da trilha.
 * A imagem de cada chave é `assunto-<chave>` no catálogo do mascote (assets/mascote/tabela.json, faixa P).
 *
 * As palavras partiram de assets/mascote/originais/assuntos/catalogo.json e foram curadas aqui: saem as genéricas e as
 * curtas ("passos" casava com dança; "lã" vira "la" e casava com "Lá menor") e entram termos de pedidos comuns. Pose nova:
 * o original em assuntos/, o item em tabela.json, a entrada aqui e `npm run mascote:gerar`; tests/assuntos-stu confere.
 */
export const ASSUNTOS_DO_STU = [
  { chave: 'violao', palavras: ['violão', 'guitarra acústica', 'cordas', 'acordes', 'dedilhado', 'ritmo', 'batida', 'guitarra', 'ukulele', 'lá menor', 'acorde'] },
  { chave: 'viagem-idiomas', palavras: ['viagem', 'turismo', 'aeroporto', 'hotel', 'imigração', 'passaporte', 'idioma para viajar'] },
  { chave: 'culinaria', palavras: ['culinária', 'cozinha', 'receita', 'gastronomia', 'cozinhar', 'alimentos', 'arroz', 'feijão', 'ovo', 'temperar', 'bolo', 'receitas', 'cortes de legumes', 'comida', 'restaurante'] },
  { chave: 'fracoes', palavras: ['frações', 'numerador', 'denominador', 'proporção', 'partes do todo', 'frações equivalentes'] },
  { chave: 'contas', palavras: ['aritmética', 'contas', 'adição', 'subtração', 'multiplicação', 'divisão', 'cálculo mental', 'somar', 'subtrair', 'multiplicar', 'dividir', 'tabuada', 'porcentagem', 'números'] },
  { chave: 'geometria', palavras: ['geometria', 'ângulos', 'triângulos', 'círculo', 'construção geométrica', 'polígonos'] },
  { chave: 'graficos', palavras: ['gráficos', 'diagrama de barras', 'visualização de dados', 'estatística descritiva', 'interpretação de dados', 'frequência'] },
  { chave: 'quimica', palavras: ['química', 'misturas', 'reações', 'ácidos', 'laboratório'] },
  { chave: 'biologia', palavras: ['biologia', 'células', 'microscopia', 'organismos', 'microbiologia', 'fotossíntese', 'célula'] },
  { chave: 'fisica', palavras: ['física', 'átomo', 'partículas', 'elétrons', 'física atômica', 'newton', 'leis de newton', 'gravidade', 'movimento uniforme'] },
  { chave: 'astronomia', palavras: ['astronomia', 'estrelas', 'planetas', 'cosmologia', 'observação do céu'] },
  { chave: 'programacao', palavras: ['programação', 'algoritmos', 'software', 'linguagens de programação', 'python', 'javascript', 'typescript', 'html', 'css', 'sql', 'java', 'react', 'git'] },
  { chave: 'historia', palavras: ['história', 'antiguidade', 'idade média', 'cronologia', 'civilizações', 'fontes históricas', 'guerra', 'revolução', 'império', 'brasil colônia'] },
  { chave: 'geografia', palavras: ['geografia', 'cartografia', 'continentes', 'território', 'latitude', 'longitude'] },
  { chave: 'leitura', palavras: ['leitura', 'literatura', 'interpretação de texto', 'romance', 'conto', 'compreensão leitora'] },
  { chave: 'redacao', palavras: ['redação', 'dissertação', 'argumentação', 'produção textual', 'ensaio', 'enem', 'texto dissertativo'] },
  { chave: 'conversa', palavras: ['conversação', 'diálogo', 'oralidade', 'escuta ativa', 'fluência', 'cumprimentar', 'conversar', 'pronúncia', 'apresentar', 'pedir informações'] },
  { chave: 'desenho', palavras: ['desenho', 'artes visuais', 'ilustração', 'aquarela'] },
  { chave: 'fotografia', palavras: ['fotografia', 'câmera', 'enquadramento', 'diafragma', 'retrato'] },
  { chave: 'piano', palavras: ['piano', 'teclado', 'teclas', 'harmonia', 'acordes no piano'] },
  { chave: 'canto', palavras: ['canto', 'voz', 'técnica vocal', 'afinação', 'respiração vocal', 'vocalização'] },
  { chave: 'futebol', palavras: ['futebol', 'chute', 'passe', 'drible', 'gol', 'controle de bola'] },
  { chave: 'corrida', palavras: ['corrida', 'atletismo', 'treino de corrida', 'passada'] },
  { chave: 'meditacao', palavras: ['meditação', 'atenção plena', 'mindfulness', 'respiração', 'relaxamento'] },
  { chave: 'financas', palavras: ['finanças pessoais', 'poupança', 'orçamento', 'investimento', 'reserva financeira', 'juros', 'dinheiro', 'dívida', 'cartão de crédito', 'renda', 'preços'] },
  { chave: 'negocios', palavras: ['negócios', 'empreendedorismo', 'estratégia empresarial', 'administração'] },
  { chave: 'marketing', palavras: ['marketing', 'publicidade', 'campanhas', 'divulgação', 'público-alvo'] },
  { chave: 'ideias', palavras: ['ideias', 'criatividade', 'inovação', 'brainstorming', 'invenção', 'resolução de problemas'] },
  { chave: 'justica', palavras: ['justiça', 'direito', 'jurisprudência', 'ética jurídica', 'legislação', 'direitos', 'constituição', 'leis trabalhistas', 'oab', 'concurso público'] },
  { chave: 'saude', palavras: ['saúde', 'medicina', 'enfermagem', 'exame físico', 'enfermeira'] },
  { chave: 'jardinagem', palavras: ['jardinagem', 'plantio', 'horta', 'cultivo', 'irrigação', 'mudas'] },
  { chave: 'robotica', palavras: ['robótica', 'mecatrônica', 'automação', 'atuadores', 'engrenagens'] },
  { chave: 'xadrez', palavras: ['xadrez', 'tabuleiro', 'aberturas', 'xeque-mate', 'tática enxadrística', 'cavalo'] },
  { chave: 'memoria', palavras: ['memória', 'memorização', 'flashcards', 'revisão espaçada', 'recordação', 'revisão'] },
  { chave: 'prova', palavras: ['prova', 'simulado', 'vestibular', 'gestão do tempo'] },
  { chave: 'direcao', palavras: ['trânsito', 'habilitação', 'volante', 'autoescola', 'dirigir', 'cnh', 'carro', 'baliza', 'motorista', 'direção defensiva'] },
  { chave: 'entrevista', palavras: ['entrevista de emprego', 'recrutamento', 'carreira', 'entrevista comportamental', 'apresentação pessoal'] },
  { chave: 'emocoes', palavras: ['emoções', 'sentimentos', 'empatia', 'inteligência emocional', 'autoconhecimento', 'regulação emocional'] },
  { chave: 'musica', palavras: ['música', 'teoria musical', 'ritmo', 'melodia', 'percepção musical', 'solfejo'] },
  { chave: 'animais', palavras: ['animais', 'zoologia', 'fauna', 'mamíferos', 'comportamento animal', 'animais domésticos'] },
  { chave: 'idiomas', palavras: ['idiomas', 'línguas estrangeiras', 'vocabulário', 'tradução', 'gramática', 'léxico', 'inglês', 'espanhol', 'francês', 'alemão', 'italiano', 'japonês', 'coreano'] },
  { chave: 'natureza', palavras: ['natureza', 'botânica', 'ecologia', 'meio ambiente', 'folhas', 'biodiversidade'] },
  { chave: 'danca', palavras: ['dança', 'coreografia', 'balé', 'expressão corporal', 'dança contemporânea'] },
  { chave: 'economia', palavras: ['economia', 'inflação', 'mercados', 'oferta e demanda', 'macroeconomia', 'microeconomia'] },
  { chave: 'artesanato', palavras: ['artesanato', 'tricô', 'crochê', 'artes manuais', 'tecelagem'] },
  { chave: 'eletronica', palavras: ['eletrônica', 'circuitos', 'semicondutores', 'resistores', 'corrente elétrica'] },
  { chave: 'matematica-algebra', palavras: ['álgebra', 'equações', 'incógnitas', 'expressões algébricas', 'sistemas lineares', 'matemática', 'equação', 'função', 'funções', 'polinômios'] },
  { chave: 'probabilidade', palavras: ['probabilidade', 'aleatoriedade', 'espaço amostral', 'combinatória'] },
  { chave: 'arquitetura', palavras: ['arquitetura', 'urbanismo', 'edificações', 'maquetes', 'projeto arquitetônico', 'plantas baixas'] },
  { chave: 'geologia', palavras: ['geologia', 'rochas', 'minerais', 'cristais', 'tectônica', 'estratigrafia'] },
  { chave: 'costura', palavras: ['costura', 'alfaiataria', 'confecção'] },
  { chave: 'natacao', palavras: ['natação', 'nado livre', 'piscina', 'esportes aquáticos', 'técnica de nado', 'flutuação'] },
  { chave: 'ceramica', palavras: ['cerâmica', 'argila', 'modelagem em barro', 'torno', 'olaria', 'escultura'] },
  { chave: 'cinema', palavras: ['cinema', 'cinematografia', 'direção de cena', 'audiovisual'] },
  { chave: 'seguranca-digital', palavras: ['segurança digital', 'privacidade', 'criptografia', 'autenticação', 'proteção de dados', 'senhas'] },
  { chave: 'paleontologia', palavras: ['paleontologia', 'fósseis', 'dinossauros', 'amonites', 'eras geológicas', 'fossilização'] },
  { chave: 'meteorologia', palavras: ['meteorologia', 'tempo atmosférico', 'precipitação', 'nuvens', 'previsão do tempo'] },
  { chave: 'anatomia', palavras: ['anatomia', 'ossos', 'esqueleto', 'articulações', 'sistema locomotor', 'anatomia humana'] },
  { chave: 'filosofia', palavras: ['filosofia', 'filósofos', 'epistemologia', 'metafísica'] },
  { chave: 'marcenaria', palavras: ['marcenaria', 'madeira', 'carpintaria', 'móveis', 'entalhe', 'ferramentas manuais'] },
  { chave: 'bateria', palavras: ['bateria', 'percussão', 'batida', 'rudimentos', 'compasso', 'baquetas'] },
  { chave: 'violino', palavras: ['violino', 'arco', 'cordas friccionadas', 'orquestra', 'viola de arco', 'música de câmara'] },
  { chave: 'teatro', palavras: ['teatro', 'dramaturgia', 'atuação', 'interpretação cênica', 'improvisação', 'artes cênicas'] },
  { chave: 'origami', palavras: ['origami', 'dobradura', 'arte em papel', 'tsuru', 'vinco', 'papelaria'] },
  { chave: 'design', palavras: ['design gráfico', 'teoria das cores', 'paleta de cores', 'composição visual', 'contraste', 'identidade visual'] },
  { chave: 'edicao-video', palavras: ['edição de vídeo', 'montagem de vídeo', 'pós-produção', 'cortes', 'timeline', 'transições'] },
  { chave: 'podcast', palavras: ['podcast', 'locução', 'produção de áudio', 'gravação', 'rádio', 'entrevista em áudio'] },
  { chave: 'jornalismo', palavras: ['jornalismo', 'notícia', 'reportagem', 'apuração', 'fontes jornalísticas', 'entrevista jornalística'] },
  { chave: 'arqueologia', palavras: ['arqueologia', 'escavação', 'sítio arqueológico', 'artefatos', 'patrimônio', 'cultura material'] },
  { chave: 'oceanografia', palavras: ['oceanografia', 'oceano', 'correntes marinhas', 'marés', 'ambiente marinho', 'ondas'] },
  { chave: 'energia-solar', palavras: ['energia solar', 'energia renovável', 'placas fotovoltaicas', 'radiação solar', 'geração elétrica', 'sustentabilidade energética'] },
  { chave: 'reciclagem', palavras: ['reciclagem', 'resíduos', 'coleta seletiva', 'reutilização', 'economia circular', 'descarte'] },
  { chave: 'matematica-tempo', palavras: ['horas', 'minutos', 'segundos', 'medidas de tempo', 'leitura de relógio', 'duração'] },
  { chave: 'medidas', palavras: ['medidas', 'comprimento', 'unidades de medida', 'conversão de unidades', 'distância', 'metrologia'] },
  { chave: 'gramatica', palavras: ['gramática', 'sintaxe', 'pontuação', 'classes de palavras', 'frases', 'análise sintática'] },
  { chave: 'alfabetizacao', palavras: ['alfabetização', 'consciência fonológica', 'letramento inicial', 'sílabas', 'fonemas', 'pré-leitura'] },
  { chave: 'biblioteconomia', palavras: ['biblioteconomia', 'biblioteca', 'catalogação', 'acervo', 'classificação bibliográfica', 'pesquisa bibliográfica'] },
  { chave: 'pesquisa', palavras: ['pesquisa científica', 'metodologia', 'observação', 'hipóteses', 'investigação', 'revisão de literatura'] },
  { chave: 'calendario', palavras: ['planejamento', 'agenda', 'calendário', 'rotina de estudos', 'cronograma', 'organização do tempo'] },
  { chave: 'logistica', palavras: ['logística', 'estoque', 'transporte', 'distribuição', 'cadeia de suprimentos', 'armazenagem'] },
  { chave: 'construcao', palavras: ['construção civil', 'alvenaria', 'obras', 'edificação', 'materiais de construção', 'técnica construtiva'] },
  { chave: 'hidraulica', palavras: ['hidráulica', 'encanamento', 'pressão', 'vazão', 'tubulações', 'instalações hidráulicas'] },
  { chave: 'aviacao', palavras: ['aviação', 'aeronáutica', 'aerodinâmica', 'voo', 'pilotagem', 'aeronaves'] },
  { chave: 'navegacao', palavras: ['navegação', 'orientação', 'bússola', 'pontos cardeais', 'azimute', 'rumo'] },
  { chave: 'ciclismo', palavras: ['ciclismo', 'bicicleta', 'pedal', 'cicloturismo', 'treinamento ciclístico', 'equilíbrio'] },
  { chave: 'basquete', palavras: ['basquete', 'arremesso', 'drible de basquete', 'rebote', 'quadra', 'basquetebol'] },
  { chave: 'tenis', palavras: ['tênis', 'raquete', 'forehand', 'backhand', 'tênis de quadra'] },
  { chave: 'ioga', palavras: ['ioga', 'yoga', 'ásanas', 'alongamento', 'equilíbrio corporal', 'postura'] },
  { chave: 'nutricao', palavras: ['nutrição', 'alimentação saudável', 'nutrientes', 'dieta', 'grupos alimentares', 'educação alimentar'] },
  { chave: 'odontologia', palavras: ['odontologia', 'dentes', 'saúde bucal', 'higiene oral', 'escovação', 'dentição'] },
  { chave: 'genetica', palavras: ['genética', 'dna', 'hereditariedade', 'genes', 'cromossomos', 'genoma'] },
  { chave: 'magnetismo', palavras: ['magnetismo', 'ímãs', 'campo magnético', 'polos', 'força magnética', 'eletromagnetismo'] },
  { chave: 'optica', palavras: ['óptica', 'luz', 'refração', 'espectro', 'dispersão de luz', 'prismas'] },
  { chave: 'mecanica', palavras: ['mecânica', 'forças', 'roldanas', 'trabalho mecânico', 'máquinas simples', 'polias'] },
  { chave: 'sociologia', palavras: ['sociologia', 'sociedade', 'grupos sociais', 'relações sociais', 'organização social', 'instituições'] },
  { chave: 'banco-de-dados', palavras: ['banco de dados', 'sql', 'tabelas', 'consultas', 'modelagem de dados', 'banco relacional'] },
  { chave: 'redes', palavras: ['redes de computadores', 'internet', 'roteamento', 'wi-fi', 'conectividade', 'protocolos de rede'] },
  { chave: 'computacao', palavras: ['computação', 'hardware', 'processador', 'arquitetura de computadores', 'cpu', 'microprocessadores'] },
  { chave: 'conjuntos', palavras: ['conjuntos', 'união', 'interseção', 'diagrama de venn', 'subconjuntos', 'teoria dos conjuntos'] },
  { chave: 'vulcoes', palavras: ['vulcões', 'vulcanismo', 'magma', 'lava', 'erupção', 'placas tectônicas'] },
  { chave: 'planilhas', palavras: ['planilhas', 'excel', 'tabelas', 'fórmulas de planilha', 'células', 'google sheets'] },
  { chave: 'apresentacoes', palavras: ['apresentações', 'slides', 'oratória', 'seminário', 'palestra', 'comunicação em público'] },
  { chave: 'inteligencia-artificial', palavras: ['inteligência artificial', 'aprendizado de máquina', 'redes neurais', 'modelos de linguagem', 'ia generativa', 'treinamento de modelos', 'rede neural', 'machine learning', 'chatgpt'] },
  { chave: 'psicologia', palavras: ['psicologia', 'cognição', 'aprendizagem', 'comportamento', 'processos mentais', 'neuropsicologia'] },
  { chave: 'eletricidade', palavras: ['eletricidade', 'circuito elétrico', 'corrente', 'tensão', 'condutores', 'pilhas', 'circuito', 'circuitos', 'resistor', 'tensão elétrica'] },
  { chave: 'trigonometria', palavras: ['trigonometria', 'seno', 'cosseno', 'tangente', 'círculo trigonométrico', 'radianos'] },
  { chave: 'logica', palavras: ['lógica', 'raciocínio lógico', 'dedução', 'proposições', 'argumentação lógica', 'resolução de problemas lógicos'] },
  { chave: 'panificacao', palavras: ['panificação', 'pães', 'fermentação natural', 'massa', 'padaria', 'confeitaria básica'] },
  { chave: 'primeiros-socorros', palavras: ['primeiros socorros', 'atendimento de emergência', 'curativos', 'prevenção de acidentes', 'socorrismo', 'cuidados imediatos'] },
  { chave: 'musculacao', palavras: ['musculação', 'treino de força', 'halteres', 'condicionamento físico', 'resistência muscular', 'educação física', 'treino', 'academia', 'hipertrofia'] },
  { chave: 'voleibol', palavras: ['voleibol', 'vôlei', 'manchete', 'levantamento', 'saque de vôlei', 'rodízio'] },
  { chave: 'escalada', palavras: ['escalada', 'montanhismo', 'boulder', 'escalada esportiva', 'agarras', 'atividade de aventura'] },
  { chave: 'astronautica', palavras: ['astronáutica', 'foguetes', 'missões espaciais', 'órbita', 'astronaves', 'engenharia aeroespacial'] },
  { chave: 'cartografia', palavras: ['cartografia', 'mapas', 'escala cartográfica', 'legenda', 'projeções cartográficas', 'coordenadas geográficas'] },
  { chave: 'agricultura', palavras: ['agricultura', 'agronomia', 'lavoura', 'colheita', 'cereais', 'produção agrícola'] },
  { chave: 'tutoria', palavras: ['didática', 'pedagogia', 'ensino', 'tutoria', 'formação docente', 'planejamento de aula'] },
  { chave: 'libras', palavras: ['libras', 'língua de sinais', 'comunidade surda', 'comunicação visual', 'gestos', 'expressão facial'] },
  { chave: 'poesia', palavras: ['poesia', 'poema', 'verso', 'rima', 'métrica', 'linguagem poética'] },
  { chave: 'pintura-digital', palavras: ['pintura digital', 'ilustração digital', 'mesa digitalizadora', 'arte digital', 'camadas', 'pincéis digitais'] },
  { chave: 'tangram', palavras: ['tangram', 'lógica espacial', 'composição de figuras', 'quebra-cabeça geométrico', 'formas planas', 'visualização espacial'] },
] as const;

export type AssuntoDoStu = (typeof ASSUNTOS_DO_STU)[number]['chave'];

const CHAVES = new Set<string>(ASSUNTOS_DO_STU.map((assunto) => assunto.chave));

export function assuntoValido(valor: unknown): valor is AssuntoDoStu {
  return typeof valor === 'string' && CHAVES.has(valor);
}

function normalizar(texto: string): string {
  return ` ${texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
}

/** A chave cujas palavras mais aparecem no texto (empate: a que vem antes na lista). Sem nenhuma, undefined. */
export function assuntoPorPalavras(texto: string): AssuntoDoStu | undefined {
  const alvo = normalizar(texto);
  let melhor: AssuntoDoStu | undefined;
  let pontos = 0;
  for (const assunto of ASSUNTOS_DO_STU) {
    const achadas = assunto.palavras.filter((palavra) => alvo.includes(normalizar(palavra))).length;
    if (achadas > pontos) { melhor = assunto.chave; pontos = achadas; }
  }
  return melhor;
}

/** A pose de uma lição: a chave da IA, se válida; senão, as palavras da lição; senão, as da trilha (título e objetivo). */
export function assuntoDaLicao(licao: { titulo: string; resumo?: string; assunto?: string }, trilha = ''): AssuntoDoStu | undefined {
  if (assuntoValido(licao.assunto)) return licao.assunto;
  return assuntoPorPalavras(`${licao.titulo} ${licao.resumo ?? ''}`) ?? (trilha ? assuntoPorPalavras(trilha) : undefined);
}
