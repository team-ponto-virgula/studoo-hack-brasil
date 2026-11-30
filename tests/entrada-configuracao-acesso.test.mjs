import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { ACESSO_SEM_CONFIGURACAO, ESPERAS_CONFIGURACAO_ACESSO_MS, lerConfiguracaoAcesso } from '../packages/contratos/src/autenticacao.ts';

// Relato de 30/11: no app, uma falha de rede ao abrir a entrada deixava só e-mail, senha e "Entrar", sem "Criar conta",
// "Experimentar sem conta" nem Google, até fechar o app. A leitura de /api/auth/config agora tenta de novo e, sem
// resposta, a entrada mostra o mínimo; o app volta a buscar quando retorna ao primeiro plano.

const raiz = new URL('../', import.meta.url);
const ler = (caminho) => readFile(new URL(caminho, raiz), 'utf8');
const config = { google: true, recuperacao: true, cadastro: true, apple: false, ia: 'openai', visitante: true };

test('falhas passageiras: tenta de novo, com as esperas do contrato, até o servidor responder', async () => {
  let chamadas = 0;
  const esperas = [];
  const lida = await lerConfiguracaoAcesso(async () => {
    chamadas += 1;
    if (chamadas < 3) throw new TypeError('Network request failed');
    return config;
  }, { esperar: async (ms) => { esperas.push(ms); } });
  assert.deepEqual(lida, config);
  assert.equal(chamadas, 3);
  assert.deepEqual(esperas, [...ESPERAS_CONFIGURACAO_ACESSO_MS]);
});

test('sem resposta em nenhuma tentativa: devolve null, sem lançar', async () => {
  let chamadas = 0;
  const lida = await lerConfiguracaoAcesso(async () => { chamadas += 1; throw new Error('falha'); }, { esperar: async () => {} });
  assert.equal(lida, null);
  assert.equal(chamadas, ESPERAS_CONFIGURACAO_ACESSO_MS.length + 1);
});

test('tela desmontada no meio das tentativas: para de buscar', async () => {
  let chamadas = 0;
  let ativo = true;
  const lida = await lerConfiguracaoAcesso(async () => { chamadas += 1; ativo = false; throw new Error('falha'); },
    { esperar: async () => {}, ativo: () => ativo });
  assert.equal(lida, null);
  assert.equal(chamadas, 1);
});

test('o mínimo sem configuração oferece criar conta e experimentar, nunca Google, Apple ou recuperação', () => {
  assert.equal(ACESSO_SEM_CONFIGURACAO.cadastro, true);
  assert.equal(ACESSO_SEM_CONFIGURACAO.visitante, true);
  assert.equal(ACESSO_SEM_CONFIGURACAO.google, false);
  assert.equal(ACESSO_SEM_CONFIGURACAO.apple, false);
  assert.equal(ACESSO_SEM_CONFIGURACAO.recuperacao, false);
});

test('entrada do app: tenta de novo, cai no mínimo e volta a buscar ao retornar ao primeiro plano', async () => {
  const sessao = await ler('apps/mobile/src/sessao.tsx');
  assert.match(sessao, /lerConfiguracaoAcesso\(\(\) => criarClienteNativo\(\)\.configuracaoAcesso\(\)/);
  assert.match(sessao, /doServidor \?\? ACESSO_SEM_CONFIGURACAO/);
  assert.match(sessao, /AppState\.addEventListener\('change', \(estado\) => \{ if \(estado === 'active'\) void carregar\(\); \}\)/);
  assert.match(sessao, /retorno\.remove\(\)/);
  assert.doesNotMatch(sessao, /configuracaoAcesso\(\), appleDisponivelNoAparelho\(\)\]\)\s*\.then/);
});

test('cadastro do app e entrada da web usam a mesma leitura com novas tentativas', async () => {
  const cadastro = await ler('apps/mobile/src/cadastro.tsx');
  assert.match(cadastro, /lerConfiguracaoAcesso\(\(\) => criarClienteNativo\(\)\.configuracaoAcesso\(\)/);
  const web = await ler('src/app/login/entrada.tsx');
  assert.match(web, /lerConfiguracaoAcesso\(\(\) => cliente\.configuracaoAcesso\(\)/);
  assert.match(web, /lida \?\? ACESSO_SEM_CONFIGURACAO/);
});
