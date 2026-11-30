/*
 * Os dois endereços de instalação, lidos no servidor a CADA pedido (nunca no build): trocar a variável no Dokploy muda a página e o
 * /baixar sem publicar de novo.
 *  - STUDOO_APK_URL: o APK do Android. Padrão: o APK de 30/11/2026 (versão 0.1.0, pacote com.studoo.mobile.dev, só ARM), para Android 7 ou mais novo.
 *  - STUDOO_TESTFLIGHT_URL: substitui o convite público do TestFlight. Vazia ou inválida desativa o convite no iPhone.
 * Só endereço https, sem usuário nem senha: qualquer outra coisa (http, javascript:, texto solto) é ignorada.
 */
export const APK_PADRAO = 'https://github.com/team-ponto-virgula/studoo-hack-brasil/releases/download/android-v0.1.0-2026-11-30-final/studoo-0.1.0-2026-11-30-final.apk';
export const TESTFLIGHT_PADRAO = 'https://testflight.apple.com/join/3zqhGSbD';

export interface LinksDoSite {
  apk: string;
  /** null = o TestFlight ainda não tem link público. */
  testflight: string | null;
}

function enderecoHttps(valor: string | undefined): string | null {
  const texto = valor?.trim();
  if (!texto) return null;
  try {
    const url = new URL(texto);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function linksDoSite(env: Record<string, string | undefined> = process.env): LinksDoSite {
  return {
    apk: enderecoHttps(env.STUDOO_APK_URL) ?? APK_PADRAO,
    testflight: enderecoHttps(env.STUDOO_TESTFLIGHT_URL ?? TESTFLIGHT_PADRAO),
  };
}

/*
 * O tamanho do APK padrão foi conferido no cabeçalho `content-length` do download em 30/11/2026.
 * Quando o link vem da variável, a linha de apoio sai sem o tamanho. Ao trocar o build padrão, medir de
 * novo (`curl -sIL <link>`) e atualizar este número.
 */
export const APK_PADRAO_BYTES = 65_822_850;

/** Megabytes decimais com uma casa, cortando em vez de arredondar para cima. */
export function tamanhoEmMb(bytes: number): string {
  const decimos = Math.floor(bytes / 100_000);
  return `${Math.floor(decimos / 10)},${decimos % 10} MB`;
}

/** O tamanho a mostrar para o link em uso: o medido, só para o link padrão; senão null. */
export function tamanhoDoApk(links: LinksDoSite): string | null {
  return links.apk === APK_PADRAO ? tamanhoEmMb(APK_PADRAO_BYTES) : null;
}
