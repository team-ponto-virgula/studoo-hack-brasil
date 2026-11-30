import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import ts from 'typescript';
import { mensagens } from '@studoo/contratos/experiencia';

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
