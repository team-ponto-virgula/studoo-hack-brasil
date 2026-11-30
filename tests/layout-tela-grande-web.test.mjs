// Tela grande na web (pedido do dono, 30/11): (1) a coluna principal das telas logadas fica no centro do espaço à direita da barra lateral
// (antes encostava à esquerda e, a 1920 px, sobravam 524 px à direita); (2) na aula, a etapa flui logo abaixo do cabeçalho e a ação fica
// logo depois do conteúdo (antes a folga empurrava o Stu e o cartão para o meio e o Avançar ficava no pé da tela). O celular não muda.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ler = (caminho) => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8');
const globais = ler('src/app/globals.css');
const aula = ler('src/app/aula.css');

test('a coluna principal tem largura cheia, teto de 1120 px e margens automáticas em toda tela', () => {
  const regra = globais.match(/\n\.estudo-principal \{[^}]*\}/)[0];
  assert.match(regra, /width: 100%;/);
  assert.match(regra, /max-width: 1120px;/);
  assert.match(regra, /margin-inline: auto;/);
  // O que tem largura própria continua com a sua (conclusão, apresentação, prévia da trilha, aula).
  assert.match(globais, /\.estudo-principal:has\(\.painel--concluida\) \{ width: min\(100%, 54rem\); margin-inline: auto;/);
  assert.match(ler('src/app/apresentacao.css'), /width: min\(100%, 44rem\);\s*margin-inline: auto;/);
  assert.match(aula, /\.estudo-principal:has\(\.painel--aula\) \{\s*width: min\(100%, 57rem\);/);
  // Abaixo de 1024 px (sem barra lateral) a regra de sempre continua.
  assert.match(globais, /\.estudo-principal \{ width: 100%; max-width: 880px; margin-inline: auto; \}/);
});

test('aula em tela grande: o miolo não cresce, a folga não centraliza na vertical e "Etapa anterior" fica no começo', () => {
  const bloco = aula.match(/@media \(min-width: 1024px\) \{\n  \.aula-miolo, [\s\S]*?\n\}/)?.[0];
  assert.ok(bloco, 'só a partir de 1024 px: no celular o rodapé preso embaixo e a folga continuam');
  assert.match(bloco, /\.aula-miolo, \.aula-miolo:has\(> \.aula-etapa--titulo\) \+ \.estudio-apoio \{ flex-grow: 0; \}/);
  assert.match(bloco, /\.aula-miolo\[data-folga\] \.aula-explicacao \{ margin-block: 0; \}/);
  assert.match(bloco, /\.aula-miolo\[data-folga\] \.aula-folga-stu \{ margin-top: 0; \}/);
  assert.match(bloco, /\.aula-miolo\[data-folga\] > \.aula-quadro\[data-etapa='exemplo'\] \{ margin-bottom: 0; \}/);
  assert.match(bloco, /\.aula-miolo\[data-folga\] > \.aula-voltar-etapa \{ align-self: flex-start; \}/);
});

test('a folga mede a área até o rodapé na tela: o Stu do Exemplo continua aparecendo com o miolo sem crescer', () => {
  const hook = ler('src/app/aula-folga.ts');
  assert.match(hook, /querySelector<HTMLElement>\('\.aula-rodape'\)/);
  assert.match(hook, /window\.innerHeight - miolo\.getBoundingClientRect\(\)\.top - rodape/);
  assert.match(hook, /livre: Math\.max\(miolo\.clientHeight, naTela\)/, 'no celular o miolo já vai até o rodapé: a conta não muda');
});
