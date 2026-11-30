// #223: na web, Falar espera a consulta aos microfones (enumerateDevices) antes de criar o reconhecimento de voz. Saindo
// da lição nessa espera, a resposta tardia ainda criava o SpeechRecognition e chamava start() com a tela desmontada.
// Executa o BotaoFalar real de src/app/aula.tsx, com hooks e APIs do navegador controlados (sem microfone de verdade).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import { mensagens } from '@studoo/contratos/experiencia';
import * as privacidade from '@studoo/contratos/privacidade';

const ler = (caminho) => readFileSync(new URL(caminho, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const aula = ler('../src/app/aula.tsx');
const inicio = aula.indexOf('function classeDoReconhecimento');
const fimBotao = aula.indexOf('\n}\n', aula.indexOf('function BotaoFalar')) + 3;
assert.ok(inicio > 0 && fimBotao > inicio, 'BotaoFalar e classeDoReconhecimento continuam em aula.tsx');
const trecho = `${aula.slice(inicio, fimBotao)}\nexports.BotaoFalar = BotaoFalar;`;
const fonte = ts.transpileModule(trecho, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;

const estadoIa = (aceitoEm, necessario = true) => ({ politica: '/privacidade', consentimentoIa: { aceitoEm, necessario, versao: '1', provedores: [] } });
function montar(consultar = async () => estadoIa('2026-11-30')) {
  let cursor = 0;
  const slots = [];
  const limpezas = [];
  const efeitos = [];
  const useState = (inicial) => {
    const i = cursor++;
    slots[i] ??= { valor: inicial };
    return [slots[i].valor, (v) => { slots[i].valor = typeof v === 'function' ? v(slots[i].valor) : v; }];
  };
  const useRef = (inicial) => { const i = cursor++; slots[i] ??= { current: inicial }; return slots[i]; };
  const useEffect = (fn) => { const i = cursor++; if (!slots[i]) { slots[i] = {}; efeitos.push(fn); } };

  const instancias = [];
  class Reconhecimento {
    constructor() { this.starts = 0; this.aborts = 0; instancias.push(this); }
    start() { this.starts += 1; }
    stop() {}
    abort() { this.aborts += 1; }
  }
  let responderDispositivos;
  const temporizadores = new Set();
  const janela = {
    SpeechRecognition: Reconhecimento,
    setTimeout: (fn, ms) => { const id = setTimeout(fn, ms); temporizadores.add(id); return id; },
    clearTimeout: (id) => { clearTimeout(id); temporizadores.delete(id); },
  };
  const navegador = {
    mediaDevices: { enumerateDevices: () => new Promise((ok) => { responderDispositivos = ok; }) },
  };
  const jsx = (type, props) => ({ type, props });
  const contexto = {
    exports: {},
    require: (nome) => ({ 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' } })[nome] ?? {},
    window: janela,
    navigator: navegador,
    t: mensagens.licao, mensagens,
    permiteReconhecimentoNoNavegador: privacidade.permiteReconhecimentoNoNavegador, clienteStudooWeb: { privacidade: consultar },
    conferirFala: () => ({ nota: 'otima', acertos: 1, total: 1, faltaram: [] }),
    useState, useRef, useEffect, useId: () => "privacidade-voz",
  };
  vm.runInNewContext(fonte, contexto);
  const props = { fala: { texto: 'Hello', idioma: 'en-US' } };
  const render = () => { cursor = 0; const no = contexto.exports.BotaoFalar(props); return no; };
  const arvore = render();
  for (const efeito of efeitos) { const limpar = efeito(); if (limpar) limpezas.push(limpar); }
  const [botao, aviso] = arvore.props.children;
  return {
    botao, aviso,
    resultado: () => render().props.children[2]?.props.children,
    tocarFalar: () => botao.props.onClick(),
    sair: () => { for (const limpar of limpezas) limpar(); },
    responderDispositivos: (lista) => responderDispositivos(lista),
    instancias,
    temporizadores,
    limparTudo: () => { for (const id of temporizadores) clearTimeout(id); },
  };
}

const microfone = [{ kind: 'audioinput' }];
const folga = () => new Promise((r) => setImmediate(r));

test('#258: sem aceite, em modo simulado ou em falha de rede, Falar explica e não abre o microfone', async () => {
  for (const consultar of [async () => estadoIa(null), async () => estadoIa(null, false), async () => { throw new Error('rede'); }]) {
    const tela = montar(consultar);
    try {
      const escuta = tela.tocarFalar();
      tela.responderDispositivos(microfone);
      await escuta;
      assert.equal(tela.instancias.length, 0);
      assert.equal(tela.resultado(), mensagens.licao.audio.semAceiteReconhecimento);
    } finally { tela.limparTudo(); }
  }
});

test('#223: sair com a consulta aos microfones pendente não cria nem inicia o reconhecimento', async () => {
  const tela = montar();
  const escuta = tela.tocarFalar();
  tela.sair();
  tela.responderDispositivos(microfone);
  await escuta;
  await folga();
  assert.equal(tela.instancias.length, 0, 'nenhum SpeechRecognition depois da saída');
  assert.equal(tela.temporizadores.size, 0, 'nenhum prazo de 8 s nasce depois da saída');
});

test('#258: sair enquanto o aceite é consultado descarta até uma resposta positiva', async () => {
  const leitura = Promise.withResolvers();
  const tela = montar(() => leitura.promise);
  const escuta = tela.tocarFalar();
  tela.responderDispositivos(microfone);
  await folga();
  tela.sair();
  leitura.resolve(estadoIa('2026-11-30'));
  await escuta;
  assert.equal(tela.instancias.length, 0);
});

test('#223: sair depois do início aborta a escuta e cancela o prazo', async () => {
  const tela = montar();
  const escuta = tela.tocarFalar();
  tela.responderDispositivos(microfone);
  await escuta;
  assert.equal(tela.instancias.length, 1);
  assert.equal(tela.instancias[0].starts, 1, 'ainda montada, a escuta começa normalmente');
  assert.equal(tela.temporizadores.size, 1, 'o prazo de 8 s está armado');
  tela.sair();
  assert.equal(tela.instancias[0].aborts, 1, 'a saída aborta a escuta em andamento');
  assert.equal(tela.temporizadores.size, 0, 'e cancela o prazo');
  tela.limparTudo();
});

test('Falar descreve o possível envio remoto e mostra o link da política antes do toque', () => {
  const tela = montar();
  const [texto, , politica] = tela.aviso.props.children;
  assert.equal(tela.botao.props['aria-describedby'], texto.props.id);
  assert.match(texto.props.children, /reconhecimento de voz é do navegador.*pode enviar o áudio ao fabricante do navegador/);
  assert.equal(politica.props.href, '/privacidade');
  assert.equal(politica.props.children, mensagens.privacidade.politica);
  assert.equal(tela.instancias.length, 0);
});

test('#258: a prévia web do app mostra o aviso e consulta o aceite antes de iniciar a escuta', async () => {
  const app = ler('../apps/mobile/src/aula-formatos.tsx');
  assert.match(app, /function BotoesOuvir[\s\S]*?<View style=\{formatos\.ouvir\}>[\s\S]*?t\.audio\.ouvirDevagar[^\n]*\n\s*\{falarNaPrevia && <BotaoFalar fala=\{fala\} \/>\}\s*<\/View>/);
  const trechos = ['Chip', 'politicaDaPrevia', 'FalarNoNavegador'].map(nome =>
    app.match(new RegExp(`function ${nome}\\([\\s\\S]*?\\n\\}(?=\\n)`))[0]);
  const codigo = ts.transpileModule(`${trechos.join('\n')}\nexports.Falar = FalarNoNavegador;`, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  let abriuMicrofone = false;
  let aceitoEm = null;
  const jsx = (type, props) => ({ type, props });
  const contexto = {
    exports: {}, require: () => ({ jsx, jsxs: jsx, Fragment: 'Fragment' }),
    useState: v => [v, () => {}], useRef: v => ({ current: v }), useEffect() {}, useId: () => 'aviso-previsao',
    t: mensagens.licao, mensagens, CAMINHO_POLITICA: '/privacidade', URL,
    origemConfigurada: () => new URL('https://app.example.test'),
    permiteReconhecimentoNoNavegador: privacidade.permiteReconhecimentoNoNavegador,
    useConsentimentoIa: () => ({ recarregar: async () => estadoIa(aceitoEm) }),
    classeDoReconhecimento: () => class { start() { abriuMicrofone = true; } },
    Text: 'Text', Pressable: 'Pressable', Link: 'Link', ResultadoDaFala: 'ResultadoDaFala',
    formatos: {}, estilos: {}, setTimeout() {}, clearTimeout() {},
  };
  vm.runInNewContext(codigo, contexto);
  const tela = contexto.exports.Falar({ fala: { texto: 'Hello', idioma: 'en-US' } });
  const [chip, aviso] = tela.props.children;
  const [texto, , politica] = aviso.props.children;
  const botao = chip.type(chip.props);
  assert.equal(botao.props['aria-describedby'], texto.props.nativeID);
  assert.equal(texto.props.children, mensagens.licao.audio.avisoReconhecimento);
  assert.equal(politica.props.href, 'https://app.example.test/privacidade');
  assert.equal(abriuMicrofone, false);
  await botao.props.onPress();
  assert.equal(abriuMicrofone, false, 'a recusa impede start()');
  aceitoEm = '2026-11-30';
  await botao.props.onPress();
  assert.equal(abriuMicrofone, true);
});
