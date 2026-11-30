import { responder, rotaPrivada } from "@/servidor/acesso/http";
import { exportarDados } from "@/servidor/privacidade/exportar";

/** "Baixar meus dados" (LGPD art. 18, II e V): o JSON com os dados da própria conta da sessão (web com cookie, app com Bearer). */
export function GET(request: Request) {
  return rotaPrivada(request, async (usuarioId) => {
    const resposta = responder(await exportarDados(usuarioId));
    resposta.headers.set("Content-Disposition", 'attachment; filename="studoo-meus-dados.json"');
    return resposta;
  });
}
