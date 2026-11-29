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
