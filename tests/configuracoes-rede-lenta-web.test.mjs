// #209: nas configurações da trilha (web), duas edições rápidas em rede lenta — a resposta antiga chegava por último e
// voltava a tela, a lista e o mapa para a escolha anterior, com "Salvo". Executa a TelaConfiguracoes real de
// src/app/configuracoes.tsx com React e transporte trocados, entregando as respostas na ordem que o teste quiser.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const requerer = createRequire(new URL('../src/app/configuracoes.tsx', import.meta.url));
const fonte = ts.transpileModule(await readFile(new URL('../src/app/configuracoes.tsx', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
}).outputText;

const base = { planoId: 'p1', titulo: 'Frações', descricao: null, tema: null, temaSugerido: null, capa: null, semente: 's', compartilhamento: null };

function montar() {
  const pedidos = [];
  let cursor = 0;
  const slots = [];
  let efeitos = [];
  const hooks = {
    useState(inicial) {
      const i = cursor++;
      slots[i] ??= { valor: typeof inicial === 'function' ? inicial() : inicial };
      return [slots[i].valor, (v) => { slots[i].valor = typeof v === 'function' ? v(slots[i].valor) : v; }];
    },
    useRef(inicial) { const i = cursor++; slots[i] ??= { current: inicial }; return slots[i]; },
    useEffect(fn) { const i = cursor++; if (!slots[i]) { slots[i] = {}; efeitos.push(fn); } },
    useId: () => 'id',
  };
  const jsx = (type, props) => ({ type, props });
  const qualquer = new Proxy(function () {}, { get: (_alvo, nome) => (nome === '__esModule' ? true : qualquer), apply: () => qualquer });
  const especificos = {
    react: hooks,
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    '../contratos/cliente-web': {
      clienteStudooWeb: {
        obterConfiguracoes: async () => ({ ...base }),
        salvarConfiguracoes: (_id, mudanca) => new Promise((ok, erro) => pedidos.push({ mudanca, ok, erro })),
      },
    },
    './compartilhar': { codigoDoErro: (e) => e.codigo ?? 'rede', useDialogo: () => [null, () => {}] },
    './sons': { tocaSons: { tocarEfeito: async () => {} } },
    '@studoo/contratos': requerer('@studoo/contratos'),
    '../mensagens/pt-BR': requerer('../mensagens/pt-BR'),
  };
  const contexto = { exports: {}, require: (nome) => especificos[nome] ?? qualquer, window: { setTimeout, clearTimeout }, document: {} };
  vm.runInNewContext(fonte, contexto);
  const mudancas = [];
  const props = { planoId: 'p1', compartilhar: false, voltar() {}, aoMudar: (c) => mudancas.push(c), mudarCompartilhamento() {}, apagar() {}, versao: 0 };
  let arvore;
  const render = () => {
    cursor = 0;
    arvore = contexto.exports.TelaConfiguracoes(props);
    const pendentes = efeitos; efeitos = [];
    for (const fn of pendentes) fn();
    return arvore;
  };
  const achar = (no, teste, achados = []) => {
    if (!no || typeof no !== 'object') return achados;
    if (Array.isArray(no)) { for (const n of no) achar(n, teste, achados); return achados; }
    if (no.props && teste(no)) achados.push(no);
    if (no.props) achar(no.props.children, teste, achados);
    return achados;
  };
  const radios = () => achar(render(), (n) => n.type === 'input' && n.props.type === 'radio');
  return { render, pedidos, mudancas, radios, achar, estado: () => achar(render(), (n) => n.props.role === 'status')[0].props['data-estado'] };
}
const folga = () => new Promise((r) => setImmediate(r));
const { TEMAS } = requerer('@studoo/contratos');
const [A, B] = TEMAS;
const escolher = (ui, tema) => ui.radios()[TEMAS.indexOf(tema)].props.onChange();
const marcado = (ui) => TEMAS[ui.radios().findIndex((r) => r.props.checked)] ?? null;

test('#209: duas escolhas de tema rápidas mandam um PATCH por vez, na ordem, e a tela fica na última', async () => {
  const ui = montar();
  ui.render();
  await folga();
  escolher(ui, A);
  assert.equal(marcado(ui), A, 'a escolha aparece na hora');
  escolher(ui, B);
  assert.equal(marcado(ui), B);
  await folga();
  assert.deepEqual(ui.pedidos.map((p) => p.mudanca.tema), [A], 'o segundo PATCH espera o primeiro (o servidor recebe na ordem)');
  ui.pedidos[0].ok({ ...base, tema: A });
  await folga();
  assert.equal(marcado(ui), B, 'a resposta antiga não volta a seleção');
  assert.equal(ui.estado(), 'salvando', 'sem "Salvo" enquanto a última escolha não foi confirmada');
  assert.deepEqual(ui.mudancas, [], 'a lista e o mapa não recebem o valor antigo');
  assert.deepEqual(ui.pedidos.map((p) => p.mudanca.tema), [A, B]);
  ui.pedidos[1].ok({ ...base, tema: B });
  await folga();
  assert.equal(marcado(ui), B);
  assert.equal(ui.estado(), 'salvo');
  assert.deepEqual(ui.mudancas.map((c) => c.tema), [B]);
});

test('#209: se a última edição falha, a tela volta ao que o servidor confirmou e o erro fica no campo', async () => {
  const ui = montar();
  ui.render();
  await folga();
  escolher(ui, A);
  escolher(ui, B);
  await folga();
  ui.pedidos[0].ok({ ...base, tema: A });
  await folga();
  ui.pedidos[1].erro(Object.assign(new Error('rede'), { codigo: 'rede' }));
  await folga();
  assert.equal(marcado(ui), A, 'volta ao último confirmado (não ao de antes de tudo)');
  assert.equal(ui.estado(), 'livre');
  assert.deepEqual(ui.mudancas.map((c) => c.tema), [A], 'a lista e o mapa recebem o confirmado');
  const erros = ui.achar(ui.render(), (n) => typeof n.props.className === 'string' && n.props.className.includes('campo-erro'));
  assert.equal(erros.length, 1);
});

test('#209: a falha de uma edição antiga do mesmo campo não deixa erro por cima da mais nova que deu certo', async () => {
  const ui = montar();
  ui.render();
  await folga();
  escolher(ui, A);
  escolher(ui, B);
  await folga();
  ui.pedidos[0].erro(Object.assign(new Error('rede'), { codigo: 'rede' }));
  await folga();
  ui.pedidos[1].ok({ ...base, tema: B });
  await folga();
  assert.equal(marcado(ui), B);
  assert.equal(ui.estado(), 'salvo');
  const erros = ui.achar(ui.render(), (n) => typeof n.props.className === 'string' && n.props.className.includes('campo-erro'));
  assert.equal(erros.length, 0);
});
