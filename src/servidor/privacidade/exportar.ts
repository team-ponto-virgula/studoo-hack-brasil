import { FalhaApi } from "@/servidor/acesso/http";
import { consumirLimite } from "@/servidor/acesso/seguranca";
import { banco } from "@/servidor/banco/cliente";

/** Quantas cópias por hora cada conta pode baixar. */
export const LIMITE_EXPORTAR = { quantidade: 5, janelaMs: 60 * 60_000 };

/**
 * "Baixar meus dados" (LGPD art. 18, II e V; #262): uma cópia em JSON do que é da própria conta. Toda consulta filtra pelo
 * `usuarioId` da sessão; nada vem de parâmetro.
 *
 * Fica de fora: hash da senha, tokens e sessões, o token e os identificadores da Apple e do Google (só se a conta está ligada),
 * a foto em si (só se existe), o conteúdo gerado das lições, e tudo o que traz dado de outra pessoa: quem segue a conta, quem
 * ela segue ou bloqueia, as denúncias e o nome de quem compartilhou uma trilha recebida.
 */
export async function exportarDados(usuarioId: string) {
  const dentro = await banco.$transaction((tx) => consumirLimite(tx, `privacidade:exportar:${usuarioId}`, LIMITE_EXPORTAR.quantidade, LIMITE_EXPORTAR.janelaMs));
  if (!dentro) throw new FalhaApi("limite_estudio");

  const conta = await banco.usuario.findUnique({
    where: { id: usuarioId },
    select: {
      email: true, fuso: true, metaLicoesDia: true, googleSub: true, appleSub: true,
      perfilNome: true, perfilCor: true, perfilId: true, perfilResumo: true, perfilInteresses: true, perfilModeracao: true,
      comunidadeSuspensa: true, consentimentoIaEm: true, consentimentoIaVersao: true,
      foto: { select: { criadaEm: true } },
      diasDeEstudo: { select: { dia: true }, orderBy: { dia: "asc" } },
      materiais: { select: { nome: true, paginas: true, expiraEm: true } },
      planos: {
        orderBy: { criadoEm: "asc" },
        select: {
          id: true, titulo: true, objetivo: true, descricao: true, tema: true, criadoEm: true, origemCodigo: true,
          fluxos: {
            orderBy: { ordem: "asc" },
            select: {
              titulo: true,
              licoes: {
                orderBy: { ordem: "asc" },
                select: {
                  id: true, titulo: true,
                  conclusao: { select: { concluidoEm: true, pratica: true, segundos: true, acertosDePrimeira: true, exercicios: true } },
                },
              },
            },
          },
          links: { select: { codigo: true, noPerfil: true, noExplorar: true, tema: true, legenda: true, publicadaEm: true, criadoEm: true, adicoes: true, moderacao: true, oculta: true } },
        },
      },
    },
  });
  if (!conta) throw new FalhaApi("nao_autenticado");

  const { googleSub, appleSub, foto, diasDeEstudo, materiais, planos, consentimentoIaEm, consentimentoIaVersao, ...perfil } = conta;
  return {
    exportadoEm: new Date().toISOString(),
    conta: { ...perfil, entraComGoogle: googleSub !== null, entraComApple: appleSub !== null, temFoto: foto !== null },
    consentimentoIa: { aceitoEm: consentimentoIaEm, versao: consentimentoIaVersao },
    diasDeEstudo: diasDeEstudo.map(({ dia }) => dia),
    materiais,
    trilhas: planos.map(({ origemCodigo, links, ...plano }) => ({ ...plano, recebida: origemCodigo !== null, publicacao: links[0] ?? null })),
  };
}
