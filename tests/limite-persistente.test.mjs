import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { assinatura } from "../src/servidor/acesso/seguranca.ts";
import { entrar } from "../src/servidor/acesso/sessao.ts";
import { banco } from "../src/servidor/banco/cliente.ts";
import { consumirGeracaoPersistente, reiniciarLimiteDeGeracoes } from "../src/servidor/ia/limite.ts";

test("consumirGeracaoPersistente persiste no banco mesmo após reiniciarLimiteDeGeracoes", async () => {
  const limAntes = process.env.STUDOO_LIMITE_GERACOES;
  const janAntes = process.env.STUDOO_JANELA_GERACOES_MIN;
  process.env.STUDOO_LIMITE_GERACOES = "2";
  process.env.STUDOO_JANELA_GERACOES_MIN = "10";
  const usuarioId = `u-limite-${randomUUID()}`;
  try {
    assert.equal(await consumirGeracaoPersistente(usuarioId), true);
    assert.equal(await consumirGeracaoPersistente(usuarioId), true);
    // Limpa estado em memória para simular reinício do processo.
    reiniciarLimiteDeGeracoes();
    assert.equal(await consumirGeracaoPersistente(usuarioId), false);
  } finally {
    if (limAntes === undefined) delete process.env.STUDOO_LIMITE_GERACOES;
    else process.env.STUDOO_LIMITE_GERACOES = limAntes;
    if (janAntes === undefined) delete process.env.STUDOO_JANELA_GERACOES_MIN;
    else process.env.STUDOO_JANELA_GERACOES_MIN = janAntes;
  }
});

test("login por senha compartilha limites persistentes de rede e global entre web e app", async (t) => {
  const rede = "203.0.113.20";
  const chaveRede = assinatura(`login:rede:${rede}`);
  const chaveGlobal = assinatura("login:global");
  const contas = ["aluna@example.test", "aluno@example.test"];
  t.after(() => banco.tentativaLogin.deleteMany({ where: { chave: { in: [chaveRede, chaveGlobal] } } }));

  const preencher = (chave, falhas) => {
    const dados = { falhas, janelaInicio: new Date() };
    return banco.tentativaLogin.upsert({ where: { chave }, create: { chave, ...dados }, update: dados });
  };
  await preencher(chaveRede, 60);
  assert.equal((await entrar(contas[0], "senha-de-teste", "WEB", rede)).estado, "limite_login");
  assert.equal((await entrar(contas[1], "senha-de-teste", "MOBILE", rede)).estado, "limite_login");

  await preencher(chaveGlobal, 180);
  assert.equal((await entrar(contas[0], "senha-de-teste", "WEB", "loopback")).estado, "limite_login");
  assert.equal((await entrar(contas[1], "senha-de-teste", "MOBILE", "203.0.113.21")).estado, "limite_login");
});
