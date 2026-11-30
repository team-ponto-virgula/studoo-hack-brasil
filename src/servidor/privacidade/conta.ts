import { MATERIAL_COMPARTILHADO } from "@studoo/contratos";
import { confirmacaoExclusaoValida } from "@studoo/contratos/privacidade";
import { FalhaApi } from "@/servidor/acesso/http";
import { banco } from "@/servidor/banco/cliente";
import type { Prisma } from "@/servidor/banco/gerado/client";
import { encerrarChamadasDoUsuario } from "@/servidor/ia/realtime";
import { revogarApple } from "@/servidor/acesso/apple";

/**
 * Exclusão da conta pelo próprio app (App Review 5.1.1(v)): apaga no ato, numa transação, a conta e tudo o que é dela.
 * Não é desativação nem pedido por e-mail.
 *
 * - Trilhas, trechos, lições, progresso, apoio, capas, links e publicações no Explorar (os links somem, então quem
 *   abrir recebe "link inativo"); materiais enviados; foto e perfil; quem segue e quem é seguido; valeus e adições;
 *   vínculos com as denúncias e os alvos excluídos; recuperação de senha; códigos do
 *   Google; sessões de todos os aparelhos (web e app).
 * - Cópias que outras pessoas já adicionaram são delas: continuam, mas perdem o nome e o perfil de quem compartilhou.
 * - Conversa de voz ao vivo aberta é encerrada na OpenAI.
 * - Conta com Iniciar sessão com a Apple: o token é revogado na Apple (TN3194) logo depois de apagar. Se a Apple falhar,
 *   a exclusão continua valendo e a falha fica registrada sem token nem e-mail.
 *
 * Contadores de limite (`TentativaLogin`) guardam só um HMAC do escopo, sem o id legível, e vencem sozinhos.
 */
/** O rótulo das fontes de uma cópia cuja dona excluiu a conta (no lugar de "Material de Ana"). */
export const MATERIAL_SEM_NOME = "Material compartilhado";
const ehRotuloDeMaterial = (texto: unknown) => typeof texto === "string" && texto.startsWith("Material de ");

/** O conteúdo da lição copiada sem o nome de quem compartilhou; `null` quando não há o que trocar. */
export function conteudoSemNomeDoMaterial(conteudo: unknown): Prisma.InputJsonObject | null {
  if (!conteudo || typeof conteudo !== "object" || Array.isArray(conteudo)) return null;
  const atual = conteudo as Record<string, unknown>;
  let mudou = false;
  const novo: Record<string, unknown> = { ...atual };
  if (ehRotuloDeMaterial(atual.origem)) { novo.origem = MATERIAL_SEM_NOME; mudou = true; }
  if (Array.isArray(atual.referencias)) {
    novo.referencias = atual.referencias.map((ref) => {
      if (!ref || typeof ref !== "object" || (ref as { materialId?: unknown }).materialId !== MATERIAL_COMPARTILHADO) return ref;
      if ((ref as { nome?: unknown }).nome === MATERIAL_SEM_NOME) return ref;
      mudou = true;
      return { ...ref, nome: MATERIAL_SEM_NOME };
    });
  }
  return mudou ? (novo as Prisma.InputJsonObject) : null;
}

export async function excluirConta(usuarioId: string, confirmacao: unknown): Promise<void> {
  if (typeof confirmacao !== "string" || !confirmacaoExclusaoValida(confirmacao)) throw new FalhaApi("confirmacao_invalida");

  const apple = await banco.$transaction(async (tx) => {
    const usuario = await tx.usuario.findUnique({ where: { id: usuarioId }, select: { perfilId: true, appleRenovacao: true, appleCliente: true } });
    if (!usuario) throw new FalhaApi("nao_autenticado");

    const links = (await tx.linkTrilha.findMany({ where: { usuarioId }, select: { codigo: true } })).map(({ codigo }) => codigo);
    const relatos = await tx.denuncia.findMany({ where: { OR: [
      ...(usuario.perfilId ? [{ alvoTipo: "perfil", alvo: usuario.perfilId }] : []),
      ...(links.length ? [{ alvoTipo: "trilha", alvo: { in: links } }] : []),
    ] }, select: { id: true, estado: true } });
    for (const relato of relatos) {
      // O protocolo da pessoa que denunciou continua consultável sem guardar o identificador público excluído.
      await tx.denuncia.update({ where: { id: relato.id }, data: {
        alvo: "retirado-" + relato.id,
        ...(relato.estado === "aberto" ? { estado: "encerrado", resposta: "A publicação foi retirada." } : {}),
      } });
    }
    // As cópias de quem recebeu continuam, sem o nome de quem compartilhou (#200): além do vínculo (origemNome, origemPerfilId), o
    // "Material de …" que o Studoo pôs na origem da trilha, na origem de cada lição e no nome de cada fonte vira um rótulo neutro.
    const deQuem = [
      ...(usuario.perfilId ? [{ origemPerfilId: usuario.perfilId }] : []),
      ...(links.length ? [{ origemCodigo: { in: links } }] : []),
    ];
    const copias = deQuem.length
      ? await tx.planoAprendizado.findMany({ where: { OR: deQuem, NOT: { usuarioId } }, select: { usuarioId: true, id: true, origem: true } })
      : [];
    for (const copia of copias) {
      await tx.planoAprendizado.update({
        where: { usuarioId_id: { usuarioId: copia.usuarioId, id: copia.id } },
        data: { origemNome: null, origemPerfilId: null, ...(ehRotuloDeMaterial(copia.origem) ? { origem: MATERIAL_SEM_NOME } : {}) },
      });
      const licoes = await tx.licao.findMany({ where: { usuarioId: copia.usuarioId, fluxo: { planoId: copia.id } }, select: { id: true, conteudo: true } });
      for (const licao of licoes) {
        const conteudo = conteudoSemNomeDoMaterial(licao.conteudo);
        if (conteudo) await tx.licao.update({ where: { usuarioId_id: { usuarioId: copia.usuarioId, id: licao.id } }, data: { conteudo } });
      }
    }

    // Sem cascata no esquema para estes: a ordem respeita as chaves (registro e apoio → lição → trecho → trilha).
    await tx.registroEstudo.deleteMany({ where: { usuarioId } });
    await tx.apoioLicao.deleteMany({ where: { usuarioId } });
    await tx.licao.deleteMany({ where: { usuarioId } });
    await tx.fluxo.deleteMany({ where: { usuarioId } });
    // Links, eventos dos links e capas caem em cascata com a trilha.
    await tx.planoAprendizado.deleteMany({ where: { usuarioId } });
    await tx.sessao.deleteMany({ where: { usuarioId } });
    // O resto cai em cascata com a conta: materiais, foto, eventos, bloqueios, seguir, recuperação, Google. As denúncias perdem o vínculo com a conta.
    await tx.usuario.delete({ where: { id: usuarioId } });
    return { renovacao: usuario.appleRenovacao, cliente: usuario.appleCliente };
  });

  await encerrarChamadasDoUsuario(usuarioId);
  await revogarApple(apple.renovacao, apple.cliente);
}
