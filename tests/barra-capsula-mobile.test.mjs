import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

// Barra de abas do app (spec 05; na Fita, protótipo B, 28/11: barra encostada): a geometria, o material, o texto ampliado, o
// fim da rolagem e as ações presas.
const ler = (arquivo) => readFile(new URL(`../apps/mobile/src/${arquivo}`, import.meta.url), 'utf8');
const [tela, transparencia, caminho, estudo, comunidade] = await Promise.all(['interface.tsx', 'transparencia.ts', 'caminho.tsx', 'estudo.tsx', 'comunidade.tsx'].map(ler));
const corpoDe = (fonte, inicio) => {
  const comeco = fonte.indexOf(inicio);
  assert.ok(comeco >= 0, `${inicio} não encontrado`);
  return fonte.slice(comeco, fonte.indexOf('\n}\n', comeco));
};
const navegacao = corpoDe(tela, 'function NavegacaoInferior');
const estilosDaNavegacao = tela.slice(tela.indexOf('const navegacaoEstilos = StyleSheet.create({'));
const numero = (fonte, expressao) => Number(fonte.match(expressao)?.[1]);

// Fita, protótipo B, 28/11: barra encostada. A cápsula flutuante (16 dos lados, 8 acima da área segura, raio 31, largura pelo
// rótulo) saiu: a barra encosta embaixo, de ponta a ponta, branca com o fio de 2,5 na tinta em cima, a área segura dentro e
// quatro colunas iguais, como `[data-d=b] .abas` do protótipo e `.navegacao-mobile` da web.
// As larguras dos rótulos medidas na Nunito 800 do projeto (Chromium) a 12 px e 15,6 px; o rótulo agora é 11 px em 700, então
// a conta abaixo, feita na proporção (11/12), fica do lado seguro (o 800 é mais largo que o 700).
const ROTULOS = {
  12: { 'Minhas trilhas': 81, 'Nova trilha': 63, Explorar: 49, Perfil: 32, palavras: { Minhas: 41, trilhas: 37, Nova: 29, trilha: 31 } },
  15.6: { 'Minhas trilhas': 104, 'Nova trilha': 81, Explorar: 63, Perfil: 40, palavras: { Minhas: 53, trilhas: 47, Nova: 38, trilha: 39 } },
};
const respiroLateral = numero(navegacao, /paddingLeft: Math\.max\((\d+), laterais\.esquerda\)/);
/** A coluna de cada aba: a largura da janela menos os respiros laterais, em quatro partes iguais. */
const coluna = (janela) => (janela - 2 * respiroLateral) / 4;
/** A maior largura que o rótulo pede: a palavra mais larga nos de duas palavras (quebram no espaço), o rótulo inteiro nos de uma. */
const pedido = (nome, px) => {
  const tabela = ROTULOS[px];
  const largura = nome.includes(' ') ? Math.max(...nome.split(' ').map((palavra) => tabela.palavras[palavra])) : tabela[nome];
  return largura * (11 / 12);
};
const QUATRO = ['Minhas trilhas', 'Nova trilha', 'Explorar', 'Perfil'];

test('geometria: encostada embaixo, de ponta a ponta, branca com o fio de 2,5 na tinta em cima e a área segura dentro', () => {
  assert.match(estilosDaNavegacao, /lugar: \{ position: 'absolute', left: 0, right: 0, bottom: 0 \}/);
  assert.match(estilosDaNavegacao, /capsula: \{ flexDirection: 'row', alignItems: 'stretch', paddingTop: 8, backgroundColor: '#FFFFFF',\s*borderTopWidth: 2\.5, borderTopColor: cores\.tinta \}/);
  // O respiro de baixo é a área segura, nunca menos de 8 (iPhone com barra de início: 34; Android com botões: 8).
  assert.match(navegacao, /<View testID="barra-de-baixo" accessibilityRole="tablist" style=\{\[navegacaoEstilos\.capsula, \{ paddingBottom: Math\.max\(8, fundo\), paddingLeft: Math\.max\(10, laterais\.esquerda\), paddingRight: Math\.max\(10, laterais\.direita\) \}\]\}/);
  assert.match(tela, /\{comBarra && <NavegacaoInferior fundo=\{fundoSeguro\} laterais=\{\{ esquerda: insets\.left, direita: insets\.right \}\} aoMedir=\{setAlturaBarra\} \/>\}/);
  // Só a barra recebe o toque: o lugar deixa passar para o conteúdo de trás.
  assert.match(navegacao, /collapsable=\{false\} pointerEvents="box-none"\n\s*style=\{navegacaoEstilos\.lugar\}>/);
  assert.doesNotMatch(tela, /baseDaCapsula/, 'a base da cápsula flutuante saiu');
});

// Fita, protótipo B, 28/11: barra encostada. Como a web (padding max(10px, env(safe-area-inset-left/right))), deitado as abas
// das pontas não ficam sob o entalhe; o toque vai pelos 8 de cima e de baixo, como o button::after da web.
test('área segura lateral: os respiros dos lados são max(10, área segura), como a web', () => {
  assert.match(tela, /<NavegacaoInferior fundo=\{fundoSeguro\} laterais=\{\{ esquerda: insets\.left, direita: insets\.right \}\}/);
  assert.match(navegacao, /paddingLeft: Math\.max\(10, laterais\.esquerda\), paddingRight: Math\.max\(10, laterais\.direita\)/);
  assert.match(navegacao, /const toque = \{ top: 8, bottom: 8, left: 0, right: 0 \};/);
});

test('abas: quatro colunas iguais de 54 de altura no mínimo, sem vão, e os rótulos cabem de 320 a 390', () => {
  assert.match(estilosDaNavegacao, /aba: \{ flex: 1, minWidth: 48, minHeight: 54, gap: 3, alignItems: 'center', justifyContent: 'flex-start' \}/);
  assert.match(estilosDaNavegacao, /abaUmaPalavra: \{ flexShrink: 0 \}/);
  assert.doesNotMatch(estilosDaNavegacao.slice(0, estilosDaNavegacao.indexOf('aba:')), /gap:/, 'sem vão entre as abas');
  assert.deepEqual([320, 360, 390].map((janela) => coluna(janela)), [75, 85, 92.5]);
  for (const janela of [320, 360, 390]) {
    for (const nome of QUATRO) assert.ok(pedido(nome, 12) <= coluna(janela), `${nome} cabe a ${janela}`);
  }
});

test('texto ampliado: até 1,3×, as de duas palavras em até duas linhas e as de uma inteiras (360 e 320 da spec 05)', () => {
  assert.match(navegacao, /<Text numberOfLines=\{umaPalavra \? 1 : 2\} maxFontSizeMultiplier=\{1\.3\}/);
  assert.doesNotMatch(navegacao, /adjustsFontSizeToFit/, 'nenhum rótulo encolhe');
  for (const janela of [320, 360]) {
    for (const nome of QUATRO) assert.ok(pedido(nome, 15.6) <= coluna(janela), `${nome} cabe (em até duas linhas) a ${janela} com 1,3×`);
  }
  // O ícone de 22 numa caixa de 44 × 30 e o rótulo 11/14 em 700 na tinta suave; a altura vem da medida (a barra cresce).
  assert.match(tela, /<Icone nome=\{icone\} tamanho=\{22\}/);
  assert.match(estilosDaNavegacao, /rotulo: \{ fontFamily: fontes\.corpo, fontSize: 11, lineHeight: 14, fontWeight: '700', color: cores\.tintaSuave, textAlign: 'center' \}/);
  assert.match(tela, /const zonaDaBarra = comBarra \? alturaBarra \|\| 64\.5 \+ Math\.max\(8, fundoSeguro\) : 0;/);
  assert.match(navegacao, /onLayout=\{\(evento: LayoutChangeEvent\) => aoMedir\(evento\.nativeEvent\.layout\.height\)\}/);
});

test('aba atual: a caixa do ícone em ouro com contorno na tinta, ícone em contorno (não cheio) e rótulo na tinta; ao pressionar, 0,9', () => {
  const indicador = corpoDe(tela, 'function IndicadorNavegacao');
  assert.match(estilosDaNavegacao, /iconeCaixa: \{ width: 44, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 2, borderColor: 'transparent' \}/);
  assert.match(estilosDaNavegacao, /iconeCaixaAtiva: \{ backgroundColor: cores\.ouro, borderColor: cores\.tinta \}/);
  assert.match(estilosDaNavegacao, /rotuloAtivo: \{ color: cores\.tinta \}/);
  assert.match(indicador, /cor=\{selecionado \? cores\.tinta : cores\.tintaSuave\} sistema \/>/);
  assert.doesNotMatch(indicador, /'cheio'/, 'o ícone da aba atual segue em contorno, sobre o ouro');
  assert.match(estilosDaNavegacao, /iconePressionado: \{ transform: \[\{ scale: 0\.9 \}\] \}/);
  assert.match(indicador, /pressionado && reduzir === false && navegacaoEstilos\.iconePressionado/);
  assert.doesNotMatch(navegacao, /opacity: 0\.7/);
});

// Fita (docs/ui/DIRECAO-FITA.md §2): a cápsula é papel, como na web. O vidro fica desligado pela chave FITA_SEM_VIDRO, e o
// caminho do vidro continua no código para voltar se a direção mudar.
test('material: na Fita, papel opaco com contorno de 2 e degrau de 4 na tinta; o vidro do iOS 26 fica atrás de FITA_SEM_VIDRO', () => {
  // Uma condição só escolhe o material, para a cápsula, para o bloco preso e para o testID que a automação lê.
  assert.match(corpoDe(tela, 'function useMaterialFlutuante'), /return FITA_SEM_VIDRO \? 'opaca' : VIDRO && vidroPermitido \? 'vidro' : 'opaca';/);
  assert.match(tela, /const FITA_SEM_VIDRO = true;/);
  const superficie = corpoDe(tela, 'function SuperficieFlutuante');
  assert.match(superficie, /if \(material === 'vidro'\) \{\n\s*return <GlassView glassEffectStyle="regular" colorScheme="light"/);
  assert.match(superficie, /<View style=\{\[estilo, estilos\.superficieOpaca, \{ borderRadius: raio \}\]\}/);
  assert.match(tela, /superficieOpaca: \{ backgroundColor: cores\.fundo, boxShadow: `0 0 0 2px \$\{cores\.tinta\}, 0 6px 0 0 \$\{cores\.tinta\}` \}/);
  // A preferência vem do sistema e acompanha a troca na hora; o vidro só com ela confirmada desligada (o comportamento,
  // com a consulta atrasada, a que falha e o evento, fica em tests/transparencia-mobile.test.mjs).
  assert.match(transparencia, /AccessibilityInfo\.addEventListener\('reduceTransparencyChanged'/);
  assert.match(transparencia, /useSyncExternalStore\(assinar, \(\) => preferencia === false, \(\) => false\)/);
});

test('fim da rolagem: a cápsula, a distância até a borda e mais 16; a ação presa e mais 12; o mapa pinta o fim por baixo', () => {
  assert.match(tela, /const reservaDaBarra = comBarra && !fimSobABarra \? zonaDaBarra \+ CAPSULA\.folgaDoFim \+ zonaDoPreso : 0;/);
  assert.match(tela, /const zonaDoPreso = rodapePreso \? CAPSULA\.acimaDaCapsula \+ alturaRodape : 0;/);
  assert.match(tela, /scrollIndicatorInsets=\{comBarra \? \{ bottom: sobreposicao \} : undefined\}/);
  // O conteúdo rola por baixo da cápsula em todas as plataformas (não só no vidro): a cápsula nunca fica no fluxo.
  assert.doesNotMatch(tela, /barraSobreposta/);
  assert.match(tela, /\{comBarra && <NavegacaoInferior fundo=\{fundoSeguro\} laterais=\{\{ esquerda: insets\.left, direita: insets\.right \}\} aoMedir=\{setAlturaBarra\} \/>\}/);
  // A reserva vem da Tela: o fim das telas da comunidade e do perfil volta ao respiro de sempre (era 120 com a barra no fluxo).
  assert.match(comunidade, /export const FIM_COM_BARRA = \{ paddingBottom: 24 \} as const;/);
  // O mapa: o morro do troféu continua por baixo da cápsula (com o espaço dela a mais), sem faixa vazia no fim.
  assert.match(estudo, /fimSobABarra=\{!largo\}/);
  assert.match(caminho, /const espacoDaBarra = useContext\(EspacoDaBarra\);/);
  assert.match(caminho, /extra=\{largo \? 0 : extraChegada \+ espacoDaBarra\}/);
});

test('ações presas: 12 acima da cápsula, nas mesmas margens, num bloco de raio 24 e respiro 8; sem a cápsula, o rodapé de sempre', () => {
  assert.match(tela, /const rodapePreso = comBarra && Boolean\(rodape\);/);
  assert.match(tela, /<View pointerEvents="box-none" style=\{\[estilos\.presoLugar, lados, \{ bottom: zonaDaBarra \+ CAPSULA\.acimaDaCapsula \}\]\}>/);
  assert.match(tela, /<SuperficieFlutuante testID="rodape" material=\{material\} raio=\{CAPSULA\.raioDoBloco\} estilo=\{estilos\.blocoPreso\}/);
  assert.match(tela, /blocoPreso: \{ width: '100%', maxWidth: CAPSULA\.larguraMaxima, padding: 8 \}/);
  assert.match(tela, /\{rodape && !rodapePreso && \(\(\) => \{/);
  // O aviso fica 16 acima da ação presa ou da cápsula; o menu "•••" sabe o que está ocupado embaixo.
  assert.match(tela, /const ocupadoEmbaixo = rodapePreso \? zonaDaBarra \+ zonaDoPreso : rodape \? alturaRodape : comBarra \? zonaDaBarra : fundoSeguro;/);
  assert.match(tela, /<BaixoOcupado\.Provider value=\{baixoDoAviso - 16\}>/);
});

test('o que não muda: as abas e a ordem, "Nova trilha" uma vez só, some com o teclado e fica fora da aula e da geração', () => {
  assert.deepEqual([...navegacao.matchAll(/\{ id: '(planos|objetivo|explorar|perfil)', rotulo/g)].map((achado) => achado[1]), ['planos', 'objetivo', 'explorar', 'perfil']);
  assert.equal((navegacao.match(/mensagens\.planos\.novo/g) ?? []).length, 1);
  assert.match(navegacao, /if \(nav\.explorar\) itens\.push/);
  assert.match(navegacao, /if \(nav\.perfil\) itens\.push/);
  assert.match(navegacao, /accessibilityRole="tab" accessibilityState=\{\{ selected: selecionado, disabled: nav\.ocupado \}\}/);
  assert.match(navegacao, /const selecionado = item\.id === nav\.atual \|\| item\.id === 'planos' && nav\.atual === 'plano';/);
  assert.match(tela, /const comBarra = Boolean\(navegacao\) && !teclado;/);
});

test('automação: o material escolhido fica num testID da árvore nativa, sem rótulo nem fala e sem mudar os toques', () => {
  assert.match(navegacao, /const material = useMaterialFlutuante\(\);\n\s*if \(!nav\) return null;/);
  // barra-material-vidro ou barra-material-opaca pela mesma condição do GlassView, num View que não achata (collapsable).
  assert.match(navegacao, /<View testID=\{material === 'vidro' \? 'barra-material-vidro' : 'barra-material-opaca'\} collapsable=\{false\} pointerEvents="box-none"/);
  // Fita, protótipo B, 28/11: barra encostada. A barra é um View branco (não mais a SuperficieFlutuante); o marcador vai até ela.
  const marcador = navegacao.slice(navegacao.indexOf("<View testID={material === 'vidro'"), navegacao.indexOf('<View testID="barra-de-baixo"'));
  assert.doesNotMatch(marcador, /accessible|accessibilityLabel|accessibilityRole|aria-/, 'o marcador não é elemento de acessibilidade');
  // A cápsula e as abas mantêm os testIDs e a semântica.
  assert.match(navegacao, /testID="barra-de-baixo" accessibilityRole="tablist"/);
  assert.match(navegacao, /testID=\{`nav-\$\{item\.id\}`\} accessibilityRole="tab"/);
  assert.match(tela, /<SuperficieFlutuante testID="rodape" material=\{material\}/);
});
