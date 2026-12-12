// #208: um DOCX com equação nativa do Word (OMML) era lido com sucesso, sem a equação e sem aviso. Agora a leitura recusa com
// `material_equacao` (o motivo e a alternativa: PDF ou foto), e a equação digitada como texto segue funcionando.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { strToU8, zipSync } from 'fflate';

// Os erros HTTP carregam o cliente do banco ao importar; este teste não toca no banco, então um endereço fictício basta.
process.env.DATABASE_URL ??= 'postgresql://teste:teste@127.0.0.1:5432/teste';
process.env.STUDOO_CHAVE_ASSINATURA ??= '0123456789abcdef'.repeat(4);
const { lerDocx } = await import('../src/servidor/estudio/documentos.ts');
const { mensagens } = await import('../packages/contratos/src/experiencia.ts');
const { mensagensApi } = await import('../src/mensagens/erros-api.ts');

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const M = 'http://schemas.openxmlformats.org/officeDocument/2006/math';
const p = (t) => `<w:p><w:r><w:t>${t}</w:t></w:r></w:p>`;
const docx = (corpo, anexos = {}) => Buffer.from(zipSync({
  '[Content_Types].xml': strToU8('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
  'word/document.xml': strToU8(`<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="${W}" xmlns:m="${M}"><w:body>${corpo}</w:body></w:document>`),
  ...anexos,
}));
const antes = p('Para resolver a equação do primeiro grau abaixo, primeiro subtraia três de cada lado:');
const depois = p('Depois divida os dois lados por dois para encontrar o valor de x.');

test('#208: DOCX com equação do Word (bloco ou em linha) é recusado com o motivo, sem leitura parcial', async () => {
  for (const equacao of [
    '<w:p><m:oMathPara><m:oMath><m:r><m:t>2x+3=11</m:t></m:r></m:oMath></m:oMathPara></w:p>',
    '<w:p><w:r><w:t>Resolva </w:t></w:r><m:oMath><m:r><m:t>2x+3=11</m:t></m:r></m:oMath></w:p>',
  ]) {
    await assert.rejects(lerDocx(docx(antes + equacao + depois)), (e) => e.codigo === 'material_equacao');
  }
});

test('#208: a equação digitada como texto continua sendo lida, com os três parágrafos', async () => {
  const paginas = await lerDocx(docx(antes + p('2x+3=11') + depois));
  assert.equal(paginas.length, 1);
  assert.match(paginas[0].texto, /2x\+3=11/);
  assert.equal(paginas[0].rotulo, 'Parágrafos 1–3');
});

test('o DOCX inteiro respeita o limite expandido, incluindo anexos que o extrator de texto não usa', async () => {
  const anexo = 'word/media/anexo.bin';
  const pequeno = docx(antes + depois, { [anexo]: new Uint8Array(64) });
  assert.match((await lerDocx(pequeno))[0].texto, /primeiro grau/);

  const grande = docx(antes + depois, { [anexo]: new Uint8Array(20 * 1024 * 1024) });
  await assert.rejects(lerDocx(grande), (erro) => erro.codigo === 'material_invalido');
});

test('#208: o aviso diz o que houve e a alternativa, igual na web e no app (texto do contrato)', () => {
  const texto = mensagens.erros.material_equacao;
  assert.ok(texto, 'o texto está no contrato que o app usa (mensagemDoCodigo e erroTexto leem mensagens.erros)');
  assert.match(texto, /equações do Word/);
  assert.match(texto, /PDF ou foto/);
  assert.equal(mensagensApi.material_equacao, texto, 'a web mostra o mesmo texto');
});
