/** Permite desenhar a apresentação e a lição de exemplo sem inicializar o banco do app. */
export function visitanteAtivo() {
  return process.env.STUDOO_VISITANTE === "1";
}
