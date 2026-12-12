import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { ehHostDaApresentacao, ORIGEM_APRESENTACAO } from '@/enderecos-publicos';
import { CONTROLADOR_NOME, EMAIL_PRIVACIDADE, VERSAO_POLITICA_PRIVACIDADE } from '@studoo/contratos/privacidade';
import { provedoresConfiguradosIa } from '@/servidor/privacidade/consentimento';
import { VoltarDaPagina } from '../comunidade';
import { PaginaPublica, usuarioDaPagina } from '../publico';
import '../privacidade.css';
import '../fita-contas.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const apresentacao = ehHostDaApresentacao((await headers()).get('host'));
  return {
    title: 'Política de privacidade · Studoo',
    description: 'Quais dados o Studoo guarda, quem recebe e como excluir sua conta.',
    alternates: { canonical: `${ORIGEM_APRESENTACAO}/privacidade` },
    robots: { index: apresentacao, follow: apresentacao },
  };
}

/**
 * Política pública (sem login), aberta pela web, pelo login e pelo Perfil, e pelo app no navegador do sistema
 * (App Review 5.1.1(i)). Diz o que o Studoo guarda e o que vai a cada provedor; o que cada provedor faz com os dados é
 * dito pela política dele (link), sem afirmar retenção que não controlamos.
 * O contato vem de `STUDOO_CONTATO_PRIVACIDADE` (e-mail ou endereço); sem ela, o e-mail fixo de privacidade (`EMAIL_PRIVACIDADE`).
 */
export default async function PaginaPrivacidade() {
  const provedores = provedoresConfiguradosIa();
  const contato = process.env.STUDOO_CONTATO_PRIVACIDADE?.trim() || EMAIL_PRIVACIDADE;
  const contatoHref = contato.includes('@') && !contato.includes('://') ? `mailto:${contato}` : contato;
  const email = <a href={contatoHref}>{contato}</a>;
  const logado = Boolean(await usuarioDaPagina());

  return (
    <PaginaPublica>
      <div className="politica">
        <VoltarDaPagina destino={logado ? '/?tela=perfil' : '/login'} />
        <h1>Política de <span className="marca-texto">privacidade</span> do Studoo</h1>
      <p className="politica__data">Versão de {VERSAO_POLITICA_PRIVACIDADE}. Vale para o site e para o app.</p>
      <p>
        Quando mudarmos algo relevante nesta política, atualizamos a data acima e avisamos no app ou por e-mail antes de a
        mudança valer. Se a mudança for no que enviamos à IA, pedimos a sua permissão de novo.
      </p>

      <h2>Em resumo</h2>
      <p>
        O Studoo monta trilhas de estudo com lições curtas. Guardamos só o que precisamos para isso funcionar. Para gerar
        trilhas, ler materiais, ouvir sua voz e comentar respostas, usamos serviços de IA de outras empresas, e só
        enviamos seus dados a eles depois que você permite, dentro do app. Você pode parar de permitir a qualquer momento
        em Perfil, Privacidade e dados, e excluir sua conta em Perfil, Conta.
      </p>

      <h2 id="controlador">Controlador e contato</h2>
      <p>
        O controlador dos seus dados é {CONTROLADOR_NOME}. O canal para dúvidas e pedidos sobre seus dados é o e-mail{' '}
        {email}.
      </p>
      <p>
        Como agente de tratamento de pequeno porte, o Studoo está dispensado de indicar um encarregado (Resolução CD/ANPD
        nº 2/2022, art. 11). O e-mail acima é o canal de comunicação com titulares e com a ANPD.
      </p>

      <h2>O que o Studoo guarda</h2>
      <table>
        <thead><tr><th>Dado</th><th>Para quê</th><th>Base legal</th><th>Por quanto tempo</th></tr></thead>
        <tbody>
          <tr><td>E-mail e senha (guardada só como hash), ou a identificação da conta Google</td><td>Entrar na conta e recuperar o acesso</td><td>Execução de contrato (LGPD art. 7º, V)</td><td>Até você excluir a conta</td></tr>
          <tr><td>Identificador da conta Apple, e-mail compartilhado (que pode ser um endereço privado da Apple) e autorização de acesso</td><td>Reconhecer sua conta quando você voltar e revogar o acesso na Apple. Guardamos o token de renovação cifrado. O nome recebido da Apple não é guardado.</td><td>Execução de contrato (LGPD art. 7º, V)</td><td>O identificador fica até a exclusão da conta. O token é removido quando recebemos a revogação ou quando você exclui a conta.</td></tr>
          <tr><td>Verificação por código no e-mail</td><td>Confirmar que o endereço é seu no cadastro ou na troca de senha</td><td>Execução de contrato (LGPD art. 7º, V)</td><td>O código vale por 15 minutos e só pode ser usado uma vez.</td></tr>
          <tr><td>Sessões de login (web e app)</td><td>Manter você conectado</td><td>Execução de contrato (LGPD art. 7º, V)</td><td>Cada sessão vale 8 horas (24 horas na visita sem conta). Sai quando você sai da conta, quando a conta é excluída ou, depois de vencer, na limpeza automática de hora em hora</td></tr>
          <tr><td>Datas com lições concluídas</td><td>Mostrar seus dias de estudo, sem guardar respostas nesse indicador</td><td>Execução de contrato (LGPD art. 7º, V)</td><td>Até você excluir a conta</td></tr>
          <tr><td>Fuso horário</td><td>Contar seus dias de estudo</td><td>Execução de contrato (LGPD art. 7º, V)</td><td>Até você excluir a conta</td></tr>
          <tr><td>O que você pede para aprender, trilhas, lições, respostas, progresso e tempo de estudo</td><td>Montar e acompanhar seus estudos</td><td>Execução de contrato (LGPD art. 7º, V)</td><td>Até você apagar a trilha ou excluir a conta</td></tr>
          <tr><td>Diagnóstico opcional da trilha</td><td>Adaptar o começo e o escopo do estudo</td><td>Execução de contrato (LGPD art. 7º, V)</td><td>A sessão de perguntas vale por 30 minutos. O resumo permanece com a trilha salva.</td></tr>
          <tr><td>Materiais enviados (texto lido de fotos, PDFs, DOCX ou CSV)</td><td>Verificar a segurança e montar uma trilha a partir do material</td><td>Consentimento (art. 7º, I): o texto vai à IA de terceiro</td><td>24 horas, ou até você excluir</td></tr>
          <tr><td>Imagem reduzida da página enviada por foto (sem os metadados da câmera, como local e data)</td><td>Mostrar na lição o trecho do seu material que ela usa</td><td>Execução de contrato (LGPD art. 7º, V)</td><td>Fica na lição até você apagar a trilha ou excluir a conta. Cópias da trilha compartilhadas com outras pessoas não levam essa imagem.</td></tr>
          <tr><td>Capa da trilha com foto (recortada e sem metadados)</td><td>Ilustrar a trilha na sua lista e, se você compartilhar, no link e no Explorar</td><td>Execução de contrato (LGPD art. 7º, V)</td><td>Até você trocar a capa, apagar a trilha ou excluir a conta</td></tr>
          <tr><td>Meta diária de lições e preferências (descrição, tema e capa de cada trilha, e a etapa da primeira visita)</td><td>Ajustar o estudo ao seu jeito</td><td>Execução de contrato (LGPD art. 7º, V)</td><td>Até você mudar ou excluir a conta</td></tr>
          <tr><td>Primeira visita (objetivo de estudo, escolha entre assunto e material, etapa, trilha vinculada e datas de início, atualização, adiamento e conclusão)</td><td>Retomar de onde você parou e reconhecer quando você concluiu a primeira lição</td><td>Execução de contrato (LGPD art. 7º, V)</td><td>Enquanto a conta existir</td></tr>
          <tr><td>Histórico de reforço e de ensino de cada lição (erros, última resposta, explicação para o Stu)</td><td>Oferecer a ponte de reforço e o retorno do "Explique para o Stu"</td><td>Execução de contrato (LGPD art. 7º, V)</td><td>Até você apagar a trilha ou excluir a conta</td></tr>
          <tr><td>Registro técnico da criação de cada trilha (estado, etapa, tempos e código de erro, sem o tema)</td><td>Recuperar o resultado se a conexão cair durante a criação</td><td>Execução de contrato (LGPD art. 7º, V)</td><td>7 dias</td></tr>
          <tr><td>Eventos da comunidade: quando você adiciona uma trilha ou dá um "valeu"</td><td>Contar quem está estudando e montar o "Em alta"</td><td>Execução de contrato (LGPD art. 7º, V)</td><td>Até você retirar o "valeu", apagar a trilha ou excluir a conta</td></tr>
          <tr><td>Situação de moderação do perfil e suspensão na comunidade</td><td>Manter a comunidade segura</td><td>Legítimo interesse e exercício regular de direitos (art. 7º, IX e VI)</td><td>Guardados enquanto forem necessários para segurança, atendimento e moderação</td></tr>
          <tr><td>Indicador de suspensão da conta na comunidade (sim ou não)</td><td>Ocultar das listas públicas as trilhas compartilhadas por uma conta suspensa</td><td>Legítimo interesse e exercício regular de direitos (art. 7º, IX e VI)</td><td>Enquanto a conta existir</td></tr>
          <tr><td>Gravação da sua explicação por voz</td><td>Transformar a fala em texto</td><td>Consentimento (art. 7º, I)</td><td>Não é guardada: só o texto resultante, quando você o envia</td></tr>
          <tr><td>Perfil público opcional: nome, cor, foto, resumo e interesses</td><td>Mostrar quem compartilhou uma trilha</td><td>Consentimento (art. 7º, I)</td><td>Até você mudar ou excluir a conta</td></tr>
          <tr><td>Links compartilhados, publicações no Explorar, quem você segue, "valeus" e bloqueios</td><td>Compartilhar trilhas e moderar a comunidade</td><td>Execução de contrato (LGPD art. 7º, V); moderação e bloqueios: legítimo interesse e exercício regular de direitos (art. 7º, IX e VI)</td><td>Até você parar de compartilhar ou excluir a conta</td></tr>
          <tr><td>Conversa por voz ao vivo (quando a lição oferece)</td><td>Conversar com o Stu em tempo real. O áudio vai do seu aparelho direto à OpenAI (WebRTC), com um identificador pseudonimizado da conta (sem e-mail nem nome)</td><td>Consentimento (art. 7º, I)</td><td>Não guardamos o áudio nem a transcrição. A conversa é encerrada pelo servidor aos 3 min 15 s.</td></tr>
          <tr><td>Identificador de rede (HMAC do endereço IP, sem o IP legível) e contadores de tentativas</td><td>Limitar abusos: tentativas de login, criação de visitantes, gerações e voz</td><td>Legítimo interesse e exercício regular de direitos (art. 7º, IX e VI)</td><td>Cada contador vale pela janela do seu limite (no máximo 24 horas) e é apagado na limpeza automática de hora em hora depois que a janela termina</td></tr>
          <tr><td>Mensagens de suporte, denúncias e decisões de moderação</td><td>Responder pedidos, analisar denúncias e manter a comunidade segura</td><td>Legítimo interesse e exercício regular de direitos (art. 7º, IX e VI)</td><td>Sem prazo definido: hoje não há exclusão automática. A mensagem de suporte não fica ligada à conta. Na exclusão da conta, a denúncia que você fez perde o vínculo com ela, a denúncia sobre o seu perfil ou a sua trilha perde o endereço público, e a decisão de moderação continua guardada com o identificador do perfil ou da trilha</td></tr>
          <tr><td>Registro do seu aceite do uso de IA (data e versão)</td><td>Saber se podemos enviar dados à IA</td><td>Consentimento (art. 7º, I) (prova do aceite)</td><td>Até você parar de permitir ou excluir a conta</td></tr>
        </tbody>
      </table>
      <p>
        Visitantes (sem conta) recebem uma sessão temporária com os mesmos cuidados, inclusive o pedido de permissão
        para a IA e a exclusão. Não usamos seus dados para publicidade, não vendemos dados e não rastreamos você em
        outros sites ou apps.
      </p>

      <h2>Quem recebe seus dados</h2>
      <p>
        Enviamos à OpenAI o necessário para cada função depois que você permite o uso de IA. A permissão inclui a
        verificação de segurança antes de gerar uma trilha ou mostrar conteúdo de um material.
      </p>
      {provedores.length === 0 ? <p>A IA está em modo de demonstração. Nenhum provedor de IA recebe seus dados nesta configuração.</p> : <ul>
        {provedores.map((provedor) => (
          <li key={provedor.id}>
            <strong>{provedor.nome}</strong>: {provedor.usos.join('; ')}.{' '}
            O que a {provedor.nome} faz com esses dados, inclusive por quanto tempo os guarda, está na{' '}
            <a href={provedor.politica} target="_blank" rel="noopener noreferrer">política de privacidade da {provedor.nome}</a>.
          </li>
        ))}
      </ul>}
      <p>
        {provedores.length > 0 && 'Os provedores de IA listados tratam dados fora do Brasil. '}
        Sem a permissão, nada vai para esses serviços: as respostas são corrigidas no próprio Studoo e as funções que
        dependem da IA pedem a permissão antes. No cadastro e na recuperação, o serviço de e-mail (Resend ou MillionSend,
        conforme a configuração do servidor) recebe o endereço e a mensagem com o código ou o aviso sobre uma conta
        existente. Se escolher entrar com Google ou Apple, o provedor
        participa da autenticação. Com a Apple, você pode ocultar seu e-mail.
      </p>
      <p>
        No site e na prévia web do app, o botão <strong>Falar</strong> (conferir a pronúncia de uma frase) usa o reconhecimento de voz do próprio
        navegador, não o do Studoo. Dependendo do navegador, o áudio pode ser enviado ao fabricante dele (Google, Apple ou
        Microsoft) para virar texto, conforme a política de cada um. O Studoo não recebe nem guarda esse áudio.
        Antes de iniciar a escuta, o Studoo verifica se a sua permissão de IA está ativa.
      </p>

      <h3 id="transferencia-internacional">Transferência internacional</h3>
      <p>Alguns serviços que o Studoo usa tratam dados fora do Brasil:</p>
      <ul>
        <li>
          <strong>OpenAI (Estados Unidos)</strong>: geração de trilhas, leitura de materiais, transcrição e voz ao vivo.
          A transferência se apoia no seu consentimento específico, pedido no app antes do primeiro envio (LGPD art. 33,
          VIII) e revogável a qualquer momento. As chamadas de texto usam a opção de não armazenar (<code>store: false</code>);
          ainda assim, a OpenAI pode manter os dados por até 30 dias para monitorar abuso, conforme a política dela.
        </li>
        <li>
          <strong>Google e Apple</strong>, se você escolher entrar com eles; o <strong>provedor de e-mail</strong> (Resend
          ou MillionSend) no cadastro e na recuperação. Nesses casos, a transferência é a necessária para executar o serviço que você pediu (art. 33, IX, combinado com
          o art. 7º, V).
        </li>
      </ul>
      <p>
        O servidor e o banco de dados ficam na <strong>Hostinger (VPS no Brasil)</strong>, operadora de hospedagem: esses
        dados são guardados no país e não entram na transferência internacional.
      </p>

      <h2>Comunidade</h2>
      <p>Ao compartilhar, você escolhe quem pode descobrir a trilha pelo link, pelo perfil ou pelo Explorar. Quem recebe vê o nome do perfil, os dados públicos da trilha e as imagens aprovadas. Seu e-mail, suas respostas e seu progresso são privados.</p>
      <p>O Studoo verifica o texto localmente. A equipe revisa as publicações, fotos e capas antes de exibi-las a outras pessoas. Você pode denunciar um perfil ou uma trilha pelo menu ou pelo link público. O protocolo permite consultar a decisão em <a href="/suporte">Suporte</a>. Três denúncias de contas diferentes retiram uma trilha de circulação até a análise.</p>
      <p>Bloquear alguém encerra o vínculo de seguir, impede interações entre os dois e oculta as publicações enquanto cada pessoa usa sua sessão. Você pode desfazer em Perfil, Pessoas bloqueadas. Links públicos também podem ser vistos sem entrar.</p>
      <h2 id="regras-da-comunidade">Regras da comunidade</h2>
      <p>Publique conteúdo que ajude outras pessoas a estudar. São proibidos spam, propaganda, ofensas, ódio, assédio, ameaças, conteúdo sexual e divulgação de dados pessoais de terceiros. Respeite os direitos autorais. As mesmas regras valem para textos e trilhas gerados por IA. A equipe pode retirar conteúdo que viole essas regras.</p>
      <p>O suporte guarda sua mensagem, o protocolo e a resposta. As denúncias e decisões ficam na caixa restrita da equipe para acompanhar os casos. Na exclusão da conta, o registro da denúncia perde o vínculo com sua conta. Guarde o protocolo com você: quem o possui pode consultar a resposta.</p>

      <h2 id="criancas-e-adolescentes">Crianças e adolescentes</h2>
      <p>
        O Studoo é feito para estudantes, e muitos têm menos de 18 anos. Quem tem menos de 18 anos deve usar o Studoo com
        o conhecimento dos pais ou responsáveis. Quem tem menos de 12 anos só pode usar com a autorização de um dos pais
        ou do responsável legal. Os pais e responsáveis podem pedir acesso aos dados ou a exclusão da conta pelo e-mail{' '}
        {email}.
      </p>

      <h2 id="cookies">Cookies e armazenamento no aparelho</h2>
      <p>O Studoo não usa cookies de publicidade nem de rastreamento. Guarda no seu navegador ou no seu celular só o necessário:</p>
      <ul>
        <li><strong>Cookie de sessão</strong> (<code>__Host-studoo-sessao</code>): mantém você conectado por até 8 horas. Sair apaga antes.</li>
        <li><strong>Cookie do login com Google</strong> (<code>__Host-studoo-google</code>): liga a volta do Google ao navegador que começou o login e vale por 10 minutos.</li>
        <li><strong>Cookie <code>studoo-relatos</code></strong>: guarda os protocolos das denúncias feitas sem conta neste navegador, para você acompanhar a resposta, por 30 dias.</li>
        <li><strong>E-mail lembrado</strong>: quando você pede um código de cadastro ou de nova senha, o e-mail fica neste navegador por 15 minutos, o tempo que o código vale, para o link do e-mail abrir a tela já preenchida. Sair apaga antes.</li>
        <li><strong>Armazenamento local do navegador</strong>: o andamento de cada lição (respostas, o rascunho do "Ensine ao Stu" e o tempo da prática), para continuar de onde parou, por 1 dia. Depois disso, o Studoo apaga sozinho, e sair apaga antes. O objetivo que você digitou antes de entrar fica até fechar a aba. Também ficam preferências, como os sons, e os avisos que você já viu.</li>
        <li><strong>No app</strong>: a sessão fica no armazenamento seguro do aparelho (SecureStore), junto com algumas preferências e o e-mail lembrado do código, pelos mesmos 15 minutos.</li>
      </ul>

      <h2 id="direitos">Seus direitos e a exclusão da conta</h2>
      <p>Pela LGPD (art. 18), você pode pedir a qualquer momento:</p>
      <ul>
        <li>a confirmação de que tratamos seus dados;</li>
        <li>o acesso aos seus dados;</li>
        <li>a correção de dados incompletos, inexatos ou desatualizados;</li>
        <li>a anonimização, o bloqueio ou a eliminação de dados desnecessários, excessivos ou tratados em desconformidade com a lei;</li>
        <li>a portabilidade dos dados a outro fornecedor;</li>
        <li>a eliminação dos dados tratados com o seu consentimento;</li>
        <li>a informação sobre com quem compartilhamos seus dados;</li>
        <li>a informação sobre a possibilidade de não dar o consentimento e o que acontece se não der;</li>
        <li>a revogação do consentimento;</li>
        <li>a revisão de decisões tomadas só com base em tratamento automatizado (art. 20).</li>
      </ul>
      <p>
        Para pedir, escreva para {email} usando o e-mail da sua conta. Respondemos em até 15 dias (art. 19). Você também
        pode apresentar petição à Autoridade Nacional de Proteção de Dados (ANPD) em{' '}
        <a href="https://www.gov.br/anpd" target="_blank" rel="noopener noreferrer">gov.br/anpd</a>.
      </p>
      <p>
        No próprio app, você pode ver e corrigir seus dados, parar de permitir o uso de IA em Perfil, Privacidade e
        dados, e excluir sua conta em Perfil, Conta, Excluir conta. A exclusão é imediata e apaga a conta, as trilhas, o
        progresso, os materiais, a foto, o perfil, os links e o que você segue. Cópias de trilhas que outras pessoas já
        adicionaram continuam com elas, sem o seu nome. Se você entrou com a Apple, o Studoo também solicita a revogação
        da autorização na Apple. Pedidos já enviados aos serviços de IA seguem a política de cada um.
      </p>
      <p>
        Para receber uma cópia dos seus dados (acesso e portabilidade, art. 18, II e V), entre no site e use Perfil,
        Privacidade e dados, Baixar meus dados. O arquivo sai na hora, em JSON, com a sua conta, o perfil, o aceite da IA, as
        trilhas, o progresso, os materiais e as publicações. Ele não traz dados de outras pessoas. Pelo app do celular, use
        o site ou peça por {email}.
      </p>

      <h2>Contato</h2>
      <p>Dúvidas ou pedidos sobre seus dados: {email}.</p>
      </div>
    </PaginaPublica>
  );
}
