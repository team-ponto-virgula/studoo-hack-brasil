// #264 (retenção, LGPD art. 15 e 16): a limpeza de hora em hora (npm run estudio:limpar) também apaga as sessões vencidas, que antes só
// saíam quando a mesma conta entrava de novo, e os contadores de limite (TentativaLogin) cuja janela já venceu em qualquer escopo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { banco } from '../src/servidor/banco/cliente';
import { janelaMaximaDosLimitesMs, limparExpirados } from '../src/servidor/estudio/limpeza';

const HORA = 60 * 60_000;

test('a janela máxima é 24 h, ou a das gerações e dos visitantes quando configurada maior', () => {
  assert.equal(janelaMaximaDosLimitesMs({}), 24 * HORA);
  assert.equal(janelaMaximaDosLimitesMs({ STUDOO_JANELA_GERACOES_MIN: '60' }), 24 * HORA);
  assert.equal(janelaMaximaDosLimitesMs({ STUDOO_JANELA_GERACOES_MIN: String(48 * 60) }), 48 * HORA);
  assert.equal(janelaMaximaDosLimitesMs({ STUDOO_JANELA_VISITANTES_MIN: String(30 * 60), STUDOO_JANELA_GERACOES_MIN: 'x' }), 30 * HORA);
});

test('limparExpirados apaga sessões vencidas e contadores velhos, e mantém os vigentes', async () => {
  const agora = new Date();
  const usuario = await banco.usuario.create({ data: { email: `limpeza-${randomUUID()}@exemplo.test`, fuso: 'America/Sao_Paulo' }, select: { id: true } });
  const marca = randomUUID().replace(/-/g, '');
  const sessoes = { vencida: `vencida-${marca}`, vigente: `vigente-${marca}` };
  const contadores = { velho: `velho-${marca}`, recente: `recente-${marca}` };
  try {
    await banco.sessao.createMany({ data: [
      { tokenHash: sessoes.vencida, usuarioId: usuario.id, criadaEm: new Date(agora.getTime() - 10 * HORA), expiraEm: new Date(agora.getTime() - HORA) },
      { tokenHash: sessoes.vigente, usuarioId: usuario.id, criadaEm: agora, expiraEm: new Date(agora.getTime() + 8 * HORA) },
    ] });
    await banco.tentativaLogin.createMany({ data: [
      { chave: contadores.velho, falhas: 3, janelaInicio: new Date(agora.getTime() - 25 * HORA) },
      { chave: contadores.recente, falhas: 3, janelaInicio: new Date(agora.getTime() - 23 * HORA) },
    ] });

    const resultado = await limparExpirados(agora);
    assert.ok(resultado.sessoesVencidasRemovidas >= 1);
    assert.ok(resultado.contadoresVelhosRemovidos >= 1);

    assert.equal(await banco.sessao.count({ where: { tokenHash: sessoes.vencida } }), 0, 'a sessão vencida sai');
    assert.equal(await banco.sessao.count({ where: { tokenHash: sessoes.vigente } }), 1, 'a vigente fica: ninguém é desconectado');
    assert.equal(await banco.tentativaLogin.count({ where: { chave: contadores.velho } }), 0, 'o contador de janela velha sai');
    assert.equal(await banco.tentativaLogin.count({ where: { chave: contadores.recente } }), 1, 'o de janela ainda vigente (voz/gerações do dia) fica');
  } finally {
    await banco.tentativaLogin.deleteMany({ where: { chave: { in: Object.values(contadores) } } });
    await banco.sessao.deleteMany({ where: { usuarioId: usuario.id } });
    await banco.usuario.delete({ where: { id: usuario.id } });
    await banco.$disconnect();
  }
});
