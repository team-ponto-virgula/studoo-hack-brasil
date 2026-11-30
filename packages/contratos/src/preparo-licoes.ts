import type { PlanoDetalhe } from './aprendizado';

export const textosPreparo = {
  gerando: 'As próximas lições estão em preparo.',
  interrompido: 'O preparo das próximas lições foi interrompido. As lições prontas continuam disponíveis.',
  retomar: 'Retomar preparo',
  /** O balão da lição que ainda não ficou pronta, no mapa (X21): em preparo, ou parada junto com o preparo das próximas. */
  licaoEmPreparo: 'Esta lição está em preparo.',
  licaoParada: 'O preparo desta lição parou. Use "Retomar preparo" para continuar.',
};

/** A interrupção já é anunciada junto de Retomar preparo. */
export function falaDePreparoNoMapa(preparo: NonNullable<PlanoDetalhe['preparo']>) {
  return preparo === 'gerando' ? textosPreparo.gerando : undefined;
}

/** Atualiza apenas o mapa aberto, sem sobrepor consultas em conexões lentas. */
export function acompanharPreparo(id: string, obter: (id: string) => Promise<PlanoDetalhe>, atualizar: (plano: PlanoDetalhe) => void) {
  let ativo = true;
  let relogio = setTimeout(consultar, 3000);
  async function consultar() {
    try {
      const plano = await obter(id);
      if (!ativo) return;
      atualizar(plano);
      if (plano.preparo !== 'gerando') return;
    } catch {
      // Uma oscilação de rede não encerra o preparo no servidor.
    }
    if (ativo) relogio = setTimeout(consultar, 3000);
  }
  return () => { ativo = false; clearTimeout(relogio); };
}
