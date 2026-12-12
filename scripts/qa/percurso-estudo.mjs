// Regressões de navegador da #321. Rodar na bancada local descrita em LEIA-ME.md.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { after, before, test } from 'node:test';

const require = createRequire(import.meta.url);
const { chromium } = require(resolve('.studoo-local/navegador-qa/node_modules/playwright-core'));
const origem = new URL(process.env.QA_BASE ?? 'http://localhost:3000');
assert.ok(['localhost', '127.0.0.1'].includes(origem.hostname), 'Use a bancada local.');
const base = origem.origin;
const saida = process.env.QA_OUT;
const assunto = 'Função quadrática para Enem';
const tamanhos = [[360, 640], [375, 667], [360, 800], [390, 844]];
const botao = (pagina, name) => pagina.getByRole('button', { name });
const clicar = (pagina, name) => botao(pagina, name).click();
let navegador;

before(async () => {
  if (saida) await mkdir(saida, { recursive: true });
  navegador = await chromium.launch({ executablePath: process.env.STUDOO_CHROMIUM });
});
after(async () => navegador?.close());

async function captura(pagina, nome) {
  if (!saida) return;
  const { width, height } = pagina.viewportSize();
  await pagina.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await pagina.screenshot({ path: resolve(saida, `${nome}-${width}x${height}.png`) });
}

async function abrir(t, width, height, sessao = 'visitante') {
  const contexto = await navegador.newContext({
    viewport: { width, height }, isMobile: width < 768, hasTouch: width < 768,
    locale: 'pt-BR', reducedMotion: 'reduce',
  });
  t.after(() => contexto.close());
  await contexto.route('**/*', rota => new URL(rota.request().url()).origin === base ? rota.continue() : rota.abort());
  const config = await (await contexto.request.get(base + '/api/auth/config')).json();
  assert.equal(config.ia, 'falsa', 'O servidor de teste deve usar IA=falsa.');
  if (sessao) {
    const conta = sessao === 'piloto';
    const resposta = await contexto.request.post(base + (conta ? '/api/login' : '/api/visitante'), {
      headers: { Origin: base }, maxRedirects: 0,
      data: conta ? { email: process.env.STUDOO_EMAIL, senha: process.env.STUDOO_SENHA } : {},
    });
    assert.equal(resposta.status(), 200, 'A bancada deve oferecer a sessão de teste.');
  }
  const pagina = await contexto.newPage();
  pagina.setDefaultTimeout(10_000);
  const erros = [];
  pagina.on('pageerror', erro => erros.push(erro.message));
  t.after(() => assert.deepEqual(erros, []));
  await pagina.goto(base + (sessao ? '/?tela=nova' : '/login'));
  await pagina.locator(sessao ? '#objetivo' : '#senha').waitFor();
  await pagina.evaluate(() => document.fonts.ready);
  return pagina;
}

// Medir sem clicar e sem chamar scrollIntoView. Um elemento no DOM pode estar atrás da barra.
async function conferirVisivel(alvo) {
  const medidas = await alvo.evaluate(elemento => {
    const r = elemento.getBoundingClientRect();
    const barra = document.querySelector('.navegacao-mobile')?.getBoundingClientRect();
    const limite = barra?.height ? Math.min(innerHeight, barra.top) : innerHeight;
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const pontos = [[x, y], [r.left + 10, y], [r.right - 10, y], [x, r.top + 6], [x, r.bottom - 6]];
    return {
      altura: r.height, visivel: Math.max(0, Math.min(limite, r.bottom) - Math.max(0, r.top)),
      topo: r.top, fim: r.bottom, limite, x, y,
      livre: pontos.every(([px, py]) => elemento.contains(document.elementFromPoint(px, py))),
    };
  });
  assert.equal(medidas.visivel, medidas.altura, JSON.stringify(medidas));
  assert.ok(medidas.livre, JSON.stringify(medidas));
  return medidas;
}

for (const [largura, altura] of tamanhos) {
  test(`Nova trilha em ${largura}×${altura} mostra a ação inteira antes de rolar`, async t => {
    const p = await abrir(t, largura, altura);
    await p.locator('#objetivo').fill(assunto);
    await p.locator('#objetivo').blur();
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.locator('.navegacao-mobile').waitFor();
    await p.waitForTimeout(300);
    await captura(p, 'criar');
    assert.equal(await p.evaluate(() => scrollY), 0);
    const m = await conferirVisivel(p.locator('.pedido-criar'));
    assert.ok(m.altura >= 56);
    await p.touchscreen.tap(m.x, m.y);
    await p.getByText(/Por onde começamos/i).waitFor();
    assert.equal(await botao(p, /Pular perguntas/).count(), 1);
  });
}

async function selecionarMaterial(p, arquivo) {
  await clicar(p, /Usar foto do caderno ou arquivo/);
  if (arquivo) await p.locator('.pedido-material input[type=file]').first().setInputFiles(arquivo);
  else await clicar(p, /Experimentar com frações/);
  await p.locator('.estudio-pagina-card').first().waitFor();
}

async function propor(p) {
  await clicar(p, /Criar trilha deste material/);
  await botao(p, /Ajustar pedido/).waitFor();
}

const csv = {
  name: 'fracoes.csv', mimeType: 'text/csv',
  buffer: Buffer.from('Receita,Porções,Quantidade de farinha em xícaras\nBolo,3,2\nTorta,2,4\nPão,6,3\nBiscoitos,5,8\n'),
};
for (const [tipo, arquivo] of [
  ['exemplo', null],
  ['csv', csv],
  ['pdf', resolve('public/landing/regra-dos-tercos.pdf')],
  ['foto com leitura simulada', resolve('public/landing/stu-caderno-480.webp')],
]) {
  const piloto = tipo === 'csv' && Boolean(process.env.STUDOO_EMAIL && process.env.STUDOO_SENHA);
  test(`Ajustar duas vezes mantém páginas e objetivo sem reenviar o material de ${tipo}`, async t => {
    const p = tipo === 'csv' ? await abrir(t, 1366, 768, piloto ? 'piloto' : 'visitante') : await abrir(t, 360, 800);
    const leituras = [];
    const propostas = [];
    p.on('request', req => {
      if (req.method() !== 'POST') return;
      const url = new URL(req.url()).pathname;
      if (/^\/api\/estudio\/materiais(?:\/demo)?$/.test(url)) leituras.push(url);
      if (/^\/api\/estudio\/materiais\/[^/]+\/proposta$/.test(url)) propostas.push([url, req.postDataJSON().objetivo]);
    });
    const objetivos = ['Entender as partes de uma fração', 'Comparar frações equivalentes'];
    if (tipo.startsWith('foto')) {
      // IA falsa não transcreve fotos. Usar a leitura de demonstração da própria sessão para as duas propostas.
      await p.route('**/api/estudio/materiais', async rota => {
        const { nome, tipo, base64 } = rota.request().postDataJSON();
        assert.equal(tipo, 'image/webp');
        assert.ok(base64.length);
        const demo = await p.request.post(base + '/api/estudio/materiais/demo', { headers: { Origin: base }, data: {} });
        await rota.fulfill({ response: demo, json: { ...await demo.json(), nome } });
      });
    }
    await p.locator('#objetivo').fill(objetivos[0]);
    await selecionarMaterial(p, arquivo);
    const ler = () => p.locator('.pedido-material h3, .estudio-pagina-card').allTextContents();
    const original = await ler();
    assert.ok(original.length >= 2);
    const campo = p.locator('.pedido-material textarea');
    for (const [indice, objetivo] of objetivos.entries()) {
      await campo.fill(objetivo);
      await captura(p, `${tipo}-antes-${indice}`);
      await propor(p);
      await clicar(p, /Ajustar pedido/);
      await campo.waitFor();
      assert.equal(await campo.inputValue(), objetivo);
      assert.deepEqual(await ler(), original);
      await campo.blur();
      await captura(p, `${tipo}-ajuste-${indice}`);
    }
    assert.equal(leituras.length, 1);
    assert.deepEqual(propostas.map(([, texto]) => texto), objetivos);
    assert.equal(propostas[0][0], propostas[1][0]);
    await clicar(p, /Remover material/);
    await botao(p, /Escolher arquivo/).waitFor();
    assert.equal(await p.locator('.estudio-pagina-card').count(), 0);
  });
}

test('Material indisponível libera o seletor e preserva o objetivo', async t => {
  const p = await abrir(t, 360, 800);
  const leitura = p.waitForResponse(r => r.url().endsWith('/api/estudio/materiais/demo'));
  await selecionarMaterial(p);
  const { id } = await (await leitura).json();
  const campo = p.locator('.pedido-material textarea');
  await campo.fill(assunto);
  const remocao = await p.request.delete(base + '/api/estudio/materiais/' + id, { headers: { Origin: base } });
  assert.ok(remocao.ok());
  await clicar(p, /Criar trilha deste material/);
  await p.getByText(/Esta leitura não está mais disponível/).waitFor();
  await botao(p, /Escolher arquivo/).waitFor();
  assert.equal(await campo.inputValue(), assunto);
  assert.equal(await p.locator('.estudio-pagina-card').count(), 0);
});

async function avancar(p, etapa) {
  const alvo = p.locator(`.aula-barra[aria-valuenow="${etapa}"]`);
  for (let i = 0; i < 8 && !await alvo.isVisible(); i++) {
    await clicar(p, /^(Continuar lendo|Avançar|Ver exemplo|Ir para o exercício|Ir para o desafio|Continuar)$/);
    await p.waitForTimeout(200);
  }
  await alvo.waitFor();
}

async function responder(p, alternativa) {
  await p.locator('.opcoes label').filter({ has: p.getByRole('radio', { name: alternativa, exact: true }) }).click();
  await clicar(p, /^Verificar$/);
}

async function iniciarAula(p) {
  await selecionarMaterial(p);
  await propor(p);
  await clicar(p, /Começar a lição 1/);
  await p.locator('.painel--aula').waitFor();
  await p.waitForURL(url => url.searchParams.has('trilha') && url.searchParams.has('licao'));
  return new URL(p.url());
}

for (const recarga of [0, 1, 2, 3, 4]) {
  const reforco = recarga === 2;
  test(`Conclusão estável ${recarga ? 'com recarga na etapa ' + recarga : 'sem recarga'}${reforco ? ' e reforço' : ''}`, async t => {
    const p = recarga === 1 || recarga === 4 ? await abrir(t, 390, 844) : await abrir(t, 360, 800);
    const url = await iniciarAula(p);
    let conclusoes = 0;
    p.on('request', r => { if (r.method() === 'POST' && r.url().endsWith('/concluir')) conclusoes++; });
    for (const etapa of [1, 2, 3, 4]) {
      await avancar(p, etapa);
      if (recarga === etapa) {
        await p.reload();
        await p.locator(`.aula-barra[aria-valuenow="${etapa}"]`).waitFor();
        assert.equal(p.url(), url.href);
      }
      if (etapa !== 3) continue;
      await captura(p, `percurso-${recarga}-aula`);
      if (reforco) {
        await responder(p, '3');
        await clicar(p, /Ver outro jeito de entender/);
        await clicar(p, /Ver exemplo/);
        await clicar(p, /Ir para o desafio/);
        await responder(p, '6');
        await clicar(p, /Voltar ao exercício/);
      }
      await responder(p, '8');
      await clicar(p, /^Continuar$/);
    }
    const explicacao = p.locator('#ensino-texto');
    const envio = botao(p, /^Enviar minha explicação$/);
    await explicacao.fill('  ' + 'x'.repeat(19) + '  ');
    assert.ok(await envio.isDisabled());
    await explicacao.fill('x'.repeat(20));
    assert.ok(await envio.isEnabled());
    await explicacao.fill('O denominador conta o total de partes iguais e o numerador as escolhidas.');
    await p.waitForTimeout(300);
    const enviar = await conferirVisivel(envio);
    const pular = await conferirVisivel(botao(p, /^Pular e concluir$/));
    assert.ok(enviar.fim <= pular.topo);
    await captura(p, `percurso-${recarga}-ensino`);
    if (reforco) {
      const antes = await explicacao.inputValue();
      await p.route('**/api/estudio/licoes/*/ensinar', rota => rota.fulfill({
        status: 503, json: { codigo: 'ia_indisponivel' },
      }), { times: 1 });
      await envio.click();
      await p.locator('#ensino-formulario textarea:enabled').waitFor();
      assert.equal(await explicacao.inputValue(), antes);
      await conferirVisivel(envio);
    }
    await envio.click();
    await clicar(p, /^Concluir lição$/);
    await botao(p, /Ir para a próxima lição/).waitFor();
    // A regressão ocorria em popstate, depois de o resumo já ter aparecido.
    await p.waitForTimeout(750);
    assert.ok(await botao(p, /Ir para a próxima lição/).isVisible());
    assert.ok(await botao(p, /Voltar à trilha/).isVisible());
    assert.equal(conclusoes, 1);
    const plano = await (await p.request.get(base + '/api/aprendizado/planos/' + url.searchParams.get('trilha'))).json();
    assert.equal(plano.progresso.concluidas, 1);
    await captura(p, `percurso-${recarga}-resumo`);
    if (recarga === 0) {
      await clicar(p, /Ir para a próxima lição/);
      await p.waitForURL(u => u.searchParams.get('licao') === plano.fluxos[0].licoes[1].id);
      await p.locator('.aula-fechar').click();
    } else await clicar(p, /Voltar à trilha/);
    await p.locator('.caminho-no__alvo').first().waitFor();
    assert.equal(new URL(p.url()).searchParams.get('licao'), null);
    assert.equal(conclusoes, 1);
    await captura(p, `percurso-${recarga}-mapa`);
  });
}

test('Ensine ao Stu sem material também mostra o envio antes de pular', async t => {
  const p = await abrir(t, 390, 844);
  await p.locator('#objetivo').fill('Frações');
  await p.locator('.pedido-criar').click();
  await clicar(p, /Pular perguntas/);
  await clicar(p, /Começar a lição 1/);
  await p.locator('.painel--aula').waitFor();
  await avancar(p, 3);
  await responder(p, 'Em quantas partes iguais o inteiro foi dividido');
  await clicar(p, /^Continuar$/);
  await p.locator('#resposta').fill('5');
  await clicar(p, /^Verificar$/);
  await clicar(p, /^Continuar$/);
  await p.locator('#ensino-texto').fill('Em dois quintos, dividi a barra em cinco pedaços iguais e pintei dois.');
  const enviar = await conferirVisivel(botao(p, /^Enviar minha explicação$/));
  const pular = await conferirVisivel(botao(p, /^Pular e concluir$/));
  assert.ok(enviar.fim <= pular.topo);
  await captura(p, 'ensino-sem-material');
  await clicar(p, /^Enviar minha explicação$/);
  await botao(p, /^Concluir lição$/).waitFor();
});

test('A URL identifica a aula e Voltar, Cancelar, Avançar e X preservam a etapa', async t => {
  const p = await abrir(t, 390, 844);
  const url = await iniciarAula(p);
  await avancar(p, 2);
  const outra = await p.context().newPage();
  await outra.goto(url.href);
  await outra.locator('.painel--aula').waitFor();
  assert.equal(await outra.locator('.aula-titulo-topo').innerText(), await p.locator('.aula-titulo-topo').innerText());
  const errada = new URL(url);
  errada.searchParams.set('licao', 'licao-inexistente');
  await outra.goto(errada.href);
  await outra.getByText(/Não foi possível abrir essa lição/).first().waitFor();
  await outra.close();
  await p.goBack();
  await clicar(p, /^Cancelar$/);
  await p.waitForURL(url.href);
  await p.locator('.aula-barra[aria-valuenow="2"]').waitFor();
  await p.goBack();
  await clicar(p, /^Sair$/);
  await p.locator('.caminho-no__alvo').first().waitFor();
  await p.goForward();
  await p.locator('.aula-barra[aria-valuenow="2"]').waitFor();
  await p.locator('.aula-fechar').click();
  await p.locator('.caminho-no__alvo').first().waitFor();
});

test('Retomar pelo mapa, concluir as três lições e abrir o encerramento da trilha', async t => {
  const p = await abrir(t, 390, 844);
  const url = await iniciarAula(p);
  await avancar(p, 2);
  await p.locator('.aula-fechar').click();
  await p.locator('.caminho-no[data-estado="atual"] .caminho-no__alvo').click();
  await p.locator('.aula-barra[aria-valuenow="2"]').waitFor();
  for (const [i, correta] of ['8', '4/6', '5/7'].entries()) {
    await avancar(p, 3);
    await responder(p, correta);
    await clicar(p, /^Continuar$/);
    await clicar(p, /Pular e concluir/);
    if (i !== 2) {
      await clicar(p, /Ir para a próxima lição/);
      await p.locator('.painel--aula').waitFor();
    }
  }
  await p.getByRole('heading', { name: /Trilha concluída!/ }).waitFor();
  const resposta = await p.request.get(base + '/api/aprendizado/planos/' + url.searchParams.get('trilha'));
  assert.equal((await resposta.json()).progresso.concluidas, 3);
  assert.equal(await botao(p, /Ir para a próxima lição/).count(), 0);
  await captura(p, 'encerramento');
});

for (const [largura, altura] of [[1366, 768], [1440, 900]]) {
  test(`Login sem rolagem em ${largura}×${altura}`, async t => {
    const p = await abrir(t, largura, altura, null);
    await botao(p, /Experimentar sem conta/).waitFor();
    await captura(p, 'entrada');
    // O botão de revelar a senha ocupa a ponta direita do campo de propósito.
    for (const seletor of ['#email', '.campo-senha', '.campo-senha__alternar', '.entrada-entrar button']) {
      await conferirVisivel(p.locator(seletor));
    }
    await p.locator('#senha').focus();
    await conferirVisivel(p.locator('.entrada-entrar button'));
    assert.equal(await p.evaluate(() => scrollY), 0);
    await p.locator('.campo-senha__alternar').click();
    assert.equal(await p.locator('#senha').getAttribute('type'), 'text');
    await p.locator('#senha').press('Enter');
    await p.locator('#email-erro').waitFor();
    await p.locator('#senha-erro').waitFor();
    assert.ok(await p.locator('#email:focus').count());
  });
}

for (const tecla of ['Control', 'Meta']) {
  test(`${tecla}+Enter abre o diagnóstico e Enter sozinho mantém a quebra de linha`, async t => {
    const p = await abrir(t, 1366, 768);
    const campo = p.locator('#objetivo');
    await campo.fill('a');
    await campo.press(tecla + '+Enter');
    await p.locator('#objetivo-erro').waitFor();
    await campo.fill('Fotossíntese');
    await campo.press('Enter');
    assert.equal(await campo.inputValue(), 'Fotossíntese\n');
    await campo.press('Tab');
    await p.keyboard.press('Tab');
    assert.ok(await p.locator('.pedido-criar:focus-visible').count());
    const ideias = p.locator('.pedido-fita__volta:not([inert]) button');
    const total = await ideias.count();
    assert.ok(total > 0);
    for (let i = 0; i < total; i++) {
      await p.keyboard.press('Tab');
      assert.ok(await ideias.nth(i).evaluate(el => el.matches(':focus-visible')));
    }
    for (let i = 0; i < total; i++) await p.keyboard.press('Shift+Tab');
    await p.keyboard.press('Shift+Tab');
    await p.keyboard.press('Shift+Tab');
    assert.ok(await campo.evaluate(e => e === document.activeElement));
    await campo.press(tecla + '+Enter');
    await p.getByText(/Por onde começamos/i).waitFor();
    assert.equal(await botao(p, /Pular perguntas/).count(), 1);
  });
}
