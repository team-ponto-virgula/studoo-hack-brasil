import type { EsqueletoPlano } from '@/dominio/aprendizado/plano';
import { MARCA_IA_INDISPONIVEL, type EventoGeracao } from '@studoo/contratos';
import { FalhaApi } from '@/servidor/acesso/http';
import { DEMOS, demoDoObjetivo, demoPelaChave, type Demo } from '@/servidor/ia/demos';

export async function contaVisitante(usuarioId: string) {
  const { banco } = await import('@/servidor/banco/cliente');
  const { ehEmailVisitante } = await import('@/servidor/acesso/visitante');
  const usuario = await banco.usuario.findUnique({ where: { id: usuarioId }, select: { email: true } });
  return Boolean(usuario && ehEmailVisitante(usuario.email));
}

export function demoNaFalha(erro: unknown, objetivo: string) {
  if (!(erro instanceof FalhaApi) || erro.codigo !== 'ia_indisponivel' || erro.motivo === 'recusa' || erro.motivo === 'triagem') return;
  const reconhecida = demoDoObjetivo(objetivo) ?? (/equaç|álgebra|matemática/i.test(objetivo) ? demoPelaChave('funcoes') : undefined);
  if (reconhecida) return reconhecida;
  const palavras = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[a-z]{4,}/g) ?? [];
  const pedido = new Set(palavras(objetivo));
  let melhor = DEMOS[0];
  let maior = 0;
  for (const demo of DEMOS) {
    const temas = new Set(palavras([demo.plano.titulo, demo.plano.objetivo, ...demo.plano.fluxos.flatMap(f => f.licoes.map(l => l.titulo))].join(' ')));
    const pontos = [...pedido].filter(p => temas.has(p)).length;
    if (pontos > maior) { melhor = demo; maior = pontos; }
  }
  return melhor;
}

// Somente conteúdo editorial do catálogo. Nem o pedido, nem o diagnóstico, nem
// qualquer resposta parcial do provedor integram o plano de demonstração.
export function esqueletoDaDemo({ chave, plano }: Demo): EsqueletoPlano {
  return { gerador: 'catalogo-' + chave, titulo: plano.titulo, objetivo: plano.objetivo, origem: plano.origem + MARCA_IA_INDISPONIVEL,
    fluxos: plano.fluxos.map(f => ({ titulo: f.titulo, licoes: f.licoes.map(l => ({ titulo: l.titulo })) })) };
}

export function* eventosDaDemo(plano: EsqueletoPlano): Generator<EventoGeracao> {
  yield { tipo: 'plano', titulo: plano.titulo, objetivo: plano.objetivo };
  for (const [fluxo, f] of plano.fluxos.entries()) {
    yield { tipo: 'fluxo', fluxo, titulo: f.titulo };
    for (const [licao, l] of f.licoes.entries()) yield { tipo: 'licao', fluxo, licao, titulo: l.titulo };
  }
}
