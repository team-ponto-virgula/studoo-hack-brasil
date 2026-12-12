import { ORIGEM_APP_STUDOO, ORIGEM_APRESENTACAO } from '@/enderecos-publicos';

/** O repositório público entregue ao Hack Brasil 2026 (o júri lê, roda e testa o código por ele). */
export const REPOSITORIO_PUBLICO = 'https://github.com/team-ponto-virgula/studoo-hack-brasil';

/**
 * O Studoo em schema.org (SoftwareApplication), para buscadores e buscas por IA entenderem o produto sem rodar a página.
 * Só fatos que o README e a página já dizem; nada de nota, avaliação ou número que não esteja medido.
 */
export function dadosEstruturadosDoStudoo() {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${ORIGEM_APRESENTACAO}/#studoo`,
    name: 'Studoo',
    image: `${ORIGEM_APRESENTACAO}/conheca/opengraph-image`,
    publisher: {
      '@type': 'Organization',
      '@id': `${ORIGEM_APRESENTACAO}/#equipe`,
      name: 'Ponto e Vírgula',
      url: ORIGEM_APRESENTACAO,
      logo: `${ORIGEM_APRESENTACAO}/marca/logo-com-sorriso.png`,
      member: [
        { '@type': 'Person', name: 'Júlio Akamine', url: 'https://github.com/JulioAkaminee' },
        { '@type': 'Person', name: 'Miguel Vaz', url: 'https://github.com/miguelvzs' },
      ],
    },
    alternateName: 'Studoo — Seu caderno vira lição',
    description:
      'Foto do caderno, PDF ou um assunto viram lições curtas que citam o trecho de onde saíram. Quando o estudante erra, a IA acha onde o raciocínio desviou e explica por outro caminho; no fim, o estudante ensina ao Stu com as próprias palavras. Funciona sem cadastro, em português, na web, no Android e no iPhone.',
    url: ORIGEM_APRESENTACAO,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Web, Android, iOS',
    inLanguage: 'pt-BR',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
    audience: { '@type': 'EducationalAudience', educationalRole: 'student' },
    potentialAction: { '@type': 'UseAction', target: ORIGEM_APP_STUDOO, name: 'Experimentar sem conta' },
    sameAs: [REPOSITORIO_PUBLICO, ORIGEM_APP_STUDOO],
    subjectOf: { '@type': 'VideoObject', name: 'Studoo - Seu caderno vira lição | Pitch Hack Brasil 2026', url: 'https://youtu.be/lGHuugtIjQU', embedUrl: 'https://www.youtube.com/embed/lGHuugtIjQU', thumbnailUrl: 'https://i.ytimg.com/vi/lGHuugtIjQU/hqdefault.jpg' },
    isBasedOn: { '@type': 'SoftwareSourceCode', name: 'Studoo', codeRepository: REPOSITORIO_PUBLICO },
    keywords: 'educação, acesso à educação, estudo pelo celular, inteligência artificial, caderno, lições, reforço, Hack Brasil 2026',
  };
}

/** O JSON-LD pronto para um <script type="application/ld+json">, com "<" escapado (nada fecha a tag por dentro). */
export function jsonLdDoStudoo(): string {
  return JSON.stringify(dadosEstruturadosDoStudoo()).replace(/</g, '\\u003c');
}
