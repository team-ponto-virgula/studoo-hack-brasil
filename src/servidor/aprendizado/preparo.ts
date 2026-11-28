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

export async function gerarLicaoValidada(plano: EsqueletoPlano, fluxo: number, indice: number, sinal: AbortSignal) {
  if (provedorIaAtivo() !== "openai") throw new FalhaApi("ia_indisponivel");
  const gerador = obterGerador();
  const conteudos: ConteudoLicao[][] = plano.fluxos.map(() => []);
  conteudos[fluxo][indice] = await gerador.gerarConteudo(plano, fluxo, indice, sinal, { prazoCompartilhado: true, prioritaria: fluxo === 0 && indice === 0 });
  const revisados = await gerador.revisarConteudos?.(plano, conteudos, sinal) ?? conteudos;
  const licao = revisados[fluxo][indice];
  if (!conteudoValido(licao)) throw new FalhaApi('ia_indisponivel', undefined, 'conteudo_invalido');
  await exigirLicoesSeguras(plano, [licao], sinal);
  sinal.throwIfAborted();
  return licao;
}

// Cada lição salva renova a posse do trabalho na mesma transação. Após uma queda,
// um reenvio assume o prazo vencido e pula tudo que já está no banco.
export async function continuarLicoes(usuarioId: string, id: string, validade: Date) {
  const chave = { usuarioId, id };
  try {
    const registro = await banco.planoAprendizado.findUnique({ where: { usuarioId_id: chave },
      select: { preparo: true, fluxos: { select: { licoes: { select: { id: true } } } } } });
    if (!esqueletoValido(registro?.preparo)) return;
    const plano = registro.preparo;
    const salvas = new Set(registro.fluxos.flatMap(f => f.licoes.map(l => l.id)));
    for (const [f, fluxo] of plano.fluxos.entries()) {
      const fluxoId = id + '-' + (f + 1);
      for (const [i, { titulo }] of fluxo.licoes.entries()) {
        const licaoId = fluxoId + '-' + (i + 1);
        if (salvas.has(licaoId)) continue;
        await exigirConsentimentoIa(usuarioId);
        const conteudo = await gerarLicaoValidada(plano, f, i, AbortSignal.timeout(PRAZO_LICAO_MS));
        const proxima = novaValidade();
        const salvo = await banco.$transaction(async tx => {
          const dono = await tx.planoAprendizado.updateMany({ where: { ...chave, preparoAte: validade }, data: { preparoAte: proxima } });
          if (!dono.count) return false;
          await tx.licao.create({ data: { usuarioId, id: licaoId, fluxoId, titulo, ordem: i + 1, conteudo: JSON.parse(JSON.stringify(conteudo)) } });
          return true;
        });
        if (!salvo) return;
        validade = proxima;
      }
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
