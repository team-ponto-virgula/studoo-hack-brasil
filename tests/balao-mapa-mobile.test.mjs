import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

// Spec 01 (e198866; achado do dono: o balão abria atrás do cabeçalho preso da trilha). No app, a lição concluída ou
// bloqueada abre uma folha (Modal) por cima de tudo, que nunca fica atrás do cabeçalho; a atual abre a aula. O que rola é
// "Mostrar a lição atual no mapa": o nó inteiro na área livre, 16 abaixo do cabeçalho preso medido e acima do card.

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
  assert.match(caminho, /aoRolar\(topo, topo \+ lente \+ BALAO_ABAIXO \+ altura \+ BALAO_FOLGA_FIM, true, undefined, coberto\);/);
  assert.match(caminho, /const BALAO_ABAIXO = 20;/);
  assert.match(balao, /top: lente \+ BALAO_ABAIXO/);
  assert.doesNotMatch(caminho, /cabeAcima|balaoAbaixo/, 'o balão nunca troca de lado');
  // Topo só com o título e o fechar; a concluída no âmbar da web.
  assert.doesNotMatch(balao, /folhaIcone/);
  assert.match(balao, /concluida && \{ color: '#9A5B00' \}/);
  assert.match(caminho, /balaoNoConcluido: \{ borderColor: '#FFE08A' \}/);
});

test('o balão da última lição reserva a altura do conteúdo e suspende o troféu até fechar', async () => {
  const caminho = await ler('apps/mobile/src/caminho.tsx');
  assert.match(caminho, /const vaiAteChegada = seguinte === undefined && comChegada;/);
  assert.match(caminho, /lente=\{lenteDoBalao\} reservarEspaco=\{vaiAteChegada\}/);
  const balao = caminho.slice(caminho.indexOf('function BalaoDoNo('), caminho.indexOf('/** Carregando a trilha'));
  assert.match(balao, /reservarEspaco\s*\? \{ position: 'relative', marginTop: BALAO_ABAIXO \}/);
  assert.match(balao, /style=\{\[caminhoEstilos\.balaoNo, .*posicao, /);
  assert.doesNotMatch(balao, /numberOfLines/);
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
  assert.match(ir, /aoRolar\(topo - BALAO_DO_ATUAL, topo \+ medidas\.lente, true, undefined, coberto\);/, 'o topo do conjunto é o do balão do nó atual');
  assert.match(caminho, /const BALAO_DO_ATUAL = 22 \+ 96;/);
  assert.match(caminho, /const coberto = useContext\(AlturaDaFaixaFixa\);/);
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
