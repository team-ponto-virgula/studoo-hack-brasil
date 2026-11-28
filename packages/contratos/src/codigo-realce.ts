/*
 * O trecho de código da lição como num editor (issue #120): cada linha com o recuo dela e as partes coloridas por tipo
 * (palavra da linguagem, texto entre aspas, número, comentário e chamada de função). A web (`src/app/aula.tsx`) e o app
 * (`apps/mobile/src/aula-formatos.tsx`) desenham o mesmo resultado, com as mesmas cores.
 *
 * Não é um analisador de linguagem: reconhece o que é comum a Python, JavaScript, SQL e shell, que são as linguagens das
 * lições, linha por linha. O que não reconhece fica com a cor do texto. A lacuna (três ou mais sublinhados, como em
 * `partesDaLacuna`) vira uma parte própria, inclusive no meio de um texto entre aspas.
 */

export type TipoDaParteDoCodigo = 'texto' | 'palavra' | 'aspas' | 'numero' | 'comentario' | 'funcao' | 'lacuna';
export type ParteDoCodigo = { tipo: TipoDaParteDoCodigo; texto: string };
/** `recuo`: os espaços do começo da linha (a tabulação conta 4). Eles continuam no começo de `partes`. */
export type LinhaDoCodigo = { recuo: number; partes: ParteDoCodigo[] };

/** Cores sobre o fundo do bloco (`CORES_DO_CODIGO.fundo`, o azul do texto do Studoo): todas passam de 7:1 de contraste. */
export const CORES_DO_CODIGO = {
  fundo: '#0B1B5C',
  texto: '#FFFFFF',
  palavra: '#FF9CCB',
  aspas: '#9EE6A6',
  numero: '#FFC870',
  funcao: '#8CCBFF',
  comentario: '#A3AED6',
  /** O que a pessoa digita, no lugar da lacuna. */
  lacuna: '#FFE58F',
} as const;

/** Largura de um caractere da fonte monoespaçada, em em. O app usa para o recuo das linhas que quebram. */
export const LARGURA_DO_CARACTERE_EM_EM = 0.6;

const PALAVRAS = new Set([
  // Python
  'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'False',
  'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'None', 'nonlocal', 'not', 'or', 'pass', 'raise',
  'return', 'True', 'try', 'while', 'with', 'yield',
  // JavaScript e TypeScript
  'case', 'catch', 'const', 'default', 'do', 'export', 'extends', 'false', 'function', 'interface', 'let', 'new', 'null', 'of',
  'switch', 'this', 'throw', 'true', 'type', 'typeof', 'undefined', 'var', 'void',
  // SQL, em maiúsculas
  'SELECT', 'FROM', 'WHERE', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'OUTER', 'ON', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET',
  'DELETE', 'CREATE', 'TABLE', 'DROP', 'ALTER', 'AND', 'OR', 'NOT', 'NULL', 'ORDER', 'GROUP', 'BY', 'HAVING', 'LIMIT', 'AS',
  'DISTINCT', 'COUNT', 'IS', 'IN', 'LIKE', 'PRIMARY', 'KEY',
  // shell
  'echo', 'export', 'then', 'fi', 'done', 'esac',
]);

const LACUNA = /^_{3,}/;
const NUMERO = /^(?:0[xX][\da-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/;
const NOME = /^[A-Za-z_À-ÿ][\wÀ-ÿ]*/;

function comentarioAqui(linha: string, i: number): boolean {
  const antes = i === 0 ? '' : linha[i - 1];
  const depois = linha[i + 1] ?? '';
  const comecoOuEspaco = i === 0 || /\s/.test(antes);
  // `# nota` (Python, shell); `#fff` e `#include` não são comentário.
  if (linha[i] === '#') return comecoOuEspaco && (depois === '' || depois === ' ' || depois === '!');
  // `// nota`, mas não o `//` de `https://`.
  if (linha[i] === '/' && depois === '/') return antes !== ':';
  // `-- nota` do SQL.
  if (linha[i] === '-' && depois === '-') return comecoOuEspaco && (linha[i + 2] === ' ' || linha[i + 2] === undefined);
  return false;
}

/** Junta partes vizinhas do mesmo tipo (menos a lacuna, que é sempre uma só). */
function juntar(partes: ParteDoCodigo[], tipo: TipoDaParteDoCodigo, texto: string) {
  if (!texto && tipo !== 'lacuna') return;
  const ultima = partes[partes.length - 1];
  if (ultima && ultima.tipo === tipo && tipo !== 'lacuna') ultima.texto += texto;
  else partes.push({ tipo, texto });
}

/** O texto entre aspas a partir de `i` (a aspa de abertura), com as lacunas de dentro separadas. Devolve onde parou. */
function lerAspas(linha: string, i: number, partes: ParteDoCodigo[]): number {
  const aspa = linha[i];
  let j = i + 1;
  let trecho = aspa;
  while (j < linha.length) {
    const lacuna = LACUNA.exec(linha.slice(j));
    if (lacuna) {
      juntar(partes, 'aspas', trecho);
      juntar(partes, 'lacuna', '');
      trecho = '';
      j += lacuna[0].length;
      continue;
    }
    const c = linha[j];
    trecho += c;
    j += 1;
    if (c === '\\' && j < linha.length) { trecho += linha[j]; j += 1; continue; }
    if (c === aspa) break;
  }
  juntar(partes, 'aspas', trecho);
  return j;
}

function partesDaLinha(linha: string): ParteDoCodigo[] {
  const partes: ParteDoCodigo[] = [];
  let i = 0;
  while (i < linha.length) {
    const resto = linha.slice(i);
    const lacuna = LACUNA.exec(resto);
    if (lacuna) { juntar(partes, 'lacuna', ''); i += lacuna[0].length; continue; }
    const c = linha[i];
    if (comentarioAqui(linha, i)) {
      // O comentário vai até o fim da linha, com a lacuna de dentro separada.
      const pedacos = resto.split(/_{3,}/);
      pedacos.forEach((pedaco, posicao) => {
        juntar(partes, 'comentario', pedaco);
        if (posicao < pedacos.length - 1) juntar(partes, 'lacuna', '');
      });
      break;
    }
    if (c === '"' || c === "'" || c === '`') { i = lerAspas(linha, i, partes); continue; }
    const antes = i === 0 ? '' : linha[i - 1];
    const numero = /[\wÀ-ÿ]/.test(antes) ? null : NUMERO.exec(resto);
    if (numero) { juntar(partes, 'numero', numero[0]); i += numero[0].length; continue; }
    const nome = NOME.exec(resto);
    if (nome) {
      // Uma lacuna colada no nome (`max____`) não é parte dele: o nome para antes dela.
      const palavra = nome[0].split(/_{3,}/)[0];
      const depois = linha.slice(i + palavra.length);
      const tipo: TipoDaParteDoCodigo = PALAVRAS.has(palavra) ? 'palavra' : /^\s*\(/.test(depois) ? 'funcao' : 'texto';
      juntar(partes, tipo, palavra);
      i += palavra.length;
      continue;
    }
    juntar(partes, 'texto', c);
    i += 1;
  }
  return partes;
}

/** As linhas do trecho, cada uma com o recuo e as partes coloridas. As linhas vazias continuam (com `partes` vazio). */
export function linhasDoCodigo(texto: string): LinhaDoCodigo[] {
  return texto
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '    ')
    .split('\n')
    .map((linha) => linha.replace(/\s+$/, ''))
    .map((linha) => ({ recuo: /^ */.exec(linha)![0].length, partes: partesDaLinha(linha) }));
}

/** As partes sem os espaços do recuo, para quem desenha o recuo com margem (o app): a linha que quebra fica alinhada a ele. */
export function partesSemRecuo(linha: LinhaDoCodigo): ParteDoCodigo[] {
  const [primeira, ...resto] = linha.partes;
  if (!primeira || primeira.tipo !== 'texto' || linha.recuo === 0) return linha.partes;
  const texto = primeira.texto.slice(linha.recuo);
  return texto ? [{ ...primeira, texto }, ...resto] : resto;
}
