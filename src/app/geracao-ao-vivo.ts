import { CABECALHO_CAPACIDADES, ErroStudoo, assuntoDaLicao, interpretarEventoGeracao, type AssuntoDoStu, type EventoGeracao, type PropostaPlano } from '@studoo/contratos';
import type { NoCaminho } from '../ui';
import { comAceiteIa } from './aceite-ia';
import { CAPACIDADES_DO_SITE } from '../contratos/capacidades';

const rota = '/api/aprendizado/propostas/ao-vivo';

/** Trilha que está sendo montada na tela: o que já chegou do fluxo e, no fim, a proposta para o aceite. */
export type TrilhaEmGeracao = {
  objetivo: string;
  deMaterial?: boolean;
  diagnosticoId?: string;
  titulo: string | null;
  /** `resumos[i]`: o que a lição i ensina, quando o gerador diz (aparece na prévia). */
  /** `assuntos[i]`: a pose do Stu que a IA escolheu para a lição i, quando manda. */
  fluxos: { titulo: string; licoes: string[]; resumos?: (string | undefined)[]; assuntos?: (AssuntoDoStu | undefined)[] }[];
  proposta: PropostaPlano | null;
};

/** Código de erro de uma resposta JSON, validado pelo contrato; fora dele, `falha`. */
function codigoDaResposta(corpo: unknown) {
  const codigo = typeof corpo === 'object' && corpo !== null && 'codigo' in corpo ? corpo.codigo : undefined;
  const evento = interpretarEventoGeracao(JSON.stringify({ tipo: 'erro', codigo }));
  return evento?.tipo === 'erro' ? evento.codigo : 'falha';
}

/**
 * Pede a trilha ao vivo e entrega os eventos na ordem em que chegam, cada linha validada por `interpretarEventoGeracao`.
 * Um erro antes do início (JSON, como `limite_geracoes`) vira `ErroStudoo` com o código da API.
 * Abortar o sinal interrompe a leitura, e o servidor para a geração sem guardar nada.
 */
export async function* gerarTrilhaAoVivo(objetivo: string, sinal: AbortSignal, diagnosticoId?: string): AsyncGenerator<EventoGeracao> {
  // Sem o aceite de IA vigente, o servidor responde 428 antes de abrir o fluxo: a folha pergunta e o pedido é refeito.
  const resposta = await comAceiteIa(() => fetch(rota, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson', [CABECALHO_CAPACIDADES]: CAPACIDADES_DO_SITE },
    body: JSON.stringify({ objetivo, ...(diagnosticoId && { diagnosticoId }) }),
    credentials: 'same-origin',
    cache: 'no-store',
    signal: sinal,
  }));

  if (!resposta.ok || !resposta.body || !resposta.headers.get('content-type')?.includes('application/x-ndjson')) {
    const corpo: unknown = await resposta.json().catch(() => null);
    throw new ErroStudoo(codigoDaResposta(corpo), corpo ?? undefined);
  }

  const leitor = resposta.body.getReader();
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
        diagnosticoId: trilha.diagnosticoId,
        titulo: proposta.titulo,
        fluxos: proposta.fluxos.map((fluxo) => ({
          titulo: fluxo.titulo,
          licoes: fluxo.licoes.map((licao) => licao.titulo),
          resumos: fluxo.licoes.map((licao) => licao.resumo),
          assuntos: fluxo.licoes.map((licao) => licao.assunto),
        })),
        proposta,
      };
    }
    case 'erro':
      return trilha;
  }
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
