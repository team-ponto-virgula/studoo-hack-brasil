import { esquecerEmailDoCodigo } from './codigo-do-link';

// Marcador compartilhado entre abas. Não contém token nem identificador da conta.
const CHAVE_ENCERRAMENTO = 'studoo.sessao.encerramento';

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
