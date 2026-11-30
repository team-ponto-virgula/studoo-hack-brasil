import { esquecerEmailDoCodigo } from './codigo-do-link';

// Marcador compartilhado entre abas. Não contém token nem identificador da conta.
const CHAVE_ENCERRAMENTO = 'studoo.sessao.encerramento';

/** O andamento de uma lição (`studoo.aula.<id>`) e o "Continuar" da trilha (`studoo.plano.<id>`) valem um dia. */
export const VALIDADE_ANDAMENTO_MS = 86_400_000;

/**
 * Apaga deste navegador os andamentos vencidos ou ilegíveis de todas as lições e trilhas, e deixa os válidos (#266).
 * Antes, a chave vencida só saía quando a mesma lição era aberta de novo.
 */
export function apagarAndamentosVencidos(agora = Date.now()) {
  try {
    for (const chave of Object.keys(localStorage)) {
      const aula = chave.startsWith('studoo.aula.');
      if (!aula && !chave.startsWith('studoo.plano.')) continue;
      let salvoEm = NaN;
      try {
        const bruto = localStorage.getItem(chave);
        salvoEm = Number(aula ? (JSON.parse(bruto ?? 'null') as { salvoEm?: unknown } | null)?.salvoEm : bruto);
      } catch { /* Ilegível: conta como vencido. */ }
      if (!(salvoEm > 0 && agora - salvoEm < VALIDADE_ANDAMENTO_MS)) localStorage.removeItem(chave);
    }
  } catch { /* Sem acesso ao armazenamento. */ }
}

export function ultimoEncerramentoLocal(): string | null {
  try { return localStorage.getItem(CHAVE_ENCERRAMENTO); } catch { return null; }
}

/** Retira deste navegador os dados de estudo e identificação que podem sobreviver à sessão. */
export function limparDadosLocaisDaSessao() {
  try {
    // A aba antiga precisa perder permissão de gravar antes que as chaves sejam removidas.
    localStorage.setItem(CHAVE_ENCERRAMENTO, `${Date.now()}-${Math.random()}`);
  } catch { /* Apague os dados mesmo se não for possível gravar o marcador. */ }
  try {
    for (const chave of Object.keys(localStorage)) {
      if (chave.startsWith('studoo.aula.') || chave.startsWith('studoo.plano.')) localStorage.removeItem(chave);
    }
  } catch { /* Sem acesso ao armazenamento. */ }
  esquecerEmailDoCodigo();
  try { sessionStorage.removeItem('studoo.recuperar.email'); } catch { /* Sem armazenamento na aba. */ }
}
