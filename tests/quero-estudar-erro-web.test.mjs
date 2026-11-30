// #225 (spec 10, Quero estudar): na web, quando adicionar a trilha falhava (link retirado pela autora com o cartão já aberto,
// rede, limite), o motivo ia só para um elemento invisível do leitor de tela e o botão parecia não ter feito nada. Agora vai no
// aviso do app, visível e com papel de status. Executa o useAcoesDeCartao real de src/app/comunidade.tsx.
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
// O textoErro real da web (src/mensagens/pt-BR.ts): o texto de cada código, ou o de falha genérica.
const { textoErro } = await import('../src/mensagens/pt-BR.ts');

function montar(falha, { aoAdicionado = () => {} } = {}) {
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
  let cartao = { codigo: 'abc', titulo: 'Frações', valeuMeu: false, valeus: 0, estudando: 3, situacao: 'disponivel', dono: { nome: 'Ana Souza' } };
  const especificos = {
    react: hooks,
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'next/navigation': { useRouter: () => ({ push() {} }) },
    '../mensagens/pt-BR': { mensagens, textoErro },
    '../contratos/cliente-web': { clienteStudooWeb: { adicionarTrilha: async () => { throw falha; } } },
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
    aoAdicionado, aoAbrir() {},
    anunciar: (texto) => anuncios.push(texto),
  };
  const render = () => { cursor = 0; return contexto.exports.useAcoesDeCartao(props); };
  return { render, anuncios, cartao: () => cartao };
}

const textoDoAviso = (no) => (no?.props?.children?.props?.children ?? '');

for (const codigo of ['link_inativo', 'rede', 'limite_comunidade']) {
  test(`Quero estudar recusado (${codigo}): o aviso do app, visível, diz o motivo e o cartão não vira adicionado`, async () => {
    let navegou = false;
    const ui = montar(Object.assign(new Error(codigo), { codigo }), { aoAdicionado: () => { navegou = true; } });
    const antes = ui.cartao();
    await ui.render().acoes.queroEstudar(antes);
    const { dialogo, acoes } = ui.render();
    assert.equal(dialogo.props.role, 'status', 'o aviso também é anunciado');
    assert.equal(dialogo.props['data-visivel'], true, 'e fica à vista');
    assert.equal(textoDoAviso(dialogo), textoErro(codigo));
    assert.ok(textoErro(codigo), 'com algum texto');
    assert.deepEqual(ui.anuncios, [], 'sem o anúncio escondido em paralelo (o aviso já tem papel de status)');
    assert.deepEqual(ui.cartao(), antes, 'o cartão continua como estava: não marca como adicionada');
    assert.equal(navegou, false, 'e não abre a trilha');
    assert.equal(acoes.ocupado, null, 'o botão Quero estudar volta a poder ser tocado');
  });
}

test('#225: link retirado explica que o link não está mais ativo', () => {
  assert.equal(textoErro('link_inativo'), 'Este link não está mais ativo.');
});
