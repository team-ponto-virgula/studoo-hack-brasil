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

test('#261: incisos em maiúsculas e "art. 7º"; sem prometer descarte que o código ainda não faz (#264)', () => {
  assert.doesNotMatch(pagina, /art\. 7,|ix e vi/);
  for (const inicio of ['Identificador de rede', 'Mensagens de suporte']) {
    const linha = pagina.split('\n').find((l) => l.trim().startsWith(`<tr><td>${inicio}`));
    assert.match(linha, /<td>Guardados enquanto forem necessários para segurança, atendimento e moderação[^<]*<\/td><\/tr>$/, inicio);
    assert.doesNotMatch(linha.slice(linha.lastIndexOf('<td>')), /\d+ (dias|horas|minutos?)|apagado/, `${inicio}: sem prazo nem descarte prometido`);
  }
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

test('#268 (texto): voz ao vivo, identificador de rede, provedor de e-mail e o store:false só na Responses API', () => {
  assert.match(pagina, /Conversa por voz ao vivo[^\n]*WebRTC[^\n]*pseudonimizado[^\n]*3 min 15 s/);
  assert.match(pagina, /HMAC do endereço IP/);
  assert.match(pagina, /Resend ou MillionSend/);
  assert.match(ler('README.md'), /As chamadas à Responses API usam `store: false` \(a voz ao vivo e a transcrição seguem a retenção da OpenAI\)/);
});
