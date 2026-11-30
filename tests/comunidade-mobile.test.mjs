import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import ts from 'typescript';
import { mensagens } from '@studoo/contratos/experiencia';

// As telas sociais do app (perfil, compartilhar e a comunidade: Explorar, cartão de trilha, perfil de outra pessoa,
// Novidades) só mostram textos do contrato (`packages/contratos/src/experiencia.ts`, como a web): nenhuma palavra escrita
// direto no JSX. Sem React Native: só a árvore do TypeScript de cada arquivo.

const ARQUIVOS = ['comunidade.tsx', 'social.tsx', 'perfil.tsx'];

test('Quero estudar explica a falha no aviso do app e libera o cartão para nova tentativa', async () => {
  const fonte = await readFile(new URL('../apps/mobile/src/comunidade.tsx', import.meta.url), 'utf8');
  const trecho = fonte.match(/    async queroEstudar\(cartao\) \{[\s\S]*?\n    \},/)[0];
  const { outputText } = ts.transpileModule(`const acoes = { ${trecho} }; return acoes.queroEstudar;`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  });
  for (const codigo of ['link_inativo', 'rede', 'limite_comunidade']) {
    const avisos = [];
    const ocupados = [];
    const pedido = Promise.withResolvers();
    const contexto = {
      cliente: { adicionarTrilha(id) { assert.equal(id, 'cartao-carregado'); return pedido.promise; } },
      setOcupado: valor => ocupados.push(valor),
      setCartoes: () => assert.fail('o cartão não foi adicionado'),
      aoAdicionado: () => assert.fail('a navegação depende da confirmação'),
      codigoDoErro: erro => erro.codigo, textoDoErro: chave => mensagens.erros[chave],
      avisar: (texto, opcoes) => avisos.push({ texto, opcoes }),
    };
    const querer = new Function(...Object.keys(contexto), outputText)(...Object.values(contexto));
    const tentativa = querer({ codigo: 'cartao-carregado' });
    assert.deepEqual(ocupados, ['cartao-carregado']);
    pedido.reject({ codigo });
    await tentativa;
    assert.ok(mensagens.erros[codigo], codigo);
    assert.deepEqual(avisos, [{ texto: mensagens.erros[codigo], opcoes: { icone: 'alerta' } }]);
    assert.deepEqual(ocupados, ['cartao-carregado', null]);
  }
});

async function textosSoltos(arquivo) {
  const caminho = new URL(`../apps/mobile/src/${arquivo}`, import.meta.url);
  const fonte = ts.createSourceFile(arquivo, await readFile(caminho, 'utf8'), ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX);
  const achados = [];
  const visitar = (no) => {
    // Texto entre tags (<Text>Seguir</Text>) e texto em atributo de rótulo (accessibilityLabel="Seguir").
    if (ts.isJsxText(no) && /\p{L}/u.test(no.text)) achados.push(no.text.trim());
    if (ts.isJsxAttribute(no) && no.initializer && ts.isStringLiteral(no.initializer)
      && /^(accessibilityLabel|accessibilityHint|aria-label|rotulo|nomeAcessivel|titulo|texto|frase)$/.test(no.name.getText())
      && /\p{L}/u.test(no.initializer.text)) achados.push(`${no.name.getText()}="${no.initializer.text}"`);
    ts.forEachChild(no, visitar);
  };
  visitar(fonte);
  return achados;
}

for (const arquivo of ARQUIVOS) {
  test(`${arquivo}: os textos vêm do contrato, nenhum escrito no JSX`, async () => {
    assert.deepEqual(await textosSoltos(arquivo), []);
  });
}

test('a barra de baixo segue a ordem da web: Minhas trilhas, Nova trilha, Explorar e Perfil', async () => {
  const fonte = await readFile(new URL('../apps/mobile/src/interface.tsx', import.meta.url), 'utf8');
  const inicio = fonte.indexOf('function NavegacaoInferior');
  assert.ok(inicio > 0, 'NavegacaoInferior não encontrada');
  const corpo = fonte.slice(inicio, fonte.indexOf('\n}\n', inicio));
  const ordem = [...corpo.matchAll(/\{ id: '(planos|objetivo|explorar|perfil)', rotulo/g)].map((achado) => achado[1]);
  assert.deepEqual(ordem, ['planos', 'objetivo', 'explorar', 'perfil']);
});

// Acabamento do item 4 (Designer, 19/11): menu de ações com o leitor de tela da spec 11, folha da foto e barra de salvar da
// spec 10 e o número do Curtir que rola.
const corpoDe = (fonte, inicio) => {
  const comeco = fonte.indexOf(inicio);
  assert.ok(comeco >= 0, `${inicio} não encontrado`);
  return fonte.slice(comeco, fonte.indexOf('\n}\n', comeco));
};

test('menu de ações no app: o balão anuncia "Menu, N opções", recebe o foco do leitor ao abrir e cada item é um botão', async () => {
  const { mensagens } = await import('../packages/contratos/src/experiencia.ts');
  assert.equal(mensagens.componentes.menuRotulo(1), 'Menu, 1 opção');
  assert.equal(mensagens.componentes.menuRotulo(3), 'Menu, 3 opções');
  const corpo = corpoDe(await readFile(new URL('../apps/mobile/src/interface.tsx', import.meta.url), 'utf8'), 'export function MenuDeAcoes');
  assert.match(corpo, /accessibilityLabel=\{mensagens\.componentes\.menuRotulo\(acoes\.length\)\}/);
  assert.match(corpo, /onShow=\{\(\) => focarSemRolar\(rotuloDoBalao\.current\)\}/);
  assert.match(corpo, /accessibilityViewIsModal/);
  assert.match(corpo, /onAccessibilityEscape=/);
  assert.doesNotMatch(corpo, /role="menuitem"|role=\{?'menuitem'/);
});

test('perfil: a folha da foto se chama "Foto do perfil" e a barra diz "Não salvo" com Cancelar e Salvar até 400 px', async () => {
  const fonte = await readFile(new URL('../apps/mobile/src/perfil.tsx', import.meta.url), 'utf8');
  assert.match(fonte, /<FolhaDeAcoes[^>]*titulo=\{p\.fotoFolhaTitulo\}/);
  assert.match(fonte, /comCancelar && width <= 400 \? p\.naoSalvoCurto : p\.alteracoesNaoSalvas/);
});

test('Curtir: o número antigo fica na tela enquanto sai, para o lado oposto ao do novo', async () => {
  const corpo = corpoDe(await readFile(new URL('../apps/mobile/src/comunidade.tsx', import.meta.url), 'utf8'), 'function BotaoValeu');
  assert.match(corpo, /testID=\{`\$\{testID\}-n-antigo`\}/);
  assert.match(corpo, /outputRange: \[0, -distancia\]/);
});

test('o cartão público usa foto aprovada sem sessão e conserva as capas desenhadas', async () => {
  const { ehCapaFoto, enderecoCapa, svgCapa, marcacaoCapa } = await import('@studoo/contratos');
  const fonte = await readFile(new URL('../apps/mobile/src/comunidade.tsx', import.meta.url), 'utf8');
  const trecho = fonte.match(/export function CapaTrilha\([\s\S]*?\n\}/)[0].replace('export ', '');
  const { outputText } = ts.transpileModule(trecho, { compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 } });
  let falhou = null;
  const contexto = {
    React: { createElement: (tipo, props, ...filhos) => ({ tipo, props, filhos }), Fragment: 'fragmento' },
    View: 'View', Image: 'Image', SvgXml: 'SvgXml', StyleSheet: { absoluteFill: {} }, degrade: () => ({}),
    useState: () => [falhou, valor => { falhou = valor; }], ehCapaFoto, enderecoCapa, svgCapa,
    origemConfigurada: () => new URL('https://api.example.test'),
  };
  const render = new Function(...Object.keys(contexto), outputText + '; return CapaTrilha;')(...Object.values(contexto));
  const cartao = { codigo: 'trilha-publica', tema: 'matematica', capa: 'foto:1234567890abcdef' };
  const imagem = render(cartao).filhos[0].filhos[0];
  const caminho = '/api/capas/1234567890abcdef/480';
  assert.equal(imagem.tipo, 'Image');
  assert.deepEqual(imagem.props.source, { uri: 'https://api.example.test' + caminho });
  assert.ok(marcacaoCapa(cartao).includes(caminho));
  imagem.props.onError();
  const padrao = render({ ...cartao, capa: null }).filhos[0];
  assert.equal(padrao.tipo, 'SvgXml');
  assert.deepEqual(render(cartao).filhos[0], padrao);
  const galeria = { ...cartao, capa: 'oceano' };
  assert.equal(render(galeria).filhos[0].props.xml, svgCapa(galeria));
  assert.notEqual(render(galeria).filhos[0].props.xml, padrao.props.xml);
});
