import { esquecerEmailDoCodigo } from './codigo-do-link';

/** Retira deste navegador os dados de estudo e identificação que podem sobreviver à sessão. */
export function limparDadosLocaisDaSessao() {
  try {
    for (const chave of Object.keys(localStorage)) {
      if (chave.startsWith('studoo.aula.') || chave.startsWith('studoo.plano.')) localStorage.removeItem(chave);
    }
  } catch { /* Sem acesso ao armazenamento. */ }
  esquecerEmailDoCodigo();
  try { sessionStorage.removeItem('studoo.recuperar.email'); } catch { /* Sem armazenamento na aba. */ }
}
