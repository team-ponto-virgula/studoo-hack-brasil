import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { aplicarEvento, nosDaPrevia } from '../apps/mobile/src/geracao-ao-vivo.ts';

// Miniatura do bilhete da prévia (decisão do Miguel): cada nó leva a pose do Stu do assunto. A da IA vale quando chega;
// senão, as palavras da lição; senão, o título e o objetivo da trilha. A lógica roda no app (o módulo da web puxa CSS
// pelos imports); a web monta igual, conferido pelo texto no fim.
{
  const aplicar = aplicarEvento, nos = nosDaPrevia;
  test('prévia: o nó leva o assunto da IA, das palavras da lição ou da trilha', () => {
    let trilha = { objetivo: 'aprender frações', titulo: null, fluxos: [], proposta: null };
    trilha = aplicar(trilha, { tipo: 'plano', titulo: 'Frações: do inteiro à soma', objetivo: 'aprender frações' });
    trilha = aplicar(trilha, { tipo: 'fluxo', fluxo: 0, titulo: 'Ler' });
    trilha = aplicar(trilha, { tipo: 'licao', fluxo: 0, licao: 0, titulo: 'Primeiros acordes', assunto: 'violao' });
    trilha = aplicar(trilha, { tipo: 'licao', fluxo: 0, licao: 1, titulo: 'Somar no papel', resumo: 'Adição e subtração passo a passo.' });
    trilha = aplicar(trilha, { tipo: 'licao', fluxo: 0, licao: 2, titulo: 'Ler no dia a dia' });
    assert.deepEqual(nos(trilha).map((no) => no.assunto), ['violao', 'contas', 'fracoes']);
    // Um tema que nenhuma palavra do catálogo por assunto cobre (xadrez e origami entraram com as poses do Codex, 28/11).
    const semNada = nos({ objetivo: 'zzqx', titulo: 'Tema zzqx', fluxos: [{ titulo: 'a', licoes: ['Primeiros passos'] }], proposta: null });
    assert.equal(semNada[0].assunto, undefined);
  });
}

test('bilhete: revisão, sem assunto ou chave sem imagem no kit ficam com o glifo; a pose é decorativa', () => {
  const web = readFileSync('src/app/previa-trilha.tsx', 'utf8');
  assert.match(web, /no\.assunto && !no\.titulo\.startsWith\('Revis'\) && nome in CATALOGO_STU/);
  assert.match(web, /<span className="previa-no__miniatura" aria-hidden="true"[^>]*>\s*\{miniatura \? <Mascote expressao=\{miniatura\} tamanho=\{48\} \/>/);
  const app = readFileSync('apps/mobile/src/fita-trilha.tsx', 'utf8');
  assert.match(app, /no\.assunto && !no\.titulo\.startsWith\('Revis'\) && nomePose in CATALOGO_STU/);
  assert.match(app, /<Stu nome=\{pose\} tamanho=\{48\} \/>/);
});

test('web e app montam os nós da prévia e guardam o assunto do mesmo jeito', () => {
  const trecho = (arquivo, de, ate) => { const s = readFileSync(arquivo, 'utf8'); return s.slice(s.indexOf(de), s.indexOf(ate, s.indexOf(de))); };
  for (const [de, ate] of [['export function nosDaPrevia', '\n}\n'],["case 'licao': {", "case 'pronto'"]]) {
    assert.equal(trecho('src/app/geracao-ao-vivo.ts', de, ate), trecho('apps/mobile/src/geracao-ao-vivo.ts', de, ate), de);
  }
});
