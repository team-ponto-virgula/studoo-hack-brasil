import { assuntoDaLicao, interpretarEventoGeracao, type AssuntoDoStu, type EventoGeracao, type PropostaPlano } from '@studoo/contratos';
import type { NoCaminho } from './trilha';

/*
 * Geração ao vivo da trilha (spec 03), igual à da web (src/app/geracao-ao-vivo.ts).
 * O pedido em si fica em api-nativa.ts, com o token do aparelho; aqui ficam a leitura do NDJSON e a montagem da prévia.
 */

/** Trilha que está sendo montada na tela: o que já chegou do fluxo e, no fim, a proposta para o aceite. */
export type TrilhaEmGeracao = {
  objetivo: string;
  titulo: string | null;
  /** `resumos[i]`: o que a lição i ensina, quando o gerador diz (aparece na prévia). */
  /** `assuntos[i]`: a pose do Stu que a IA escolheu para a lição i, quando manda. */
  fluxos: { titulo: string; licoes: string[]; resumos?: (string | undefined)[]; assuntos?: (AssuntoDoStu | undefined)[] }[];
  proposta: PropostaPlano | null;
  propostaExpiraEm?: number;
  deMaterial?: boolean;
};

/** Código de erro de uma resposta JSON, validado pelo contrato; fora dele, `falha`. */
export function codigoDaResposta(corpo: unknown) {
  const codigo = typeof corpo === 'object' && corpo !== null && 'codigo' in corpo ? corpo.codigo : undefined;
  const evento = interpretarEventoGeracao(JSON.stringify({ tipo: 'erro', codigo }));
  return evento?.tipo === 'erro' ? evento.codigo : 'falha';
}

/**
 * Lê o corpo NDJSON e entrega os eventos na ordem em que chegam, cada linha validada por `interpretarEventoGeracao`;
 * linha vazia ou inválida é ignorada. Parar de ler (fim da tela, Cancelar) cancela o corpo, e o servidor para a geração.
 */
export async function* lerEventos(corpo: ReadableStream<Uint8Array>): AsyncGenerator<EventoGeracao> {
  const leitor = corpo.getReader();
  const decodificador = new TextDecoder();
  let resto = '';

  try {
    while (true) {
      const { done, value } = await leitor.read();
      if (done) break;
      resto += decodificador.decode(value, { stream: true });
      const linhas = resto.split('\n');
      resto = linhas.pop() ?? '';
      for (const linha of linhas) {
        const evento = interpretarEventoGeracao(linha);
        if (evento) yield evento;
      }
    }
    const ultimo = interpretarEventoGeracao(resto + decodificador.decode());
    if (ultimo) yield ultimo;
  } finally {
    leitor.cancel().catch(() => undefined);
  }
}

/** Aplica um evento à trilha em montagem. No `pronto`, a trilha passa a ser exatamente a proposta que será aceita. */
export function aplicarEvento(trilha: TrilhaEmGeracao, evento: EventoGeracao): TrilhaEmGeracao {
  switch (evento.tipo) {
    case 'plano':
      return { ...trilha, titulo: evento.titulo, objetivo: evento.objetivo };
    case 'fluxo': {
      const fluxos = [...trilha.fluxos];
      fluxos[evento.fluxo] = { titulo: evento.titulo, licoes: fluxos[evento.fluxo]?.licoes ?? [], resumos: fluxos[evento.fluxo]?.resumos, assuntos: fluxos[evento.fluxo]?.assuntos };
      return { ...trilha, fluxos };
    }
    case 'licao': {
      const fluxos = [...trilha.fluxos];
      const fluxo = fluxos[evento.fluxo] ?? { titulo: '', licoes: [] };
      const licoes = [...fluxo.licoes];
      licoes[evento.licao] = evento.titulo;
      const resumos = [...(fluxo.resumos ?? [])];
      resumos[evento.licao] = evento.resumo;
      const assuntos = [...(fluxo.assuntos ?? [])];
      assuntos[evento.licao] = evento.assunto;
      fluxos[evento.fluxo] = { ...fluxo, licoes, resumos, assuntos };
      return { ...trilha, fluxos };
    }
    case 'pronto': {
      const { proposta } = evento;
      return {
        objetivo: proposta.objetivo,
        titulo: proposta.titulo,
        fluxos: proposta.fluxos.map((fluxo) => ({
          titulo: fluxo.titulo,
          licoes: fluxo.licoes.map((licao) => licao.titulo),
          resumos: fluxo.licoes.map((licao) => licao.resumo),
          assuntos: fluxo.licoes.map((licao) => licao.assunto),
        })),
        proposta,
        propostaExpiraEm: expiraEmDaProposta(proposta),
      };
    }
    case 'erro':
      return trilha;
  }
}

export function expiraEmDaProposta(proposta: PropostaPlano): number | undefined {
  const { validaPorMs } = proposta;
  return typeof validaPorMs === 'number' && Number.isSafeInteger(validaPorMs) && validaPorMs >= 0
    ? Date.now() + validaPorMs : undefined;
}

/**
 * Nós da prévia, num caminho único na ordem da trilha; o trecho só posiciona o marco. Cada um leva a pose do Stu do
 * assunto (a da IA, ou a das palavras da lição, ou a do título e objetivo da trilha), que vira a miniatura do bilhete.
 */
export function nosDaPrevia(trilha: TrilhaEmGeracao): NoCaminho[] {
  const daTrilha = `${trilha.titulo ?? ''} ${trilha.objetivo}`;
  return trilha.fluxos.flatMap((fluxo, trecho) => fluxo.licoes.map((titulo, licao): NoCaminho => {
    const resumo = fluxo.resumos?.[licao];
    const assunto = assuntoDaLicao({ titulo, resumo, assunto: fluxo.assuntos?.[licao] }, daTrilha);
    return {
      id: `previa-${trecho}-${licao}`,
      titulo,
      estado: 'previa',
      trecho,
      ...(resumo ? { resumo } : {}),
      ...(assunto ? { assunto } : {}),
    };
  }));
}
