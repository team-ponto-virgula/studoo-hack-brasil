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
    return { d, titulo: encurtar(letras, capacidade) };
  });
}

/** Menos de 6 letras não dizem nada: o trecho fica sem letreiro (o título inteiro está ao lado do nó). */
const CAPACIDADE_MINIMA = 6;

/**
 * Cabe inteiro, fica inteiro. Senão, corta na última palavra inteira ("SINAL N…" vira "SINAL…"),
 * desde que ela guarde ao menos metade do espaço; se não guardar ("A RELAÇ…"), corta na letra.
 */
function encurtar(letras: readonly string[], capacidade: number) {
  if (letras.length <= capacidade) return letras.join('');
  if (capacidade < CAPACIDADE_MINIMA) return '';
  const cabe = letras.slice(0, capacidade - 1);
  const fimDaPalavra = letras[capacidade - 1] === ' ' ? cabe.length : cabe.lastIndexOf(' ');
  const base = fimDaPalavra >= cabe.length / 2 ? cabe.slice(0, fimDaPalavra) : cabe;
  return base.join('').replace(/[\s,;:.–—-]+$/u, '') + '…';
}
