// Política de privacidade e LGPD (#260, #261, #263; texto de #262 e #268): controlador e canal fixo, base legal de cada
// tratamento, transferência internacional, direitos do art. 18 com prazo e ANPD, voz ao vivo e antiabuso na tabela, e o
// aviso do cadastro sem "concorda" (autorização genérica é nula, art. 8 §4).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const ler = (caminho) => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8');
const pagina = ler('src/app/privacidade/page.tsx');
const contratos = ler('packages/contratos/src/privacidade.ts');

test('#260: controlador e e-mail de privacidade num lugar só, sem CPF', () => {
  assert.match(contratos, /export const CONTROLADOR_NOME = "Julio Akamine e Miguel Vaz de Souza \(pessoas físicas, time Ponto e Vírgula\)";/);
  assert.match(contratos, /export const EMAIL_PRIVACIDADE = "hellostudoo@gmail\.com";/);
  assert.doesNotMatch(contratos + pagina, /\d{3}\.?\d{3}\.?\d{3}-?\d{2}/, "nenhum número de CPF publicado");
  assert.doesNotMatch(pagina, /CPF/, "a página não fala em CPF");
  assert.match(pagina, /<h2 id="controlador">Controlador e contato<\/h2>/);
  assert.match(pagina, /O controlador dos seus dados é \{CONTROLADOR_NOME\}/);
  assert.match(pagina, /Resolução CD\/ANPD\s+nº 2\/2022, art\. 11/, 'dispensa de encarregado como agente de pequeno porte');
});

test('#260: o e-mail fixo é o padrão quando STUDOO_CONTATO_PRIVACIDADE não está definida e fica sempre visível', () => {
  assert.match(pagina, /process\.env\.STUDOO_CONTATO_PRIVACIDADE\?\.trim\(\) \|\| EMAIL_PRIVACIDADE/);
  assert.doesNotMatch(pagina, /fale com o suporte do Studoo/, 'sem o desvio para o suporte quando falta a variável');
  assert.ok((pagina.match(/\{email\}/g) ?? []).length >= 3, 'no controlador, nos direitos e no contato');
});

test('#261: a tabela tem a coluna Base legal e cada linha diz a sua', () => {
  assert.match(pagina, /<th>Dado<\/th><th>Para quê<\/th><th>Base legal<\/th><th>Por quanto tempo<\/th>/);
  const linhas = pagina.match(/^\s*<tr><td>.*<\/tr>$/gm) ?? [];
  assert.ok(linhas.length >= 15);
  for (const linha of linhas) assert.equal((linha.match(/<td>/g) ?? []).length, 4, `quatro colunas: ${linha.slice(0, 60)}`);
  assert.match(pagina, /E-mail e senha[^\n]*CONTRATO|E-mail e senha[^\n]*Execução de contrato \(LGPD art\. 7º, V\)/);
  assert.match(pagina, /Perfil público opcional[^\n]*Consentimento \(art\. 7º, I\)/);
  assert.match(pagina, /Identificador de rede[^\n]*Legítimo interesse e exercício regular de direitos \(art\. 7º, IX e VI\)/);
});

test('#261: o cadastro avisa da política sem pedir concordância genérica (web e app usam o mesmo texto)', () => {
  const experiencia = ler('packages/contratos/src/experiencia.ts');
  assert.match(experiencia, /politica: 'Leia a Política de privacidade\.'/);
  assert.doesNotMatch(experiencia, /concorda com a Política/);
  assert.match(ler('src/app/cadastro/cadastro.tsx'), /\{m\.politica\}/);
  assert.match(ler('apps/mobile/src/cadastro.tsx'), /rotulo=\{m\.politica\}/);
});

test('#261: incisos em maiúsculas e "art. 7º"', () => {
  assert.doesNotMatch(pagina, /art\. 7,|ix e vi/);
});

test('#264 item 3: base legal e o prazo real de sessões, contadores, suporte, denúncias e decisões de moderação, tirados do código', () => {
  const prazo = (inicio) => {
    const linha = pagina.split('\n').find((l) => l.trim().startsWith(`<tr><td>${inicio}`));
    assert.ok(linha, inicio);
    return { base: linha.split('<td>')[3], prazo: linha.slice(linha.lastIndexOf('<td>')) };
  };
  const limpeza = ler('src/servidor/estudio/limpeza.ts');
  const origem = ler('src/servidor/acesso/origem.ts');
  const conta = ler('src/servidor/privacidade/conta.ts');

  // Sessões: 8 h com conta, 24 h na visita; as vencidas saem na limpeza de hora em hora (#280).
  assert.match(origem, /export const duracaoSessao = 8 \* 60 \* 60;/);
  assert.match(origem, /export const duracaoSessaoVisitante = 24 \* 60 \* 60;/);
  assert.match(limpeza, /banco\.sessao\.deleteMany\(\{ where: \{ expiraEm: \{ lte: agora \} \} \}\)/);
  assert.match(prazo('Sessões de login').prazo, /Cada sessão vale 8 horas \(24 horas na visita sem conta\)\. Sai quando você sai da conta, quando a conta é excluída ou, depois de vencer, na limpeza automática de hora em hora/);

  // Contadores de limite (HMAC da rede ou do e-mail): saem quando a maior janela (24 h, hoje) termina.
  assert.match(limpeza, /const UM_DIA_MS = 24 \* 60 \* 60_000;/);
  assert.match(limpeza, /banco\.tentativaLogin\.deleteMany\(/);
  const rede = prazo('Identificador de rede');
  assert.match(rede.base, /art\. 7º, IX e VI/);
  assert.match(rede.prazo, /Cada contador vale pela janela do seu limite \(no máximo 24 horas\) e é apagado na limpeza automática de hora em hora/);

  // Suporte, denúncias e decisões: nenhum código apaga; o texto diz isso, sem prometer descarte.
  for (const modelo of ['atendimento', 'denuncia', 'decisaoModeracao']) assert.doesNotMatch(limpeza, new RegExp(`\\.${modelo}\\.delete`), modelo);
  assert.doesNotMatch(conta, /decisaoModeracao/, 'a exclusão da conta não toca a decisão de moderação');
  assert.match(conta, /alvo: "retirado-" \+ relato\.id/, 'a denúncia sobre o perfil ou a trilha perde o endereço público');
  const suporte = prazo('Mensagens de suporte');
  assert.match(suporte.base, /art\. 7º, IX e VI/);
  assert.match(suporte.prazo, /Sem prazo definido: hoje não há exclusão automática\./);
  assert.match(suporte.prazo, /a decisão de moderação continua guardada com o identificador do perfil ou da trilha/);
  assert.doesNotMatch(suporte.prazo, /\d+ (dias|horas|minutos?)|apagad/, 'sem prometer descarte que o código não faz');
});

test('#263: o aceite de IA (web e app, texto do contrato) diz que os dados vão à OpenAI, nos Estados Unidos', () => {
  assert.match(ler('packages/contratos/src/experiencia.ts'), /aceiteTexto: '[^']*à OpenAI, um serviço de IA nos Estados Unidos\./);
  assert.match(ler('src/app/aceite-ia.tsx'), /\{t\.aceiteTexto\}/);
  assert.match(ler('apps/mobile/src/consentimento-ia.tsx'), /texto=\{k\.aceiteTexto\}/);
});

test('#263: transferência internacional com OpenAI (EUA), Google, Apple e e-mail, mecanismo e retenção; hospedagem no Brasil', () => {
  assert.match(pagina, /Transferência internacional/);
  assert.match(pagina, /OpenAI \(Estados Unidos\)/);
  assert.match(pagina, /art\. 33,\s+VIII/);
  assert.match(pagina, /art\. 33, IX/);
  assert.match(pagina, /até 30 dias para monitorar abuso/);
  for (const nome of ['Google e Apple', 'provedor de e-mail']) assert.ok(pagina.includes(nome), nome);
  const transferencia = pagina.slice(pagina.indexOf('Transferência internacional'), pagina.indexOf('</ul>', pagina.indexOf('Transferência internacional')));
  assert.doesNotMatch(transferencia, /hospedagem/i, 'a hospedagem fica no Brasil: fora da lista de transferência');
  assert.match(pagina, /Hostinger \(VPS no Brasil\)<\/strong>, operadora de hospedagem/);
  assert.doesNotMatch(pagina, /\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/, 'sem o IP do servidor na política');
});

test('#262 (texto): todos os direitos do art. 18, pedido por e-mail em 15 dias, ANPD e o caminho certo da exclusão', () => {
  for (const direito of ['confirmação', 'acesso', 'correção', 'anonimização, o bloqueio ou a eliminação', 'portabilidade',
    'eliminação dos dados tratados com o seu consentimento', 'com quem compartilhamos', 'possibilidade de não dar o consentimento',
    'revogação do consentimento']) assert.ok(pagina.includes(direito), direito);
  assert.match(pagina, /até 15 dias \(art\. 19\)/);
  assert.match(pagina, /ANPD/);
  assert.match(pagina, /Perfil, Conta, Excluir conta/);
  assert.doesNotMatch(pagina, /Privacidade e dados, Excluir conta/);
});

test('#262 (exportação): a política diz como baixar a cópia, e o botão da web usa o texto do contrato e a rota', () => {
  assert.match(pagina, /acesso e portabilidade, art\. 18, II e V\), entre no site e use Perfil,\s+Privacidade e dados, Baixar meus dados/);
  assert.match(pagina, /Ele não traz dados de outras pessoas/);
  assert.match(ler('packages/contratos/src/experiencia.ts'), /baixarDados: 'Baixar meus dados'/);
  assert.match(ler('packages/contratos/src/aprendizado.ts'), /exportarDados: \(\) => solicitar<unknown>\("\/privacidade\/exportar"\)/);
  const secao = ler('src/app/privacidade-perfil.tsx');
  assert.match(secao, /cliente\.exportarDados\(\)/);
  assert.match(secao, /\{baixando \? t\.baixandoDados : t\.baixarDados\}/, 'o rótulo vem das mensagens');
});

test('#268 (texto): voz ao vivo, identificador de rede, provedor de e-mail e o store:false só na Responses API', () => {
  assert.match(pagina, /Conversa por voz ao vivo[^\n]*WebRTC[^\n]*pseudonimizado[^\n]*3 min 15 s/);
  assert.match(pagina, /HMAC do endereço IP/);
  assert.match(pagina, /Resend ou MillionSend/);
  assert.match(ler('README.md'), /As chamadas à Responses API usam `store: false` \(a voz ao vivo e a transcrição seguem a retenção da OpenAI\)/);
});

test('#259: a imagem reduzida da página fica na lição até apagar a trilha ou a conta (política e README)', () => {
  assert.match(pagina, /Imagem reduzida da página enviada por foto[^\n]*Fica na lição até você apagar a trilha ou excluir a conta/);
  assert.match(ler('README.md'), /Das fotos, fica só uma imagem reduzida da página, sem os metadados da câmera, na lição que a usa, até a pessoa apagar a trilha ou a conta\./);
});

test('#270: as categorias que faltavam estão na tabela, e a versão da política é separada da do aceite de IA', () => {
  for (const categoria of ['Capa da trilha com foto', 'Meta diária de lições e preferências', 'Histórico de reforço e de ensino',
    'Registro técnico da criação de cada trilha', 'Eventos da comunidade', 'suspensão na comunidade']) assert.ok(pagina.includes(categoria), categoria);
  assert.match(pagina, /Registro técnico da criação[^\n]*<td>7 dias<\/td>/);
  assert.match(pagina, /Primeira visita[^<]*objetivo[^<]*assunto e material[^<]*trilha[^<]*datas[^\n]*Retomar[^\n]*<td>Enquanto a conta existir<\/td>/i);
  assert.match(pagina, /Indicador de suspensão[^\n]*trilhas[^\n]*<td>Enquanto a conta existir<\/td>/i);
  assert.match(contratos, /export const VERSAO_POLITICA_PRIVACIDADE = "2026-11-30";/);
  assert.match(pagina, /Versão de \{VERSAO_POLITICA_PRIVACIDADE\}/);
  assert.doesNotMatch(pagina, /VERSAO_CONSENTIMENTO_IA/, 'a data da política não é a do aceite de IA');
  assert.match(pagina, /Quando mudarmos algo relevante nesta política/);
  assert.match(ler('src/servidor/aprendizado/pedidos.ts'), /GUARDA_DO_PEDIDO_MS = 7 \* 24 \* 60 \* 60 \* 1000/, 'os 7 dias são os do código');
});

test('#257 (texto): seção Crianças e adolescentes com 18 e 12 anos e o pedido dos responsáveis pelo e-mail', () => {
  const secao = pagina.slice(pagina.indexOf('id="criancas-e-adolescentes"'), pagina.indexOf('id="cookies"'));
  assert.match(secao, /menos de 18 anos deve usar o Studoo com\s+o conhecimento dos pais ou responsáveis/);
  assert.match(secao, /menos de 12 anos só pode usar com a autorização de um dos pais\s+ou do responsável legal/);
  assert.match(secao, /\{email\}/);
});

test('#258 (texto): na web, o Falar usa o reconhecimento de voz do navegador, que pode enviar o áudio ao fabricante', () => {
  assert.match(pagina, /reconhecimento de voz do próprio\s+navegador[\s\S]*?\(Google, Apple ou\s+Microsoft\)/);
});

test('#266 (texto): seção Cookies e armazenamento no aparelho', () => {
  const secao = pagina.slice(pagina.indexOf('id="cookies"'), pagina.indexOf('id="direitos"'));
  for (const item of ['Cookie de sessão', 'Cookie do login com Google', 'studoo-relatos', 'por 30 dias', 'Armazenamento local do navegador', 'SecureStore']) assert.ok(secao.includes(item), item);
  assert.match(ler('src/servidor/compartilhar/anonimo.ts'), /Max-Age=2592000/, '30 dias é o que o cookie dura');
  assert.match(ler('src/servidor/acesso/google.ts'), /idade = 600/, '10 minutos é o que o cookie do Google dura');
});

test('#270 item 4: o envio de material avisa, à vista, para não mandar documentos com dados pessoais', () => {
  const experiencia = ler('packages/contratos/src/experiencia.ts');
  assert.match(experiencia, /enviarSeguro: 'Uma IA vai ler seu material\. Não envie documentos com dados pessoais \(CPF, telefone, endereço\)\.'/);
  // Na web, o aviso fica fora do "Saiba mais" (que abre recolhido), logo acima das ações de envio.
  const estudio = ler('src/app/estudio.tsx');
  const aviso = estudio.indexOf('<p className="estudio-legenda">{mensagens.inicio.enviarSeguro}</p>');
  assert.ok(aviso > 0 && aviso < estudio.indexOf('<details><summary>{mensagens.inicio.detalhes}</summary>', aviso), 'o aviso vem antes e fora do "Saiba mais"');
});

test('#266 (texto): cada cookie e item do aparelho com o nome, a finalidade e o prazo que o código usa', () => {
  const secao = pagina.slice(pagina.indexOf('id="cookies"'), pagina.indexOf('id="direitos"'));
  assert.match(secao, /<code>__Host-studoo-sessao<\/code>\): mantém você conectado por até 8 horas/);
  assert.match(ler('src/servidor/acesso/origem.ts'), /duracaoSessao = 8 \* 60 \* 60;[\s\S]*"__Host-studoo-sessao"/);
  assert.match(secao, /<code>__Host-studoo-google<\/code>\)[^\n]*10 minutos/);
  assert.match(secao, /<strong>E-mail lembrado<\/strong>[^\n]*15 minutos/);
  assert.match(ler('packages/contratos/src/autenticacao.ts'), /VALIDADE_CODIGO_MIN = 15;[\s\S]*VALIDADE_EMAIL_LEMBRADO_MS = VALIDADE_CODIGO_MIN \* 60_000/);
  assert.match(secao, /rascunho do "Ensine ao Stu"[^\n]*por 1 dia\. Depois disso, o Studoo apaga sozinho, e sair apaga antes/);
  assert.match(ler('src/app/dados-da-sessao.ts'), /VALIDADE_ANDAMENTO_MS = 86_400_000;/);
  assert.match(secao, /<strong>No app<\/strong>[^\n]*e-mail lembrado do código, pelos mesmos 15 minutos/);
});
