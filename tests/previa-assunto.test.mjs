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
  assert.match(readFileSync('src/ui/caminho.tsx', 'utf8'), /no\.assunto && !no\.titulo\.startsWith\('Revis'\) && nome in CATALOGO_STU/);
  const web = readFileSync('src/app/previa-trilha.tsx', 'utf8');
  assert.match(web, /const miniatura = poseDoNo\(no\)/);
  assert.match(web, /<span className="previa-no__miniatura" aria-hidden="true"[^>]*>\s*\{miniatura \? <Mascote expressao=\{miniatura\} tamanho=\{32\} \/>/);
  const app = readFileSync('apps/mobile/src/fita-trilha.tsx', 'utf8');
  assert.match(app, /no\.assunto && !no\.titulo\.startsWith\('Revis'\) && nome in CATALOGO_STU/);
  assert.match(app, /estilosBilhete\.miniaturaPrevia\]\}><Stu nome=\{pose\} tamanho=\{32\} \/>/);
});

test('mapa salvo: a pose gravada vale; sem ela, a das palavras; a etiqueta da lição atual a mostra na web e no app', () => {
  // O montarTrilha do app puxa o expo (mensagens → api-nativa) e não carrega no node: web e app conferidos pelo texto.
  for (const arquivo of ['src/app/estudo.tsx', 'apps/mobile/src/trilha.ts']) {
    const fonte = readFileSync(arquivo, 'utf8');
    assert.match(fonte, /const daTrilha = `\$\{plano\.titulo\} \$\{plano\.objetivo\}`;/, arquivo);
    assert.match(fonte, /const assunto = assuntoDaLicao\(licao, daTrilha\);/, arquivo);
    assert.match(fonte, /id: licao\.id, titulo: licao\.titulo, estado, trecho, \.\.\.\(assunto && \{ assunto \}\)/, arquivo);
  }
  // A etiqueta inteira fica fora do leitor de tela: na web, dentro da lente aria-hidden; no app, com no-hide-descendants.
  assert.match(readFileSync('src/ui/caminho.tsx', 'utf8'), /\{olhoParte\}\{pose && <span className="caminho-no__etiqueta-stu"><Mascote expressao=\{pose\} tamanho=\{48\} \/><\/span>\}/);
  assert.match(readFileSync('apps/mobile/src/fita-trilha.tsx', 'utf8'), /\{pose && <View style=\{\[estilosBilhete\.miniatura, estilosBilhete\.miniaturaStu/);
});

test('web e app montam os nós da prévia e guardam o assunto do mesmo jeito', () => {
  const trecho = (arquivo, de, ate) => { const s = readFileSync(arquivo, 'utf8'); return s.slice(s.indexOf(de), s.indexOf(ate, s.indexOf(de))); };
  for (const [de, ate] of [['export function nosDaPrevia', '\n}\n'],["case 'licao': {", "case 'pronto'"]]) {
    assert.equal(trecho('src/app/geracao-ao-vivo.ts', de, ate), trecho('apps/mobile/src/geracao-ao-vivo.ts', de, ate), de);
  }
});
