import { after } from "next/server";
import { FalhaApi, responder, rotaPrivada } from "@/servidor/acesso/http";
import { lerObjeto } from "@/servidor/aprendizado/http";
import { aceitarProposta, listarPlanos } from "@/servidor/aprendizado/servico";
import { exigirConsentimentoIa } from "@/servidor/privacidade/consentimento";

export const maxDuration = 300;

export function GET(request: Request) {
  return rotaPrivada(request, async (usuarioId) => responder(await listarPlanos(usuarioId)));
}

export function POST(request: Request) {
  return rotaPrivada(request, async (usuarioId) => {
    await exigirConsentimentoIa(usuarioId);
    const { token, preparoProgressivo } = await lerObjeto(request);
    if (typeof token !== "string") throw new FalhaApi("invalido");
    return responder(await aceitarProposta(usuarioId, token, preparoProgressivo === true ? after : undefined));
  });
}
