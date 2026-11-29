import { TEMPO_ESTRUTURA_MS } from '@/servidor/ia/comum';
import { demoNaFalha, esqueletoDaDemo, eventosDaDemo } from './demo-visitante';
import { origemDoConteudo } from "@/dominio/aprendizado/plano";
import { randomUUID } from "node:crypto";
import { LIMITES_GERACAO, type EventoGeracao, type PerfilDiagnostico } from "@studoo/contratos";
import { esqueletoValido, type AmostraDemonstrada, type EsqueletoPlano } from "@/dominio/aprendizado/plano";
import { FalhaApi } from "@/servidor/acesso/http";
import { obterGerador, type GeradorTrilha, type MetaPlano } from "@/servidor/ia/gerador";
import { exigirTrilhaSegura } from "@/servidor/ia/seguranca-trilhas";
import { provedorIaAtivo } from "@/servidor/ia/provedor";
import { registrarGeracao } from "@/servidor/ia/limite";
import { emitirComprovante, TAMANHO_MAXIMO_COMPROVANTE } from "./comprovantes";

const DURACAO_PROPOSTA = 30 * 60 * 1000;

export interface Geracao {
  /** Eventos da geração, em ordem. Termina em `pronto` ou `erro`, ou sem eles se o sinal abortar. */
  eventos(sinal: AbortSignal, opcoes?: { aoVivo?: boolean }): AsyncGenerator<EventoGeracao>;
}

/**
 * Tudo o que pode falhar antes de a resposta começar: objetivo, IA disponível e teto de gerações.
 * Lança FalhaApi (JSON de erro). Depois daqui, os problemas viram o evento `erro`.
 */
export function iniciarGeracao(
  usuarioId: string,
  objetivo: string,
  opcoes?: { visitante?: boolean; verificarLimite?: boolean; diagnostico?: PerfilDiagnostico; amostrasDemonstradas?: AmostraDemonstrada[] },
): Geracao {
  const texto = objetivo.trim();
  if (texto.length < LIMITES_GERACAO.objetivoMin || texto.length > LIMITES_GERACAO.objetivoMax) {
    throw new FalhaApi("invalido");
  }
  const gerador = opcoes?.visitante ? undefined : obterGerador();
  if (opcoes?.verificarLimite !== false && !registrarGeracao(usuarioId)) {
    throw new FalhaApi("limite_geracoes");
  }

  const { diagnostico, amostrasDemonstradas } = opcoes ?? {};
  const visitante = opcoes?.visitante === true;
  return { eventos: (sinal, opcoes) => emitirEventos(gerador, usuarioId, texto, sinal, opcoes?.aoVivo ?? true, diagnostico, amostrasDemonstradas, visitante) };
}

/** Confere que cada evento segue o anterior: plano, fluxo 0, suas lições, fluxo 1, e assim por diante. */
function seguirEstrutura(esqueleto: { fluxos: EsqueletoPlano["fluxos"]; tem: boolean }, evento: EventoGeracao) {
  const { fluxos } = esqueleto;
  if (evento.tipo === "plano" && !esqueleto.tem && fluxos.length === 0) {
    esqueleto.tem = true;
    return;
  }
  if (evento.tipo === "fluxo" && esqueleto.tem && evento.fluxo === fluxos.length &&
      (fluxos.length === 0 || fluxos[fluxos.length - 1].licoes.length > 0)) {
    fluxos.push({ titulo: evento.titulo, licoes: [] });
    return;
  }
  if (evento.tipo === "licao" && fluxos.length > 0 && evento.fluxo === fluxos.length - 1 &&
      evento.licao === fluxos[evento.fluxo].licoes.length) {
    fluxos[evento.fluxo].licoes.push({ titulo: evento.titulo, ...(evento.resumo ? { resumo: evento.resumo } : {}), ...(evento.assunto ? { assunto: evento.assunto } : {}) });
    return;
  }
  throw new FalhaApi("falha");
}

async function* emitirEventos(
  gerador: GeradorTrilha | undefined,
  usuarioId: string,
  objetivo: string,
  cliente: AbortSignal,
  aoVivo: boolean,
  diagnostico?: PerfilDiagnostico,
  amostrasDemonstradas?: AmostraDemonstrada[],
  visitante = false,
): AsyncGenerator<EventoGeracao> {
  const prazo = visitante && provedorIaAtivo() === 'openai' ? AbortSignal.timeout(TEMPO_ESTRUTURA_MS) : undefined;
  const sinal = prazo ? AbortSignal.any([cliente, prazo]) : cliente;
  let estrutura: ReturnType<GeradorTrilha['gerarEstrutura']> | undefined;
  try {
    estrutura = (gerador ?? obterGerador()).gerarEstrutura(objetivo, sinal, { aoVivo, diagnostico, amostrasDemonstradas });
    let plano: { titulo: string; objetivo: string } | undefined;
    const acumulado = { fluxos: [] as EsqueletoPlano["fluxos"], tem: false };
    let meta: MetaPlano | undefined;
    const eventosParaRevisao: EventoGeracao[] = [];
    const simulado = provedorIaAtivo() === "falsa";
    await exigirTrilhaSegura({ objetivo, diagnostico, amostrasDemonstradas }, { sinal });

    while (true) {
      const passo = await estrutura.next();
      if (passo.done) {
        meta = passo.value;
        break;
      }
      seguirEstrutura(acumulado, passo.value);
      if (passo.value.tipo === "plano") {
        plano = { titulo: passo.value.titulo, objetivo: diagnostico ? objetivo : passo.value.objetivo };
      }
      const evento = passo.value.tipo === "plano" && diagnostico ? { ...passo.value, objetivo } : passo.value;
      if (simulado) yield evento;
      else eventosParaRevisao.push(evento);
    }
    if (cliente.aborted) return;
    if (prazo?.aborted) throw new FalhaApi('ia_indisponivel', undefined, 'tempo');

    if (!meta) throw new FalhaApi("falha");
    const completo = { ...meta, origem: origemDoConteudo(meta.origem), ...plano, ...(diagnostico && { diagnostico }),
      ...(meta.curriculoAdaptado && amostrasDemonstradas?.length && { amostrasDemonstradas }), fluxos: acumulado.fluxos };
    if (!esqueletoValido(completo)) {
      throw new FalhaApi("falha");
    }
    // Os resumos comuns podem sair se a trilha ficar grande demais. No currículo adaptado eles guiam a criação de cada lição.
    const esqueleto = !completo.curriculoAdaptado && Buffer.byteLength(JSON.stringify(completo)) > 3600
      ? { ...completo, fluxos: completo.fluxos.map((fluxo) => ({ ...fluxo, licoes: fluxo.licoes.map(({ titulo, assunto }) => ({ titulo, ...(assunto ? { assunto } : {}) })) })) }
      : completo;
    // O id do comprovante é o do pedido (e o do plano): o cliente o usa para consultar o aceite se a resposta se perder (spec 04, Retomada da criação).
    const pedidoId = randomUUID();
    const token = emitirComprovante("proposta", usuarioId, {
      id: pedidoId,
      expiraEm: Date.now() + DURACAO_PROPOSTA,
      plano: esqueleto,
    });
    if (token.length > TAMANHO_MAXIMO_COMPROVANTE) throw new FalhaApi("ia_indisponivel");
    if (!simulado) {
      await exigirTrilhaSegura({ objetivo, estrutura: eventosParaRevisao }, { sinal });
      for (const evento of eventosParaRevisao) {
        if (sinal.aborted) return;
        yield evento;
      }
      if (sinal.aborted) return;
    }
    yield {
      tipo: "pronto",
      proposta: {
        token,
        pedidoId,
        validaPorMs: DURACAO_PROPOSTA,
        titulo: esqueleto.titulo,
        objetivo: esqueleto.objetivo,
        origem: esqueleto.origem,
        // A compactação vale só para o comprovante assinado (que tem teto de tamanho): a prévia recebe os resumos completos.
        fluxos: completo.fluxos,
        ...(diagnostico && { diagnostico }),
      },
    };
  } catch (causa) {
    if (cliente.aborted) return;
    const erro = prazo?.aborted ? new FalhaApi('ia_indisponivel', undefined, 'tempo') : causa;
    const codigo = erro instanceof FalhaApi ? erro.codigo : "falha";
    // Sem objetivo, e-mail ou conteúdo no log (SEGURANCA.md §8).
    console.error(JSON.stringify({ correlationId: randomUUID(), codigo, rota: "geracao-ao-vivo" }));
    const demo = visitante && provedorIaAtivo() === 'openai' ? demoNaFalha(erro, objetivo) : undefined;
    if (demo) {
      const plano = esqueletoDaDemo(demo);
      const pedidoId = randomUUID();
      const token = emitirComprovante('proposta', usuarioId, { id: pedidoId, expiraEm: Date.now() + DURACAO_PROPOSTA, plano });
      yield* eventosDaDemo(plano);
      const { titulo, objetivo: tema, origem, fluxos } = plano;
      yield { tipo: 'pronto', proposta: { titulo, objetivo: tema, origem, fluxos, pedidoId, token, validaPorMs: DURACAO_PROPOSTA } };
    } else {
      yield { tipo: "erro", codigo };
    }
  } finally {
    await estrutura?.return(undefined);
  }
}
