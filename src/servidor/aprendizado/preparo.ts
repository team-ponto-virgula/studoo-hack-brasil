import type { ConteudoLicao, EsqueletoPlano } from '@/dominio/aprendizado/plano';
import { conteudoValido, esqueletoValido } from '@/dominio/aprendizado/plano';
import { banco } from '@/servidor/banco/cliente';
import { Prisma } from '@/servidor/banco/gerado/client';
import { FalhaApi } from '@/servidor/acesso/http';
import { consumirLimite } from '@/servidor/acesso/seguranca';
import { obterGerador, provedorIaAtivo } from '@/servidor/ia/gerador';
import { exigirLicoesSeguras } from '@/servidor/ia/seguranca-trilhas';
import { exigirConsentimentoIa } from '@/servidor/privacidade/consentimento';
import { descreverFalha, registrarCriacao } from './pedidos';

const PRAZO_LICAO_MS = 120_000;
export function novaValidade() {
  return new Date(Date.now() + PRAZO_LICAO_MS + 30_000);
}

const TAMANHO_LOTE = 4;
type Posicao = { fluxo: number; indice: number };

async function revisarLote(gerador: ReturnType<typeof obterGerador>, plano: EsqueletoPlano, conteudos: ConteudoLicao[][], posicoes: Posicao[], sinal: AbortSignal) {
  const revisados = await gerador.revisarConteudos?.(plano, conteudos, sinal) ?? conteudos;
  const licoes = posicoes.map(({ fluxo, indice }) => revisados[fluxo][indice]);
  if (!licoes.every(conteudoValido)) throw new FalhaApi('ia_indisponivel', undefined, 'conteudo_invalido');
  await exigirLicoesSeguras(plano, licoes, sinal);
  sinal.throwIfAborted();
  return licoes;
}

export async function gerarLicaoValidada(plano: EsqueletoPlano, fluxo: number, indice: number, sinal: AbortSignal) {
  if (provedorIaAtivo() !== 'openai') throw new FalhaApi('ia_indisponivel');
  const gerador = obterGerador();
  const conteudos: ConteudoLicao[][] = plano.fluxos.map(() => []);
  conteudos[fluxo][indice] = await gerador.gerarConteudo(plano, fluxo, indice, sinal, { prazoCompartilhado: true, prioritaria: fluxo === 0 && indice === 0 });
  const [licao] = await revisarLote(gerador, plano, conteudos, [{ fluxo, indice }], sinal);
  return licao;
}

export async function continuarLicoes(usuarioId: string, id: string, validade: Date) {
  const chave = { usuarioId, id };
  try {
    const registro = await banco.planoAprendizado.findUnique({ where: { usuarioId_id: chave },
      select: { preparo: true, fluxos: { select: { licoes: { select: { id: true } } } } } });
    if (!esqueletoValido(registro?.preparo)) return;
    const plano = registro.preparo;
    const salvas = new Set(registro.fluxos.flatMap(f => f.licoes.map(l => l.id)));
    if (provedorIaAtivo() !== 'openai') throw new FalhaApi('ia_indisponivel');
    const gerador = obterGerador();
    const pendentes = plano.fluxos.flatMap((trecho, fluxo) => trecho.licoes.map(({ titulo, assunto }, indice) => {
      const fluxoId = id + '-' + (fluxo + 1);
      return { fluxo, indice, titulo, assunto, fluxoId, licaoId: fluxoId + '-' + (indice + 1) };
    })).filter(l => !salvas.has(l.licaoId));

    // A geração continua sequencial. Renovar a posse antes de cada etapa mantém
    // a retomada curta mesmo se um grupo inteiro levar vários minutos.
    const renovar = async () => {
      const proxima = novaValidade();
      const dono = await banco.planoAprendizado.updateMany({ where: { ...chave, preparoAte: validade }, data: { preparoAte: proxima } });
      if (!dono.count) return false;
      validade = proxima;
      await exigirConsentimentoIa(usuarioId);
      return true;
    };
    for (let inicio = 0; inicio < pendentes.length; inicio += TAMANHO_LOTE) {
      const lote = pendentes.slice(inicio, inicio + TAMANHO_LOTE);
      const conteudos: ConteudoLicao[][] = plano.fluxos.map(() => []);
      for (const { fluxo, indice } of lote) {
        if (!await renovar()) return;
        conteudos[fluxo][indice] = await gerador.gerarConteudo(plano, fluxo, indice, AbortSignal.timeout(PRAZO_LICAO_MS), { prazoCompartilhado: true });
      }
      if (!await renovar()) return;
      const licoes = await revisarLote(gerador, plano, conteudos, lote, AbortSignal.timeout(PRAZO_LICAO_MS));
      const proxima = novaValidade();
      const salvo = await banco.$transaction(async tx => {
        const dono = await tx.planoAprendizado.updateMany({ where: { ...chave, preparoAte: validade }, data: { preparoAte: proxima } });
        if (!dono.count) return false;
        await tx.licao.createMany({ data: lote.map(({ licaoId, fluxoId, titulo, assunto, indice }, n) => ({
          usuarioId, id: licaoId, fluxoId, titulo, assunto: assunto ?? null, ordem: indice + 1, conteudo: JSON.parse(JSON.stringify(licoes[n])),
        })) });
        return true;
      });
      if (!salvo) return;
      validade = proxima;
    }
    await banco.planoAprendizado.updateMany({ where: { ...chave, preparoAte: validade }, data: { preparo: Prisma.DbNull, preparoAte: null } });
  } catch (erro) {
    registrarCriacao(id, { evento: 'preparo_interrompido', causa: descreverFalha(erro).causa }, true);
    await banco.planoAprendizado.updateMany({ where: { ...chave, preparoAte: validade }, data: { preparoAte: null } });
  }
}

/** Uma falha no agendamento preserva a primeira lição e libera a retomada no mapa. */
export async function agendarLicoes(usuarioId: string, id: string, validade: Date, agendar: (tarefa: () => Promise<void>) => void) {
  try {
    agendar(() => continuarLicoes(usuarioId, id, validade));
  } catch {
    registrarCriacao(id, { evento: 'preparo_interrompido', causa: 'agendamento' }, true);
    await banco.planoAprendizado.updateMany({ where: { usuarioId, id, preparoAte: validade }, data: { preparoAte: null } });
  }
}

export async function retomarLicoes(usuarioId: string, id: string, agendar: (tarefa: () => Promise<void>) => void) {
  const validade = novaValidade();
  const assumiu = await banco.$transaction(async tx => {
    const ganhou = await tx.planoAprendizado.updateMany({ where: { usuarioId, id, preparo: { not: Prisma.DbNull },
      OR: [{ preparoAte: null }, { preparoAte: { lte: new Date() } }] }, data: { preparoAte: validade } });
    if (!ganhou.count) return false;
    if (!await consumirLimite(tx, 'ia:aceite:' + usuarioId, 20, 60 * 60_000)) throw new FalhaApi('limite_geracoes');
    return true;
  });
  if (assumiu) await agendarLicoes(usuarioId, id, validade, agendar);
}
