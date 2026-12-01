import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { mensagens } from '@studoo/contratos/experiencia';

const raiz = resolve(import.meta.dirname, '..');
const ler = (caminho) => readFileSync(join(raiz, caminho), 'utf8');

test('folha Compartilhar (mobile): cabeçalho fixo fora da rolagem com alça, sem stickyHeaderIndices e com título ao lado do fechar', () => {
  const social = ler('apps/mobile/src/social.tsx');
  const inicio = social.indexOf('export function FolhaCompartilhar(');
  const fim = social.indexOf('export function Esqueleto(', inicio);
  const folha = social.slice(inicio, fim);

  assert.doesNotMatch(folha, /stickyHeaderIndices/, 'cabeçalho fora do ScrollView evita bug do iOS que deslocava o fechar para a esquerda');
  const posAlca = folha.indexOf('socialEstilos.folhaAlca');
  const posTopo = folha.indexOf('socialEstilos.folhaTopoPreso');
  const posTitulo = folha.indexOf('socialEstilos.folhaTitulo');
  const posScroll = folha.indexOf('<ScrollView');
  assert.ok(posAlca > 0 && posAlca < posTopo, 'alça no alto da folha');
  assert.ok(posTopo < posTitulo && posTitulo < posScroll, 'título da etapa vive no cabeçalho fixo acima do ScrollView');
  assert.match(folha, /\{tituloDaEtapa !== m\.folhaTitulo && \(\s*<Text style=\{socialEstilos\.folhaContexto\}>\{m\.folhaTitulo\}<\/Text>\s*\)\}/);
});

test('folha Compartilhar (mobile): ações em coluna usam flexWrap nowrap até 480 px e visitante destaca Entrar em largura total', () => {
  const social = ler('apps/mobile/src/social.tsx');
  assert.match(social, /const estreito = width <= 480;/);
  assert.match(social, /folhaAcoesColuna:\s*\{[^}]*flexDirection:\s*'column'[^}]*flexWrap:\s*'nowrap'[^}]*alignItems:\s*'stretch'[^}]*width:\s*'100%'/);
  assert.match(social, /style=\{socialEstilos\.folhaConvite\}/);
  assert.match(social, /\{m\.visitante\}/);
  assert.match(social, /\{m\.visitanteDica\}/);
  assert.match(social, /testID="folha-entrar"\s+estilo=\{socialEstilos\.botaoLarguraTotal\}/);
  assert.match(social, /variante="texto"\s+rotulo=\{m\.fechar\}\s+testID="folha-visitante-fechar"/);
  assert.doesNotMatch(social, /fichaComplemento:\s*\{[^}]*fontStyle:\s*'italic'/, 'sem itálico sintético em StudooCorpo no iOS');
});

test('folha Compartilhar (web): paridade de cabeçalho integrado, cartão convite do visitante e ações responsivas até 480 px', () => {
  const tsx = ler('src/app/compartilhar.tsx');
  const css = ler('src/app/compartilhar.css');
  const inicio = tsx.indexOf('export function FolhaCompartilhar(');
  const fim = tsx.indexOf('export function DialogoConfirmar(', inicio);
  const folha = tsx.slice(inicio, fim);

  const posTopo = folha.indexOf('className="folha-topo folha-topo--preso"');
  const posTitulo = folha.indexOf('className="folha-titulo"');
  const posFechar = folha.indexOf('className="folha-fechar"');
  assert.ok(posTopo > 0 && posTopo < posTitulo && posTitulo < posFechar, 'título fica dentro do cabeçalho ao lado do fechar');
  assert.match(folha, /className="folha-convite"/);
  assert.match(folha, /\{m\.visitanteDica\}/);
  assert.match(folha, /className="folha-acoes folha-acoes--visitante"/);
  assert.match(folha, /<Botao variante="texto" onClick=\{aoFechar\}>\{m\.fechar\}<\/Botao>/);

  assert.match(css, /\.folha-convite\s*\{/);
  assert.match(css, /\.folha-acoes--visitante\s*\{/);
  assert.match(css, /@media \(max-width: 480px\)/);
  assert.ok(mensagens.compartilhar.visitanteDica.length > 20);
});
