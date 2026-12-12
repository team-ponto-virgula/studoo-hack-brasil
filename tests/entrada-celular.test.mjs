// Entrada no celular (spec 04, revisão de banca da noite, item 1): cabe sem rolar, com "Entrar" junto dos campos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { join, resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { mensagens } from '@studoo/contratos/experiencia';

register('data:text/javascript,' + encodeURIComponent(`export async function load(url, contexto, proximo) {
  if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
  return proximo(url, contexto);
}`));

const raiz = resolve(import.meta.dirname, '..');
const entrada = readFileSync(join(raiz, 'src/app/login/entrada.tsx'), 'utf8');
const css = readFileSync(join(raiz, 'src/app/globals.css'), 'utf8');

test('entrada e cadastro usam o mesmo Google colorido, decorativo e com densidade adequada', () => {
  const cadastro = readFileSync(join(raiz, 'src/app/cadastro/cadastro.tsx'), 'utf8');
  const google = readFileSync(join(raiz, 'src/app/botao-google.tsx'), 'utf8');
  assert.match(entrada, /googleDisponivel && \(\s*<BotaoGoogle ocupado=\{enviando\}/);
  assert.match(cadastro, /etapa === 'email' && googleDisponivel && <div[^>]*>\s*<BotaoGoogle ocupado=\{ocupado\}/);
  const botao = cadastro.indexOf('<BotaoGoogle');
  const divisor = cadastro.indexOf('{m.ou}');
  const instrucao = cadastro.indexOf('m.instrucao');
  assert.ok(botao < divisor && divisor < instrucao && instrucao < cadastro.indexOf('id="cadastro-email"'));
  assert.match(entrada, /mensagens\.acesso\.ou/);
  assert.match(google, /alt="" aria-hidden="true"/);
  assert.match(google, /width=\{20\} height=\{20\}/);
  assert.match(google, /\{mensagens\.acesso\.google\}/);
  assert.match(google, /window\.location\.assign\('\/api\/auth\/google\/iniciar'\)/);
  assert.match(css, /\.botao\.botao-google[^}]*gap: 12px/);
  for (const [nome, tamanho] of [['google-g.png', 20], ['google-g@2x.png', 40], ['google-g@3x.png', 60]]) {
    assert.ok(google.includes('packages/contratos/assets/' + nome));
    const imagem = readFileSync(join(raiz, 'packages/contratos/assets', nome));
    assert.deepEqual([imagem.readUInt32BE(16), imagem.readUInt32BE(20)], [tamanho, tamanho]);
  }
});

test('a conta sem trilhas abre o pedido (sem foco sozinho até 1023 px, para a cápsula aparecer), mas sua aba de trilhas tem um vazio próprio', () => {
  const estudo = readFileSync(join(raiz, 'src/app/estudo.tsx'), 'utf8');
  assert.match(estudo, /ativos\.length === 0 \|\| abriuComRascunho\.current\) \{(?:\s*\/\/[^\n]*)*\s*setTela\(\{ tipo: 'objetivo' \}\);/);
  assert.match(estudo, /visivel && tela\.tipo === 'objetivo' && \(\s*<Pedido/);
  const inicio = estudo.indexOf('className="painel planos-sem-trilhas"');
  const fim = estudo.indexOf('</section>', inicio);
  assert.ok(inicio > 0);
  const vazio = estudo.slice(inicio, fim);
  assert.match(vazio, /data-testid="planos-vazio"/);
  // Fita (adendo do maestro): o vazio de Minhas trilhas usa o stu-pilha em laço, no bilhete.
  assert.match(vazio, /expressao="stu-pilha" tamanho=\{96\} animado="laco"/);
  assert.match(vazio, /vazioTitulo[\s\S]*vazioTexto[\s\S]*focarCampo: true[\s\S]*vazioAcao/);
  assert.doesNotMatch(vazio, /<Pedido|role="dialog"/);
  assert.match(estudo, /const abaNovaTrilha = tela\.tipo === 'objetivo';/);
});

test('"Entrar" fica dentro do formulário, logo depois da senha, e "Esqueci minha senha" embaixo dele; sem rodapé preso', () => {
  const senha = entrada.indexOf('id="senha"');
  const entrar = entrada.indexOf('<div className="entrada-entrar">');
  // Fita, ações de texto (pedido do Miguel, 28/11): o canhoto depois do picote junta Esqueci e o suporte numa .acoes-texto,
  // com a aparência da ação de texto comum; segue depois de Entrar e dentro do formulário.
  const esqueci = entrada.indexOf('<div className="entrada-canhoto">');
  assert.ok(senha > 0 && entrar > senha && esqueci > entrar, 'senha, Entrar e Esqueci, nessa ordem');
  assert.ok(entrar < entrada.indexOf('</form>'), 'dentro do formulário');
  assert.doesNotMatch(entrada, /<AcaoPrincipal>/);
  assert.match(entrada, /variante=\{visitanteDisponivel \? 'secundario' : 'primario'\}/, 'secundário com o visitante, principal sem ele');
});

test('no celular: sem faixa até 860 px de altura (120 px acima), título 28/34, texto 15/22 e Entrar de 48 na largura toda', () => {
  const bloco = css.slice(css.lastIndexOf('/* Entrada no celular'));
  assert.match(bloco, /\.entrada-entrar > \.botao \{ width: 100%; min-height: 48px; \}/);
  assert.match(bloco, /\.entrada-banner \{ height: 120px;/);
  assert.match(bloco, /\.entrada-cabecalho h1 \{ font-size: 28px; line-height: 34px;/);
  assert.match(bloco, /\.entrada-cabecalho \.introducao \{ font-size: 15px; line-height: 22px; \}/);
  assert.match(bloco, /@media \(max-width: 767px\) and \(max-height: 860px\) \{ \.entrada-banner \{ display: none; \} \}/);
  assert.match(bloco, /\.entrada-cabecalho \.acesso-link \{ min-height: 44px; \}/);
});

test('#321: o login desktop baixo reduz o espaço acima dos campos e mantém a ação no formulário', () => {
  const fita = readFileSync(join(raiz, 'src/app/fita-contas.css'), 'utf8');
  const compacto = fita.slice(fita.indexOf('@media (min-width: 1024px) and (max-height: 920px)'));
  assert.match(entrada, /className="entrada entrada--login"/);
  assert.match(compacto, /\.entrada--login \.entrada-conteudo \{ padding-block: 20px;/);
  assert.match(compacto, /\.entrada--login \.entrada-forma \.formulario \{ margin-top: 12px; padding-block-start: 14px; gap: 12px;/);
  assert.match(entrada, /id="senha"[\s\S]*?<div className="entrada-entrar">\s*<Botao type="submit" variante=\{visitanteDisponivel \? 'secundario' : 'primario'\}/);
});

// Fita (docs/ui/DIRECAO-FITA.md §3, 28/11): a fileira rolável de ideias virou duas fitas adesivas que rolam como letreiro e
// param no toque (src/app/fita-pedido.css); com movimento reduzido, a fita para e rola com o dedo. Cada ideia segue um botão de 44.
// #321: a ação vem antes das fitas tanto no layout quanto no HTML. A segunda volta fica fora do Tab e do leitor.
test('no pedido as sugestões são fitas em letreiro, tocáveis, e Surpreenda-me fecha a fita azul', async () => {
  const { Pedido } = await import('../src/app/pedido.tsx');
  const html = renderToStaticMarkup(createElement(Pedido, {
    onProposta: () => {}, objetivo: '', ocupado: false, aviso: null, falha: null, temPlanos: false, aoMudar: () => {}, anunciar: () => {},
    material: null, aoMudarMaterial: () => {},
    gerar: () => {}, verPlanos: () => {}, comoFunciona: () => {},
  }));
  const formulario = html.slice(html.indexOf('<form'), html.indexOf('</form>'));
  const controles = [...formulario.matchAll(/<(textarea|button)\b([^>]*)>/g)]
    .filter(([, , atributos]) => !/tabindex="-1"/.test(atributos))
    .map(([, tag, atributos]) => tag === 'textarea' ? 'campo' : (atributos.match(/class="([^"]*)"/)?.[1] ?? ''));
  assert.equal(controles[0], 'campo');
  assert.match(controles[1], /pedido-alternar/);
  assert.match(controles[2], /pedido-criar/, 'a ação principal vem antes das fitas');
  const ideias = controles.slice(3);
  assert.ok(ideias.length >= 3 && ideias.every((classe) => /pedido-ideia/.test(classe)), 'depois, só as ideias');
  assert.match(ideias.at(-1), /pedido-ideia--surpresa/, 'Surpreenda-me fecha a fita azul');
  assert.equal((formulario.match(/class="pedido-fita__volta" aria-hidden="true" inert=""/g) ?? []).length, 2, 'a cópia inteira é inerte e fica fora da leitura e do foco');
  assert.doesNotMatch(html, /pedido-alternar__selo/);
  const estilo = readFileSync(join(raiz, 'src/app/fita-pedido.css'), 'utf8');
  assert.match(estilo, /\.pedido-fita__trilho \{[^}]*animation: pedido-letreiro/);
  assert.match(estilo, /\.pedido-fita:is\(:hover, :focus-within, :active\) \.pedido-fita__trilho \{ animation-play-state: paused; \}/);
  assert.match(estilo, /\.pedido-ideias:has\(:focus-visible\)[\s\S]*?\.pedido-fita__trilho\s*\{[^}]*animation: none/);
  assert.match(estilo, /\.pedido-ideias:has\(:focus-visible\)[\s\S]*?\.pedido-fita__volta\s*\{[^}]*flex-wrap: wrap/);
  assert.match(estilo, /prefers-reduced-motion: reduce\) \{[^@]*\.pedido-fita \{ overflow-x: auto;/);
  assert.match(estilo, /\.pedido-ideia \{[^}]*min-height: 44px/);
  assert.match(estilo, /\.pedido-criar \{ width: 100%; min-height: 56px;/);
  const app = readFileSync(join(raiz, 'apps/mobile/src/estudo.tsx'), 'utf8');
  assert.match(app, /testID="gerar-trilha"[\s\S]*?<FitasDeIdeias/);
  assert.match(app, /criar: \{ minHeight: 56 \}/);
  assert.match(formulario, /aria-describedby="[^"]*objetivo-atalho/);
  assert.match(formulario, /aria-keyshortcuts="Control\+Enter Meta\+Enter"/);
});

test('#321: o atalho de assunto aceita Ctrl ou Cmd com Enter e ignora composição, repetição e outras teclas', async () => {
  const { deveAcionarAtalhoDoPedido } = await import('../src/app/pedido.tsx');
  const tecla = { key: 'Enter', ctrlKey: false, metaKey: false, nativeEvent: { isComposing: false, keyCode: 13 } };
  assert.equal(deveAcionarAtalhoDoPedido({ ...tecla, ctrlKey: true }), true);
  assert.equal(deveAcionarAtalhoDoPedido({ ...tecla, metaKey: true }), true);
  assert.equal(deveAcionarAtalhoDoPedido(tecla), false);
  for (const outro of [{ repeat: true }, { shiftKey: true }, { altKey: true }, { key: 'Tab' }, { defaultPrevented: true },
    { nativeEvent: { ...tecla.nativeEvent, isComposing: true } }, { nativeEvent: { ...tecla.nativeEvent, keyCode: 229 } }]) {
    assert.equal(deveAcionarAtalhoDoPedido({ ...tecla, ctrlKey: true, ...outro }), false);
  }
  const fonte = readFileSync(join(raiz, 'src/app/pedido.tsx'), 'utf8');
  assert.match(fonte, /<textarea ref=\{campo\} id="objetivo"[^>]*onChange=\{evento => mudarTema\(evento\.target\.value\)\} onKeyDown=\{atalhoDoCampo\}/);
  assert.match(fonte, /function tentar\(\) \{\s*if \(ocupado \|\| diagnosticoAberto \|\| modo !== 'ideia' \|\| !texto\) return;/);
});
