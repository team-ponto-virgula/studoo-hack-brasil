import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import ts from 'typescript';

// Paridade com a web (spec 16, itens 4, 6, 8 e 10): o app decide com as mesmas contas do contrato (b87efbd) e chega aos
// mesmos números que o Web & API mediu na web.
const ler = (caminho) => readFile(new URL(`../apps/mobile/src/${caminho}`, import.meta.url), 'utf8');
const { etapaTemFolga, mostrarContagemDaAberta, SOBRA_MINIMA_DA_ETAPA } = await import('../packages/contratos/src/aula-regras.ts');

function funcao(fonte, nome, antes = '') {
  const inicio = fonte.indexOf(`export function ${nome}(`);
  const fim = fonte.indexOf('\n}\n', inicio) + 2;
  const js = ts.transpileModule(antes + fonte.slice(inicio, fim).replaceAll('export ', ''), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  return new Function('etapaTemFolga', `${js}; return ${nome};`)(etapaTemFolga);
}

test('item 4: o app só põe o conjunto no meio quando o contrato diz que há folga (mesma regra da web)', async () => {
  const licao = await ler('licao.tsx');
  const espaco = funcao(licao, 'espacoDoStuDaEtapa', 'const STU_DA_ETAPA = 72; const STU_DA_ETAPA_VAO = 12;\n');
  assert.equal(SOBRA_MINIMA_DA_ETAPA, 0.4);
  for (const livre of [300, 450, 568, 640, 700, 844]) {
    for (let usado = 0; usado <= livre + 40; usado += 7) {
      for (const comStu of [true, false]) {
        assert.equal(espaco(usado, livre, comStu) !== null, etapaTemFolga({ livre, usado }), `livre ${livre}, usado ${usado}, Stu ${comStu}`);
      }
    }
  }
  // Com folga, o conjunto fica no meio da sobra: no Exemplo, descontando o Stu de 72 e o vão de 12; no Conceito, sem Stu.
  assert.equal(espaco(300, 700, true), 158);
  assert.equal(espaco(300, 700, false), 200);
  assert.match(licao, /const comStuNaEtapa = etapa\.tipo === 'exemplo';/);
  assert.match(licao, /if \(!comStu\) return <View testID="folga-da-etapa" pointerEvents="none" style=\{\{ height: espaco \}\} \/>;/);
});

test('item 6: o quadrinho da letra tem 30, 36,75 e 49 a 100, 150 e 200% de texto (a web mede 30, 36,8 e 49)', async () => {
  const opcao = await ler('opcao.tsx');
  const lado = funcao(opcao, 'ladoDaLetra', 'const LETRA_DA_OPCAO = 14;\n');
  assert.deepEqual([lado(1), lado(1.5), lado(2)], [30, 36.75, 49]);
  assert.equal(lado(0), 30);
});

test('item 8: a contagem da resposta aberta aparece quando o contrato manda (primeira letra até o mínimo), com o lugar guardado', async () => {
  const formatos = await ler('aula-formatos.tsx');
  assert.match(formatos, /\{mostrarContagemDaAberta\(usados, minimo\)\n\s*\? <Text testID="aberta-contador" style=\{formatos\.contador\}>/);
  assert.match(formatos, /: <View style=\{formatos\.contadorLugar\} \/>\}/);
  assert.deepEqual([0, 1, 39, 40, 41].map((usados) => mostrarContagemDaAberta(usados, 40)), [false, true, true, false, false]);
});

test('item 10: o título da entrada ao lado do Stu de 72 em 26/32 e, até 320, 22/28, como a web', async () => {
  const sessao = await ler('sessao.tsx');
  const tamanho = funcao(sessao, 'tamanhoDoTituloComStu');
  assert.deepEqual(tamanho(390), { fontSize: 26, lineHeight: 32 });
  assert.deepEqual(tamanho(360), { fontSize: 26, lineHeight: 32 });
  assert.deepEqual(tamanho(320), { fontSize: 22, lineHeight: 28 });
  assert.match(sessao, /<Titulo foco testID="titulo-entrada" estilo=\{estiloDoTituloComStu\(largura\)\}>/);
  assert.match(sessao, /const STU_DO_TITULO = 72;/);
});

test('a conclusão no app preserva o último acerto e pode ser reenviada após uma falha transitória', async () => {
  const fonte = await ler('licao.tsx');
  const trecho = fonte.match(/  async function avancar\(\) \{[\s\S]*?\n  \}/)[0];
  const executar = ts.transpileModule(trecho, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  for (const codigo of ['rede', 'falha', 'avaliacao_invalida']) {
    let passo = 3;
    let avaliacoes = [{ correta: true }];
    let removido = false;
    const envios = [];
    const contexto = {
      ocupado: false, posicoesDasEtapas: { current: {} }, posicaoRolagem: { current: 0 }, passo,
      revisao: null, indice: 1, exercicios: [{}], ultima: true, comprovante: 'comprovante-final',
      avaliacoes, primeiras: [true], inicio: Date.now(), tentativas: 1, total: 4,
      autoAvaliacao: null, motivoParaRever: () => null, pontesPorExercicio: {}, ensinou: false,
      concluir: async comprovante => { envios.push(comprovante); return envios.length === 1 ? codigo : true; },
      andamentos: { delete: () => { removido = true; } }, licao: { id: 'licao' },
      setRevisao: () => {}, setAvaliacoes: atualizar => { avaliacoes = atualizar(avaliacoes); },
      setPasso: novo => { passo = novo; }, ultimoExercicio: () => 2, etapas: [],
    };
    const avancar = new Function(...Object.keys(contexto), executar + '; return avancar;')(...Object.values(contexto));
    await avancar();
    assert.equal(removido, false, codigo);
    if (codigo === 'avaliacao_invalida') {
      assert.equal(passo, 2);
      assert.deepEqual(avaliacoes, [null]);
    } else {
      assert.equal(passo, 3, codigo);
      assert.deepEqual(avaliacoes, [{ correta: true }], codigo);
      await avancar();
      assert.deepEqual(envios, ['comprovante-final', 'comprovante-final']);
      assert.equal(removido, true);
    }
  }
  const estudo = await ler('estudo.tsx');
  assert.match(estudo, /async function concluir\(plano:[\s\S]*?return resultado\.codigo;\n  \}/);
});

test('ao sair e reabrir a prática, o app retoma o último segundo salvo', async () => {
  const fonte = await ler('licao.tsx');
  const callback = fonte.match(/aoMudarRestante=\{(\(valor\) => \{[\s\S]*?\n              \})\}/)[1];
  const lerAndamento = fonte.match(/function lerAndamento\([\s\S]*?\n\}/)[0];
  const { outputText } = ts.transpileModule(`${lerAndamento}\nreturn { atualizar: ${callback}, lerAndamento };`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  });
  const licao = { id: 'licao', concluida: false };
  const salvo = { passo: 3, respostas: ['a'], avaliacoes: [null], primeiras: [true], praticaRestante: 120, salvoEm: 10 };
  const andamentos = new Map([[licao.id, salvo]]);
  const praticaRestante = { current: 120 };
  const contexto = { licao, andamentos, praticaRestante, Date: { now: () => 20 }, migrarPassoAula: (_, passo) => passo };
  const funcoes = new Function(...Object.keys(contexto), outputText)(...Object.values(contexto));
  for (let restante = 119; restante >= 85; restante--) funcoes.atualizar(restante);
  assert.equal(praticaRestante.current, 85);
  const retomado = funcoes.lerAndamento(licao, Array(4), 1);
  assert.deepEqual(retomado, { ...salvo, praticaRestante: 85, salvoEm: 20 });

  const etapa = await ler('aula-formatos.tsx');
  const inicializacao = etapa.match(/const \[praticadoTotal, setPraticadoTotal\] = useState\(\(\) =>\s*([^;]+)\);/)[1];
  const tempoPraticado = new Function('total', 'restanteInicial', 'return ' + inicializacao);
  assert.equal(tempoPraticado(120, retomado.praticaRestante), 35);
  andamentos.delete(licao.id);
  funcoes.atualizar(84);
  assert.equal(andamentos.has(licao.id), false, 'um tick tardio não recria andamento apagado');
});
