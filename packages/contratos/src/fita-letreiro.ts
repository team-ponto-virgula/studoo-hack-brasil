type Ponto = { x: number; y: number };

/** A legenda é centrada no nó. Dividir o excedente entre os dois lados mantém o passo da fita para nomes curtos. */
export function folgaDaLegenda(altura: number, atual: boolean) {
  const espaco = atual ? 140 : 80;
  return Math.max(0, Math.ceil((altura - espaco) / 2));
}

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
/** Uma palavra de 1 a 3 letras sozinha ("A…", "DE…") também não diz nada. */
const BASE_MINIMA = 4;

/**
 * Cabe inteiro, fica inteiro. Senão, mostra só palavras inteiras ("SINAL N…" vira "SINAL…").
 * Nunca corta no meio da palavra: se nem a primeira cabe ("IGUALD…") ou o que cabe é curto demais,
 * o trecho fica sem letreiro (o título inteiro está ao lado do nó).
 */
function encurtar(letras: readonly string[], capacidade: number) {
  if (letras.length <= capacidade) return letras.join('');
  if (capacidade < CAPACIDADE_MINIMA) return '';
  const cabe = letras.slice(0, capacidade - 1);
  const fimDaPalavra = letras[capacidade - 1] === ' ' ? cabe.length : cabe.lastIndexOf(' ');
  if (fimDaPalavra < 0) return '';
  const base = cabe.slice(0, fimDaPalavra).join('').replace(/[\s,;:.–—-]+$/u, '');
  return Array.from(base).length >= BASE_MINIMA ? base + '…' : '';
}
