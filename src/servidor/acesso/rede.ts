import { isIP } from "node:net";

export function enderecoRede(request: Request): string {
  if (process.env.STUDOO_PROXY_HTTPS !== "1") return "loopback";

  // O proxy de entrada acrescenta o IP observado por ele no fim da cadeia.
  const encaminhado = request.headers.get("x-forwarded-for");
  const ip = encaminhado?.slice(encaminhado.lastIndexOf(",") + 1).trim();
  return ip && isIP(ip) ? ip : "desconhecido";
}
