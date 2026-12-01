import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { trechosDoLetreiro } from '../packages/contratos/src/fita-letreiro.ts';

const ler = (arquivo) => readFileSync(new URL(`../${arquivo}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

// Fita (docs/ui/DIRECAO-FITA.md): paridade web/app do diagnóstico e do aviso de criação em curso.
test('diagnóstico: o pedido num bilhete, com o convite depois do picote só na abertura, na web e no app', () => {
  const web = ler('src/app/diagnostico.tsx');
  assert.match(web, /<div className="bilhete diagnostico-bilhete">\n\s*<p className="diagnostico-pedido">/);
  assert.match(web, /\{!passo && <><div className="picote" aria-hidden="true" \/><p className="diagnostico-convite">/);
  const app = ler('apps/mobile/src/diagnostico.tsx');
  assert.match(app, /<Bilhete estiloFora=\{s\.bilhete\}>\n\s*<View style=\{s\.pedido\}>\n\s*<Olho>\{mensagens\.pedido\.seuPedido\}<\/Olho>/);
  assert.match(app, /\{!passo && <>\n\s*<Picote \/>/);
});

test('criações em curso: a faixa segue o estado no app como na web (pronta ok, falha erro, o resto neutro)', () => {
  const web = ler('src/app/criacao-textos.ts');
  assert.match(web, /pedidoNaoChegou, tom: 'erro'/);
  assert.match(web, /trilhaPronta, anuncio: t\.anuncioTrilhaPronta, tom: 'ok'/);
  const app = ler('apps/mobile/src/acompanhar-criacao.tsx');
  assert.match(app, /const tom = acao\.tipo === 'abrir' \? 'ok' : acao\.tipo === 'consultar' \|\| acao\.tipo === 'entrar' \? 'neutro' : 'erro';/);
  assert.match(app, /cartaoErro: \{ borderLeftColor: '#F0B5BE' \}/);
  assert.match(app, /cartaoOk: \{ borderLeftColor: '#34D399' \}/);
  const css = ler('src/app/fita-pedido.css');
  assert.match(css, /\.criacao-aviso\[data-tom='erro'\] \{[^}]*border-left-color: #f0b5be/);
  assert.match(css, /\.criacao-aviso\[data-tom='ok'\] \{[^}]*border-left-color: #34d399/);
});

// Revisão da Garça (28/11): na montagem, a impressora troca só a pele do mapa. As lições impressas seguem consultáveis
// (botão que abre o resumo) e a tela acompanha a lição nova, com "Ver a lição nova", na web e no app.
test('impressora: cada lição impressa é um botão com o resumo, e a área acompanha a lição nova', () => {
  const web = ler('src/app/impressora.tsx');
  assert.doesNotMatch(web, /impressora__maquina" aria-hidden/, 'o papel não sai do leitor de tela');
  assert.match(web, /<button type="button" className="impressora__item" aria-expanded=\{mostrar\}/);
  assert.match(web, /\{linha\.resumo \|\| mensagens\.licao\.audio\.previaAbre\}/);
  assert.match(web, /<div className="impressora__item" aria-hidden="true">/, 'a da vez só entra quando sai inteira');
  assert.match(web, /className="previa-seguir" onClick=\{voltarAAcompanhar\}/);
  assert.match(web, /consulta\.addEventListener\('change', atualizar\)/, 'movimento reduzido ligado no meio para o relógio');
  const previa = ler('src/app/previa-trilha.tsx');
  assert.match(previa, /\{proposta && !acompanhando && !ocupado && nos\.length > 0 && !trofeuAVista && \(/, 'o atalho do mapa só na proposta');
  const app = ler('apps/mobile/src/fita-criacao.tsx');
  assert.match(app, /accessibilityRole="button" accessibilityState=\{\{ expanded: aberta \}\}/);
  assert.match(app, /aoMedirLinha\(indice, topo, topo \+ linha\.altura\)/);
  const estudo = ler('apps/mobile/src/estudo.tsx');
  assert.match(estudo, /<ImpressoraDaCriacao fluxos=\{geracao\.fluxos\} completa=\{proposta !== null\} aoMedirLinha=\{aoMedirLinha\} \/>/);
  assert.match(estudo, /if \(ultimaImpressa\.current\) rolarAteLicao\(ultimaImpressa\.current\);/);
});

// Regra do Miguel (28/11, protótipo primeiro): como o s1-b e a web, as fitas vêm antes de "Montar minha trilha" (a ordem de foco
// segue a visual) e a fala do Stu nas ideias é só do leitor de tela (região viva).
test('pedido no app: as fitas antes da ação principal, a fala só no leitor, e as fitas saem de cena com o material aberto', () => {
  const estudo = ler('apps/mobile/src/estudo.tsx');
  const criar = estudo.indexOf('testID="gerar-trilha"');
  const fitas = estudo.indexOf("{modo === 'ideia' && <FitasDeIdeias");
  assert.ok(fitas > 0 && criar > fitas);
  assert.match(estudo, /accessibilityLiveRegion="polite" style=\{\[estudoEstilos\.pedidoFala, modo === 'material' \? estudoEstilos\.pedidoFalaMaterial : estudoEstilos\.pedidoFalaOculta\]\}/);
});

// Pedido do Miguel (28/11): o rodapé de links soltos em azul virou "Outros caminhos", web e app iguais, sem mudar texto nem ação.
test('rodapé do pedido: olho "Outros caminhos", bilhetes-faixa e "Ver como funciona" no botão de texto comum', () => {
  const pedido = ler('src/app/pedido.tsx');
  const css = ler('src/app/fita-pedido.css');
  assert.match(pedido, /\{porLink && <h2 className="pedido-outros">\{mensagens\.pedido\.outrosCaminhos\}<\/h2>\}\s*\{porLink\}/);
  assert.match(pedido, /<Botao variante="texto" className="pedido-como" onClick=\{comoFunciona\}>/);
  assert.match(css, /\.pedido-novo > \.por-link__abrir \{[^}]*min-height: 58px;[^}]*border: 2px solid var\(--tinta\);[^}]*box-shadow: 0 4px 0 var\(--tinta\);/);
  assert.match(css, /\.pedido-novo > \.por-link__abrir::after \{ content: '→' \/ '';/, 'a seta é só desenho para o leitor de tela');
  assert.match(css, /prefers-reduced-motion: no-preference\) \{\s*\.estudo\[data-direcao='clareza'\] \.pedido-novo > :is\(\.pedido-outros, \.por-link__abrir, \.pedido-como\)/);
  const app = ler('apps/mobile/src/estudo.tsx');
  assert.match(app, /\{porLink && <Sobe><Olho[^>]*>\{mensagens\.pedido\.outrosCaminhos\}<\/Olho><\/Sobe>\}/);
  assert.match(app, /<Botao variante="texto" rotulo=\{mensagens\.inicio\.saberMais\} testID="como-funciona" desativado=\{ocupado\} acao=\{comoFunciona\} \/>/);
  assert.match(ler('apps/mobile/src/social.tsx'), /<FaixaDeCaminho testID="por-link-abrir" icone="compartilhar" rotulo=\{m\.porLink\} desativado=\{ocupadoFora\} acao=\{\(\) => setAberto\(true\)\}/);
  assert.match(ler('apps/mobile/src/comunidade.tsx'), /<FaixaDeCaminho testID="ir-ao-explorar" icone="bussola" rotulo=\{c\.irAoExplorar\} desativado=\{ocupado\} acao=\{acao\}/);
  const faixa = ler('apps/mobile/src/fita-pedido.tsx');
  assert.match(faixa, /accessibilityLabel=\{rotulo\}/);
  assert.match(faixa, /caminho: \{[^}]*minHeight: 58/);
});

// Revisão final da Garça (28/11), antes do merge.
test('lição na web: "Tentar novamente" repete a correção ou a conclusão que falhou, e só a confirmação vencida volta ao exercício', () => {
  const estudo = ler('src/app/estudo.tsx');
  const aula = ler('src/app/aula.tsx');
  assert.match(estudo, /<Licao key=\{tela\.licao\.id\} licao=\{tela\.licao\} pendente=\{pendente\} erro=\{erro\}/, 'a lição recebe o código, não o cartão que recarrega a lista');
  assert.match(estudo, /return resultado\.codigo;\n  \}\n\n  function sair\(/);
  assert.match(aula, /ultimaOperacao\.current = 'avaliar';\n\s*const resultado = await avaliar\(resposta, indice\)/);
  assert.match(aula, /ultimaOperacao\.current = 'concluir';\n\s*const conclusao = await concluir\(/);
  assert.match(aula, /if \(conclusao !== 'avaliacao_invalida'\) return;/);
  assert.match(aula, /function repetir\(\) \{\n\s*if \(ultimaOperacao\.current === 'concluir'\) void avancar\(\);\n\s*else formulario\.current\?\.requestSubmit\(\);/);
  assert.match(aula, /\{erro && <EstadoErro codigo=\{erro\}><Botao variante="secundario" disabled=\{ocupado\} onClick=\{repetir\}>\{mensagens\.tentarNovamente\}<\/Botao><\/EstadoErro>\}/);
});

test('geração no app: com movimento reduzido, a fila entrega todas as lições na hora e para os relógios', () => {
  const estudo = ler('apps/mobile/src/estudo.tsx');
  const fila = estudo.slice(estudo.indexOf('function useFilaDaGeracao'), estudo.indexOf('function GeracaoAoVivo'));
  assert.match(fila, /const imediato = useMovimentoReduzido\(\) !== false;/);
  assert.match(fila, /if \(!imediato\) return;\n\s*relogios\.current\.forEach\(clearTimeout\);\n\s*relogios\.current = \[\];\n\s*setMostrados\(nos\.length\);/);
  assert.match(fila, /if \(imediato \|\| mostrados >= nos\.length\) return;/);
  assert.match(fila, /return imediato \? \{ mostrados: nos\.length, contados: nos\.length \} : \{ mostrados, contados \};/);
});

test('impressora da web: focar ou abrir uma linha impressa pausa o acompanhamento até a pílula retomar', () => {
  const impressora = ler('src/app/impressora.tsx');
  assert.match(impressora, /onFocus=\{pausarParaLer\}\n\s*onClick=\{\(\) => \{ pausarParaLer\(\); setAberta/);
  assert.match(impressora, /function pausarParaLer\(\) \{\n\s*lendoUmaLinha\.current = true;\n\s*cancelarRolagem\.current\?\.\(\);\n\s*setAcompanhando\(false\);/);
  assert.match(impressora, /if \(lendoUmaLinha\.current\) return;/, 'rolar até o fim não retoma uma pausa de leitura');
  assert.match(impressora, /function voltarAAcompanhar\(\) \{\n\s*lendoUmaLinha\.current = false;/);
  assert.match(impressora, /avisarEstado\.current\?\.\(\{ terminou, lendo: !acompanhando \}\)/);
});

test('pedido: a fala do Stu segue montada no modo ideia em janela baixa, só fora da vista (web e app)', () => {
  const css = ler('src/app/pedido.css');
  const baixa = css.slice(css.indexOf('@media (max-width: 767px) and (max-height: 700px)'));
  assert.doesNotMatch(baixa.slice(0, baixa.indexOf('\n}')), /pedido-heroi__fala \{ display: none; \}/);
  assert.match(baixa, /\.pedido-novo\[data-modo='ideia'\] \.pedido-heroi__fala \{\n\s*position: absolute; width: 1px; height: 1px;[^}]*clip-path: inset\(50%\);/);
  assert.match(ler('apps/mobile/src/estudo.tsx'), /\{!recusado && \(modo === 'ideia' \|\| !baixa\) && <Text accessibilityLiveRegion="polite"/);
});

test('pedido no app: a fita amarela vem antes da azul (ordem de leitura da web), com a azul por baixo pelo zIndex', () => {
  const fitas = ler('apps/mobile/src/fita-pedido.tsx');
  const amarela = fitas.indexOf('<Fita cor="amarela"');
  const azul = fitas.indexOf('<Fita cor="azul"');
  assert.ok(amarela > 0 && azul > amarela);
  assert.match(fitas, /zIndex: azul \? 1 : 2/);
  assert.match(fitas, /focusable=\{!oculta && !desativada\} tabIndex=\{oculta \|\| desativada \? -1 : 0\}/);
  assert.match(fitas, /if \(!largura \|\| parada\.current \|\| foco !== null\) return;/, 'a fita não anda enquanto a ideia tem foco');
  assert.match(fitas, /scrollTo\(\{ x: deslocamento, animated: false \}\)/, 'na fita com movimento reduzido a ideia entra sem animação');
});

test('prévia na web: a impressora só dá lugar ao mapa depois da última linha e de quem está lendo retomar; "Começar" já vem com a proposta', () => {
  const previa = ler('src/app/previa-trilha.tsx');
  assert.match(previa, /const imprimindo = !proposta \|\| \(montouImprimindo && \(!impressora\.terminou \|\| impressora\.lendo\)\);/);
  assert.match(previa, /\{imprimindo && <Impressora fluxos=\{geracao\.fluxos\} completa=\{!!proposta\} aoImprimir=\{imprimiu\} aoMudarEstado=\{setImpressora\}/);
  assert.match(previa, /className="previa-mapa" hidden=\{imprimindo\}/);
  assert.match(previa, /if \(proposta && imprimindo\) return;\n\s*if \(proposta\) \{/, 'o foco vai a "Começar" só quando o mapa aparece');
  assert.match(previa, /\n\s*<span className="somente-leitor" role="status">\{licaoAnunciada\}<\/span>/, 'a região viva não sai na troca');
  assert.match(previa, /const acaoPrincipal = proposta && /, 'a ação de começar depende só da proposta');
});

test('cada inscrição se lê da esquerda para a direita, inclusive no trecho de volta', () => {
  const nos = [{ x: 10, y: 30 }, { x: 70, y: 130 }, { x: 15, y: 230 }];
  assert.deepEqual(trechosDoLetreiro(nos, { x: 45, y: 330 }, []).map(t => t.d), [
    'M10 30C10 80 70 80 70 130',
    'M15 230C15 180 70 180 70 130',
    'M15 230C15 280 45 280 45 330',
  ]);
  assert.deepEqual(trechosDoLetreiro([nos[0]], null, []), []);
});

test('a animação do bilhete da proposta mantém o fio na altura do nó e a linha mede o card inteiro', () => {
  const caminho = ler('apps/mobile/src/caminho.tsx');
  const fita = ler('apps/mobile/src/fita-trilha.tsx');
  const bilhete = fita.slice(fita.indexOf('export function BilheteDaFita'), fita.indexOf('const estilosBilhete'));
  // Um Entra em fluxo depois da lente somava a altura do nó à posição do bilhete, mesmo com movimento reduzido.
  assert.match(caminho, /\{comBilhete && \(\s*<BilheteDaFita /);
  assert.match(bilhete, /<Animated\.View[\s\S]*?style=\{\[estilosBilhete\.lugar, \{ left: esquerda, width: largura, opacity:/);
  assert.match(fita, /lugar: \{ position: 'absolute', top: TOPO_DO_BILHETE,/);
  assert.match(caminho, /TOPO_DO_BILHETE \+ alturaBilhete - lenteDoNo \+ 36/);
});

test('o letreiro reserva espaço para os dois nós e some quando nem a primeira palavra cabe', () => {
  const pontos = [{ x: 0, y: 0 }, { x: 160, y: 120 }, { x: 0, y: 240 }];
  const trechos = trechosDoLetreiro(pontos, null, ['Porcentagem como partes de 100', 'Fração']);
  assert.deepEqual(trechos.map(t => t.titulo), ['', 'FRAÇÃO']);
  const dez = trechosDoLetreiro([{ x: 0, y: 0 }, { x: 200, y: 0 }], null, ['Equações em duas etapas'])[0].titulo;
  assert.equal(dez, 'EQUAÇÕES…');
});

test('o letreiro só mostra palavras inteiras e some quando não cabem 6 letras', () => {
  const oito = (titulo) => trechosDoLetreiro([{ x: 0, y: 0 }, { x: 180, y: 0 }], null, [titulo])[0].titulo;
  assert.equal(oito('Sinal negativo'), 'SINAL…', 'sem o toco da palavra seguinte');
  assert.equal(oito('Regra: de três'), 'REGRA…', 'sem a pontuação antes das reticências');
  assert.equal(oito('Frações de 100'), 'FRAÇÕES…', 'a palavra termina bem no limite');
  assert.equal(oito('A relação entre'), '', 'sobraria só "A…": fica sem letreiro');
  assert.equal(oito('Igualdade'), '', 'nem a primeira palavra cabe: nunca "IGUALD…"');
  assert.equal(oito('Frações!'), 'FRAÇÕES!', 'cabe inteiro');
  const cinco = (titulo) => trechosDoLetreiro([{ x: 0, y: 0 }, { x: 150, y: 0 }], null, [titulo])[0].titulo;
  assert.equal(cinco('Soma'), 'SOMA');
  assert.equal(cinco('Frações'), '');
});
