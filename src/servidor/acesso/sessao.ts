import { createHash, createHmac, randomBytes } from "node:crypto";
import { banco } from "@/servidor/banco/cliente";
import type { CanalSessao, Prisma } from "@/servidor/banco/gerado/client";
import { normalizarEmail, verificarSenha } from "./credenciais";
import { consumirLimite, emailPermitido } from "./seguranca";
import { duracaoSessao } from "./origem";

const janelaLoginMs = 60_000;
const limiteFalhas = 5;
const limitePorRede = 60;
const limiteGlobal = 180;

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

type ResultadoLogin = { estado: "ok"; token: string; expiraEm: Date } | { estado: "credenciais_invalidas" | "limite_login" };

export async function entrar(emailEntrada: unknown, senha: unknown, canal: CanalSessao = "WEB", rede = "loopback"): Promise<ResultadoLogin> {
  const email = normalizarEmail(emailEntrada);
  const segredo = process.env.STUDOO_CHAVE_ASSINATURA ?? "";
  if (!/^(?:[a-fA-F0-9]{2}){32,}$/.test(segredo)) throw new Error("Configuração de autenticação ausente");

  // O orçamento de tentativas é compartilhado pela web e pelo app. A transação termina antes de calcular o hash da senha.
  const permitido = await banco.$transaction(async (tx) => {
    if (rede !== "loopback" && rede !== "desconhecido" &&
      !(await consumirLimite(tx, `login:rede:${rede}`, limitePorRede, janelaLoginMs))) return false;
    return consumirLimite(tx, "login:global", limiteGlobal, janelaLoginMs);
  });
  if (!permitido) return { estado: "limite_login" };

  // A chave histórica limita falhas por conta, independentemente da rede de origem.
  const chave = createHmac("sha256", Buffer.from(segredo, "hex"))
    .update(`login\0loopback\0${email ?? ""}`).digest("hex");

  return banco.$transaction(async (transacao): Promise<ResultadoLogin> => {
    await transacao.$queryRaw`SELECT 1::int FROM pg_advisory_xact_lock(hashtextextended(${chave}, 0::bigint))`;
    const agora = new Date();
    const tentativa = await transacao.tentativaLogin.findUnique({ where: { chave } });
    const vigente = tentativa && agora.getTime() - tentativa.janelaInicio.getTime() < janelaLoginMs;
    if (vigente && tentativa.falhas >= limiteFalhas) return { estado: "limite_login" };

    const usuario = email && emailPermitido(email)
      ? await transacao.usuario.findUnique({ where: { email }, select: { id: true, senhaHash: true } })
      : null;
    const senhaCorreta = await verificarSenha(senha, usuario?.senhaHash ?? undefined);
    if (!usuario || !senhaCorreta) {
      const dados = vigente
        ? { falhas: tentativa.falhas + 1, janelaInicio: tentativa.janelaInicio }
        : { falhas: 1, janelaInicio: agora };
      await transacao.tentativaLogin.upsert({ where: { chave }, create: { chave, ...dados }, update: dados });
      return { estado: "credenciais_invalidas" };
    }

    await transacao.tentativaLogin.deleteMany({ where: { chave } });
    return { estado: "ok", ...await criarSessao(usuario.id, canal, transacao) };

  });
}

export async function usuarioDaSessao(token: string, canal: CanalSessao) {
  const sessao = await banco.sessao.findUnique({
    where: { tokenHash: hashToken(token), canal, expiraEm: { gt: new Date() } },
    select: { usuarioId: true },
  });
  return sessao?.usuarioId ?? null;
}

export async function revogarSessao(usuarioId: string, token: string, canal: CanalSessao) {
  await banco.sessao.deleteMany({ where: { usuarioId, tokenHash: hashToken(token), canal } });
}

export async function criarSessao(
  usuarioId: string,
  canal: CanalSessao,
  transacao: Prisma.TransactionClient = banco,
  duracaoSegundos = duracaoSessao,
  onboardingInicial = false,
) {
  const token = randomBytes(32).toString('base64url');
  const agora = new Date();
  const expiraEm = new Date(agora.getTime() + duracaoSegundos * 1000);
  await transacao.sessao.deleteMany({ where: { usuarioId, expiraEm: { lte: agora } } });
  await transacao.sessao.create({ data: { tokenHash: hashToken(token), usuarioId, canal, criadaEm: agora, expiraEm, onboardingInicial } });
  return { token, expiraEm };
}
