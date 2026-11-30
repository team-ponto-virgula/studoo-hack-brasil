import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { mensagens } from '../packages/contratos/src/experiencia.ts';

// Segurança da comunidade no app (spec 14, a parte que não é o bloqueio nem a denúncia dos cartões): Pessoas bloqueadas e
// Ajuda no Perfil, o suporte na entrada e na recuperação, a linha das regras e a recusa na folha de compartilhar, os estados
// de revisão e a mídia da própria pessoa com a sessão. Sem React Native e sem rede: confere o código e o contrato.

const raiz = new URL('../', import.meta.url);
const ler = (caminho) => readFile(new URL(caminho, raiz), 'utf8');
const s = mensagens.seguranca;
const ordem = (fonte, marcas) => marcas.map((marca) => { const i = fonte.indexOf(marca); assert.ok(i >= 0, `falta ${marca}`); return i; });

test('Perfil: Som, Privacidade e dados, Pessoas bloqueadas, Ajuda e Conta, nessa ordem; sem a parte social, sem a lista de bloqueios', async () => {
  const fonte = await ler('apps/mobile/src/perfil.tsx');
  const completo = fonte.slice(fonte.indexOf('export function TelaPerfil'), fonte.indexOf('function EditorPerfil'));
  const i = ordem(completo, ['{mensagens.som.titulo}', '{mensagens.privacidade.secaoTitulo}', '{mensagens.seguranca.bloqueadasTitulo}', '{mensagens.seguranca.ajudaTitulo}', '{p.conta}']);
  assert.deepEqual([...i].sort((a, b) => a - b), i);
  // Fita (Onda 2): as seções do Perfil sobem em sequência (<Sobe>, apps/mobile/src/fita-contas.tsx), com o mesmo estilo de seção.
  assert.match(completo, /\{comunidade && \(\s*<Sobe estilo=\{perfilEstilos\.secao\} indice=\{6\}>\s*<TituloSecao>\{mensagens\.seguranca\.bloqueadasTitulo\}/);
  const semSocial = fonte.slice(fonte.indexOf('export function PerfilSemSocial'), fonte.indexOf('const perfilEstilos'));
  const j = ordem(semSocial, ['{mensagens.som.titulo}', '{mensagens.privacidade.secaoTitulo}', '{mensagens.seguranca.ajudaTitulo}', '{p.conta}']);
  assert.deepEqual([...j].sort((a, b) => a - b), j);
  assert.doesNotMatch(semSocial, /SecaoBloqueadas/);
});

test('Pessoas bloqueadas: a lista do GET /bloqueios, "Desbloquear" sem confirmação com o aviso, e a lista vazia', async () => {
  const fonte = await ler('apps/mobile/src/seguranca.tsx');
  const secao = fonte.slice(fonte.indexOf('export function SecaoBloqueadas'), fonte.indexOf('export function EstadoDaPublicacao'));
  assert.match(secao, /cliente\.bloqueados\(\)/);
  assert.match(secao, /await cliente\.desbloquear\(id\);[\s\S]{0,120}avisar\(s\.desbloqueada/);
  assert.doesNotMatch(secao, /CartaoConfirmacao/, 'o desbloqueio não pede confirmação');
  assert.match(secao, /\{s\.bloqueadasVazia\}/);
  assert.match(secao, /nomeAcessivel=\{s\.desbloquearRotulo\(item\.nome\)\}/);
  assert.equal(s.bloqueadasVazia, 'Ninguém bloqueado.');
});

test('Ajuda e suporte: as três páginas do Studoo no navegador do sistema, na origem configurada e sem /api', async () => {
  const fonte = await ler('apps/mobile/src/seguranca.tsx');
  assert.match(fonte, /new URL\(caminho, origemConfigurada\(\)\)/);
  assert.match(fonte, /WebBrowser\.openBrowserAsync\(url\)/);
  const ajuda = fonte.slice(fonte.indexOf('export function SecaoAjuda'), fonte.indexOf('export function SecaoBloqueadas'));
  for (const par of ['s.falarComSuporte, caminho: s.rotas.suporte', 's.regras, caminho: s.rotas.regras', 's.politica, caminho: s.rotas.politica']) assert.ok(ajuda.includes(par), par);
  assert.deepEqual(s.rotas, { suporte: '/suporte', regras: '/privacidade#regras-da-comunidade', politica: '/privacidade' });
  assert.doesNotMatch(JSON.stringify(s.rotas), /\/api/);
});

test('Entrada e recuperação: "Precisa de ajuda? Fale com o suporte" logo embaixo de "Esqueci minha senha" e na recuperação', async () => {
  const entrada = await ler('apps/mobile/src/sessao.tsx');
  // Fita, ações de texto (pedido do Miguel, 28/11): "Esqueci minha senha" e o suporte lado a lado na mesma linha de ações
  // de texto (estilos.acoesTexto); o suporte é a ação de texto comum com papel de link (alvo de 44 do `plano`).
  assert.match(entrada, /testID="esqueci-senha"[\s\S]{0,200}\)\}\s*\{\/\*[^*]*\*\/\}\s*<BotaoPrecisaDeAjuda desativado=\{ocupado\} \/>/);
  const recuperar = await ler('apps/mobile/src/recuperar.tsx');
  assert.match(recuperar, /<BotaoPrecisaDeAjuda desativado=\{ocupado\} testID="recuperar-ajuda" \/>/);
  const seg = await ler('apps/mobile/src/seguranca.tsx');
  assert.match(seg, /export function BotaoPrecisaDeAjuda[\s\S]{0,400}<Botao plano variante="texto" papel="link"/);
  assert.equal(s.precisaDeAjuda, 'Precisa de ajuda? Fale com o suporte');
});

test('Folha de compartilhar: a linha das regras fora de "Só com o link", "Enviada para revisão" quando pendente e a recusa com o link das regras', async () => {
  const fonte = await ler('apps/mobile/src/social.tsx');
  assert.match(fonte, /\{escolhido !== 'link' && <LinhaDasRegras \/>\}/);
  assert.match(fonte, /if \(codigo === 'conteudo_recusado'\) setRecusado\(true\); else setErro\(textoDoErro\(codigo\)\);/);
  assert.match(fonte, /\{recusado && <RecusaDoConteudo \/>\}/);
  assert.equal((fonte.match(/novo\.moderacao === 'pendente' \? seg\.enviadaParaRevisao/g) ?? []).length, 3, 'Explorar, perfil e link criado');
  assert.equal((fonte.match(/if \(novo\.moderacao === 'pendente'\) avisar\(seg\.enviadaParaRevisao\)/g) ?? []).length, 2);
  const seg = await ler('apps/mobile/src/seguranca.tsx');
  assert.match(seg, /\{`\$\{s\.recusadaNaHora\} `\}\s*<Text accessibilityRole="link" onPress=\{\(\) => abrirPaginaDoStudoo\(s\.rotas\.regras\)\}/);
  assert.equal(s.regrasAoPublicar.antes + s.regrasAoPublicar.link + s.regrasAoPublicar.depois, 'Ao publicar, você concorda com as Regras da comunidade.');
});

test('Revisão: selo e texto no link e nas configurações, foto e capa em revisão, e o aviso de envio para revisão', async () => {
  const seg = await ler('apps/mobile/src/seguranca.tsx');
  const estado = seg.slice(seg.indexOf('export function EstadoDaPublicacao'), seg.indexOf('export function AvisoMidiaEmRevisao'));
  assert.match(estado, /if \(moderacao !== 'pendente' && moderacao !== 'recusado'\) return null;/);
  assert.match(estado, /recusada \? s\.seloNaoPublicada : s\.seloEmRevisao/);
  assert.match(estado, /recusada \? s\.naoPublicada : s\.emRevisao/);
  assert.match(estado, /\{recusada && \([\s\S]{0,200}s\.falarComSuporte/);
  assert.match(seg, /tipo === 'foto' \? s\.fotoEmRevisao : s\.capaEmRevisao/);
  const perfil = await ler('apps/mobile/src/perfil.tsx');
  assert.match(perfil, /<EstadoDaPublicacao moderacao=\{link\.moderacao\}/);
  assert.equal((perfil.match(/<AvisoMidiaEmRevisao tipo="foto"/g) ?? []).length, 2, 'cabeçalho e editor');
  assert.match(perfil, /novo\.fotoModeracao === 'pendente' \? mensagens\.seguranca\.enviadaParaRevisao : p\.fotoSalva/);
  const conf = await ler('apps/mobile/src/configuracoes.tsx');
  assert.match(conf, /<AvisoMidiaEmRevisao tipo="capa" moderacao=\{conf\.capaModeracao\} \/>/);
  assert.match(conf, /\{comp && <EstadoDaPublicacao moderacao=\{comp\.moderacao\}/);
  assert.match(conf, /novo\.capaModeracao === 'pendente' \? mensagens\.seguranca\.enviadaParaRevisao : k\.capaSalva/);
  assert.equal(s.emRevisao, 'A equipe do Studoo está revisando. Até a aprovação, só você vê.');
});

test('Mídia da própria pessoa: o token só para o host da API e só nas imagens da dona; a trilha fora do ar com o título da spec', async () => {
  const api = await ler('apps/mobile/src/api-nativa.ts');
  assert.match(api, /if \(tokenEmMemoria && new URL\(uri\)\.origin === origemConfigurada\(\)\.origin\) return \{ uri, headers: \{ Authorization: `Bearer \$\{tokenEmMemoria\}` \} \};/);
  assert.match(api, /export async function apagarToken\(\) \{\s*const chave = chaveDoToken\(\);\s*tokenEmMemoria = null;/);
  const social = await ler('apps/mobile/src/social.tsx');
  assert.match(social, /source=\{daDona \? fonteDaMidiaDaDona\(endereco\) : \{ uri: endereco \}\}/);
  const perfil = await ler('apps/mobile/src/perfil.tsx');
  assert.match(perfil, /<CabecalhoPerfil daDona /);
  assert.match(perfil, /<Avatar daDona nome=\{nomeNormal\}/);
  const comunidade = await ler('apps/mobile/src/comunidade.tsx');
  assert.doesNotMatch(comunidade, /daDona/, 'cartões e perfis de outras pessoas vão sem o token');
  const conf = await ler('apps/mobile/src/configuracoes.tsx');
  // A capa pertence à dona da cópia, inclusive nas trilhas recebidas.
  assert.match(conf, /<CapaDaTrilha [^>]*capa=\{conf\.capa\}[^>]* daDona \/>/);
  assert.match(conf, /source=\{daDona \? fonteDaMidiaDaDona\(foto\) : \{ uri: foto \}\}/);
  // Minhas trilhas e o alto do mapa: a capa com foto da própria trilha vai com a sessão (em revisão, sem ela sobrava o bloco
  // liso na cor do tema). As três capas de estudo.tsx ficam nas telas da própria conta.
  const estudo = await ler('apps/mobile/src/estudo.tsx');
  const capasDaTrilha = estudo.match(/<CapaDaTrilha [^>]*\/>/g) ?? [];
  assert.equal(capasDaTrilha.length, 3, 'destaque, cartão e alto do mapa');
  for (const capa of capasDaTrilha) assert.match(capa, / daDona \/>/);
  // O "Sua foto" da galeria de capas, como a prévia das configurações.
  assert.match(conf, /<CapaDaTrilha semente=\{semente\} tema=\{tema\} capa=\{opcao\.id\} estilo=\{confEstilos\.opcaoCapa\} daDona \/>/);
  // A foto que não abre dá lugar à capa padrão do tema, e não ao fundo liso.
  assert.match(conf, /onError=\{\(\) => setFalhou\(tentativa\)\}/);
  assert.match(conf, /\{foto && falhou !== tentativa \? \(/);
  assert.match(comunidade, /<Indisponivel titulo=\{mensagens\.seguranca\.trilhaIndisponivel\}/);
  assert.equal(s.trilhaIndisponivel, 'Esta trilha não está disponível agora.');
});

test('"No Explorar" só para o que está aprovado: em revisão, o destino "depois da aprovação" em tom neutro; recusada, sem chip de lugar', async () => {
  assert.equal(s.destinoDepoisDaAprovacao('No Explorar'), 'No Explorar, depois da aprovação');
  const perfil = await ler('apps/mobile/src/perfil.tsx');
  assert.match(perfil, /link\.moderacao === 'recusado' \? null\s*: comunidade && link\.visibilidade && link\.moderacao === 'pendente' \? <SeloVisibilidade nivel=\{link\.visibilidade\} tema=\{link\.tema\} emRevisao \/>/);
  const social = await ler('apps/mobile/src/social.tsx');
  assert.match(social, /const explorar = nivel === 'explorar' && !emRevisao;/, 'o verde de publicada nunca aparece em revisão');
  assert.match(social, /emRevisao \? seg\.destinoDepoisDaAprovacao\(cm\.niveis\[nivel\]\.titulo\) : cm\.niveis\[nivel\]\.titulo/);
  const conf = await ler('apps/mobile/src/configuracoes.tsx');
  assert.match(conf, /!comp \|\| comp\.moderacao === 'recusado' \? k\.soVoce/);
  assert.match(conf, /comp\.moderacao === 'pendente'\s*\? mensagens\.seguranca\.destinoDepoisDaAprovacao\(/);
});

test('em revisão ou não publicada, sem "Copiar link" nem compartilhar o link; a folha troca "Link pronto" pelo aviso da revisão', async () => {
  const perfil = await ler('apps/mobile/src/perfil.tsx');
  assert.match(perfil, /\{link\.moderacao !== 'pendente' && link\.moderacao !== 'recusado' && \(\s*<Botao rotulo=\{m\.copiar\}/);
  assert.match(perfil, /<BotaoParar rotulo=\{m\.parar\}/, '"Parar de compartilhar" continua');
  const social = await ler('apps/mobile/src/social.tsx');
  assert.match(social, /const linkForaDoAr = link\?\.moderacao === 'pendente' \|\| link\?\.moderacao === 'recusado';/);
  assert.match(social, /const estadoForaDoAr = link\?\.moderacao === 'pendente' \? seg\.seloEmRevisao : seg\.seloNaoPublicada;/);
  assert.match(social, /etapa === 'pronto' \? \(linkForaDoAr \? estadoForaDoAr : m\.linkPronto\)/, 'o título é o estado da trilha, como a web');
  assert.match(social, /\{linkForaDoAr \? \(\s*<Text testID="folha-em-revisao"[^>]*>\s*\{link\.moderacao === 'pendente' \? seg\.enviadaParaRevisao : seg\.naoPublicada\}/);
});

test('web e app explicam o link e os dados públicos antes de criar ou publicar', async () => {
  const { compartilhar, comunidade } = mensagens;
  assert.equal(comunidade.niveis.link.titulo, 'Qualquer pessoa com o link');
  assert.match(comunidade.niveis.link.texto, /encaminhado.*sem entrar/);
  assert.match(compartilhar.doZero, /nome.*foto aprovada.*resumo/);
  assert.match(compartilhar.avisoLink, /encaminhado.*retirar o link.*cópias.*continuam/);
  for (const caminho of ['src/app/compartilhar.tsx', 'apps/mobile/src/social.tsx']) {
    const fonte = await ler(caminho);
    assert.match(fonte, /\{m\.doZero\}[\s\S]*?\{m\.avisoLink\}[\s\S]*?void criarLink\(\)/, caminho);
    assert.match(fonte, /void criarLink\(\)[\s\S]*?\{m\.doZero\}[\s\S]*?\{m\.avisoLink\}[\s\S]*?<VisibilidadeDaTrilha/, caminho);
  }
  for (const caminho of ['src/app/postar-no-perfil.tsx', 'apps/mobile/src/postar-perfil.tsx']) {
    assert.match(await ler(caminho), /\{mensagens\.compartilhar\.doZero\} \{mensagens\.compartilhar\.avisoLink\}/, caminho);
  }
});
