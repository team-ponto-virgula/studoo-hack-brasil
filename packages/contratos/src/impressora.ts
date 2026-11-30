/*
 * As regras puras da impressora da criação ao vivo (docs/ui/DIRECAO-FITA.md §4, M4 e M9), iguais na web e no app
 * (src/app/impressora.tsx e apps/mobile/src/fita-criacao.tsx). Sorteio com semente fixa: a mesma lição sai sempre do mesmo jeito.
 */

export const BLOCOS = ['▚', '▞', '▖', '▗', '▘', '▝'] as const;
/** Quantas letras atrás da última impressa ainda podem estar embaralhadas: a ~20 ms por letra, de 600 a 900 ms. */
export const JANELA_DECODIFICANDO = 32;

/** M4: o tempo até a próxima letra, de 14 a 28 ms, com pausa depois da pontuação e um respiro no espaço. */
export function ritmoDaLetra(texto: string, posicao: number): number {
  const anterior = texto[posicao - 1] ?? '';
  if (/[.,:;!?…]/.test(anterior)) return 180;
  if (anterior === ' ') return 36;
  return 14 + ((posicao * 37 + texto.length) % 15);
}

/** M4 com a proposta inteira já disponível: a linha toda, escrita e pausa antes do visto, cabe em cerca de 200 ms. */
export const LINHA_PRONTA_MS = 200;
const PASSO_PRONTO_MS = 25;
const FIM_PRONTO_MS = 50;

/**
 * M4: a agenda da lição da vez, a partir de `desde` letras já à mostra. Cada passo diz quanto esperar e quantas letras ficam
 * impressas depois dele; `fim` é a pausa antes do visto.
 * - Com as linhas ainda chegando: a escrita começa após 120 ms e anda uma letra por vez no `ritmoDaLetra`; o visto, 160 ms depois.
 * - Com a proposta inteira (`pronta`, como chega da IA real): ninguém espera pela impressora. A linha sai em até 6 passos de
 *   25 ms, com várias letras por passo (o M9 continua decodificando, só mais curto), e o visto vem 50 ms depois.
 * O relógio de cada passo é um `setTimeout`: no app ele anda no ritmo dos quadros, por isso os passos são poucos e largos.
 */
export function agendaDaLinha(texto: string, pronta: boolean, desde = 0): { passos: { espera: number; letras: number }[]; fim: number } {
  const passos: { espera: number; letras: number }[] = [];
  if (pronta) {
    const faltam = Math.max(0, texto.length - desde);
    const quantos = Math.min(faltam, (LINHA_PRONTA_MS - FIM_PRONTO_MS) / PASSO_PRONTO_MS);
    for (let passo = 1; passo <= quantos; passo += 1) passos.push({ espera: PASSO_PRONTO_MS, letras: desde + Math.round((faltam * passo) / quantos) });
    return { passos, fim: FIM_PRONTO_MS };
  }
  for (let letras = desde + 1; letras <= texto.length; letras += 1) passos.push({ espera: letras === 1 ? 120 : ritmoDaLetra(texto, letras - 1), letras });
  return { passos, fim: 160 };
}

/**
 * M9: o trecho já impresso da lição da vez, em pedaços. Uma letra em cada cinco, dentro da janela, ainda aparece como um
 * bloco (`bloco`) e resolve da esquerda para a direita conforme as próximas chegam; espaços nunca embaralham. Com a lição
 * inteira impressa, nada fica embaralhado.
 */
export function trechoDecodificando(texto: string, letras: number): { texto: string; bloco?: true }[] {
  const pedacos: { texto: string; bloco?: true }[] = [];
  const fim = Math.min(letras, texto.length);
  for (let posicao = 0; posicao < fim; posicao += 1) {
    const letra = texto[posicao];
    const embaralhada = fim < texto.length && fim - posicao <= JANELA_DECODIFICANDO && letra !== ' ' && (posicao * 7 + texto.length) % 5 === 0;
    if (embaralhada) pedacos.push({ texto: BLOCOS[(posicao + fim) % BLOCOS.length], bloco: true });
    else if (pedacos.length && !pedacos[pedacos.length - 1].bloco) pedacos[pedacos.length - 1].texto += letra;
    else pedacos.push({ texto: letra });
  }
  return pedacos;
}
