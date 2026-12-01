import { banco } from "../banco/cliente";
import {
  DOMINIO_EMAIL_VISITANTE,
  PRAZO_VISITANTE_MS,
  PREFIXO_EMAIL_VISITANTE,
  timestampEmailVisitante,
} from "../acesso/visitante";

const UM_DIA_MS = 24 * 60 * 60_000;

/**
 * A maior janela de limite em uso (#264): 24 h (voz e gerações por dia), ou mais, se a janela das gerações ou dos visitantes for
 * configurada maior. Um contador (`TentativaLogin`) cuja janela começou antes disso já venceu em qualquer escopo: apagá-lo não muda
 * nenhum limite, porque o próximo pedido abriria uma janela nova de qualquer jeito.
 */
export function janelaMaximaDosLimitesMs(env: Record<string, string | undefined> = process.env): number {
  const minutos = [env.STUDOO_JANELA_GERACOES_MIN, env.STUDOO_JANELA_VISITANTES_MIN].map(Number).filter((n) => Number.isInteger(n) && n > 0);
  return Math.max(UM_DIA_MS, ...minutos.map((m) => m * 60_000));
}

export async function limparExpirados(agora = new Date(), prazoVisitanteMs = PRAZO_VISITANTE_MS) {
  const materiais = await banco.materialEstudo.deleteMany({
    where: { expiraEm: { lte: agora } },
  });
  await banco.diagnosticoAprendizado.deleteMany({ where: { expiraEm: { lte: agora } } });
  // Sessões vencidas (#264): antes só saíam quando a mesma conta entrava de novo.
  const sessoes = await banco.sessao.deleteMany({ where: { expiraEm: { lte: agora } } });
  // Contadores de limite com a janela velha (#264): guardam só um HMAC do escopo, mas não precisam ficar para sempre.
  const contadores = await banco.tentativaLogin.deleteMany({
    where: { janelaInicio: { lt: new Date(agora.getTime() - janelaMaximaDosLimitesMs()) } },
  });

  const candidatos = await banco.usuario.findMany({
    where: {
      email: { startsWith: PREFIXO_EMAIL_VISITANTE, endsWith: DOMINIO_EMAIL_VISITANTE },
    },
    select: { id: true, email: true },
  });

  const idsExpirados = candidatos
    .filter((u) => {
      const criadoEm = timestampEmailVisitante(u.email);
      return criadoEm !== null && agora.getTime() - criadoEm >= prazoVisitanteMs;
    })
    .map((u) => u.id);

  let visitantesExpiradosRemovidos = 0;
  if (idsExpirados.length > 0) {
    await banco.$transaction(async (tx) => {
      await tx.registroEstudo.deleteMany({ where: { usuarioId: { in: idsExpirados } } });
      await tx.apoioLicao.deleteMany({ where: { usuarioId: { in: idsExpirados } } });
      await tx.licao.deleteMany({ where: { usuarioId: { in: idsExpirados } } });
      await tx.fluxo.deleteMany({ where: { usuarioId: { in: idsExpirados } } });
      await tx.planoAprendizado.deleteMany({ where: { usuarioId: { in: idsExpirados } } });
      await tx.sessao.deleteMany({ where: { usuarioId: { in: idsExpirados } } });
      await tx.materialEstudo.deleteMany({ where: { usuarioId: { in: idsExpirados } } });
      const removidos = await tx.usuario.deleteMany({ where: { id: { in: idsExpirados } } });
      visitantesExpiradosRemovidos = removidos.count;
    });
  }

  return {
    materiaisExpiradosRemovidos: materiais.count,
    sessoesVencidasRemovidas: sessoes.count,
    contadoresVelhosRemovidos: contadores.count,
    visitantesExpiradosRemovidos,
  };
}
