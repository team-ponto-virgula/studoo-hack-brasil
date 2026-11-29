import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const ler = (caminho) => readFile(new URL(`../${caminho}`, import.meta.url), 'utf8');

// #155: no fim da animação de uma vez, a animada sai da tela no mesmo quadro em que a parada volta. Com o fade também na volta,
// o Stu ficava ~120 ms invisível. A parada só usa a transição para sumir; para voltar, aparece inteira no mesmo quadro (como no app).
test('#155: a parada do Stu volta sem fade quando a animada sai', async () => {
  const mascote = await ler('src/ui/mascote.tsx');
  assert.match(mascote, /const escondeParada = mostrar && carregado;/);
  assert.match(mascote, /opacity: escondeParada \? 0 : 1, transition: escondeParada \? 'opacity 120ms ease-out' : 'none'/);
  assert.doesNotMatch(mascote, /opacity: mostrar && carregado \? 0 : 1, transition: 'opacity 120ms ease-out'/);
});

// #156: no cabeçalho fixo do celular, "Experimentar sem conta" passava da cápsula e da tela.
test('#156: o convite do cabeçalho encurta no celular e fica sozinho abaixo de 460 px, com o nome acessível inteiro', async () => {
  const [pagina, botao, textos, css] = await Promise.all([
    ler('src/app/conheca/pagina.tsx'), ler('src/app/conheca/ilhas/visitante.tsx'), ler('src/app/conheca/textos.ts'), ler('src/app/conheca/conheca.css'),
  ]);
  assert.match(textos, /visitanteCurto: 'Experimentar',/);
  assert.match(pagina, /className="cn-capsula__convite" rotuloCurto=\{textos\.visitanteCurto\} \/>/);
  assert.match(pagina, /<div className="cn-cabecalho__acoes" data-convite=\{experimentarNoCabecalho \? 'experimentar' : undefined\}>/);
  // O texto curto só serve à vista: quem usa leitor de tela ouve o convite inteiro.
  assert.match(botao, /aria-label=\{ideia \?\? \(curto \? texto : undefined\)\}/);
  assert.match(botao, /<span className="rotulo-longo">\{texto\}<\/span><span className="rotulo-curto" aria-hidden="true">\{curto\}<\/span>/);
  assert.match(css, /\.cn-capsula__convite \.rotulo-curto \{ display: none; \}/);
  const celular = css.slice(css.indexOf('@media (max-width: 739px) {\n  .cn-pagina { --cn-cabecalho: 68px;'));
  assert.match(celular, /\.cn-capsula__convite \.rotulo-longo \{ display: none; \}\n\s*\.cn-capsula__convite \.rotulo-curto \{ display: inline; \}/);
  assert.match(css, /@media \(max-width: 459px\) \{\n[^\n]*\n\s*\.cn-cabecalho\[data-passou-do-alto\] \.cn-cabecalho__acoes\[data-convite='experimentar'\] \.cn-entrar:not\(\.cn-entrar--abrir\) \{ display: none; \}/);
});

test('#171: o Stu elogia quando o retorno traz algum acerto', async () => {
  const { mensagens } = await import('@studoo/contratos/experiencia');
  assert.equal(mensagens.estudio.ensinoStuAnotou([]), 'Vamos ajustar juntos.');
  assert.match(mensagens.estudio.ensinoStuAnotou(['Identificou a operação.']), /Boa explicação/);
});
