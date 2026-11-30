import type { EstudoNoPerfil } from '@studoo/contratos';
import { esqueletoValido } from '@/dominio/aprendizado/plano';
import { banco } from '@/servidor/banco/cliente';

function calendario(fuso: string) {
  try {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit' });
  } catch {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' });
  }
}

const diaAnterior = (dia: string) => new Date(Date.parse(dia + 'T00:00:00Z') - 86_400_000).toISOString().slice(0, 10);

export const dataLocalDoEstudo = (data: Date, fuso: string) => calendario(fuso).format(data);

/**
 * Os dias gravados ficam no fuso de quando a lição foi concluída. Se a conta passa a um fuso com a data local anterior (#210), um dia
 * gravado pode estar "depois de hoje": ele é um estudo real, então conta no total (Dias de estudo, spec 17) e, na sequência e nos dias
 * recentes, vale como hoje. Nenhum dia confirmado some por troca de fuso; cada data gravada conta uma vez.
 */
export function indicadoresDosDias(datas: string[], fuso: string, agora = new Date()): Omit<EstudoNoPerfil, 'trilhasConcluidas'> {
  const hoje = dataLocalDoEstudo(agora, fuso);
  const dias = new Set(datas.map(data => (data > hoje ? hoje : data)));
  let proximo = dias.has(hoje) ? hoje : diaAnterior(hoje);
  let diasSeguidos = 0;
  while (dias.has(proximo)) {
    diasSeguidos++;
    proximo = diaAnterior(proximo);
  }
  return {
    diasSeguidos,
    diasDeEstudo: new Set(datas).size,
    diasRecentes: [...dias].sort().reverse().slice(0, 7),
  };
}

export async function progressoNoPerfil(usuarioId: string, fuso: string): Promise<EstudoNoPerfil> {
  const [conclusoes, semPendencia] = await Promise.all([
    banco.diaDeEstudo.findMany({ where: { usuarioId }, select: { dia: true } }),
    banco.planoAprendizado.findMany({ where: {
      usuarioId,
      fluxos: {
        some: { licoes: { some: {} } },
        none: { licoes: { some: { conclusao: null } } },
      },
    }, select: { preparo: true, fluxos: { select: { _count: { select: { licoes: true } } } } } }),
  ]);
  // Todas as lições gravadas estão concluídas. No preparo progressivo, o esqueleto (`preparo`) guarda as lições previstas que
  // ainda não foram gravadas (gerando ou interrompido): a trilha só conta quando não falta nenhuma, o mesmo total do mapa
  // (apresentarPlano). O esqueleto sai quando a última lição é gravada.
  const trilhasConcluidas = semPendencia.filter(({ preparo, fluxos }) => !esqueletoValido(preparo)
    || fluxos.reduce((soma, fluxo) => soma + fluxo._count.licoes, 0) >= preparo.fluxos.reduce((soma, fluxo) => soma + fluxo.licoes.length, 0)).length;
  return { trilhasConcluidas, ...indicadoresDosDias(conclusoes.map(r => r.dia), fuso) };
}
