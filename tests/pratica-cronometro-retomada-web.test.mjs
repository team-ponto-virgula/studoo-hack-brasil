// #224 (spec 02: o cronômetro segue de onde parou ao sair e voltar): na web, o tempo restante da prática só ia para uma ref;
// o efeito que guarda o andamento não roda a cada segundo, então sair pelo X, voltar ou recarregar retomava em 2:00, com o
// Como foi? bloqueado de novo. Executa as funções reais de andamento de src/app/aula.tsx com um localStorage controlado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const aula = readFileSync(new URL('../src/app/aula.tsx', import.meta.url), 'utf8');
const trechoDe = (marca) => {
  const inicio = aula.indexOf(marca);
  assert.ok(inicio >= 0, `${marca} continua em aula.tsx`);
  return aula.slice(inicio, aula.indexOf('\n}\n', inicio) + 3);
};
const codigo = [
  aula.slice(aula.indexOf('const chaveDoAndamento'), aula.indexOf('\n', aula.indexOf('const chaveDoAndamento')) + 1),
  trechoDe('function lerAndamentoGuardado'),
  trechoDe('function lerAndamento('),
  trechoDe('function temAndamentoNoPlano').replace('export ', ''),
  trechoDe('function guardarRestanteDaPratica'),
  trechoDe('function guardarAndamento'),
  'exports.api = { lerAndamento, temAndamentoNoPlano, guardarRestanteDaPratica, guardarAndamento };',
].join('\n');
const fonte = ts.transpileModule(codigo, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;

function montar() {
  const guardado = new Map();
  const localStorage = {
    getItem: (k) => (guardado.has(k) ? guardado.get(k) : null),
    setItem: (k, v) => guardado.set(k, String(v)),
    removeItem: (k) => guardado.delete(k),
  };
  const contexto = { exports: {}, window: { localStorage }, migrarPassoAula: (_etapas, passo) => passo, JSON, Date, Array };
  vm.runInNewContext(fonte, contexto);
  return { ...contexto.exports.api, localStorage };
}

const licao = { id: 'l1', planoId: 'p1', concluida: false };
const etapas = ['conceito', 'exemplo', 'exercicio', 'pratica'].map((tipo) => ({ tipo }));
const andamentoNaPratica = (extra = {}) => ({
  passo: 3, versaoEtapas: 1, respostas: [null], avaliacoes: [null], primeiras: [null], tentativas: 1, comprovante: null,
  autoAvaliacao: null, revisao: null, revisaoFeita: false, segundos: 60, pontes: {}, ensinou: false, ...extra,
});

test('#224: cada segundo do cronômetro fica no andamento e a reabertura retoma o tempo restante', () => {
  const api = montar();
  // Chegou à prática: o efeito do passo guardou o andamento com o cronômetro cheio (2:00).
  api.guardarAndamento(licao.id, andamentoNaPratica({ praticaRestante: 120 }));
  // 35 s depois, sem nenhuma mudança de passo/resposta: só o cronômetro andou.
  for (let restante = 119; restante >= 85; restante--) api.guardarRestanteDaPratica(licao.id, restante);
  const retomada = api.lerAndamento(licao, etapas, 1);
  assert.equal(retomada?.passo, 3, 'continua na prática');
  assert.equal(retomada?.praticaRestante, 85, 'retoma em 1:25, não em 2:00 (35 s praticados liberam o Como foi?)');
});

test('#224: o tempo pausado também fica, e o resto do andamento não muda', () => {
  const api = montar();
  api.guardarAndamento(licao.id, andamentoNaPratica({ praticaRestante: 120, autoAvaliacao: null }));
  api.guardarRestanteDaPratica(licao.id, 70);
  const retomada = api.lerAndamento(licao, etapas, 1);
  assert.equal(retomada.praticaRestante, 70);
  assert.deepEqual({ ...retomada, praticaRestante: undefined, salvoEm: undefined }, { ...andamentoNaPratica(), praticaRestante: undefined, salvoEm: undefined });
});

test('#224: sem andamento guardado (lição concluída ou começo intocado), o cronômetro não cria um', () => {
  const api = montar();
  api.guardarRestanteDaPratica(licao.id, 90);
  assert.equal(api.lerAndamento(licao, etapas, 1), null);
});

test('#224: a prática da lição avisa a cada segundo e grava no andamento', () => {
  assert.match(aula, /aoMudarRestante=\{\(valor\) => \{ praticaRestante\.current = valor; if \(ultimoEncerramentoLocal\(\) === encerramentoAoAbrir\) guardarRestanteDaPratica\(licao\.id, valor\); \}\}/);
});

test('a leitura remove andamentos expirados da lição e da trilha', () => {
  const api = montar();
  api.localStorage.setItem('studoo.aula.l1', JSON.stringify(andamentoNaPratica({ salvoEm: Date.now() - 86_400_000 })));
  api.localStorage.setItem('studoo.plano.p1', Date.now() - 86_400_000);
  assert.equal(api.lerAndamento(licao, etapas, 1), null);
  assert.equal(api.temAndamentoNoPlano('p1'), false);
  assert.equal(api.localStorage.getItem('studoo.aula.l1'), null);
  assert.equal(api.localStorage.getItem('studoo.plano.p1'), null);
});

test('logout em uma aba impede que outra regrave a aula ou a trilha', () => {
  const dados = readFileSync(new URL('../src/app/dados-da-sessao.ts', import.meta.url), 'utf8')
    .split('\n').slice(1).join('\n').replaceAll('export ', '');
  const estudo = readFileSync(new URL('../src/app/estudo.tsx', import.meta.url), 'utf8');
  assert.match(estudo, /useState\(ultimoEncerramentoLocal\)/);
  assert.match(estudo, /<Licao [^>]*encerramentoAoAbrir=\{encerramentoAoAbrir\}/);

  const efeito = aula.match(/\/\/ Guarda o andamento a cada passo[^\n]*\n([\s\S]*?\n  \}, \[[^\n]+\]\);)/)[1];
  const tick = aula.match(/aoMudarRestante=\{(\(valor\) => \{[^\n]+\})\}/)[1];
  const trechos = [
    dados, codigo, 'const encerramentoAoAbrir = ultimoEncerramentoLocal();',
    efeito, `exports.tick = ${tick}; exports.sair = limparDadosLocaisDaSessao;`,
  ].join('\n');
  const js = ts.transpileModule(trechos, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const localStorage = Object.defineProperties({}, {
    getItem: { value: chave => localStorage[chave] ?? null },
    setItem: { value: (chave, valor) => { localStorage[chave] = valor; } },
    removeItem: { value: chave => { delete localStorage[chave]; } },
  });
  function novaAba(resposta) {
    const exports = {};
    const contexto = {
      exports, localStorage, window: { localStorage }, esquecerEmailDoCodigo() {},
      sessionStorage: { removeItem() {} },
      useEffect(fn) { exports.editar = fn; }, licao, ...andamentoNaPratica({ respostas: [resposta], rascunhoEnsino: resposta }),
      VERSAO_ETAPAS_AULA: 1, inicio: Date.now(), praticaRestante: { current: 120 }, pontesPorExercicio: {},
    };
    vm.runInNewContext(js, contexto);
    return exports;
  }

  const abaDaAula = novaAba('rascunho da sessão encerrada');
  const abaDaConta = novaAba('logout');
  abaDaAula.editar();
  assert.ok(localStorage.getItem('studoo.aula.l1'));
  assert.ok(localStorage.getItem('studoo.plano.p1'));

  abaDaConta.sair();
  abaDaAula.editar();
  abaDaAula.tick(85);
  assert.equal(localStorage.getItem('studoo.aula.l1'), null);
  assert.equal(localStorage.getItem('studoo.plano.p1'), null);

  const abaNova = novaAba('nova sessão');
  abaNova.editar();
  abaDaAula.editar();
  abaDaAula.tick(84);
  const atual = JSON.parse(localStorage.getItem('studoo.aula.l1'));
  assert.equal(atual.rascunhoEnsino, 'nova sessão');
  assert.equal(atual.praticaRestante, 120);
});
