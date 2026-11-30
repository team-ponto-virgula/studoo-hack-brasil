// #203 (spec 10, Curtir: "Toques rápidos: vale o último estado"): na web, curtir e retirar antes da primeira resposta
// disparava dois pedidos e a resposta antiga, chegando por último, remarcava o coração. Executa o useAcoesDeCartao real.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const compilar = async (caminho) => ts.transpileModule(await readFile(new URL(`../${caminho}`, import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const textos = { exports: {} };
vm.runInNewContext(await compilar('packages/contratos/src/experiencia.ts'), textos);
const { mensagens } = textos.exports;
const c = mensagens.comunidade;
const fonte = await compilar('src/app/comunidade.tsx');

function montar(valeu, inicial) {
  let cursor = 0;
  const slots = [];
  const hooks = {
    useState(inicial) {
      const i = cursor++;
      slots[i] ??= { valor: typeof inicial === 'function' ? inicial() : inicial };
      return [slots[i].valor, (v) => { slots[i].valor = typeof v === 'function' ? v(slots[i].valor) : v; }];
    },
    useRef(inicial) { const i = cursor++; slots[i] ??= { current: inicial }; return slots[i]; },
    useCallback: (fn) => { cursor++; return fn; },
    useEffect: () => { cursor++; },
    useId: () => 'id',
  };
  const jsx = (type, props) => ({ type, props });
  const anuncios = [];
  let cartao = { codigo: 'abc', titulo: 'Frações', dono: { nome: 'Ana Souza' }, ...inicial };
  const especificos = {
    react: hooks,
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'next/navigation': { useRouter: () => ({ push() {} }) },
    '../mensagens/pt-BR': { mensagens, textoErro: (codigo) => `erro genérico: ${codigo}` },
    '../contratos/cliente-web': { clienteStudooWeb: { valeu } },
    './compartilhar': { codigoDoErro: (erro) => erro.codigo ?? 'rede', guardar() {}, CHAVE_DEPOIS_DO_LOGIN: 'k' },
    './sons': { tocaSons: { tocarEfeito: async () => {} } },
  };
  // O resto do que o arquivo importa (componentes, navegação, estilos) não entra nas ações do cartão.
  const qualquer = new Proxy(function () {}, { get: (_alvo, nome) => (nome === '__esModule' ? true : qualquer), apply: () => qualquer });
  const contexto = {
    exports: {},
    require: (nome) => especificos[nome] ?? qualquer,
    window: { setTimeout, clearTimeout },
  };
  vm.runInNewContext(fonte, contexto);
  const props = {
    logado: true,
    setCartoes: (mudar) => { cartao = mudar(cartao); },
    aoAdicionado() {}, aoAbrir() {},
    anunciar: (texto) => anuncios.push(texto),
  };
  const render = () => { cursor = 0; return contexto.exports.useAcoesDeCartao(props); };
  return { render, anuncios, cartao: () => cartao };
}

const textoDoAviso = (no) => (no?.props?.children?.props?.children ?? '');

// O servidor de mentira: cada pedido fica pendente até o teste entregar a resposta (ou a falha), na ordem que quiser.
function servidor() {
  const pedidos = [];
  const valeu = (codigo, ativo) => new Promise((ok, erro) => pedidos.push({ ativo, ok, erro }));
  return { valeu, pedidos };
}
const folga = () => new Promise((r) => setImmediate(r));
const estado = (ui) => [ui.cartao().valeuMeu, ui.cartao().valeus];

test('#203: curtir e retirar rápido terminam sem curtida, mesmo com a resposta do primeiro toque chegando por último', async () => {
  const s = servidor();
  const ui = montar(s.valeu, { valeuMeu: false, valeus: 0 });
  const primeiro = ui.render().acoes.valeu(ui.cartao());
  assert.deepEqual(estado(ui), [true, 1]);
  await ui.render().acoes.valeu(ui.cartao());
  assert.deepEqual(estado(ui), [false, 0], 'o segundo toque muda na hora');
  assert.deepEqual(s.pedidos.map((p) => p.ativo), [true], 'com um envio em andamento, o segundo toque não dispara outro pedido');
  s.pedidos[0].ok({ valeuMeu: true, valeus: 1 });
  await folga();
  assert.deepEqual(estado(ui), [false, 0], 'a resposta antiga não sobrescreve o último toque');
  assert.deepEqual(s.pedidos.map((p) => p.ativo), [true, false], 'manda de novo o último estado');
  s.pedidos[1].ok({ valeuMeu: false, valeus: 0 });
  await primeiro;
  assert.deepEqual(estado(ui), [false, 0]);
  assert.equal(textoDoAviso(ui.render().dialogo), c.valeuRetiradoAviso, 'o aviso diz o estado confirmado');
});

test('#203: retirar e curtir de novo rápido terminam curtidos', async () => {
  const s = servidor();
  const ui = montar(s.valeu, { valeuMeu: true, valeus: 3 });
  const primeiro = ui.render().acoes.valeu(ui.cartao());
  await ui.render().acoes.valeu(ui.cartao());
  assert.deepEqual(estado(ui), [true, 3]);
  s.pedidos[0].ok({ valeuMeu: false, valeus: 2 });
  await folga();
  assert.deepEqual(estado(ui), [true, 3]);
  s.pedidos[1].ok({ valeuMeu: true, valeus: 3 });
  await primeiro;
  assert.deepEqual(estado(ui), [true, 3]);
  assert.deepEqual(s.pedidos.map((p) => p.ativo), [false, true]);
});

test('#203: três toques rápidos que voltam ao estado do primeiro não mandam um pedido a mais', async () => {
  const s = servidor();
  const ui = montar(s.valeu, { valeuMeu: false, valeus: 0 });
  const primeiro = ui.render().acoes.valeu(ui.cartao());
  await ui.render().acoes.valeu(ui.cartao());
  await ui.render().acoes.valeu(ui.cartao());
  s.pedidos[0].ok({ valeuMeu: true, valeus: 1 });
  await primeiro;
  assert.deepEqual(estado(ui), [true, 1]);
  assert.equal(s.pedidos.length, 1);
});

test('#203: o reenvio que falha volta ao último estado que o servidor confirmou e avisa', async () => {
  const s = servidor();
  const ui = montar(s.valeu, { valeuMeu: false, valeus: 4 });
  const primeiro = ui.render().acoes.valeu(ui.cartao());
  await ui.render().acoes.valeu(ui.cartao());
  s.pedidos[0].ok({ valeuMeu: true, valeus: 5 });
  await folga();
  s.pedidos[1].erro(Object.assign(new Error('rede'), { codigo: 'rede' }));
  await primeiro;
  assert.deepEqual(estado(ui), [true, 5], 'o servidor ficou com a curtida do primeiro pedido: a tela não diverge dele');
  assert.equal(textoDoAviso(ui.render().dialogo), c.valeuErroRede);
  // Depois da falha, um toque novo começa um envio novo.
  const outro = ui.render().acoes.valeu(ui.cartao());
  s.pedidos[2].ok({ valeuMeu: false, valeus: 4 });
  await outro;
  assert.deepEqual(estado(ui), [false, 4]);
});

test('#203: a falha do primeiro pedido, com toques no meio, volta ao estado de antes do primeiro toque', async () => {
  const s = servidor();
  const ui = montar(s.valeu, { valeuMeu: false, valeus: 4 });
  const primeiro = ui.render().acoes.valeu(ui.cartao());
  await ui.render().acoes.valeu(ui.cartao());
  await ui.render().acoes.valeu(ui.cartao());
  s.pedidos[0].erro(Object.assign(new Error('rede'), { codigo: 'rede' }));
  await primeiro;
  assert.deepEqual(estado(ui), [false, 4]);
  assert.equal(s.pedidos.length, 1, 'sem reenvio depois da falha');
  assert.equal(textoDoAviso(ui.render().dialogo), c.valeuErroRede);
});

test('#203: paridade, o app também guarda o desejado por cartão e reenvia se a resposta for diferente', async () => {
  const app = await readFile(new URL('../apps/mobile/src/comunidade.tsx', import.meta.url), 'utf8');
  assert.match(app, /if \(envio\) \{ envio\.desejado = ativo; return; \}/);
  assert.match(app, /if \(envio\.desejado !== r\.valeuMeu\) \{\s*\/\/[^\n]*\n\s*envio\.antes = \{ valeuMeu: r\.valeuMeu, valeus: r\.valeus \};/, 'o reenvio parte do estado confirmado');
});
