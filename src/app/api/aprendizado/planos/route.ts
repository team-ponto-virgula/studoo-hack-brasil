import { after } from "next/server";
import { responder, rotaPrivada } from "@/servidor/acesso/http";
import { lerCampoTexto } from "@/servidor/aprendizado/http";
import { aceitarProposta, listarPlanos } from "@/servidor/aprendizado/servico";
import { exigirConsentimentoIa } from "@/servidor/privacidade/consentimento";

export const maxDuration = 300;

export function GET(request: Request) {
  return rotaPrivada(request, async (usuarioId) => responder(await listarPlanos(usuarioId)));
}

export function POST(request: Request) {
  return rotaPrivada(request, async (usuarioId) => {
    await exigirConsentimentoIa(usuarioId);
    const token = await lerCampoTexto(request, "token");
    return responder(await aceitarProposta(usuarioId, token, after));
  });
}
