// Roda uma suíte da verificação (`.github/workflows/verificacao.yml`): os scripts `test:*` do package.json dela, arquivo
// por arquivo, em paralelo, com um resumo só no fim.
//
// Cada arquivo roda num `node --test` próprio, com as mesmas opções do script de onde veio (`--env-file=.env`,
// `--import tsx`...): o que passa aqui passa no `npm run test:...` local, e o contrário também. A fila começa pelos
// arquivos que mais demoram (TEMPOS, abaixo) e cada vaga pega o próximo assim que fica livre.
//
// Com `--bancos 5432,5433,...`, cada vaga tem um PostgreSQL só dela, e cada arquivo começa num `studoo_local` novo, copiado
// do modelo (`studoo_modelo`, feito aqui a partir do `studoo_local` migrado e semeado de cada porta). Nenhum arquivo vê
// o que outro deixou no banco, nem no meio de uma conta (`origem-app-dominio` conta as linhas de AutorizacaoGoogle), e o
// nome do banco continua `studoo_local`, que alguns testes conferem.
//
// Uso:
//   node scripts/ci/rodar-testes.mjs <suíte> [--paralelo N] [--bancos P1,P2,...]
//   node scripts/ci/rodar-testes.mjs --conferir   (todo tests/*.test.mjs está numa suíte ou em FORA, com o motivo)
import { spawn } from 'node:child_process';
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { delimiter, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';

// As suítes da verificação: cada uma é um job (ou um passo) do workflow. As duas sem banco ficam em jobs separados:
// juntas somam uns 100 s de CPU, e um runner de 4 vCPU (2 núcleos com SMT) rende uns 2,5 núcleos.
const SUITES = {
  formatos: {
    titulo: 'Formatos, domínio e IA (sem banco)',
    scripts: ['test:formatos', 'test:dominio', 'test:ia'],
  },
  interface: {
    titulo: 'Interface, paridade, e-mail e beta (sem banco)',
    scripts: ['test:estudio:interface', 'test:paridade', 'test:movimento', 'test:google-mobile', 'test:email', 'test:beta'],
  },
  'com-banco': {
    titulo: 'Testes com banco',
    scripts: ['test:estudio', 'test:acesso', 'test:privacidade', 'test:feedback-aluno', 'test:cadastro-apple'],
  },
  // Contra o `next start` do build: o workflow sobe o servidor antes.
  http: { titulo: 'Percursos HTTP', scripts: ['test:marco', 'test:trilha'] },
  'http-mobile': { titulo: 'Sessão do app em HTTPS', scripts: ['test:mobile'] },
};

/** Arquivos de teste que a verificação não roda, cada um com o motivo. */
const FORA = {};

// Segundos de relógio medidos no GitHub Actions (execução 46185053095, um arquivo por vez). Só ordenam a fila: um
// arquivo que não está aqui entra depois destes, e um tempo desatualizado só deixa a fila um pouco pior.
const TEMPOS = {
  'tests/codigo-folga.test.mjs': 39.9,
  'tests/motor-visuais.test.mjs': 15.8,
  'tests/caixa-do-par.test.mjs': 13.8,
  'tests/limite-persistente.test.mjs': 10.5,
  'tests/criacao-retomada.test.mjs': 8.3,
  'tests/codigo-e-demonstracao.test.mjs': 7.7,
  'tests/ia-matematica.test.mjs': 7.4,
  'tests/compartilhar.test.mjs': 4.7,
  'tests/comunidade.test.mjs': 3.9,
  'tests/visuais-servidor.test.mjs': 3.6,
  'tests/seguir.test.mjs': 3.0,
  'tests/perfil-rico.test.mjs': 2.8,
  'tests/feedback-aluno-web.test.mjs': 2.5,
  'tests/acesso-google-recuperacao.test.mjs': 2.4,
  'tests/funcao-web.test.mjs': 2.3,
  'tests/estudio.test.mjs': 2.3,
  'tests/acesso-cadastro-apple.test.mjs': 2.1,
  'tests/voz-ao-vivo-mobile.test.mjs': 2.0,
  'tests/voz-ao-vivo.test.mjs': 1.9,
  'tests/configuracoes-trilha.test.mjs': 1.9,
  'tests/explorar-busca-retorno.test.mjs': 1.7,
  'tests/privacidade.test.mjs': 1.6,
  'tests/origem-app-dominio.test.mjs': 1.6,
  'tests/funcao-servidor.test.mjs': 1.5,
  'tests/funcao-rotulos.test.mjs': 1.5,
};

const PRAZO_POR_ARQUIVO_MS = 4 * 60_000;
const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts;

/** Os arquivos de um script `node --test ...`, cada um com as opções do script (sem a concorrência entre arquivos). */
function arquivosDoScript(nome) {
  if (!scripts[nome]) throw new Error(`Não há o script "${nome}" no package.json.`);
  return scripts[nome].split('&&').flatMap((parte) => {
    const [programa, ...tokens] = parte.trim().split(/\s+/);
    if (programa !== 'node' || !tokens.includes('--test')) throw new Error(`"${nome}" não é um "node --test ...": ${parte.trim()}`);
    const opcoes = tokens.filter((t) => !t.startsWith('tests/') && !t.startsWith('--test-concurrency'));
    return tokens.filter((t) => t.startsWith('tests/')).map((arquivo) => ({ script: nome, opcoes, arquivo }));
  });
}

const args = process.argv.slice(2);
const opcao = (nome, padrao) => {
  const i = args.indexOf(nome);
  return i === -1 ? padrao : args.splice(i, 2)[1];
};

if (args.includes('--conferir')) {
  const naSuite = new Set(Object.values(SUITES).flatMap((s) => s.scripts.flatMap(arquivosDoScript)).map((item) => item.arquivo));
  const todos = readdirSync('tests').filter((nome) => nome.endsWith('.test.mjs')).map((nome) => `tests/${nome}`);
  const soltos = todos.filter((arquivo) => !naSuite.has(arquivo) && !FORA[arquivo]);
  const sumidos = Object.keys(FORA).filter((arquivo) => !todos.includes(arquivo));
  const workflow = readFileSync('.github/workflows/verificacao.yml', 'utf8');
  const semJob = Object.keys(SUITES).filter((nome) => !workflow.includes(`scripts/ci/rodar-testes.mjs ${nome} `));
  for (const arquivo of soltos) console.error(`${arquivo}: não está em nenhum script de uma suíte de scripts/ci/rodar-testes.mjs, nem em FORA (com o motivo).`);
  for (const arquivo of sumidos) console.error(`${arquivo}: está em FORA, mas o arquivo não existe.`);
  for (const nome of semJob) console.error(`A suíte "${nome}" não roda em nenhum passo de .github/workflows/verificacao.yml.`);
  console.log(`${todos.length} arquivos de teste: ${naSuite.size} na verificação, ${Object.keys(FORA).length} fora com motivo.`);
  for (const [arquivo, motivo] of Object.entries(FORA)) console.log(`  fora: ${arquivo}: ${motivo}`);
  process.exit(soltos.length + sumidos.length + semJob.length > 0 ? 1 : 0);
}

const paralelo = Number(opcao('--paralelo', '4'));
const bancos = opcao('--bancos', '').split(',').filter(Boolean).map(Number);
const [nomeSuite] = args;
const suite = SUITES[nomeSuite];
if (!suite) throw new Error(`Suíte desconhecida: "${nomeSuite}". Use uma de: ${Object.keys(SUITES).join(', ')}.`);

const fila = [];
for (const item of suite.scripts.flatMap(arquivosDoScript)) if (!fila.some((outro) => outro.arquivo === item.arquivo)) fila.push(item);
fila.sort((a, b) => (TEMPOS[b.arquivo] ?? 0) - (TEMPOS[a.arquivo] ?? 0));

const vagas = bancos.length > 0 ? bancos.length : paralelo;
// Como o `npm run`: os binários de node_modules no PATH.
const ambiente = { ...process.env, PATH: [resolve('node_modules/.bin'), process.env.PATH].join(delimiter) };
const urlDoBanco = (porta, banco) => `postgresql://studoo:studoo-ci@127.0.0.1:${porta}/${banco}`;

async function noServidor(porta, comandos) {
  const { default: pg } = await import('pg');
  const cliente = new pg.Client({ connectionString: urlDoBanco(porta, 'postgres') });
  await cliente.connect();
  try { for (const sql of comandos) await cliente.query(sql); } finally { await cliente.end(); }
}

if (bancos.length > 0) {
  await Promise.all(bancos.map((porta) => noServidor(porta, [
    'DROP DATABASE IF EXISTS studoo_modelo',
    'CREATE DATABASE studoo_modelo TEMPLATE studoo_local',
  ])));
}

function rodar(item, vaga) {
  return new Promise((pronto) => {
    const env = bancos.length > 0 ? { ...ambiente, DATABASE_URL: urlDoBanco(bancos[vaga], 'studoo_local') } : ambiente;
    const inicio = performance.now();
    // `--test-isolation=none`: o arquivo roda no próprio processo deste `node --test`, que já é só dele, em vez de num
    // segundo processo filho (um Node e um tsx a menos por arquivo).
    const filho = spawn(process.execPath, [...item.opcoes, '--test-isolation=none', '--test-reporter=spec', item.arquivo], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    let saida = '';
    filho.stdout.on('data', (parte) => { saida += parte; });
    filho.stderr.on('data', (parte) => { saida += parte; });
    const prazo = setTimeout(() => {
      saida += `\n[rodar-testes] passou de ${PRAZO_POR_ARQUIVO_MS / 1000} s: encerrado.\n`;
      filho.kill('SIGKILL');
    }, PRAZO_POR_ARQUIVO_MS);
    filho.on('close', (codigo, sinal) => {
      clearTimeout(prazo);
      // O resumo do reporter `spec` fica no fim da saída: vale a última linha "ℹ tests N".
      const conta = (rotulo) => Number([...saida.matchAll(new RegExp(`^ℹ ${rotulo} (\\d+)$`, 'gm'))].at(-1)?.[1] ?? 0);
      const r = {
        ...item, vaga, ms: performance.now() - inicio, codigo: codigo ?? sinal, saida,
        testes: conta('tests'), pass: conta('pass'), fail: conta('fail'), cancelled: conta('cancelled'), skipped: conta('skipped') + conta('todo'),
      };
      // Nenhum teste contado também é falha: o resumo do reporter mudou de formato, e a contagem deixou de valer. (Um
      // arquivo que não carrega já sai como falha, e um sem `test()` conta como um teste, igual ao `npm run`.)
      r.ok = codigo === 0 && r.fail === 0 && r.cancelled === 0 && r.testes > 0;
      pronto(r);
    });
  });
}

const inicioGeral = performance.now();
const resultados = [];
let proximo = 0;
await Promise.all(Array.from({ length: vagas }, async (_, vaga) => {
  while (proximo < fila.length) {
    const item = fila[proximo++];
    if (bancos.length > 0) {
      await noServidor(bancos[vaga], [
        'DROP DATABASE IF EXISTS studoo_local WITH (FORCE)',
        'CREATE DATABASE studoo_local TEMPLATE studoo_modelo',
      ]);
    }
    const r = await rodar(item, vaga);
    resultados.push(r);
    const segundos = (r.ms / 1000).toFixed(1).padStart(5);
    // A saída de cada arquivo fica num grupo recolhido do log; a de um arquivo que falhou fica aberta.
    if (r.ok && !process.env.GITHUB_ACTIONS) {
      console.log(`✔ ${segundos} s  ${String(r.testes).padStart(3)} testes  ${r.arquivo}`);
    } else if (r.ok) {
      console.log(`::group::✔ ${segundos} s  ${String(r.testes).padStart(3)} testes  ${r.arquivo}`);
      console.log(r.saida.trimEnd());
      console.log('::endgroup::');
    } else {
      console.log(`::error title=${r.arquivo}::${r.arquivo} falhou (${r.script}, saída ${r.codigo})`);
      console.log(`✖ ${segundos} s  ${r.arquivo}`);
      console.log(r.saida.trimEnd());
    }
  }
}));
const totalS = (performance.now() - inicioGeral) / 1000;

const soma = (lista, campo) => lista.reduce((t, r) => t + r[campo], 0);
const contagem = (lista) => ({ arquivos: lista.length, testes: soma(lista, 'testes'), pass: soma(lista, 'pass'), fail: soma(lista, 'fail'), skipped: soma(lista, 'skipped') });
const falhas = resultados.filter((r) => !r.ok);
const porScript = suite.scripts.map((nome) => ({ nome, ...contagem(resultados.filter((r) => r.script === nome)) }));
const total = contagem(resultados);

console.log(`\n${suite.titulo}: ${total.testes} testes em ${total.arquivos} arquivos (${total.pass} passaram, ${total.fail} falharam, ${total.skipped} pulados), ${totalS.toFixed(1)} s com ${vagas} em paralelo.`);
for (const s of porScript) console.log(`  ${s.nome.padEnd(24)} ${String(s.arquivos).padStart(3)} arquivos ${String(s.testes).padStart(5)} testes ${String(s.fail).padStart(3)} falhas`);
console.log('Mais lentos:');
for (const r of [...resultados].sort((a, b) => b.ms - a.ms).slice(0, 8)) console.log(`  ${(r.ms / 1000).toFixed(1).padStart(5)} s  ${r.arquivo}`);
if (falhas.length > 0) console.log(`\nFalharam: ${falhas.map((r) => r.arquivo).join(', ')}`);

if (process.env.GITHUB_STEP_SUMMARY) {
  const linhas = [
    `### ${suite.titulo}: ${total.testes} testes, ${total.fail} falhas, ${totalS.toFixed(0)} s`,
    '', '| Script | Arquivos | Testes | Passaram | Falharam | Pulados |', '|---|---:|---:|---:|---:|---:|',
    ...porScript.map((s) => `| \`${s.nome}\` | ${s.arquivos} | ${s.testes} | ${s.pass} | ${s.fail} | ${s.skipped} |`),
    `| **Total** | ${total.arquivos} | ${total.testes} | ${total.pass} | ${total.fail} | ${total.skipped} |`,
    '', ...(falhas.length > 0 ? [`Falharam: ${falhas.map((r) => `\`${r.arquivo}\``).join(', ')}`, ''] : []),
  ];
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${linhas.join('\n')}\n`);
}
process.exitCode = falhas.length > 0 ? 1 : 0;
