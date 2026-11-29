type Ponto = { x: number; y: number };

/** Cada inscrição acompanha um trecho do zigue-zague da esquerda para a direita. */
export function trechosDoLetreiro(pontos: readonly Ponto[], fim: Ponto | null) {
  const centros = fim ? [...pontos, fim] : pontos;
  return centros.slice(1).map((seguinte, indice) => {
    const anterior = centros[indice];
    const [a, b] = anterior.x <= seguinte.x ? [anterior, seguinte] : [seguinte, anterior];
    const meioY = (a.y + b.y) / 2;
    return `M${a.x} ${a.y}C${a.x} ${meioY} ${b.x} ${meioY} ${b.x} ${b.y}`;
  });
}
