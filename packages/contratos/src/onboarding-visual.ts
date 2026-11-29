/**
 * Ritmo visual compartilhado do primeiro estudo. Não altera o contrato HTTP.
 * As cores, os raios e a tipografia são os da Jornada Azul (jornada-azul.ts): o acesso e o onboarding não têm
 * paleta nem fonte próprias. Os valores ficam escritos aqui porque este módulo não importa outro, e
 * tests/onboarding-jornada-azul.test.mjs confere que continuam iguais aos tokens.
 */
export const VISUAL_ONBOARDING = {
  cores: {
    tinta: '#15275B', secundario: '#50607A', azul: '#2457DD',
    superficie: '#F7F9FF', borda: '#DFE7F2', azulSuave: '#EDF3FF',
    azulLinha: '#CEDDFF', branco: '#FFFFFF',
  },
  raio: { campo: 16, cartao: 24, botao: 16 },
  cena: { altura: 184, stu: 176, baseLargura: 248, baseAltura: 136 },
  vitoria: { altura: 140, stu: 136 },
  titulo: { tamanho: 30, linha: 38, peso: '700' as const, entreletra: -1.05 },
  descricao: { tamanho: 16, linha: 24 },
} as const;

export const PRIMEIRA_VITORIA_VISUAL = {
  titulo: 'Primeira lição concluída!', descricao: 'Seu progresso está salvo.',
} as const;

export const BENEFICIOS_ONBOARDING = [
  { titulo: 'Seu caderno\nvira lição.', rotulo: 'Seu caderno vira lição.',
    descricao: 'Fotografe a página que você está estudando. O Studoo monta lições curtas e mostra o trecho que deu origem a cada ideia.', stu: 'stu-acolhida' },
  { titulo: 'Um erro abre\noutro caminho.', rotulo: 'Um erro abre outro caminho',
    descricao: 'Errou uma resposta? Veja outra explicação e tente de novo.', stu: 'stu-feliz' },
  { titulo: 'Continue de\nonde parou.', rotulo: 'Continue de onde parou',
    descricao: 'Na sua conta, veja o que já aprendeu e encontre seu próximo passo quando voltar.', stu: 'stu-celebrando' },
] as const;

export const METAS_VISUAIS_ONBOARDING = [
  { valor: 1 as const, titulo: 'Leve', descricao: '1 lição por dia' },
  { valor: 2 as const, titulo: 'Constante', descricao: '2 lições por dia' },
  { valor: 3 as const, titulo: 'Intenso', descricao: '3 lições por dia' },
] as const;
