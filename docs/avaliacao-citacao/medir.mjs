// Medição da localização de citações nas trilhas geradas de material, na demo pública, como visitante.
// Uso: node medir.mjs [--base https://app.hellostudoo.com.br] [--de 0] [--max 6]  (--de: índice do primeiro material; --max: quantos)
// Precisa do pacote fflate (para montar os DOCX): por padrão usa o node_modules do repositório do Studoo (STUDOO_REPO).
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const argv = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = argv.indexOf(nome); return i >= 0 ? argv[i + 1] : padrao; };
const BASE = opcao('--base', 'https://app.hellostudoo.com.br');
const MAX = Number(opcao('--max', '6'));
const DE = Number(opcao('--de', '0'));
const REPO = process.env.STUDOO_REPO || new URL('../..', import.meta.url).pathname;
const { zipSync, strToU8 } = createRequire(join(REPO, 'package.json'))('fflate');
const AQUI = import.meta.dirname;
const VERSAO_CONSENTIMENTO_IA = '2026-11-25';

const MATERIAIS = [
  { arquivo: 'porcentagem', objetivo: 'Entender porcentagem' },
  { arquivo: 'fracoes', objetivo: 'Aprender frações' },
  { arquivo: 'fotossintese', objetivo: 'Entender a fotossíntese' },
  { arquivo: 'revolucao-francesa', objetivo: 'Estudar a Revolução Francesa' },
  { arquivo: 'verbos-ingles', objetivo: 'Aprender verbos em inglês no presente e no passado' },
  { arquivo: 'equacao-1-grau', objetivo: 'Resolver equação do primeiro grau' },
].slice(DE, DE + MAX);

const xml = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function docx(texto) {
  const paragrafos = texto.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const corpo = paragrafos.map((p) => `<w:p><w:r><w:t xml:space="preserve">${xml(p)}</w:t></w:r></w:p>`).join('');
  return Buffer.from(zipSync({
    '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    'word/document.xml': strToU8(`<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${corpo}</w:body></w:document>`),
  }));
}

let cookie = '';
async function api(caminho, metodo = 'GET', dados) {
  const r = await fetch(`${BASE}/api${caminho}`, {
    method: metodo,
    headers: { Origin: BASE, ...(cookie ? { Cookie: cookie } : {}), ...(dados ? { 'Content-Type': 'application/json' } : {}) },
    body: dados ? JSON.stringify(dados) : undefined,
  });
  const novo = r.headers.get('set-cookie');
  if (novo) cookie = novo.split(';')[0];
  const corpo = await r.json().catch(() => null);
  if (!r.ok) throw Object.assign(new Error(`${metodo} ${caminho} → ${r.status} ${JSON.stringify(corpo)}`), { status: r.status, corpo });
  return corpo;
}
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function novoVisitante() {
  cookie = '';
  await api('/visitante', 'POST');
  const privacidade = await api('/privacidade');
  const consentimento = privacidade?.consentimentoIa;
  if (consentimento?.necessario && !consentimento.aceitoEm) {
    await api('/privacidade/consentimento-ia', 'POST', { versao: consentimento.versao ?? VERSAO_CONSENTIMENTO_IA });
  }
  console.error('visitante pronto; IA de terceiro:', consentimento?.necessario, consentimento?.provedores?.map((p) => p.nome ?? p).join(', '));
}

const normal = (t) => t.replace(/\s+/g, ' ').trim();
const resultados = [];
let geracoes = 0;
await novoVisitante();
for (const { arquivo, objetivo } of MATERIAIS) {
  if (geracoes >= MAX) break;
  const texto = readFileSync(join(AQUI, 'materiais', `${arquivo}.txt`), 'utf8');
  const bytes = docx(texto);
  writeFileSync(join(AQUI, 'materiais', `${arquivo}.docx`), bytes);
  const linha = { material: `${arquivo}.docx`, objetivo, licoes: 0, localizadas: 0, naoLocalizadas: 0, semReferencia: 0, trechoNaPagina: 0, erro: null, detalhes: [] };
  try {
    const material = await api('/estudio/materiais', 'POST', {
      nome: `${arquivo}.docx`, tipo: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', base64: bytes.toString('base64'),
    });
    geracoes += 1; // a proposta é a geração com IA
    const proposta = await api(`/estudio/materiais/${material.id}/proposta`, 'POST', { objetivo });
    let plano = await api('/aprendizado/planos', 'POST', { token: proposta.token, preparoProgressivo: true });
    for (let i = 0; i < 40 && plano.preparo === 'gerando'; i++) {
      await esperar(3000);
      plano = await api(`/aprendizado/planos/${plano.id}`);
    }
    const ids = plano.fluxos.flatMap((f) => f.licoes.map((l) => l.id));
    for (const id of ids) {
      const licao = await api(`/aprendizado/licoes/${id}`);
      linha.licoes += 1;
      const refs = licao.referencias ?? [];
      if (!refs.length) { linha.semReferencia += 1; linha.detalhes.push({ id, titulo: licao.titulo, referencia: null }); continue; }
      const ref = refs[0];
      const pagina = material.paginas.find((p) => p.numero === ref.pagina);
      const naPagina = Boolean(ref.trecho && pagina && normal(pagina.texto ?? '').includes(normal(ref.trecho)));
      if (ref.trecho) linha.localizadas += 1; else linha.naoLocalizadas += 1;
      if (naPagina) linha.trechoNaPagina += 1;
      linha.detalhes.push({ id, titulo: licao.titulo, pagina: ref.pagina, trecho: ref.trecho, trechoNaPagina: naPagina });
    }
  } catch (e) {
    linha.erro = e.message;
    if (e.corpo?.codigo === 'limite_visitante') await novoVisitante().catch(() => undefined);
  }
  resultados.push(linha);
  console.log(JSON.stringify({ material: linha.material, licoes: linha.licoes, localizadas: linha.localizadas, naoLocalizadas: linha.naoLocalizadas, trechoNaPagina: linha.trechoNaPagina, erro: linha.erro }));
}
const saida = { base: BASE, quando: new Date().toISOString(), geracoes, resultados };
writeFileSync(join(AQUI, `resultado-${saida.quando.slice(0, 19).replace(/:/g, '')}.json`), JSON.stringify(saida, null, 2));
if (!existsSync(join(AQUI, 'resultado.json')) || process.env.SOBRESCREVER) writeFileSync(join(AQUI, 'resultado.json'), JSON.stringify(saida, null, 2));
