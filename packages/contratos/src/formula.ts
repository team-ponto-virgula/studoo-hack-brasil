/*
 * Fórmulas (spec 15, seção 1): LaTeX restrito → árvore fechada.
 *
 * A IA escreve a fórmula num LaTeX pequeno; o Studoo a lê com este parser (sem `eval`, sem biblioteca), valida e desenha a
 * árvore. Tudo o que está fora da lista abaixo invalida a fórmula, que cai para o texto linear, e a lição continua.
 *
 * O que vale:
 * - números (`3`, `3.5`: o ponto decimal vem na fonte e a vírgula aparece na tela), variáveis de uma letra e vírgula ou
 *   ponto e vírgula como separador (`C = (4, 0)`); um par com decimal usa ponto e vírgula, para não confundir com a vírgula
 *   decimal: `(1.5, 2)` fica `(1.5; 2)` e aparece "(1,5; 2)";
 * - operadores `+ - \times \div = \neq \approx < > \leq \geq \to` (e os apelidos `\cdot * / \ne \le \ge \rightarrow` e os
 *   caracteres `− × ÷ · ≠ ≈ ≤ ≥ →`, que viram o operador de sempre) e parênteses (`\left( … \right)` vale);
 * - `\frac{a}{b}`, `x^2`, `x_A`, `x_A^2`, `\sqrt{x}` (só a raiz quadrada), `\text{…}`, `\%`, as letras gregas da escola (`\Delta`, `\pi`,
 *   `\alpha`, `\beta`, `\gamma`, `\delta`, `\theta`, `\lambda`, `\mu`, `\sigma`, `\phi`, `\omega`, `\Sigma`, `\Omega`, ou o caractere) e o grau,
 *   `30^\circ` (ou `30°`);
 * - as funções `\sin \cos \tan \cot \ln \log \arcsin \arccos \arctan` (e `sen`, `tg`, `cotg`, `arcsen`, `arctg`, com ou sem barra,
 *   que a IA também escreve): nomes retos, no peso do texto, que a tela mostra como "sen", "cos", "tg", "cotg", "ln", "log"; levam
 *   expoente (`\sin^2 x`) e base (`\log_2 8`) e um argumento (`\sin x`, `\sin(2x + 1)`). A tela nunca mostra "sin" nem "tan";
 * - `\begin{bmatrix|pmatrix|vmatrix} a & b \\ c & d \end{…}`, até 4 × 4 (`vmatrix` é o determinante e é quadrado);
 * - os três destaques `\foco{…}`, `\procurado{…}` e `\resposta{…}`, no máximo dois por fórmula e sem um dentro do outro.
 * Espaços (`\,`, `\;`, `\:`, `\!`, `\ `, `\quad`, `\qquad`) são aceitos e ignorados: quem decide o respiro é o motor.
 */

export const LIMITES_FORMULA = {
  caracteres: 300,
  profundidade: 6,
  nos: 200,
  destaques: 2,
  matrizes: 2,
  linhasDaMatriz: 4,
  colunasDaMatriz: 4,
  digitosDoNumero: 12,
  texto: 40,
} as const;

export type PapelDestaque = "foco" | "procurado" | "resposta";
export const PAPEIS_DESTAQUE: readonly PapelDestaque[] = ["foco", "procurado", "resposta"];

/** O menos fica como hífen na árvore; quem mostra usa o sinal de menos de verdade (`−`, U+2212). */
export type OperadorFormula = "+" | "-" | "×" | "÷" | "=" | "≠" | "≈" | "<" | ">" | "≤" | "≥" | "→";

/** As letras gregas que a fórmula desenha (o contorno está em `glifos.ts`, da Noto Sans). */
export const SIMBOLOS_GREGOS = ["Δ", "π", "α", "β", "γ", "δ", "θ", "λ", "μ", "σ", "φ", "ω", "Σ", "Ω"] as const;
export type SimboloGrego = (typeof SIMBOLOS_GREGOS)[number];
export type SimboloDaFormula = SimboloGrego | "°";

/**
 * As funções que a fórmula conhece, pelo nome que a TELA mostra (a notação brasileira: "sen", nunca "sin"; "tg", nunca "tan"). A IA escreve
 * `\sin`, `\cos`, `\tan`, `\cot`, `\ln`, `\log`, `\arcsin`, `\arccos`, `\arctan`; "sen", "tg", "cotg", "arcsen" e "arctg" também valem.
 */
export const NOMES_DE_FUNCAO = ["sen", "cos", "tg", "cotg", "ln", "log", "arcsen", "arccos", "arctg"] as const;
export type NomeDeFuncao = (typeof NOMES_DE_FUNCAO)[number];

/** O comando (ou a palavra solta) que vira cada função: a IA em inglês, em português ou com `\operatorname`. */
const FUNCAO_PELO_NOME: Readonly<Record<string, NomeDeFuncao>> = {
  sin: "sen", sen: "sen", cos: "cos", tan: "tg", tg: "tg", cot: "cotg", cotg: "cotg", ln: "ln", log: "log",
  arcsin: "arcsen", arcsen: "arcsen", arccos: "arccos", arctan: "arctg", arctg: "arctg",
};

const COMANDO_DA_FUNCAO: Readonly<Record<NomeDeFuncao, string>> = {
  sen: "\\sin", cos: "\\cos", tg: "\\tan", cotg: "\\cot", ln: "\\ln", log: "\\log", arcsen: "\\arcsin", arccos: "\\arccos", arctg: "\\arctan",
};

/** Como o leitor de tela diz cada função (o argumento vem depois: "seno de x"). */
const FALADO_DA_FUNCAO: Readonly<Record<NomeDeFuncao, string>> = {
  sen: "seno", cos: "cosseno", tg: "tangente", cotg: "cotangente", ln: "logaritmo natural", log: "logaritmo",
  arcsen: "arco seno", arccos: "arco cosseno", arctg: "arco tangente",
};

/** O comando de cada letra grega, e o contrário para ler. */
const COMANDO_DO_SIMBOLO: Readonly<Record<SimboloDaFormula, string>> = {
  Δ: "\\Delta", π: "\\pi", α: "\\alpha", β: "\\beta", γ: "\\gamma", δ: "\\delta", θ: "\\theta", λ: "\\lambda", μ: "\\mu", σ: "\\sigma",
  φ: "\\phi", ω: "\\omega", Σ: "\\Sigma", Ω: "\\Omega", "°": "\\circ",
};
const SIMBOLO_PELO_COMANDO: Readonly<Record<string, SimboloGrego>> = {
  Delta: "Δ", pi: "π", alpha: "α", beta: "β", gamma: "γ", delta: "δ", theta: "θ", vartheta: "θ", lambda: "λ", mu: "μ", sigma: "σ", phi: "φ", varphi: "φ",
  omega: "ω", Sigma: "Σ", Omega: "Ω",
};
const FALADO_DO_SIMBOLO: Readonly<Record<SimboloDaFormula, string>> = {
  Δ: "delta", π: "pi", α: "alfa", β: "beta", γ: "gama", δ: "delta", θ: "teta", λ: "lambda", μ: "mi", σ: "sigma", φ: "fi", ω: "ômega", Σ: "sigma", Ω: "ômega", "°": "graus",
};
const ehSimboloGrego = (c: string | undefined): c is SimboloGrego => c !== undefined && (SIMBOLOS_GREGOS as readonly string[]).includes(c);

/** O grau como expoente (`30^\circ`): o símbolo `°` que um número carrega. */
export const ehGrau = (no: NoFormula | undefined): boolean => no?.tipo === "simbolo" && no.valor === "°";
/** Um nome de função, sozinho ou com expoente e base (`\sin^2`, `\log_2`): o argumento é o próximo item da sequência. */
export const ehFuncao = (no: NoFormula | undefined): boolean => no?.tipo === "funcao" || (no?.tipo === "script" && no.base.tipo === "funcao");

/** Os espaços de LaTeX que a fórmula desenha: fino (`\,`), médio (`\:`), grosso (`\;`), `\quad` e `\qquad`. (`\ ` vale `\;`; `\!` não desenha nada.) */
export type ComandoDeEspaco = "," | ":" | ";" | "quad" | "qquad";

/** A largura de cada espaço em "em" (a altura da letra), como no LaTeX: 3/18, 4/18, 5/18, 1 e 2. */
export const LARGURA_DO_ESPACO_EM_EM: Readonly<Record<ComandoDeEspaco, number>> = { ",": 3 / 18, ":": 4 / 18, ";": 5 / 18, quad: 1, qquad: 2 };

const COMANDO_LATEX_DO_ESPACO: Readonly<Record<ComandoDeEspaco, string>> = { ",": "\\,", ":": "\\:", ";": "\\;", quad: "\\quad", qquad: "\\qquad" };

export type NoFormula =
  | { tipo: "numero"; valor: string }
  | { tipo: "variavel"; valor: string }
  /**
   * Letra grega da escola (Δ, π, α, β, γ, δ, θ, λ, μ, σ, φ, ω, Σ, Ω), reta como número, com o contorno da Noto Sans; ou o grau (`°`), que só aparece como
   * expoente de um número (`30^\circ`) e se desenha colado nele, sem subir.
   */
  | { tipo: "simbolo"; valor: SimboloDaFormula }
  /** O nome de uma função (`\sin x`): reto, no peso do texto, com um vão fino antes do argumento. O argumento é o que vem depois. */
  | { tipo: "funcao"; nome: NomeDeFuncao }
  | { tipo: "operador"; valor: OperadorFormula }
  /** `espaco`: o `\quad` entre duas equações lado a lado (`x_C = 10 \quad y_C = 6`): um vão, sem sinal, que separa as cláusulas. */
  | { tipo: "separador"; valor: "," | ";" | "espaco" }
  /** `espacoAntes`/`espacoDepois`: o `\text{ palavra }` que já traz espaço na ponta (o desenho põe UM vão, e não soma o vão automático). */
  | { tipo: "texto"; valor: string; espacoAntes?: true; espacoDepois?: true }
  /** Um espaço de LaTeX (`\,`, `\:`, `\;`, `\quad`, `\qquad`): sempre desenhado como um vão (`LARGURA_DO_ESPACO_EM_EM`). */
  | { tipo: "espaco"; comando: ComandoDeEspaco }
  | { tipo: "porcento" }
  | { tipo: "fracao"; numerador: NoFormula; denominador: NoFormula }
  /** Índice (`x_A`) e expoente (`x^2`) da mesma base: o índice desce e o expoente sobe, os dois retos. */
  | { tipo: "script"; base: NoFormula; indice?: NoFormula; expoente?: NoFormula }
  | { tipo: "raiz"; radicando: NoFormula }
  | { tipo: "parenteses"; conteudo: NoFormula }
  | { tipo: "sequencia"; itens: NoFormula[] }
  /** `barras` é o determinante; `colchetes`, a matriz (`pmatrix` também vira colchetes); `nenhuma`, a `matrix` sem moldura (as colunas repetidas de Sarrus). */
  | { tipo: "matriz"; moldura: "colchetes" | "barras" | "nenhuma"; linhas: NoFormula[][] }
  | { tipo: "destaque"; papel: PapelDestaque; conteudo: NoFormula };

export type ResultadoFormula =
  | { ok: true; arvore: NoFormula; canonica: string }
  | { ok: false; erro: string };

class ErroFormula extends Error {}

function falhar(mensagem: string, posicao: number): never {
  throw new ErroFormula(`${mensagem} (posição ${posicao})`);
}

const OPERADORES_POR_COMANDO: Readonly<Record<string, OperadorFormula>> = {
  times: "×", cdot: "×", div: "÷", neq: "≠", ne: "≠", approx: "≈", leq: "≤", le: "≤", geq: "≥", ge: "≥", to: "→", rightarrow: "→",
};

const OPERADORES_POR_CARACTERE: Readonly<Record<string, OperadorFormula>> = {
  "+": "+", "-": "-", "−": "-", "–": "-", "=": "=", "<": "<", ">": ">", "×": "×", "·": "×", "*": "×", "÷": "÷", "/": "÷",
  "≠": "≠", "≈": "≈", "≤": "≤", "≥": "≥", "→": "→",
};

/** Os comandos de espaço que o analisador conhece e o que cada um vira (`\ ` vale `\;`; `\!`, o espaço negativo, não desenha nada: `null`). */
const COMANDOS_DE_ESPACO: Readonly<Record<string, ComandoDeEspaco | null>> = { ",": ",", ":": ":", ";": ";", " ": ";", "!": null, quad: "quad", qquad: "qquad" };

const RELACOES_DA_FORMULA: ReadonlySet<OperadorFormula> = new Set(["=", "≠", "≈", "<", ">", "≤", "≥"]);

function temRelacao(itens: readonly NoFormula[]): boolean {
  return itens.some((item) => item.tipo === "operador" && RELACOES_DA_FORMULA.has(item.valor));
}

/**
 * O que a sequência faz com os espaços que o analisador leu, cada corrida de espaços entre dois blocos de itens:
 * - entre duas afirmações com `=` (ou outra relação), ela as SEPARA (marco 9): vira um separador `espaco`, e a conta lê duas cláusulas
 *   (antes o comando sumia, e `x_C \quad 12 = …` virava o produto x_C·12);
 * - em qualquer outro lugar (`2\,x`, `m_2 \quad \text{paralelas}`) fica como espaço, e é DESENHADO como um vão;
 * - no começo e no fim da sequência sai (a fórmula centralizada não se desloca).
 */
function resolverEspacos(itens: NoFormula[]): NoFormula[] {
  if (!itens.some((item) => item.tipo === "espaco")) return itens;
  const blocos: { itens: NoFormula[]; espacosAntes: NoFormula[] }[] = [];
  let atual: { itens: NoFormula[]; espacosAntes: NoFormula[] } = { itens: [], espacosAntes: [] };
  let pendentes: NoFormula[] = [];
  for (const item of itens) {
    if (item.tipo === "espaco") {
      if (atual.itens.length > 0) {
        blocos.push(atual);
        atual = { itens: [], espacosAntes: [] };
      }
      pendentes.push(item);
    } else {
      if (atual.itens.length === 0) {
        atual.espacosAntes = pendentes;
        pendentes = [];
      }
      atual.itens.push(item);
    }
  }
  if (atual.itens.length > 0) blocos.push(atual);
  const saida: NoFormula[] = [];
  blocos.forEach((bloco, posicao) => {
    if (posicao > 0 && bloco.espacosAntes.length > 0) {
      if (temRelacao(blocos[posicao - 1].itens) && temRelacao(bloco.itens)) saida.push({ tipo: "separador", valor: "espaco" });
      else saida.push(...bloco.espacosAntes);
    }
    saida.push(...bloco.itens);
  });
  return saida;
}

const MOLDURAS: Readonly<Record<string, "colchetes" | "barras" | "nenhuma">> = { bmatrix: "colchetes", pmatrix: "colchetes", vmatrix: "barras", matrix: "nenhuma" };
const SOBRESCRITOS: Readonly<Record<string, string>> = { "²": "2", "³": "3" };

const ehDigito = (c: string | undefined): c is string => c !== undefined && c >= "0" && c <= "9";
const ehLetra = (c: string | undefined): c is string => c !== undefined && /^[A-Za-z]$/.test(c);

/** Só estas coisas entram dentro de `\text{…}`: letras (com os acentos do português), números, espaço e pontuação simples; todas têm glifo em `glifos.ts`. */
const TEXTO_PERMITIDO = /^[A-Za-zÀÁÂÃÇÉÊÍÓÔÕÚÜàáâãçéêíóôõúü0-9 .,;:!?()'’/$%+=<>-]*$/u;

function podeTerScript(no: NoFormula): boolean {
  return no.tipo === "numero" || no.tipo === "variavel" || no.tipo === "simbolo" || no.tipo === "funcao" || no.tipo === "parenteses" || no.tipo === "sequencia" ||
    no.tipo === "fracao" || no.tipo === "raiz";
}

class Analisador {
  private i = 0;
  private nos = 0;
  private destaques = 0;
  private matrizes = 0;
  private dentroDeDestaque = false;

  constructor(private readonly s: string) {}

  raiz(): NoFormula {
    const no = this.sequencia(0, "raiz");
    if (no.tipo === "sequencia" && no.itens.length === 0) falhar("fórmula vazia", 0);
    return no;
  }

  private fim(): boolean {
    return this.i >= this.s.length;
  }

  private espacos(): void {
    while (!this.fim() && /\s/.test(this.s[this.i])) this.i += 1;
  }

  private adiante(texto: string): boolean {
    return this.s.startsWith(texto, this.i);
  }

  private contar(): void {
    this.nos += 1;
    if (this.nos > LIMITES_FORMULA.nos) falhar("fórmula grande demais", this.i);
  }

  private esperar(caractere: string): void {
    this.espacos();
    if (this.s[this.i] !== caractere) falhar(`esperava "${caractere}"`, this.i);
    this.i += 1;
  }

  private sequencia(profundidade: number, modo: "raiz" | "grupo" | "parenteses" | "celula" | "esquerda"): NoFormula {
    if (profundidade > LIMITES_FORMULA.profundidade) falhar("fórmula funda demais", this.i);
    const itens: NoFormula[] = [];
    for (;;) {
      this.espacos();
      if (this.fim()) {
        if (modo === "raiz") break;
        falhar("fórmula incompleta", this.i);
      }
      const c = this.s[this.i];
      if (c === "}") {
        if (modo === "grupo") break;
        falhar("chave sobrando", this.i);
      }
      if (c === ")") {
        if (modo === "parenteses") break;
        falhar("parêntese sobrando", this.i);
      }
      if (modo === "celula" && (c === "&" || this.adiante("\\\\") || this.adiante("\\end"))) break;
      if (modo === "esquerda" && this.adiante("\\right")) break;
      const item = this.item(profundidade);
      if (item) itens.push(item);
    }
    const resolvidos = resolverEspacos(itens);
    return resolvidos.length === 1 ? resolvidos[0] : { tipo: "sequencia", itens: resolvidos };
  }

  /** Um átomo e, se ele aceita, o índice e o expoente que vêm logo depois. Devolve null para o que só ocupa espaço. */
  private item(profundidade: number): NoFormula | null {
    const atomo = this.atomo(profundidade);
    if (!atomo) return null;
    if (atomo.tipo === "espaco") return atomo;
    this.contar();
    if (!podeTerScript(atomo)) {
      const proximo = this.s[this.i];
      if (proximo === "^" || proximo === "_") falhar("índice ou expoente sem base", this.i);
      return atomo;
    }
    let indice: NoFormula | undefined;
    let expoente: NoFormula | undefined;
    for (;;) {
      const antes = this.i;
      this.espacos();
      const c = this.s[this.i];
      if (c === "_" || c === "^") {
        this.i += 1;
        const argumento = this.argumentoDeScript(profundidade);
        if (c === "_") {
          if (indice) falhar("dois índices na mesma base", this.i);
          indice = argumento;
        } else {
          if (expoente) falhar("dois expoentes na mesma base", this.i);
          expoente = argumento;
        }
      } else if (c && c in SOBRESCRITOS) {
        if (expoente) falhar("dois expoentes na mesma base", this.i);
        expoente = { tipo: "numero", valor: SOBRESCRITOS[c] };
        this.i += 1;
      } else if (c === "°") {
        // `30°`: o grau é o expoente de um número (ou de uma variável, de um parêntese); sai igual a `30^\circ`.
        if (expoente) falhar("dois expoentes na mesma base", this.i);
        expoente = { tipo: "simbolo", valor: "°" };
        this.i += 1;
      } else {
        this.i = antes;
        break;
      }
    }
    if (!indice && !expoente) return atomo;
    return { tipo: "script", base: atomo, ...(indice ? { indice } : {}), ...(expoente ? { expoente } : {}) };
  }

  /** O que vem depois de `_` ou `^`: um dígito, uma letra ou um grupo entre chaves (como no LaTeX). */
  private argumentoDeScript(profundidade: number): NoFormula {
    this.espacos();
    const c = this.s[this.i];
    if (c === "°") {
      this.i += 1;
      return { tipo: "simbolo", valor: "°" };
    }
    const grau = /^(?:\{\s*\\circ\s*\}|\\circ(?![A-Za-z]))/.exec(this.s.slice(this.i));
    if (grau) {
      this.i += grau[0].length;
      return { tipo: "simbolo", valor: "°" };
    }
    if (c === "{") {
      this.i += 1;
      const conteudo = this.sequencia(profundidade + 1, "grupo");
      this.esperar("}");
      if (conteudo.tipo === "sequencia" && conteudo.itens.length === 0) falhar("grupo vazio", this.i);
      return conteudo;
    }
    if (ehDigito(c)) {
      if (ehDigito(this.s[this.i + 1])) falhar("use chaves quando o índice ou o expoente tem mais de um dígito", this.i);
      this.i += 1;
      return { tipo: "numero", valor: c };
    }
    if (ehLetra(c)) {
      this.i += 1;
      return { tipo: "variavel", valor: c };
    }
    return falhar("índice ou expoente inválido", this.i);
  }

  private grupo(profundidade: number): NoFormula {
    this.esperar("{");
    const conteudo = this.sequencia(profundidade + 1, "grupo");
    this.esperar("}");
    if (conteudo.tipo === "sequencia" && conteudo.itens.length === 0) falhar("grupo vazio", this.i);
    return conteudo;
  }

  private atomo(profundidade: number): NoFormula | null {
    const c = this.s[this.i];
    if (this.s.startsWith("R\\$", this.i)) {
      this.i += 3;
      return { tipo: "texto", valor: "R$" };
    }
    if (ehDigito(c)) return this.numero();
    if (ehLetra(c)) return this.letra();
    if (ehSimboloGrego(c)) {
      this.i += 1;
      return { tipo: "simbolo", valor: c };
    }
    if (c === "\\") return this.comando(profundidade);
    if (c === "(") {
      this.i += 1;
      const conteudo = this.sequencia(profundidade + 1, "parenteses");
      this.esperar(")");
      if (conteudo.tipo === "sequencia" && conteudo.itens.length === 0) falhar("parênteses vazios", this.i);
      return { tipo: "parenteses", conteudo };
    }
    if (c === "{") return this.grupo(profundidade);
    if (c === ",") { this.i += 1; return { tipo: "separador", valor: "," }; }
    if (c === ";") { this.i += 1; return { tipo: "separador", valor: ";" }; }
    if (c === "%") { this.i += 1; return { tipo: "porcento" }; }
    const duplo = this.s.slice(this.i, this.i + 2);
    const composto: Readonly<Record<string, OperadorFormula>> = { "<=": "≤", ">=": "≥", "!=": "≠", "->": "→" };
    if (duplo in composto) { this.i += 2; return { tipo: "operador", valor: composto[duplo] }; }
    if (c !== undefined && c in OPERADORES_POR_CARACTERE) {
      this.i += 1;
      return { tipo: "operador", valor: OPERADORES_POR_CARACTERE[c] };
    }
    return falhar(`símbolo "${c}" fora da lista`, this.i);
  }

  private numero(): NoFormula {
    const inicio = this.i;
    while (ehDigito(this.s[this.i])) this.i += 1;
    if (this.s[this.i] === ".") {
      if (!ehDigito(this.s[this.i + 1])) falhar("ponto solto depois do número", this.i);
      this.i += 1;
      while (ehDigito(this.s[this.i])) this.i += 1;
    }
    const valor = this.s.slice(inicio, this.i);
    if (valor.replace(".", "").length > LIMITES_FORMULA.digitosDoNumero) falhar("número com dígitos demais", inicio);
    return { tipo: "numero", valor };
  }

  private letra(): NoFormula {
    // O nome de uma função sem a barra (`sen x`, `tg x`, `ln x`, `sin x`) é a função. Outra palavra solta viraria o produto das letras:
    // peça `\text{…}` ou escreva em texto linear.
    let fim = this.i;
    while (ehLetra(this.s[fim])) fim += 1;
    const palavra = this.s.slice(this.i, fim);
    if (Object.hasOwn(FUNCAO_PELO_NOME, palavra)) {
      this.i = fim;
      return { tipo: "funcao", nome: FUNCAO_PELO_NOME[palavra] };
    }
    if (fim - this.i >= 3) falhar("palavra solta (use \\text{…})", this.i);
    const valor = this.s[this.i];
    this.i += 1;
    return { tipo: "variavel", valor };
  }

  private nomeDoComando(): string {
    const inicio = this.i + 1;
    let fim = inicio;
    while (ehLetra(this.s[fim])) fim += 1;
    if (fim === inicio) {
      if (inicio >= this.s.length) falhar("barra no fim da fórmula", this.i);
      fim = inicio + 1;
    }
    const nome = this.s.slice(inicio, fim);
    this.i = fim;
    return nome;
  }

  private comando(profundidade: number): NoFormula | null {
    const posicao = this.i;
    const nome = this.nomeDoComando();
    if (nome in OPERADORES_POR_COMANDO) return { tipo: "operador", valor: OPERADORES_POR_COMANDO[nome] };
    if (Object.hasOwn(COMANDOS_DE_ESPACO, nome)) {
      const comando = COMANDOS_DE_ESPACO[nome];
      return comando ? { tipo: "espaco", comando } : null;
    }
    if (Object.hasOwn(FUNCAO_PELO_NOME, nome)) return { tipo: "funcao", nome: FUNCAO_PELO_NOME[nome] };
    if (Object.hasOwn(SIMBOLO_PELO_COMANDO, nome)) return { tipo: "simbolo", valor: SIMBOLO_PELO_COMANDO[nome] };
    switch (nome) {
      case "$":
        return { tipo: "texto", valor: "$" };
      case "%":
        return { tipo: "porcento" };
      case "circ":
        return falhar("o grau vale só depois de um número ou de um parêntese: 30^\\circ", posicao);
      case "operatorname":
      case "mathrm": {
        this.espacos();
        if (this.s[this.i] !== "{") falhar(`esperava { depois de \\${nome}`, this.i);
        const fechou = this.s.indexOf("}", this.i);
        const palavra = fechou < 0 ? "" : this.s.slice(this.i + 1, fechou).trim();
        if (!Object.hasOwn(FUNCAO_PELO_NOME, palavra)) falhar(`\\${nome} só vale com o nome de uma função (sen, cos, tg, ln, log…)`, this.i);
        this.i = fechou + 1;
        return { tipo: "funcao", nome: FUNCAO_PELO_NOME[palavra] };
      }
      case "frac": {
        const numerador = this.grupo(profundidade);
        const denominador = this.grupo(profundidade);
        return { tipo: "fracao", numerador, denominador };
      }
      case "sqrt": {
        this.espacos();
        if (this.s[this.i] === "[") falhar("raiz com índice ainda não existe (só a raiz quadrada)", this.i);
        return { tipo: "raiz", radicando: this.grupo(profundidade) };
      }
      case "text":
        return this.textoLivre();
      case "foco":
      case "procurado":
      case "resposta": {
        if (this.dentroDeDestaque) falhar("destaque dentro de destaque", posicao);
        this.destaques += 1;
        if (this.destaques > LIMITES_FORMULA.destaques) falhar("destaques demais (no máximo dois)", posicao);
        this.dentroDeDestaque = true;
        const conteudo = this.grupo(profundidade);
        this.dentroDeDestaque = false;
        return { tipo: "destaque", papel: nome, conteudo };
      }
      case "left": {
        this.espacos();
        if (this.s[this.i] !== "(") falhar("só parênteses em \\left e \\right", this.i);
        this.i += 1;
        const conteudo = this.sequencia(profundidade + 1, "esquerda");
        if (!this.adiante("\\right")) falhar("\\left sem \\right", this.i);
        this.i += "\\right".length;
        this.espacos();
        if (this.s[this.i] !== ")") falhar("só parênteses em \\left e \\right", this.i);
        this.i += 1;
        if (conteudo.tipo === "sequencia" && conteudo.itens.length === 0) falhar("parênteses vazios", this.i);
        return { tipo: "parenteses", conteudo };
      }
      case "begin":
        return this.matriz(profundidade);
      case "\\":
        return falhar("quebra de linha fora de matriz", posicao);
      default:
        return falhar(`comando \\${nome} fora da lista`, posicao);
    }
  }

  private textoLivre(): NoFormula {
    this.espacos();
    if (this.s[this.i] !== "{") falhar("esperava { depois de \\text", this.i);
    const inicio = this.i + 1;
    const fim = this.s.indexOf("}", inicio);
    if (fim < 0) falhar("\\text sem fechar", this.i);
    const valor = this.s.slice(inicio, fim).replaceAll("\\$", "$");
    if (!valor.trim() || valor.length > LIMITES_FORMULA.texto || !TEXTO_PERMITIDO.test(valor)) falhar("texto não permitido em \\text", inicio);
    this.i = fim + 1;
    if (valor === "R" && this.s.startsWith("\\$", this.i)) {
      this.i += 2;
      return { tipo: "texto", valor: "R$" };
    }
    return {
      tipo: "texto",
      valor: valor.replace(/\s+/g, " ").trim(),
      ...(/^\s/.test(valor) ? { espacoAntes: true as const } : {}),
      ...(/\s$/.test(valor) ? { espacoDepois: true as const } : {}),
    };
  }

  private matriz(profundidade: number): NoFormula {
    const posicao = this.i;
    this.esperar("{");
    const inicio = this.i;
    while (ehLetra(this.s[this.i])) this.i += 1;
    const nome = this.s.slice(inicio, this.i);
    this.esperar("}");
    if (!(nome in MOLDURAS)) falhar(`ambiente ${nome} fora da lista`, posicao);
    this.matrizes += 1;
    if (this.matrizes > LIMITES_FORMULA.matrizes) falhar("matrizes demais", posicao);
    const linhas: NoFormula[][] = [[]];
    for (;;) {
      const celula = this.sequencia(profundidade + 1, "celula");
      if (celula.tipo === "sequencia" && celula.itens.length === 0) falhar("célula vazia", this.i);
      linhas[linhas.length - 1].push(celula);
      this.espacos();
      if (this.s[this.i] === "&") {
        this.i += 1;
        continue;
      }
      if (this.adiante("\\\\")) {
        this.i += 2;
        this.espacos();
        if (this.adiante("\\end")) break;
        linhas.push([]);
        continue;
      }
      if (this.adiante("\\end")) break;
      falhar("matriz mal fechada", this.i);
    }
    this.i += "\\end".length;
    this.esperar("{");
    const inicioFim = this.i;
    while (ehLetra(this.s[this.i])) this.i += 1;
    if (this.s.slice(inicioFim, this.i) !== nome) falhar("\\end diferente do \\begin", inicioFim);
    this.esperar("}");
    const colunas = linhas[0].length;
    if (linhas.length > LIMITES_FORMULA.linhasDaMatriz || colunas > LIMITES_FORMULA.colunasDaMatriz) falhar("matriz maior que 4 × 4", posicao);
    if (linhas.some((linha) => linha.length !== colunas)) falhar("linhas da matriz com tamanhos diferentes", posicao);
    const moldura = MOLDURAS[nome];
    if (moldura === "barras" && (linhas.length !== colunas || colunas < 2)) falhar("determinante precisa ser quadrado (de 2 × 2 a 4 × 4)", posicao);
    this.contar();
    return { tipo: "matriz", moldura, linhas };
  }
}

/* ----- Reparo de barras ----- */

/**
 * Num JSON, `"\frac"` chega como avanço de página + `rac`, `"\times"` como tabulação + `imes`, `"\neq"` como quebra de
 * linha + `eq`, `"\right"` como retorno de carro + `ight` e `"\begin"` como backspace + `egin`. Devolve a barra a esses
 * caracteres de controle, mas só quando o resto forma um comando da lista (um tab ou uma quebra de linha de verdade, no meio de
 * uma fórmula, continuam sendo espaço).
 */
export function repararComandosDeControle(fonte: string): string {
  if (!/[\u0008\t\n\r\u000c]/.test(fonte)) return fonte;
  return fonte
    .replace(/\u000c(?=rac|oco)/g, "\\f")
    .replace(/\t(?=imes|ext|o(?![A-Za-z])|an(?![A-Za-z])|heta|g(?![A-Za-z]))/g, "\\t")
    .replace(/\n(?=eq(?![A-Za-z]))/g, "\\n")
    .replace(/\r(?=ight|esposta)/g, "\\r")
    .replace(/\u0008(?=egin|eta(?![A-Za-z]))/g, "\\b");
}

/**
 * Antes do `JSON.parse`: dentro de cada texto do JSON, dobra a barra que não forma um escape válido (`\l` de `\left`,
 * `\d` de `\div`: o parse falharia) e a que forma um escape válido mas é, na verdade, o começo de um comando da lista
 * (`\frac`, `\times`, `\neq`, `\right`, `\resposta`, `\begin`, `\text`). Quem já dobrou (`\\frac`) fica como está. O texto
 * comum (`\n` de uma linha nova, `\"`, `\\`, `é`) não muda.
 */
export function repararBarrasDoJson(texto: string): string {
  let saida = "";
  let dentro = false;
  for (let i = 0; i < texto.length; i += 1) {
    const c = texto[i];
    if (!dentro) {
      if (c === "\"") dentro = true;
      saida += c;
      continue;
    }
    if (c === "\"") {
      dentro = false;
      saida += c;
      continue;
    }
    if (c !== "\\") {
      saida += c;
      continue;
    }
    const proximo = texto[i + 1];
    if (proximo === undefined) {
      saida += "\\\\";
      continue;
    }
    if (proximo === "\\" || proximo === "\"" || proximo === "/") {
      saida += c + proximo;
      i += 1;
      continue;
    }
    if (proximo === "u" && /^[0-9a-fA-F]{4}$/.test(texto.slice(i + 2, i + 6))) {
      saida += texto.slice(i, i + 6);
      i += 5;
      continue;
    }
    const resto = texto.slice(i + 1);
    const comandoDaLista = /^(?:frac|foco|times(?![A-Za-z])|text(?![A-Za-z])|tan(?![A-Za-z])|tg(?![A-Za-z])|theta(?![A-Za-z])|beta(?![A-Za-z])|neq(?![A-Za-z])|right(?![A-Za-z])|resposta|begin\{)/.test(resto);
    if ("bfnrt".includes(proximo) && !comandoDaLista) {
      saida += c + proximo;
      i += 1;
      continue;
    }
    saida += "\\\\";
  }
  return saida;
}

/**
 * Prepara a fonte antes de ler: devolve a barra aos caracteres de controle, tira `$…$`, `\(…\)` e `\[…\]` que a IA põe em
 * volta e troca `\\` seguido de letra (barra dobrada demais) por uma barra só, fora das matrizes (onde `\\` separa linhas).
 */
function prepararFonte(entrada: string): string {
  // `3{,}14` (a vírgula decimal do LaTeX, entre chaves) é o número 3,14: sem isto lia "3, 14", dois números.
  let fonte = repararComandosDeControle(entrada).trim().replace(/(\d)\{,\}(?=\d)/g, "$1.");
  const envolturas: [string, string][] = [["$$", "$$"], ["$", "$"], ["\\(", "\\)"], ["\\[", "\\]"]];
  for (const [abre, fecha] of envolturas) {
    if (fonte.length > abre.length + fecha.length && fonte.startsWith(abre) && fonte.endsWith(fecha)) {
      fonte = fonte.slice(abre.length, fonte.length - fecha.length).trim();
      break;
    }
  }
  let saida = "";
  let ambientes = 0;
  for (let i = 0; i < fonte.length; i += 1) {
    if (fonte.startsWith("\\begin{", i)) ambientes += 1;
    else if (fonte.startsWith("\\end{", i)) ambientes = Math.max(0, ambientes - 1);
    if (fonte.startsWith("\\\\", i)) {
      if (ambientes === 0 && ehLetra(fonte[i + 2])) {
        saida += "\\";
      } else {
        saida += "\\\\";
      }
      i += 1;
      continue;
    }
    // Numa matriz, uma barra só seguida de espaço é o `\\` que o JSON comeu: separa as linhas.
    if (ambientes > 0 && fonte[i] === "\\" && /\s/.test(fonte[i + 1] ?? "")) {
      saida += "\\\\";
      continue;
    }
    saida += fonte[i];
  }
  return saida;
}

/** A fórmula sem os espaços de desenho (`espaco`): é o que a conta lê. Os separadores entre afirmações ficam (separam as cláusulas). */
export function semEspacos(no: NoFormula): NoFormula {
  const filho = mapearFilhos(no, semEspacos);
  if (filho.tipo !== "sequencia") return filho;
  const itens = filho.itens.filter((item) => item.tipo !== "espaco");
  return itens.length === 1 ? itens[0] : { tipo: "sequencia", itens };
}

function mapearFilhos(no: NoFormula, f: (filho: NoFormula) => NoFormula): NoFormula {
  switch (no.tipo) {
    case "fracao":
      return { ...no, numerador: f(no.numerador), denominador: f(no.denominador) };
    case "script":
      return { tipo: "script", base: f(no.base), ...(no.indice ? { indice: f(no.indice) } : {}), ...(no.expoente ? { expoente: f(no.expoente) } : {}) };
    case "raiz":
      return { ...no, radicando: f(no.radicando) };
    case "parenteses":
    case "destaque":
      return { ...no, conteudo: f(no.conteudo) };
    case "sequencia":
      return { ...no, itens: no.itens.map(f) };
    case "matriz":
      return { ...no, linhas: no.linhas.map((linha) => linha.map(f)) };
    default:
      return no;
  }
}

/** Par com casa decimal: o separador vira ponto e vírgula, para "(1,5, 2)" não ficar ambíguo: "(1,5; 2)". */
function ajustarSeparadores(no: NoFormula): NoFormula {
  const novo = mapearFilhos(no, ajustarSeparadores);
  if (novo.tipo !== "parenteses" || novo.conteudo.tipo !== "sequencia") return novo;
  let decimal = false;
  percorrerFormula(novo.conteudo, (visitado) => {
    if (visitado.tipo === "numero" && visitado.valor.includes(".")) decimal = true;
  });
  if (!decimal) return novo;
  return {
    tipo: "parenteses",
    conteudo: {
      tipo: "sequencia",
      itens: novo.conteudo.itens.map((item): NoFormula => (item.tipo === "separador" && item.valor === "," ? { tipo: "separador", valor: ";" } : item)),
    },
  };
}

/** Lê uma fórmula. Fora da lista, devolve `ok: false` com o motivo, e nunca lança. */
export function lerFormula(fonte: unknown): ResultadoFormula {
  if (typeof fonte !== "string") return { ok: false, erro: "a fórmula não é texto" };
  const preparada = prepararFonte(fonte);
  if (!preparada) return { ok: false, erro: "fórmula vazia" };
  if (preparada.length > LIMITES_FORMULA.caracteres) return { ok: false, erro: `fórmula com mais de ${LIMITES_FORMULA.caracteres} caracteres` };
  try {
    const arvore = ajustarSeparadores(new Analisador(preparada).raiz());
    return { ok: true, arvore, canonica: formulaCanonica(arvore) };
  } catch (erro) {
    if (erro instanceof ErroFormula) return { ok: false, erro: erro.message };
    throw erro;
  }
}

/* ----- Forma canônica ----- */

const OPERADOR_LATEX: Readonly<Record<OperadorFormula, string>> = {
  "+": "+", "-": "-", "×": "\\times", "÷": "\\div", "=": "=", "≠": "\\neq", "≈": "\\approx", "<": "<", ">": ">", "≤": "\\leq", "≥": "\\geq", "→": "\\to",
};

/** O operador `+` ou `-` que abre uma sequência ou vem depois de outro operador (ou de uma vírgula) é o sinal do número. */
export function ehSinal(itens: readonly NoFormula[], posicao: number): boolean {
  const no = itens[posicao];
  if (no.tipo !== "operador" || (no.valor !== "+" && no.valor !== "-")) return false;
  // Um espaço (`= \; -2`) não muda o que vem antes do sinal.
  let antes = posicao - 1;
  while (antes >= 0 && itens[antes].tipo === "espaco") antes -= 1;
  if (antes < 0) return true;
  const anterior = itens[antes];
  return anterior.tipo === "operador" || anterior.tipo === "separador";
}

/**
 * O vão automático entre uma palavra (`\text{…}`) e a matemática que encosta nela sem nenhum espaço (`m_2\text{paralelas}`,
 * `\text{área}x`): sem ele a palavra ficava colada na fórmula. Não vale ao lado de operador (que tem o respiro dele), de separador
 * ou de espaço (que já são um vão) nem onde a palavra já traz espaço na ponta (`\text{ paralelas}`): aí o vão é um só.
 */
export function vaoAutomatico(anterior: NoFormula | undefined, atual: NoFormula): boolean {
  if (!anterior || anterior.tipo === "operador" || anterior.tipo === "separador" || anterior.tipo === "espaco") return false;
  if (atual.tipo === "operador" || atual.tipo === "separador" || atual.tipo === "espaco") return false;
  if (anterior.tipo === "texto" && atual.tipo === "texto") return false;
  if (atual.tipo === "texto") return !atual.espacoAntes;
  if (anterior.tipo === "texto") return !anterior.espacoDepois;
  return false;
}

/**
 * O vão fino (0,17 em) ao lado do nome de uma função: antes do argumento (`\sin x`) e entre o número que a multiplica e o nome (`2\sin x`). Antes
 * de um parêntese não há vão (`\sin(2x + 1)`), nem ao lado de operador, separador ou espaço, que já têm o respiro deles.
 */
export function vaoDaFuncao(anterior: NoFormula | undefined, atual: NoFormula): boolean {
  if (!anterior || anterior.tipo === "operador" || anterior.tipo === "separador" || anterior.tipo === "espaco") return false;
  if (atual.tipo === "operador" || atual.tipo === "separador" || atual.tipo === "espaco") return false;
  if (ehFuncao(anterior)) return atual.tipo !== "parenteses";
  return ehFuncao(atual);
}

/** Há um vão (o automático, o da palavra que traz espaço ou o da função) entre estes dois irmãos? Quem escreve em texto põe um espaço. */
export function haVao(anterior: NoFormula | undefined, atual: NoFormula): boolean {
  return vaoAutomatico(anterior, atual) || vaoDaPalavra(anterior, atual) || vaoDaFuncao(anterior, atual);
}

/** O vão de UMA palavra que já traz espaço na ponta: o espaço de uma palavra (`0,28 em`), o mesmo que o desenho põe. */
export function vaoDaPalavra(anterior: NoFormula | undefined, atual: NoFormula): boolean {
  if (!anterior || anterior.tipo === "operador" || anterior.tipo === "separador" || anterior.tipo === "espaco") return false;
  if (atual.tipo === "operador" || atual.tipo === "separador" || atual.tipo === "espaco") return false;
  return (atual.tipo === "texto" && atual.espacoAntes === true) || (anterior.tipo === "texto" && anterior.espacoDepois === true);
}

function argumentoCanonico(no: NoFormula): string {
  const simples = no.tipo === "variavel" || (no.tipo === "numero" && no.valor.length === 1);
  return simples ? formulaCanonica(no) : `{${formulaCanonica(no)}}`;
}

function sequenciaCanonica(itens: readonly NoFormula[]): string {
  let saida = "";
  itens.forEach((item, posicao) => {
    if (item.tipo === "operador" && !ehSinal(itens, posicao)) {
      saida += ` ${OPERADOR_LATEX[item.valor]} `;
    } else if (item.tipo === "operador") {
      saida += item.valor;
    } else if (item.tipo === "separador") {
      saida += item.valor === "espaco" ? " \\quad " : `${item.valor} `;
    } else if (item.tipo === "espaco") {
      saida += ` ${COMANDO_LATEX_DO_ESPACO[item.comando]} `;
    } else {
      // Duas variáveis seguidas ficam separadas: `a b c` não pode virar `abc`, que seria uma palavra solta ao reler.
      if (item.tipo === "variavel" && itens[posicao - 1]?.tipo === "variavel") saida += " ";
      saida += formulaCanonica(item);
      // `\pi r` não pode virar `\pir`, um comando que não existe; `\sin x`, `\log_2 8` e `\theta x` pelo mesmo motivo.
      if (item.tipo === "simbolo" || ehFuncao(item)) saida += " ";
    }
  });
  return saida.replace(/\s+/g, " ").trim();
}

/** A fórmula como a IA devia ter escrito: operadores e barras de um jeito só. É o que o servidor guarda. */
export function formulaCanonica(no: NoFormula): string {
  switch (no.tipo) {
    case "numero":
    case "variavel":
      return no.valor;
    case "simbolo":
      return COMANDO_DO_SIMBOLO[no.valor];
    case "funcao":
      return COMANDO_DA_FUNCAO[no.nome];
    case "operador":
      return OPERADOR_LATEX[no.valor];
    case "separador":
      return no.valor === "espaco" ? "\\quad" : no.valor;
    case "espaco":
      return COMANDO_LATEX_DO_ESPACO[no.comando];
    case "texto":
      return `\\text{${no.espacoAntes ? " " : ""}${no.valor.replaceAll("$", "\\$")}${no.espacoDepois ? " " : ""}}`;
    case "porcento":
      return "\\%";
    case "fracao":
      return `\\frac{${formulaCanonica(no.numerador)}}{${formulaCanonica(no.denominador)}}`;
    case "script": {
      const base = no.base.tipo === "sequencia" ? `{${formulaCanonica(no.base)}}` : formulaCanonica(no.base);
      const expoente = no.expoente ? (ehGrau(no.expoente) ? "^\\circ" : `^${argumentoCanonico(no.expoente)}`) : "";
      return `${base}${no.indice ? `_${argumentoCanonico(no.indice)}` : ""}${expoente}`;
    }
    case "raiz":
      return `\\sqrt{${formulaCanonica(no.radicando)}}`;
    case "parenteses":
      return `(${formulaCanonica(no.conteudo)})`;
    case "sequencia":
      return sequenciaCanonica(no.itens);
    case "matriz": {
      const ambiente = no.moldura === "barras" ? "vmatrix" : no.moldura === "nenhuma" ? "matrix" : "bmatrix";
      const linhas = no.linhas.map((linha) => linha.map(formulaCanonica).join(" & ")).join(" \\\\ ");
      return `\\begin{${ambiente}} ${linhas} \\end{${ambiente}}`;
    }
    case "destaque":
      return `\\${no.papel}{${formulaCanonica(no.conteudo)}}`;
  }
}

/* ----- Texto linear ----- */

/** O separador como texto (linear e peças): a vírgula, o ponto e vírgula e, no lugar do vão entre duas equações, o ponto e vírgula. */
const textoDoSeparador = (valor: "," | ";" | "espaco"): string => (valor === "espaco" ? ";" : valor);

const SINAL_DE_MENOS = "−";
const OPERADOR_LINEAR: Readonly<Record<OperadorFormula, string>> = {
  "+": "+", "-": SINAL_DE_MENOS, "×": "×", "÷": "÷", "=": "=", "≠": "≠", "≈": "≈", "<": "<", ">": ">", "≤": "≤", "≥": "≥", "→": "→",
};
const SOBRESCRITO_LINEAR: Readonly<Record<string, string>> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };

export function numeroNaTela(valor: string): string {
  return valor.replace(".", ",");
}

function atomico(no: NoFormula): boolean {
  switch (no.tipo) {
    case "numero":
    case "variavel":
    case "simbolo":
    case "texto":
    case "parenteses":
    case "raiz":
    case "porcento":
    case "matriz":
      return true;
    case "script":
      return atomico(no.base);
    case "destaque":
      return atomico(no.conteudo);
    default:
      return false;
  }
}

function seEnvolve(no: NoFormula, texto: string): string {
  return atomico(no) ? texto : `(${texto})`;
}

function linearDoScript(no: NoFormula): string {
  const simples = no.tipo === "numero" || no.tipo === "variavel" || (no.tipo === "sequencia" && no.itens.every((i) => i.tipo === "numero" || i.tipo === "variavel"));
  const texto = formulaLinear(no);
  return simples ? texto : `(${texto})`;
}

/** Os caracteres fora do ASCII que o texto linear de uma fórmula escreve (o teste confere se a Nunito do app e da web os tem). */
export const CARACTERES_ESPECIAIS_DO_LINEAR: string = [
  ...new Set([...Object.values(OPERADOR_LINEAR), ...Object.values(SOBRESCRITO_LINEAR), "√", "Δ", "π", "°"].join("").split("").filter((caractere) => caractere > "\u007f")),
].join("");

/**
 * A fórmula em texto de uma linha, para quem não desenha (cliente antigo, fórmula que não coube): `x_G = (x_A + x_B +
 * x_C) / 3`. Vírgula decimal, sinal de menos de verdade, `×`, `÷`, `≤`.
 */
export function formulaLinear(no: NoFormula): string {
  switch (no.tipo) {
    case "numero":
      return numeroNaTela(no.valor);
    case "variavel":
    case "simbolo":
      return no.valor;
    case "funcao":
      return no.nome;
    case "operador":
      return OPERADOR_LINEAR[no.valor];
    case "separador":
      return textoDoSeparador(no.valor);
    case "espaco":
      return " ";
    case "texto":
      return no.valor;
    case "porcento":
      return "%";
    case "fracao":
      // Dois termos simples: "1/2", como se escreve numa frase. As outras: "(x + 1) ÷ 2", sem barra que se confunda com endereço.
      if (fracaoSimples(no)) return `${formulaLinear(no.numerador)}/${formulaLinear(no.denominador)}`;
      return `${seEnvolve(no.numerador, formulaLinear(no.numerador))} ÷ ${seEnvolve(no.denominador, formulaLinear(no.denominador))}`;
    case "script": {
      const base = no.base.tipo === "sequencia" ? `(${formulaLinear(no.base)})` : formulaLinear(no.base);
      const indice = no.indice ? `_${linearDoScript(no.indice)}` : "";
      let expoente = "";
      if (ehGrau(no.expoente)) {
        expoente = "°";
      } else if (no.expoente) {
        const unico = no.expoente.tipo === "numero" && no.expoente.valor.length === 1 ? SOBRESCRITO_LINEAR[no.expoente.valor] : undefined;
        expoente = unico ?? `^${linearDoScript(no.expoente)}`;
      }
      return `${base}${indice}${expoente}`;
    }
    case "raiz": {
      const dentro = formulaLinear(no.radicando);
      return atomico(no.radicando) && no.radicando.tipo !== "parenteses" ? `√${dentro}` : `√(${dentro})`;
    }
    case "parenteses":
      return `(${formulaLinear(no.conteudo)})`;
    case "sequencia": {
      let saida = "";
      no.itens.forEach((item, posicao) => {
        if (item.tipo === "operador" && !ehSinal(no.itens, posicao)) saida += ` ${OPERADOR_LINEAR[item.valor]} `;
        else if (item.tipo === "operador") saida += OPERADOR_LINEAR[item.valor];
        else if (item.tipo === "separador") saida += `${textoDoSeparador(item.valor)} `;
        else if (item.tipo === "espaco") saida += " ";
        else saida += `${haVao(no.itens[posicao - 1], item) ? " " : ""}${formulaLinear(item)}`;
      });
      return saida.replace(/\s+/g, " ").trim();
    }
    case "matriz": {
      const linhas = no.linhas.map((linha) => linha.map(formulaLinear).join(", ")).join("; ");
      return `${no.moldura === "barras" ? "det" : ""}[${linhas}]`;
    }
    case "destaque":
      return formulaLinear(no.conteudo);
  }
}

/* ----- Texto falado ----- */

const OPERADOR_FALADO: Readonly<Record<OperadorFormula, string>> = {
  "+": "mais", "-": "menos", "×": "vezes", "÷": "dividido por", "=": "é igual a", "≠": "é diferente de", "<": "é menor que",
  ">": "é maior que", "≤": "é menor ou igual a", "≥": "é maior ou igual a", "→": "então", "≈": "é aproximadamente igual a",
};

function ehNumeroComSinal(no: NoFormula): boolean {
  if (no.tipo !== "sequencia" || no.itens.length !== 2) return false;
  const [sinal, valor] = no.itens;
  return sinal.tipo === "operador" && (sinal.valor === "-" || sinal.valor === "+") && (valor.tipo === "numero" || valor.tipo === "variavel" || valor.tipo === "script");
}

function falarMatriz(no: Extract<NoFormula, { tipo: "matriz" }>): string {
  const linhas = no.linhas.map((linha, i) => `linha ${i + 1}: ${linha.map(falarFormula).join(", ")}`).join("; ");
  if (no.moldura === "barras") return `determinante de ordem ${no.linhas.length}: ${linhas}`;
  return `matriz de ${no.linhas.length} ${no.linhas.length === 1 ? "linha" : "linhas"} e ${no.linhas[0].length} ${no.linhas[0].length === 1 ? "coluna" : "colunas"}: ${linhas}`;
}

function termoSimples(no: NoFormula): boolean {
  switch (no.tipo) {
    case "numero":
    case "variavel":
    case "simbolo":
      return true;
    case "sequencia":
      // `3\pi`: um número colado num símbolo (o π dos ângulos) é um termo só: "3π/2" é "3 pi sobre 2", não "fração: numerador 3 pi…". (`2a` e `-b` seguem como conta:
      // "−b/2a" não diz se o 2 divide ou multiplica.)
      if (no.itens.length === 2 && no.itens[0].tipo === "numero" && no.itens[1].tipo === "simbolo") return true;
      return ehNumeroComSinal(no);
    case "script":
      return no.base.tipo !== "sequencia" && termoSimples(no.base) && (!no.indice || termoSimples(no.indice)) && (!no.expoente || termoSimples(no.expoente));
    default:
      return ehNumeroComSinal(no);
  }
}

/** Fração de dois termos simples (um número, uma variável, um índice): lida "1 sobre 3". */
function fracaoSimples(no: Extract<NoFormula, { tipo: "fracao" }>): boolean {
  return termoSimples(no.numerador) && termoSimples(no.denominador);
}

/** Os itens de dentro de um parêntese separados por vírgula ou ponto e vírgula (`(2, −1)`): um grupo por item; `null` se não há separador (`(x)`, `(x + 1)`). */
function gruposDoPar(conteudo: NoFormula): NoFormula[] | null {
  if (conteudo.tipo !== "sequencia" || !conteudo.itens.some((item) => item.tipo === "separador" && item.valor !== "espaco")) return null;
  const grupos: NoFormula[][] = [[]];
  for (const item of conteudo.itens) {
    if (item.tipo === "separador" && item.valor !== "espaco") grupos.push([]);
    else grupos[grupos.length - 1].push(item);
  }
  if (grupos.some((grupo) => grupo.length === 0)) return null;
  return grupos.map((grupo): NoFormula => (grupo.length === 1 ? grupo[0] : { tipo: "sequencia", itens: grupo }));
}

/**
 * A letra colada num parêntese: `f(x)` é "f de x" (a função f, ou g, h: o argumento sem "abre parênteses"), e `V(2, −1)`, a maiúscula com um par ou trio, é "V de
 * coordenadas 2 e menos 1" (spec 15, seção 18). Qualquer outra letra com parêntese (`a(b + c)`, um produto) continua como estava; `C = (4, 0)` também (o par vem
 * depois do `=`, não colado na letra). `null` quando não é o caso.
 */
function falarLetraComParenteses(letra: NoFormula | undefined, parenteses: NoFormula | undefined): string | null {
  if (letra?.tipo !== "variavel" || parenteses?.tipo !== "parenteses") return null;
  const grupos = gruposDoPar(parenteses.conteudo);
  if (grupos) {
    if (!/^[A-Z]$/.test(letra.valor) || grupos.length < 2 || grupos.length > 3) return null;
    const falados = grupos.map(falarFormula);
    return `${letra.valor} de coordenadas ${falados.length === 2 ? falados.join(" e ") : `${falados.slice(0, -1).join(", ")} e ${falados.at(-1)}`}`;
  }
  return /^[fghFGH]$/.test(letra.valor) ? `${letra.valor} de ${falarFormula(parenteses.conteudo)}` : null;
}

function terminaEmFracaoLonga(no: NoFormula): boolean {
  if (no.tipo === "destaque") return terminaEmFracaoLonga(no.conteudo);
  return no.tipo === "fracao" && !fracaoSimples(no);
}

/**
 * O texto que o leitor de tela lê, gerado da árvore (a IA não escreve isto): "x índice C é igual a 3 vezes 4, menos 3,
 * menos 5". Fração de dois termos simples: "1 sobre 3"; as outras: "fração: numerador …, denominador …" (e "fim da fração"
 * quando vem algo depois). Em soma e subtração de três ou mais termos, uma vírgula marca a pausa. "→" é "então".
 */
export function falarFormula(no: NoFormula): string {
  switch (no.tipo) {
    case "numero":
      return numeroNaTela(no.valor);
    case "variavel":
      return no.valor;
    case "simbolo":
      return FALADO_DO_SIMBOLO[no.valor];
    case "funcao":
      return FALADO_DA_FUNCAO[no.nome];
    case "operador":
      return OPERADOR_FALADO[no.valor];
    case "separador":
      return no.valor === "espaco" ? "," : no.valor;
    case "espaco":
      return no.comando === "quad" || no.comando === "qquad" ? "," : "";
    case "texto":
      return no.valor;
    case "porcento":
      return "por cento";
    case "fracao":
      if (fracaoSimples(no)) return `${falarFormula(no.numerador)} sobre ${falarFormula(no.denominador)}`;
      return `fração: numerador ${falarFormula(no.numerador)}, denominador ${falarFormula(no.denominador)}`;
    case "script": {
      let saida = no.base.tipo === "sequencia" ? `abre parênteses ${falarFormula(no.base)} fecha parênteses` : falarFormula(no.base);
      // O logaritmo sem argumento ainda diz a base ("logaritmo na base 2"); com argumento, `falarSequencia` põe a base depois dele.
      if (no.indice) saida += no.base.tipo === "funcao" ? ` na base ${falarFormula(no.indice)}` : ` índice ${falarFormula(no.indice)}`;
      if (ehGrau(no.expoente)) return `${saida} graus`;
      if (no.expoente) {
        const valor = no.expoente.tipo === "numero" ? no.expoente.valor : "";
        saida += valor === "2" ? " ao quadrado" : valor === "3" ? " ao cubo" : ` elevado a ${falarFormula(no.expoente)}`;
      }
      return saida;
    }
    case "raiz": {
      const dentro = falarFormula(no.radicando);
      return atomico(no.radicando) ? `raiz quadrada de ${dentro}` : `raiz quadrada de ${dentro}, fim da raiz`;
    }
    case "parenteses":
      return ehNumeroComSinal(no.conteudo) ? falarFormula(no.conteudo) : `abre parênteses ${falarFormula(no.conteudo)} fecha parênteses`;
    case "sequencia": {
      const aditivos = no.itens.filter((item, posicao) => item.tipo === "operador" && (item.valor === "+" || item.valor === "-") && !ehSinal(no.itens, posicao)).length;
      let saida = "";
      const argumentosLidos = new Set<number>();
      no.itens.forEach((item, posicao) => {
        if (item.tipo === "operador") {
          const aditivo = (item.valor === "+" || item.valor === "-") && !ehSinal(no.itens, posicao);
          if (ehSinal(no.itens, posicao)) saida += `${OPERADOR_FALADO[item.valor]} `;
          else saida += `${aditivo && aditivos >= 2 ? "," : ""} ${OPERADOR_FALADO[item.valor]} `;
        } else if (item.tipo === "separador") {
          saida += item.valor === "espaco" ? ", " : `${item.valor} `;
        } else if (item.tipo === "espaco") {
          saida += item.comando === "quad" || item.comando === "qquad" ? ", " : " ";
        } else if (ehFuncao(item)) {
          // "seno de x", "seno ao quadrado de x", "logaritmo de 8 na base 2": o argumento é o item que vem depois (um parêntese é lido sem "abre/fecha").
          const anterior = no.itens[posicao - 1];
          if (saida && !/\s$/.test(saida) && anterior && anterior.tipo !== "operador" && anterior.tipo !== "separador") saida += " ";
          const proximo = no.itens[posicao + 1];
          const temArgumento = proximo !== undefined && proximo.tipo !== "operador" && proximo.tipo !== "separador" && proximo.tipo !== "espaco";
          const base = item.tipo === "script" && item.indice ? ` na base ${falarFormula(item.indice)}` : "";
          const nome = falarFormula(item.tipo === "script" ? { ...item, indice: undefined } : item);
          if (temArgumento) {
            saida += `${nome} de ${proximo.tipo === "parenteses" ? falarFormula(proximo.conteudo) : falarFormula(proximo)}${base}`;
            argumentosLidos.add(posicao + 1);
          } else {
            saida += `${nome}${base}`;
          }
        } else if (argumentosLidos.has(posicao)) {
          // já lido junto com o nome da função (ou com a letra que leva o parêntese)
        } else if (falarLetraComParenteses(item, no.itens[posicao + 1]) !== null) {
          const anterior = no.itens[posicao - 1];
          if (saida && !/\s$/.test(saida) && anterior && anterior.tipo !== "operador" && anterior.tipo !== "separador") saida += " ";
          saida += falarLetraComParenteses(item, no.itens[posicao + 1]);
          argumentosLidos.add(posicao + 1);
        } else {
          const anterior = no.itens[posicao - 1];
          if (saida && !/\s$/.test(saida) && anterior && anterior.tipo !== "operador" && anterior.tipo !== "separador") saida += " ";
          saida += falarFormula(item);
          // "a/b + c" lido como "fração: numerador a, denominador b, mais c" não diz onde a fração acaba.
          if (terminaEmFracaoLonga(item) && posicao < no.itens.length - 1) saida += ", fim da fração";
        }
      });
      return saida.replace(/\s+/g, " ").replace(/\s+,/g, ",").trim();
    }
    case "matriz":
      return falarMatriz(no);
    case "destaque":
      return falarFormula(no.conteudo);
  }
}

/**
 * Cabe no meio de uma frase? Número, variável, índice, expoente, operador e parênteses, e a fração de dois termos simples, que vai
 * como "a/b" (spec 15, seção 9). Fração composta, raiz e matriz vão em bloco; dentro da frase, o texto linear em peças
 * (`formulaEmPecas`). Esta é a regra pelo TIPO de nó: o motor ainda confere a altura e a largura (`formulaCabeNaLinha`).
 */
export function formulaCabeEmLinha(no: NoFormula): boolean {
  switch (no.tipo) {
    case "fracao":
      return fracaoSimples(no);
    case "raiz":
    case "matriz":
      return false;
    case "script":
      return formulaCabeEmLinha(no.base) && (!no.indice || formulaCabeEmLinha(no.indice)) && (!no.expoente || formulaCabeEmLinha(no.expoente));
    case "parenteses":
    case "destaque":
      return formulaCabeEmLinha(no.conteudo);
    case "sequencia":
      return no.itens.every(formulaCabeEmLinha);
    default:
      return true;
  }
}

/**
 * Uma peça do texto linear: o texto que se escreve como está, ou a árvore que se DESENHA em linha (variável, símbolo, índice,
 * expoente, fração simples). Nada de sublinhado cru na tela: o índice é desenhado, não escrito.
 */
export type PecaDeFormula = string | NoFormula;

/** Quem desenha mede a peça (largura e altura de 1,5 em, `formulaCabeNaLinha`); sem medida, vale o tipo de nó. */
export type PodeDesenharEmLinha = (no: NoFormula) => boolean;

/**
 * O texto linear de uma fórmula em peças (spec 15, seção 9): cada variável, símbolo, índice e expoente como árvore para desenhar
 * em linha, e o resto como texto, que quebra de linha como qualquer palavra. `(x_A + x_B) / 2` vira "(" + x_A + " + " + x_B + ")
 * ÷ 2": só a fração composta vira ÷ em texto, e o sublinhado nunca aparece. Quem fala a fórmula inteira lê a árvore
 * (`falarFormula`), não estas peças. Peças de texto vizinhas se juntam.
 */
export function formulaEmPecas(no: NoFormula, podeDesenhar: PodeDesenharEmLinha = formulaCabeEmLinha): PecaDeFormula[] {
  const desenhavel = (candidato: NoFormula): boolean =>
    (candidato.tipo === "variavel" || candidato.tipo === "simbolo" || candidato.tipo === "script" || candidato.tipo === "fracao") && podeDesenhar(candidato);
  const saida: PecaDeFormula[] = [];
  const texto = (valor: string): void => {
    if (valor === "") return;
    if (typeof saida[saida.length - 1] === "string") saida[saida.length - 1] = `${saida[saida.length - 1] as string}${valor}`;
    else saida.push(valor);
  };
  const envolvido = (filho: NoFormula): void => {
    if (atomico(filho)) {
      andar(filho);
      return;
    }
    texto("(");
    andar(filho);
    texto(")");
  };
  const andar = (atual: NoFormula): void => {
    switch (atual.tipo) {
      case "numero":
        texto(numeroNaTela(atual.valor));
        return;
      case "variavel":
      case "simbolo":
        saida.push(atual);
        return;
      case "funcao":
        texto(atual.nome);
        return;
      case "operador":
        texto(OPERADOR_LINEAR[atual.valor]);
        return;
      case "separador":
        texto(textoDoSeparador(atual.valor));
        return;
      case "espaco":
        texto(" ");
        return;
      case "texto":
        texto(atual.valor);
        return;
      case "porcento":
        texto("%");
        return;
      case "fracao":
        if (desenhavel(atual)) {
          saida.push(atual);
          return;
        }
        envolvido(atual.numerador);
        texto(" ÷ ");
        envolvido(atual.denominador);
        return;
      case "script":
        if (desenhavel(atual)) {
          saida.push(atual);
          return;
        }
        // Índice ou expoente que não cabe em linha (uma fração composta dentro dele): a base e o resto, em palavras, sem `_` nem `^`.
        andar(atual.base);
        if (ehGrau(atual.expoente)) {
          texto("°");
          return;
        }
        if (atual.indice) {
          texto(" índice ");
          envolvido(atual.indice);
        }
        if (atual.expoente) {
          texto(" elevado a ");
          envolvido(atual.expoente);
        }
        return;
      case "raiz":
        texto("√");
        if (atomico(atual.radicando) && atual.radicando.tipo !== "parenteses") andar(atual.radicando);
        else {
          texto("(");
          andar(atual.radicando);
          texto(")");
        }
        return;
      case "parenteses":
        texto("(");
        andar(atual.conteudo);
        texto(")");
        return;
      case "sequencia":
        atual.itens.forEach((item, posicao) => {
          if (item.tipo === "operador" && !ehSinal(atual.itens, posicao)) texto(` ${OPERADOR_LINEAR[item.valor]} `);
          else if (item.tipo === "operador") texto(OPERADOR_LINEAR[item.valor]);
          else if (item.tipo === "separador") texto(`${textoDoSeparador(item.valor)} `);
          else {
            if (haVao(atual.itens[posicao - 1], item)) texto(" ");
            andar(item);
          }
        });
        return;
      case "matriz":
        texto(atual.moldura === "barras" ? "det[" : "[");
        atual.linhas.forEach((linha, i) => {
          if (i > 0) texto("; ");
          linha.forEach((celula, j) => {
            if (j > 0) texto(", ");
            andar(celula);
          });
        });
        texto("]");
        return;
      case "destaque":
        andar(atual.conteudo);
        return;
    }
  };
  andar(no);
  return saida.map((peca) => (typeof peca === "string" ? peca.replace(/ {2,}/g, " ") : peca));
}

/** Todos os nós da árvore, em ordem de leitura (para quem confere, mede ou desenha). */
export function percorrerFormula(no: NoFormula, visitar: (no: NoFormula) => void): void {
  visitar(no);
  switch (no.tipo) {
    case "fracao":
      percorrerFormula(no.numerador, visitar);
      percorrerFormula(no.denominador, visitar);
      break;
    case "script":
      percorrerFormula(no.base, visitar);
      if (no.indice) percorrerFormula(no.indice, visitar);
      if (no.expoente) percorrerFormula(no.expoente, visitar);
      break;
    case "raiz":
      percorrerFormula(no.radicando, visitar);
      break;
    case "parenteses":
    case "destaque":
      percorrerFormula(no.conteudo, visitar);
      break;
    case "sequencia":
      no.itens.forEach((item) => percorrerFormula(item, visitar));
      break;
    case "matriz":
      no.linhas.forEach((linha) => linha.forEach((celula) => percorrerFormula(celula, visitar)));
      break;
    default:
      break;
  }
}
