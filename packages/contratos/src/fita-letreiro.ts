type Ponto = { x: number; y: number };

/** Cada inscrição acompanha um trecho do zigue-zague da esquerda para a direita. */
export function trechosDoLetreiro(pontos: readonly Ponto[], fim: Ponto | null, titulos: readonly string[]) {
  const centros = fim ? [...pontos, fim] : pontos;
  return centros.slice(1).map((seguinte, indice) => {
    const anterior = centros[indice];
    const [a, b] = anterior.x <= seguinte.x ? [anterior, seguinte] : [seguinte, anterior];
    const meioY = (a.y + b.y) / 2;
    const d = `M${a.x} ${a.y}C${a.x} ${meioY} ${b.x} ${meioY} ${b.x} ${b.y}`;
    // A corda é um limite conservador para o comprimento da curva. Reserve 50 px
    // em cada ponta (raio de 35, anel de 10 e folga) e 10 px por letra mono com espaçamento.
    const capacidade = Math.max(0, Math.floor((Math.hypot(b.x - a.x, b.y - a.y) - 100) / 10));
    const letras = Array.from((titulos[indice] ?? '').toLocaleUpperCase('pt-BR').normalize('NFC'));
    const titulo = letras.length <= capacidade ? letras.join('')
      : capacidade >= 2 ? letras.slice(0, capacidade - 1).join('').trimEnd() + '…' : '';
    return { d, titulo };
  });
}
