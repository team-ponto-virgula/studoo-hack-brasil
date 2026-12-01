import { responder, rotaPrivada } from '@/servidor/acesso/http';
import { iniciarDiagnostico, responderDiagnostico, retomarDiagnostico } from '@/servidor/aprendizado/diagnostico';
import { lerObjeto } from '@/servidor/aprendizado/http';
import { exigirConsentimentoIa } from '@/servidor/privacidade/consentimento';

export const maxDuration = 90;

export function GET(request: Request) {
  return rotaPrivada(request, async usuarioId =>
    responder(await retomarDiagnostico(usuarioId, new URL(request.url).searchParams.get('id'))));
}

export function POST(request: Request) {
  return rotaPrivada(request, async usuarioId => {
    await exigirConsentimentoIa(usuarioId);
    const entrada = await lerObjeto(request);
    return responder(await (entrada.id === undefined
      ? iniciarDiagnostico(usuarioId, entrada.objetivo, entrada.guardarRascunho === true)
      : responderDiagnostico(usuarioId, entrada)));
  });
}
