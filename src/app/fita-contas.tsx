import { partirMarca } from '@studoo/contratos/experiencia';

/**
 * Fita (docs/ui/DIRECAO-FITA.md §2, M3): o título com a marca-texto na palavra-chave da lista comum (`partirMarca`, a mesma
 * do app). Sem palavra da lista, o texto volta igual.
 */
export function Marcado({ texto }: { texto: string }) {
  const partes = partirMarca(texto);
  if (!partes) return <>{texto}</>;
  return <>{partes[0]}<span className="marca-texto">{partes[1]}</span>{partes[2]}</>;
}
