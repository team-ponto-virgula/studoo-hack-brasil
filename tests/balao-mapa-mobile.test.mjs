import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

// O balão da lição concluída ou bloqueada precisa caber entre o cabeçalho preso e o cartão da próxima lição.

const raiz = new URL('../', import.meta.url);
const ler = (caminho) => readFile(new URL(caminho, raiz), 'utf8');

test('o nó concluído ou bloqueado abre o balão no mapa, sem folha (c7059a8), e o balão segue o enquadramento', async () => {
  const caminho = await ler('apps/mobile/src/caminho.tsx');
  assert.match(caminho, /if \(no\.estado === 'atual'\) \{\s*setAberto\(null\);\s*aoAbrir\?\.\(no\);\s*return;\s*\}\s*setAberto\(no\.id\);/);
  assert.doesNotMatch(caminho, /<Modal|function Folha\(/, 'a folha em Modal saiu');
  assert.match(caminho, /\{aberto === no\.id && \(\s*<BalaoDoNo titulo=\{no\.titulo\} texto=\{explicar\(nos, indice\)\}/);
  const balao = caminho.slice(caminho.indexOf('function BalaoDoNo('), caminho.indexOf('/** Carregando a trilha'));
  assert.match(balao, /testID="balao-no" role="dialog" aria-label=\{titulo\}/);
  assert.match(balao, /testID="balao-no-fechar" accessibilityRole="button" accessibilityLabel=\{mensagens\.trilha\.fechar\}/);
  assert.match(balao, /testID="balao-no-refazer" rotulo=\{mensagens\.trilha\.refazer\} variante="secundario"/);
  assert.match(balao, /testID="balao-no-ir-atual" rotulo=\{mensagens\.trilha\.irParaAtual\} icone="seta" variante="secundario"/);
  assert.match(balao, /ouvirVoltar\(\(\) => \{ fechar\(\); return true; \}\)/, 'o voltar do Android fecha');
  // Sempre embaixo do nó, 20 abaixo da lente, com a seta para cima, como a web (9709288); a tela rola até o conjunto caber.
  assert.match(caminho, /if \(aberto === no\.id\) enquadrarBalao\(caixa, espaco\);/);
  assert.match(caminho, /aoRolar\(topo, topo \+ linha\.altura - espaco \+ BALAO_FOLGA_FIM, true, undefined, coberto\);/);
  assert.match(caminho, /const BALAO_ABAIXO = 20;/);
  assert.doesNotMatch(caminho, /cabeAcima|balaoAbaixo/, 'o balão nunca troca de lado');
  // Topo só com o título e o fechar; a concluída no âmbar da web.
  assert.doesNotMatch(balao, /folhaIcone/);
  assert.match(balao, /concluida && \{ color: '#9A5B00' \}/);
  assert.match(caminho, /balaoNoConcluido: \{ borderColor: '#FFE08A' \}/);
});

test('o balão reserva a altura do conteúdo em qualquer linha, inclusive na penúltima e na última', async () => {
  const caminho = await ler('apps/mobile/src/caminho.tsx');
  const balao = caminho.slice(caminho.indexOf('function BalaoDoNo('), caminho.indexOf('/** Carregando a trilha'));
  assert.match(caminho, /balaoNo: \{ position: 'relative', marginTop: BALAO_ABAIXO, flexShrink: 0,/);
  assert.match(balao, /style=\{\[caminhoEstilos\.balaoNo,/);
  assert.doesNotMatch(balao, /numberOfLines|reservarEspaco|position: 'absolute'/);
});

test('a última lição suspende a interação com o troféu até fechar o balão', async () => {
  const caminho = await ler('apps/mobile/src/caminho.tsx');
  assert.match(caminho, /const ultimaLicaoAberta = indiceAberto >= 0 && indiceAberto === total - 1;/);
  assert.match(caminho, /trofeuSuspenso=\{ultimaLicaoAberta\}/);
  assert.match(caminho, /disabled=\{trofeuSuspenso \|\| \(total === 0 && !feita\)\}/);
  assert.match(caminho, /!trofeuSuspenso && bolha &&/);
  assert.match(caminho, /function fechar\(devolverFoco = true\) \{\s*const id = aberto;\s*setAberto\(null\);/);
});

test('"Mostrar a lição atual no mapa" mede com as faixas do alto e com a altura do cabeçalho preso', async () => {
  const caminho = await ler('apps/mobile/src/caminho.tsx');
  const ir = caminho.slice(caminho.indexOf('function irParaAtual'), caminho.indexOf('function fechar('));
  assert.match(ir, /const topo = deslocamento \+ caminho \+ lista \+ linha\.y;/);
  assert.match(ir, /const \{ inicio, fim \} = faixaDaAtual\(atual\.id, topo\);\s*aoRolar\(inicio, fim, true, undefined, coberto\);/);
  assert.match(caminho, /Math\.max\(LENTE_ATUAL_DA_FITA \+ 20, alturasRotulos\[id\] \?\? 0\) \/ 2/, 'inclui o anel e toda a etiqueta medida da lição');
  assert.match(caminho, /const coberto = useContext\(AlturaDaFaixaFixa\);/);
});

test('o cartão de próxima lição sai da frente do balão e reserva a própria altura no fim da trilha', async () => {
  const estudo = await ler('apps/mobile/src/estudo.tsx');
  assert.match(estudo, /aoMudarBalao=\{setBalaoAberto\}/);
  assert.match(estudo, /rodape=\{largo \|\| balaoAberto \|\| \(atualVisivel && passo\) \? null/);
  assert.match(estudo, /extraChegada=\{alturaCartao\}/);
});

test('a rolagem: 16 abaixo do cabeçalho, nada rola se já cabe, rola o mínimo, e o topo tem prioridade', async () => {
  const estudo = await ler('apps/mobile/src/estudo.tsx');
  const rolar = estudo.slice(estudo.indexOf('function rolar(topo: number'), estudo.indexOf('const novo = <Botao rotulo={mensagens.planos.novo}'));
  assert.match(rolar, /const cima = cobertoNoAlto \+ 16;/);
  assert.match(rolar, /if \(topo - atual >= cima && pe - atual <= limite\) return;/);
  assert.match(rolar, /let y = pe - atual > limite \? pe - limite : topo - cima;\s*if \(topo - y < cima\) y = topo - cima;/);
  assert.match(rolar, /animated: reduzir === false/);
  // Conta: com o cabeçalho de 260 (trilha recebida) e o nó acima dele, o nó para 16 abaixo do cabeçalho.
  const cobertoNoAlto = 260, atual = 900, topo = 1000, pe = 1100, limite = 844 - 168;
  const cima = cobertoNoAlto + 16;
  let y = pe - atual > limite ? pe - limite : topo - cima; if (topo - y < cima) y = topo - cima;
  assert.equal(topo - y, cima);
});
