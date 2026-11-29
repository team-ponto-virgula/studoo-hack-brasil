import { assuntoDaLicao, type AssuntoDoStu, type MotivoRever, type PlanoDetalhe } from '@studoo/contratos';
import { mensagens } from './mensagens';

/*
 * Regras da trilha, iguais às da web (src/app/estudo.tsx, src/app/geracao-ao-vivo.ts e src/ui/caminho.tsx).
 * Ficam aqui, sem nada de tela, para comparar as duas versões com facilidade.
 */

export type EstadoNo = 'concluida' | 'atual' | 'bloqueada' | 'previa';
/** Lição no caminho; `trecho` é a posição do fluxo e só serve para desenhar o marco entre um trecho e outro. */
/** `andamento`: a lição atual foi começada e tem o andamento guardado (o balão diz Continuar). Como na web. */
/** `rever`: por que vale rever a lição concluída (`motivoParaRever`); o mapa marca "Vale rever". Como na web. */
/** `resumo`: na prévia, o que a lição ensina (aparece embaixo do título). Como na web. */
export type NoCaminho = { id: string; titulo: string; estado: EstadoNo; trecho: number; emPreparo?: true; ponte?: { concluida: boolean }; andamento?: boolean; rever?: MotivoRever; resumo?: string; assunto?: AssuntoDoStu };

export type SeloDoNo = { icone: NomeIcone; texto: string; rever: boolean };

/**
 * Os selos embaixo do nó, em ordem: primeiro o reforço (a ponte pendente ou atravessada), depois o "vale rever", que
 * aparece junto, sem sumir. Antes, o "vale rever" escondia a ponte feita, e o mapa não mostrava a ponte depois do erro
 * (spec 05: o mapa marca a ponte na lição de origem e indica quando foi atravessada; o roteiro da demo mostra a ponte).
 */
export function selosDoNo(no: NoCaminho): SeloDoNo[] {
  const selos: SeloDoNo[] = [];
  if (no.ponte) {
    selos.push(no.ponte.concluida
      ? { icone: 'check', texto: mensagens.estudio.ponteMapaFeita, rever: false }
      : { icone: 'revisao', texto: mensagens.estudio.ponteMapa, rever: false });
  }
  if (no.rever && no.estado === 'concluida') selos.push({ icone: 'revisao', texto: mensagens.trilha.valeRever, rever: true });
  return selos;
}
export type NomeIcone = 'check' | 'livro' | 'revisao' | 'cadeado' | 'bandeira' | 'trofeu' | 'fechar' | 'olho' | 'olhoFechado' | 'seta'
  | 'lampada' | 'relogio' | 'alvo' | 'som' | 'microfone'
  // Perfil e compartilhar (spec 09 e 10): desenhados em SVG com os mesmos traços da web (icone.tsx).
  | 'pessoa' | 'compartilhar' | 'copiar' | 'camera' | 'imagem' | 'lapis' | 'grafico' | 'lixeira' | 'bussola' | 'valeu' | 'mais' | 'bandeirinha' | 'bloquear' | 'alerta' | 'novo'
  // Configurações da trilha (spec 10, lote 4): a engrenagem do mapa, o elo de "Quem tem o link" e a seta do "Voltar".
  | 'engrenagem' | 'elo' | 'setaVoltar'
  // Controle de som (spec 12): o botão da aula e as linhas da folha "Som".
  | 'somDuasOndas' | 'somUmaOnda' | 'somCortado' | 'ondas' | 'chuva' | 'fones' | 'livros' | 'folha' | 'info';

/**
 * Próxima lição do caminho: a do primeiro trecho que ainda tem lição pendente.
 * Como cada trecho aponta a sua primeira lição não concluída, é a primeira pendente na ordem da trilha.
 */
export function proximaDoCaminho(plano: PlanoDetalhe) {
  return plano.fluxos.find((fluxo) => fluxo.proximaLicaoId)?.proximaLicaoId ?? null;
}

/** Lição que a conclusão liberou no caminho, para o nó animar quando a pessoa volta à trilha. */
export function liberadasEntre(antes: PlanoDetalhe, depois: PlanoDetalhe) {
  const proxima = proximaDoCaminho(depois);
  return proxima && proxima !== proximaDoCaminho(antes) ? [proxima] : [];
}

/**
 * Achata os trechos num caminho único, na ordem da trilha. Só a próxima lição fica disponível (atual);
 * as pendentes depois dela ficam bloqueadas e as concluídas podem ser refeitas.
 */
export function montarTrilha(plano: PlanoDetalhe, temAndamento: (id: string) => boolean = () => false) {
  const atual = proximaDoCaminho(plano);
  const daTrilha = `${plano.titulo} ${plano.objetivo}`;
  const nos = plano.fluxos.flatMap((fluxo, trecho) => fluxo.licoes.map((licao): NoCaminho => {
    let estado: EstadoNo = 'bloqueada';
    if (licao.concluida) estado = 'concluida';
    else if (licao.id === atual) estado = 'atual';
    // A pose gravada na criação; sem ela (trilhas antigas, demos), a das palavras, como na prévia (e na web).
    const assunto = assuntoDaLicao(licao, daTrilha);
    return {
      id: licao.id, titulo: licao.titulo, estado, trecho, ...(assunto && { assunto }), ...(licao.emPreparo && { emPreparo: true as const }), ponte: licao.ponte,
      ...(estado === 'atual' && temAndamento(licao.id) ? { andamento: true } : {}),
      ...(licao.rever ? { rever: licao.rever } : {}),
    };
  }));
  const indice = nos.findIndex((no) => no.estado === 'atual');
  const proximo = indice >= 0 ? { no: nos[indice], posicao: posicaoDoNo(indice, nos.length) } : null;
  return { nos, proximo };
}

/** Frase curta do Stu no começo do caminho, conforme o progresso. */
export function falaDoStu(nos: readonly NoCaminho[]) {
  if (!nos.some((no) => no.estado === 'atual')) return mensagens.trilha.stuFim;
  // Como na web 4.2: com a primeira lição já começada, a placa diz para continuar de onde parou.
  if (!nos.some((no) => no.estado === 'concluida')) {
    return nos.some((no) => no.estado === 'atual' && no.andamento) ? mensagens.trilha.stuInicioEmAndamento : mensagens.trilha.stuInicio;
  }
  return mensagens.trilha.stuMeio;
}

/** O que falta para liberar um nó: as lições pendentes antes dele, a começar pela atual. */
export function explicar(nos: readonly NoCaminho[], indice: number) {
  if (nos[indice].emPreparo) return "Esta lição está em preparo.";
  if (nos[indice].estado === 'concluida') {
    const motivo = nos[indice].rever;
    if (motivo) return mensagens.trilha.concluidaRever(motivo);
    return nos[indice].ponte ? mensagens.trilha.concluidaComReforco : mensagens.trilha.concluidaTexto;
  }
  const pendentes = nos.slice(0, indice).filter((anterior) => anterior.estado !== 'concluida');
  const comeco = pendentes.find((anterior) => anterior.estado === 'atual') ?? pendentes[0];
  if (!comeco) return mensagens.trilha.bloqueadaSemPasso;
  return pendentes.length === 1
    ? mensagens.trilha.bloqueadaUma(comeco.titulo)
    : mensagens.trilha.bloqueadaVarias(pendentes.length, comeco.titulo);
}

/**
 * Ícone do nó: concluída mostra o visto e bloqueada o cadeado; a atual e a prévia mostram o tipo da lição.
 * O contrato ainda não tem o tipo da lição, então a revisão é reconhecida pelo título ("Revisão…").
 */
export function iconeDoNo(no: NoCaminho): NomeIcone {
  if (no.estado === 'concluida') return 'check';
  return no.titulo.trim().toLocaleLowerCase('pt-BR').startsWith('revis') ? 'revisao' : 'livro';
}

/**
 * Posição do nó no caminho. Enquanto a trilha ainda está sendo montada, o total muda a cada lição que chega,
 * então a posição mostra só o número ("Lição 3"); com a trilha completa, mostra também o total ("Lição 3 de 9").
 */
/**
 * Posição horizontal do nó, em % da largura do caminho: a mesma serpentina da web (src/ui/caminho.tsx), deslocada meio
 * passo para nenhum nó ficar exatamente no centro.
 */
export function posicaoX(indice: number) {
  return Math.round((50 + 23 * Math.sin(((indice + 0.5) * Math.PI) / 4)) * 10) / 10;
}

export function posicaoDoNo(indice: number, total: number, montando = false) {
  return montando ? mensagens.trilha.posicaoParcial(indice + 1) : mensagens.trilha.posicao(indice + 1, total);
}

/** Nome que o leitor de tela lê no nó: título, posição e estado; o atual começa pela ação. */
export function nomeDoNo(no: NoCaminho, posicao: string) {
  if (no.estado === 'atual') return no.andamento ? mensagens.trilha.nomeNoContinuar(no.titulo, posicao) : mensagens.trilha.nomeNoAtual(no.titulo, posicao);
  return mensagens.trilha.nomeNo(no.titulo, posicao, mensagens.trilha.estados[no.estado].toLocaleLowerCase('pt-BR'));
}

/**
 * Nome acessível do nó com os selos, no mesmo formato da web (rodada 4.6, src/ui/caminho.tsx). O atual começa pela ação,
 * como o balão, e os selos vêm no fim ("Começar: título. Lição 1 de 6, atual."). Nos outros, os selos vêm logo depois do
 * título, na ordem da tela ("título. Ponte construída. Vale rever. Lição 1 de 3, concluída.").
 */
export function nomeAcessivelDoNo(no: NoCaminho, posicao: string) {
  const selos = selosDoNo(no).map((selo) => selo.texto).join('. ');
  if (no.estado === 'atual') return selos ? `${nomeDoNo(no, posicao)} ${selos}.` : nomeDoNo(no, posicao);
  if (!selos) return nomeDoNo(no, posicao);
  return `${no.titulo}. ${selos}. ${posicao}, ${mensagens.trilha.estados[no.estado].toLocaleLowerCase('pt-BR')}.`;
}

/** O pedido aparece sob o título só quando acrescenta algo: num objetivo curto, o título pode ser o próprio pedido. */
export function repeteTitulo(titulo: string | null, objetivo: string) {
  const comparavel = (texto: string) => texto.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
  return titulo !== null && comparavel(titulo) === comparavel(objetivo);
}
