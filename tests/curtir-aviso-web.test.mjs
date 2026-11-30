// #204 (spec 10, Curtir): na web, quando o servidor recusa a curtida (visitante, limite 429 ou rede), o coração volta e o motivo
// aparece no aviso do app, visível e com papel de status, com o texto da curtida, como no app. Antes, só o leitor de tela ouvia,
// e com o texto genérico de compartilhar. Executa o useAcoesDeCartao real de src/app/comunidade.tsx, com React e transporte trocados.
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

function montar(falha) {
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
  let cartao = { codigo: 'abc', titulo: 'Frações', valeuMeu: false, valeus: 0, dono: { nome: 'Ana Souza' } };
  const especificos = {
    react: hooks,
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'next/navigation': { useRouter: () => ({ push() {} }) },
    '../mensagens/pt-BR': { mensagens, textoErro: (codigo) => `erro genérico: ${codigo}` },
    '../contratos/cliente-web': { clienteStudooWeb: { valeu: async () => { throw falha; } } },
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

for (const [codigo, esperado] of [
  ['compartilhar_visitante', c.valeuContaTemporaria],
  ['limite_comunidade', c.valeuLimite],
  ['rede', c.valeuErroRede],
]) {
  test(`curtir recusado (${codigo}): o coração volta e o aviso do app, visível, diz "${esperado}"`, async () => {
    const ui = montar(Object.assign(new Error(codigo), { codigo }));
    const antes = ui.cartao();
    await ui.render().acoes.valeu(antes);
    assert.deepEqual([ui.cartao().valeuMeu, ui.cartao().valeus], [false, 0], 'o estado otimista foi desfeito');
    const { dialogo } = ui.render();
    assert.equal(dialogo.props.role, 'status', 'o aviso também é anunciado');
    assert.equal(dialogo.props['data-visivel'], true, 'e fica à vista');
    assert.equal(textoDoAviso(dialogo), esperado);
    assert.deepEqual(ui.anuncios, [], 'sem o anúncio escondido em paralelo (o aviso já tem papel de status)');
  });
}
