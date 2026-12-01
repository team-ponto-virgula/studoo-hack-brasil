import * as SecureStore from 'expo-secure-store';
import { origemConfigurada } from './api-nativa';

/**
 * O pedido que a pessoa estava escrevendo quando a sessão terminou, para voltar no campo depois de entrar de novo (como o
 * `sessionStorage` da web na rodada 4). Fica só na memória do app: some ao fechar o app e ao ser lido uma vez.
 */
let rascunhoDoPedido = '';

export function guardarRascunho(texto: string) {
  rascunhoDoPedido = texto.trim() ? texto : '';
}

export function tomarRascunho(): string {
  const texto = rascunhoDoPedido;
  rascunhoDoPedido = '';
  return texto;
}

/** Só o identificador vai para o cofre. As perguntas e respostas ficam no servidor da conta. */
function chaveDoDiagnostico(conta: string) {
  const ambiente = origemConfigurada().host.replace(/[^a-z0-9._-]/gi, '_');
  return `studoo.diagnostico.${ambiente}.${conta}`;
}

let filaDoDiagnostico: Promise<unknown> = Promise.resolve();

export async function lerRascunhoDiagnostico(conta: string) {
  await filaDoDiagnostico;
  return SecureStore.getItemAsync(chaveDoDiagnostico(conta));
}

export function guardarRascunhoDiagnostico(conta: string, id: string | null) {
  const gravacao = filaDoDiagnostico.then(() => {
    const chave = chaveDoDiagnostico(conta);
    return id ? SecureStore.setItemAsync(chave, id, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY })
      : SecureStore.deleteItemAsync(chave);
  });
  filaDoDiagnostico = gravacao.catch(() => undefined);
  return gravacao;
}
