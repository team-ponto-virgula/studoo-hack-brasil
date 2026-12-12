import { ORIGEM_APP_STUDOO, ORIGEM_APRESENTACAO } from '@/enderecos-publicos';
import { REPOSITORIO_PUBLICO } from '../conheca/dados-estruturados';

export const dynamic = 'force-static';

/**
 * /llms.txt (llmstxt.org): o Studoo em Markdown curto, para assistentes de IA que leem o site. Só o que o README e a página já
 * afirmam, com os links onde cada afirmação pode ser conferida.
 */
const CORPO = `# Studoo

> Seu caderno vira lição. O Studoo transforma uma foto do caderno, um PDF ou um assunto em lições curtas para quem estuda sozinho pelo celular. Com um arquivo, o estudante pode conferir a fonte. Quando erra, recebe uma nova explicação e tenta outra vez. No fim, explica ao Stu com as próprias palavras. Grátis, em português, sem cadastro, na web, no Android e no iPhone.

[Projeto finalista](https://hackbrasil.com/projetos/studoo) do time Ponto e Vírgula (Júlio Akamine e Miguel Vaz) no Hack Brasil 2026, trilha Acesso à educação.

## Para quem é e por quê

- Para quem estuda sozinho, sobretudo pelo celular: no Brasil, 87% dos usuários de internet das classes D e E acessam a rede só pelo celular ([TIC Domicílios 2025, Cetic.br](https://cetic.br/pt/tics/domicilios/2025/individuos/C16A/)).
- 86% dos estudantes do ensino fundamental e médio que usam a internet já buscaram nela uma matéria ou tarefa que não entenderam bem, e 78% usaram a internet ou apps de celular para praticar o que estão aprendendo ([TIC Educação 2024, Cetic.br](https://cetic.br/media/analises/tic_educacao_2024_principais_resultados.pdf)). São 7,8 milhões de matrículas no ensino médio (Censo Escolar 2024).
- Só 5,2% dos estudantes do 3º ano do ensino médio da rede pública aprendem o esperado em matemática ([Saeb 2023, Todos Pela Educação](https://todospelaeducacao.org.br/wordpress/wp-content/uploads/2025/04/estudo-aprendizagem-na-educacao-basica-no-brasil-pos-pandemia-todos-pela-educacaodocx.pdf)).
- O Studoo começa pelo que o estudante já tem, o caderno e o celular, e ensina a fazer em vez de entregar a resposta.

## Como funciona

1. Seu material vira lição: assunto, foto do caderno, PDF, DOCX ou CSV. O servidor procura o trecho na página citada. Se não o localizar, a lição avisa.
2. O erro vira ponte: três passos a partir da resposta errada (outro caminho, um exemplo novo, um desafio) e a volta ao exercício.
3. Ensine ao Stu: o estudante explica por texto, gravação ou voz ao vivo e recebe o que fez sentido, o que revisar e o próximo passo.
4. O progresso fica no servidor e continua na web, no Android e no iPhone.

## Demonstração no navegador

- [Fonte da lição](${ORIGEM_APRESENTACAO}/#material). A citação de frações vem da página 1 de [um dos seis materiais do teste](${REPOSITORIO_PUBLICO}/blob/main/docs/avaliacao-citacao/materiais/fracoes.txt). A explicação foi adaptada para o site.
- [Questão de frações](${ORIGEM_APRESENTACAO}/#ponte). A resposta 3/5 troca o total pelas partes em branco. A resposta 5/8 conta a parte em branco no lugar da pintada. Cada erro recebe um reforço próprio.
- [Ensine ao Stu](${ORIGEM_APRESENTACAO}/#ensinar). Compare duas explicações. A página usa exemplos prontos. No app, a IA responde à explicação do estudante.

## Primeiros testes de uso

- Relato da equipe (12/12/2026): em testes informais da beta, 18 de 20 pessoas concluíram a atividade sem ajuda e 12 enviaram fotos de atividades da aula. A amostra é de conveniência e o teste não mede aprendizagem nem retorno. O piloto com protocolo ainda não foi feito. [Relato](${REPOSITORIO_PUBLICO}#resultado-do-piloto).

## Evidência técnica

- No ar com IA real (OpenAI, Structured Outputs em JSON Schema estrito), atrás de uma fronteira única no servidor, com triagem antes e depois da geração.
- Medição na produção (30/11/2026): em 21 das 22 lições geradas com 6 arquivos DOCX curtos da equipe, o servidor localizou a primeira citação na página indicada. O teste não avaliou fotos, qualidade das explicações nem aprendizagem. [Método e resultados](${REPOSITORIO_PUBLICO}/blob/main/docs/avaliacao-citacao/LEIA-ME.md).
- Um contrato único para web e app, correção no servidor e mais de 1.500 testes automatizados no CI (GitHub Actions), com percursos HTTP e PostgreSQL.
- Privacidade: consentimento verificado no servidor antes de qualquer envio à IA, store: false e nenhum dado da conta no pedido ao modelo.

## Links

- [Vídeo de apresentação](https://youtu.be/lGHuugtIjQU): o pitch do Studoo no Hack Brasil 2026, no YouTube.
- [Experimentar sem conta](${ORIGEM_APP_STUDOO}): demo pública com a IA real, conta de visitante de 24 horas.
- [Página de apresentação](${ORIGEM_APRESENTACAO}): lição de exemplo para usar sem entrar e links de instalação.
- [Código, README e especificações](${REPOSITORIO_PUBLICO}): como rodar, arquitetura, qualidade, limites conhecidos.
- [Verificação no CI](${REPOSITORIO_PUBLICO}/actions/workflows/verificacao.yml)
- [Política de privacidade](${ORIGEM_APRESENTACAO}/privacidade)
`;

export function GET() {
  return new Response(CORPO, { headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
