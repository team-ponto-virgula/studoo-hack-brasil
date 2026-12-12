import medicao from '../../../docs/avaliacao-citacao/resultado.json';
import { REPOSITORIO_PUBLICO } from './dados-estruturados';

const assuntos: Record<string, string> = {
  'porcentagem.docx': 'Porcentagem',
  'fracoes.docx': 'Frações',
  'fotossintese.docx': 'Fotossíntese',
  'revolucao-francesa.docx': 'Revolução Francesa',
  'verbos-ingles.docx': 'Verbos em inglês',
  'equacao-1-grau.docx': 'Equação do 1º grau',
};

// Calculamos no servidor a mesma medida do relatório. O navegador recebe só a tabela.
const { resultados } = medicao;
const total = resultados.reduce((soma, item) => soma + item.licoes, 0);
const localizadas = resultados.reduce((soma, item) => soma + item.trechoNaPagina, 0);

export function Evidencias() {
  return (
    <aside className="cn-fontes" aria-label="Dados e fontes do Studoo">
      <div>
        <h3>Por que começar pelo celular?</h3>
        <p>No Brasil, <strong>87% dos usuários de internet das classes D e E</strong> acessam a rede só pelo celular. Por isso dá para fazer a lição inteira no navegador, sem instalar o app.</p>
        <a href="https://cetic.br/pt/tics/domicilios/2025/individuos/C16A/">TIC Domicílios 2025 · Cetic.br</a>
      </div>
      <div>
        <h3>Como conferimos as citações?</h3>
        <p>Em <strong>{localizadas} de {total} lições</strong>, encontramos o primeiro trecho citado na página indicada. Usamos seis arquivos DOCX da equipe. O teste não avaliou manuscritos nem aprendizagem.</p>
        <details className="cn-medicao">
          <summary>Ver o resultado por matéria</summary>
          <table>
            <caption>Primeira citação de cada lição · 30/11/2026</caption>
            <thead>
              <tr><th scope="col">Matéria</th><th scope="col">Localizadas</th></tr>
            </thead>
            <tbody>
              {resultados.map(({ material, trechoNaPagina, licoes }) => (
                <tr key={material}>
                  <th scope="row">{assuntos[material] ?? material}</th>
                  <td>{trechoNaPagina} de {licoes}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>Em uma lição de inglês, o Studoo avisou que não encontrou o trecho. Você pode comparar as citações com os arquivos usados no teste.</p>
        </details>
        <a href={`${REPOSITORIO_PUBLICO}/blob/main/docs/avaliacao-citacao/LEIA-ME.md`}>Consultar o método e os arquivos originais</a>
      </div>
      <p className="cn-dados"><strong>Você decide quando usar a IA.</strong> Pedimos sua permissão antes de enviar o material. O texto extraído expira em 24 horas. Citações e fotos reduzidas podem ficar na lição. <a href="/privacidade">Política de privacidade</a></p>
    </aside>
  );
}
