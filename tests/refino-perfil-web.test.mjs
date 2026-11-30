// Refinamento da UI (spec 16), o Perfil na web. Item 32: "compartilhar" é ter um link (só quem o recebe abre) e "postar" é aparecer no perfil;
// os dois termos ficam, cada um com o seu sentido, em textos do contrato (as três plataformas leem os mesmos).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { mensagens } from '@studoo/contratos/experiencia';

const raiz = resolve(import.meta.dirname, '..');
const ler = (caminho) => readFileSync(join(raiz, caminho), 'utf8');
const p = mensagens.perfil;

test('#265: falha na leitura permite revogar ou consultar de novo; reativar espera a resposta da folha', async () => {
  const t = mensagens.privacidade;
  const estado = { consentimentoIa: { necessario: true, aceitoEm: null, provedores: [] } };
  const aceito = { consentimentoIa: { ...estado.consentimentoIa, aceitoEm: '2026-11-30' } };
  const chamadas = [];
  let respostaDaFolha = null;
  const cliente = {
    async privacidade() { chamadas.push('GET'); throw new Error('rede'); },
    async revogarIa() { chamadas.push('DELETE'); return estado; },
  };
  const slots = [];
  const botoes = new Map();
  let cursor, primeira = true;
  const jsx = (tipo, props) => { if (tipo === 'botao') botoes.set(props.children, props.onClick); };
  const modulos = {
    react: {
      useState(inicial) {
        const i = cursor++;
        if (primeira) slots[i] = inicial;
        return [slots[i], (valor) => { slots[i] = valor; }];
      },
      useEffect(efeito) { if (primeira) efeito(); },
    },
    'react/jsx-runtime': { jsx, jsxs: jsx }, '../ui': { Botao: 'botao' },
    '../contratos/cliente-web': { clienteStudooWeb: cliente }, '../mensagens/pt-BR': { mensagens, textoErro: String },
    './aceite-ia': { async pedirAceiteIa(atual) { assert.equal(atual, estado); chamadas.push('folha'); return respostaDaFolha; } },
    './compartilhar': { dataCurta: String, codigoDoErro: () => 'rede' },
  };
  const perfil = {};
  const codigo = ts.transpileModule(ler('src/app/privacidade-perfil.tsx'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  runInNewContext(codigo, { exports: perfil, require: (nome) => modulos[nome] ?? {} });
  function mostrar() {
    cursor = 0; botoes.clear();
    perfil.SecaoPrivacidade({ visitante: false });
    primeira = false;
  }
  const assentar = () => new Promise((ok) => setImmediate(ok));
  mostrar(); await assentar(); mostrar();
  botoes.get(mensagens.tentarNovamente)(); await assentar(); mostrar();
  botoes.get(t.revogar)(); await assentar(); mostrar();
  assert.deepEqual(chamadas, ['GET', 'GET', 'DELETE']);
  botoes.get(t.permitirAgora)(); await assentar(); mostrar();
  assert.ok(!botoes.has(t.revogar), 'cancelar mantém o aceite revogado');
  respostaDaFolha = aceito;
  botoes.get(t.permitirAgora)(); await assentar(); mostrar();
  assert.ok(botoes.has(t.revogar));
  assert.deepEqual(chamadas, ['GET', 'GET', 'DELETE', 'folha', 'folha']);
});

test('item 32: o título da seção fala de link, com o total, e a linha de baixo explica como aparecer no perfil', () => {
  assert.equal(p.compartilhadas, 'Trilhas com link');
  assert.equal(p.compartilhadasTotal(1), 'Trilhas com link (1)');
  assert.equal(p.compartilhadasTotal(3), 'Trilhas com link (3)');
  assert.equal(p.compartilhadasLinha, 'Só quem tem o link abre. Para aparecer no seu perfil, use “Postar trilha no perfil”.');
  // O botão citado existe com este nome (a linha promete o que a tela tem).
  assert.equal(p.postar.botao, 'Postar trilha no perfil');
  // Sem a comunidade, o caminho é a chave de cada trilha, que também existe com este nome.
  assert.equal(p.compartilhadasLinhaSemComunidade, 'Só quem tem o link abre. Para aparecer no seu perfil, marque “Mostrar no meu perfil”.');
  assert.equal(mensagens.compartilhar.noPerfil, 'Mostrar no meu perfil');
});

test('item 32: o perfil vazio diz "Privado: nenhuma trilha está postada…" e o caminho para aparecer nele', () => {
  const frase = (dica) => `${p.privado} ${dica}`;
  assert.equal(frase(p.perfilPrivadoDica), 'Privado: nenhuma trilha está postada no seu perfil. Para aparecer nele, use “Postar trilha no perfil”.');
  assert.equal(frase(p.perfilPrivadoDicaSemComunidade), 'Privado: nenhuma trilha está postada no seu perfil. Para aparecer nele, marque “Mostrar no meu perfil” em ao menos uma trilha.');
});

test('item 32: ninguém mais diz "compartilha" para o que é postar, e a linha só aparece quando há trilhas com link', () => {
  const textos = JSON.stringify([p.compartilhadas, p.compartilhadasTotal(2), p.compartilhadasLinha, p.compartilhadasLinhaSemComunidade, p.privado, p.perfilPrivadoDica, p.perfilPrivadoDicaSemComunidade]);
  assert.doesNotMatch(textos, /Trilhas que você compartilha|Nenhuma trilha aparece|compartilhar o perfil/);
  const tela = ler('src/app/perfil.tsx');
  assert.match(tela, /perfil\.links\.length > 0 && <p className="folha-texto perfil-secao__linha">\{postagem \? p\.compartilhadasLinha : p\.compartilhadasLinhaSemComunidade\}<\/p>/);
  assert.match(tela, /perfil\.links\.length > 0 \? p\.compartilhadasTotal\(perfil\.links\.length\) : p\.compartilhadas/, 'o título com o total, ou sem ele quando não há trilhas');
});

test('item 19: a política de privacidade do Studoo sai de "Privacidade e dados" (inclusive da lista "Ver quem recebe") e fica só em "Ajuda"', () => {
  const secao = ler('src/app/privacidade-perfil.tsx');
  assert.doesNotMatch(secao, /t\.politica\b|CAMINHO_POLITICA/, 'a seção não tem mais o link da política do Studoo');
  assert.match(secao, /<ListaProvedores estado=\{estado\} semPoliticaDoStudoo \/>/, 'a lista "Ver quem recebe" também fica sem ele');
  const lista = ler('src/app/aceite-ia.tsx');
  assert.match(lista, /\{!semPoliticaDoStudoo && <a href=\{estado\.politica \|\| CAMINHO_POLITICA\} target="_blank" rel="noopener">\{t\.politica\}<\/a>\}/, 'a lista segue com o link no cartão de aceite (o padrão é mostrar)');
  assert.match(lista, /semPoliticaDoStudoo = false/);
  const perfil = ler('src/app/perfil.tsx');
  assert.match(perfil, /<Link href=\{mensagens\.seguranca\.rotas\.politica\}>\{mensagens\.seguranca\.politica\}<Icone nome="seta" \/><\/Link>/, '"Ajuda" tem a política');
  // Na seção sobram "Ver quem recebe" e o "Permitir o uso de IA" (ou a chave, conforme o estado), os dois secundários.
  assert.match(secao, /<Botao variante="secundario" aria-expanded=\{verQuem\} onClick=\{\(\) => setVerQuem\(\(v\) => !v\)\}>\{t\.verQuem\}<\/Botao>/);
  for (const rotulo of ['revogar', 'permitirAgora']) assert.match(secao, new RegExp(`<Botao variante="secundario"[^\\n]*>\\{t\\.${rotulo}\\}</Botao>`));
});

test('item 20: "Excluir conta" é o botão secundário de 44 px, com borda e texto #C23B4E, depois de "Sair" na seção "Conta" (antes, um texto vermelho solto em "Privacidade e dados")', () => {
  const perfil = ler('src/app/perfil.tsx');
  const sair = perfil.indexOf('<Botao variante="secundario" onClick={sair}>{mensagens.sair}</Botao>');
  const excluir = perfil.indexOf('<BotaoExcluirConta visitante={visitante} />');
  assert.ok(sair > 0 && excluir > sair, '"Excluir conta" vem depois de "Sair"');
  assert.ok(perfil.indexOf('</section>', sair) > excluir, 'na mesma seção "Conta"');
  const secao = ler('src/app/privacidade-perfil.tsx');
  assert.match(secao, /<Botao ref=\{gatilho\} variante="secundario" className="privacidade-excluir" onClick=\{\(\) => setExcluindo\(true\)\}>\{t\.excluir\}<\/Botao>/, 'secundário com foco de volta, não mais de texto');
  assert.doesNotMatch(secao.slice(0, secao.indexOf('export function BotaoExcluirConta')), /privacidade-excluir/, 'a seção de privacidade não tem mais o botão');
  const css = ler('src/app/privacidade.css');
  assert.match(css, /\.botao\.privacidade-excluir \{ height: 44px; min-height: 44px; padding-block: 0; border-color: #c23b4e; color: #c23b4e; \}/);
  assert.doesNotMatch(css, /\.privacidade-excluir \{ color: var\(--erro\); \}/, 'o texto vermelho solto saiu');
});

test('item 21: a coluna do Perfil vai até 680 px, no celular e no computador largo (a chave não fica longe do rótulo)', () => {
  assert.match(ler('src/app/compartilhar.css'), /\.painel--perfil \{ display: grid; gap: 20px; width: min\(100%, 680px\); \}/);
  const perfil = ler('src/app/perfil.css');
  assert.match(perfil, /\.painel--perfil:has\(\.perfil-topo\) > :not\(\.perfil-topo\) \{ max-width: 680px; \}/);
  assert.match(perfil, /\.perfil-topo \{ grid-template-columns: minmax\(0, 680px\) minmax\(18rem, 1fr\); gap: 28px; \}/);
  assert.doesNotMatch(perfil, /44rem/, 'a largura antiga (704 px) saiu');
});

test('item 22: o cartão do visitante oferece "Entrar ou criar conta" deixando claro que o progresso temporário não migra', () => {
  // Decisão das rodadas web (24/11): o visitante tem saída explícita para entrar ou criar conta,
  // avisando antes da troca que as trilhas da sessão temporária não vão para a conta (sem prometer migração).
  const perfil = ler('src/app/perfil.tsx');
  assert.match(perfil, /<p className="perfil-cartao__visitante">\{p\.visitante\}<\/p>/, 'explica a sessão temporária');
  assert.match(perfil, /<p className="campo-dica">\{p\.visitanteAvisoTroca\}<\/p>/, 'avisa que trilhas não migram');
  assert.match(perfil, /<Botao variante="secundario" onClick=\{sair\}>\{p\.entrarOuCriar\}<\/Botao>/, 'oferece saída explícita');
  assert.equal(p.entrarOuCriar, 'Entrar ou criar conta');
  assert.match(p.visitanteAvisoTroca, /não passam para a conta/i);
  for (const arquivo of ['src/servidor/acesso/cadastro.ts', 'src/servidor/acesso/credenciais.ts', 'src/servidor/acesso/sessao.ts']) {
    assert.doesNotMatch(ler(arquivo), /promov|migrar|mesclar|herdar.*visitante|visitante.*(?:herd|transfer)/i, `${arquivo}: nenhum caminho promete migração de visitante`);
  }
  assert.doesNotMatch(mensagens.perfil.visitante, /Entrar com uma conta/);
});
