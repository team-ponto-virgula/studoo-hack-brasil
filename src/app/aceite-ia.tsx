'use client';

/*
 * Aceite do envio a IA de terceiros na web (App Review 5.1.2(i)). O servidor barra com `consentimento_ia` (428) toda
 * rota que mandaria dado da pessoa à OpenAI sem aceite vigente; aqui o 428 abre a folha que diz quem
 * recebe o quê, e "Permitir" grava o aceite e refaz o pedido uma vez. "Agora não" devolve o 428 a quem pediu, que
 * mostra o erro de sempre. Nada de janela nativa: a folha é do Studoo.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { CAMINHO_POLITICA, interpretarEstadoPrivacidade, type EstadoPrivacidade } from '@studoo/contratos/privacidade';
import { mensagens, textoErro } from '../mensagens/pt-BR';
import { Botao } from '../ui';
import { useDialogo } from './compartilhar';
import './privacidade.css';

const t = mensagens.privacidade;

type Pedido = { estado: EstadoPrivacidade; responder: (novo: EstadoPrivacidade | null) => void };
let ouvinte: ((pedido: Pedido) => void) | null = null;
let pendente: Promise<EstadoPrivacidade | null> | null = null;

/** A mesma folha atende aos pedidos simultâneos e devolve o estado salvo pelo servidor, ou null ao cancelar. */
export function pedirAceiteIa(estado: EstadoPrivacidade): Promise<EstadoPrivacidade | null> {
  if (pendente) return pendente;
  if (!ouvinte) return Promise.resolve(null);
  const abrir = ouvinte;
  pendente = new Promise<EstadoPrivacidade | null>((responder) => abrir({ estado, responder })).finally(() => { pendente = null; });
  return pendente;
}

/** O estado de privacidade de uma resposta 428 `consentimento_ia`; fora disso, null. Não consome o corpo original. */
async function estadoDoBloqueio(resposta: Response): Promise<EstadoPrivacidade | null> {
  if (resposta.status !== 428) return null;
  const corpo: unknown = await resposta.clone().json().catch(() => null);
  if (typeof corpo !== 'object' || corpo === null || (corpo as { codigo?: unknown }).codigo !== 'consentimento_ia') return null;
  return interpretarEstadoPrivacidade((corpo as { privacidade?: unknown }).privacidade);
}

/** Faz o pedido; se o servidor pedir o aceite, pergunta e, com "Permitir", refaz uma vez. */
export async function comAceiteIa(fazer: () => Promise<Response>): Promise<Response> {
  const resposta = await fazer();
  const estado = await estadoDoBloqueio(resposta);
  if (!estado || !(await pedirAceiteIa(estado))) return resposta;
  return fazer();
}

/** Grava o aceite da versão vigente (fora do cliente com aceite, para não entrar em laço). */
async function gravarAceiteIa(versao: string): Promise<EstadoPrivacidade> {
  const resposta = await fetch('/api/privacidade/consentimento-ia', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ versao }),
    credentials: 'same-origin',
    cache: 'no-store',
  });
  const corpo: unknown = await resposta.json().catch(() => null);
  const estado = resposta.ok ? interpretarEstadoPrivacidade(corpo) : null;
  if (!estado) throw new Error(typeof corpo === 'object' && corpo !== null && typeof (corpo as { codigo?: unknown }).codigo === 'string' ? (corpo as { codigo: string }).codigo : 'falha');
  return estado;
}

/** Quem recebe o quê, com o link da política de cada provedor e a do Studoo. Usado na folha e no Perfil; no Perfil a política do Studoo mora só em "Ajuda" (spec 16, item 19), então `semPoliticaDoStudoo` a tira. */
export function ListaProvedores({ estado, semPoliticaDoStudoo = false }: { estado: EstadoPrivacidade; semPoliticaDoStudoo?: boolean }) {
  return (
    <div className="privacidade-provedores">
      <ul>
        {estado.consentimentoIa.provedores.map((provedor) => (
          <li key={provedor.id}>
            <strong>{provedor.nome}</strong>
            <ul>{provedor.usos.map((uso) => <li key={uso}>{uso}</li>)}</ul>
            <a href={provedor.politica} target="_blank" rel="noopener noreferrer">{t.politicaDe(provedor.nome)}</a>
          </li>
        ))}
      </ul>
      {!semPoliticaDoStudoo && <a href={estado.politica || CAMINHO_POLITICA} target="_blank" rel="noopener">{t.politica}</a>}
    </div>
  );
}

/**
 * O cartão do aceite. Abre no topo, com o foco no título (spec 17, defeito B3: antes o foco ia para o botão e, com o cartão mais alto que a janela em 390, ele abria rolado até o fim,
 * com o título cortado). O título e os botões ficam fixos, e só o texto do meio rola.
 */
export function FolhaAceite({ estado, aoResponder }: { estado: EstadoPrivacidade; aoResponder: Pedido['responder'] }) {
  const caixa = useRef<HTMLDivElement>(null);
  const corpo = useRef<HTMLDivElement>(null);
  const tituloId = useId();
  const textoId = useId();
  const [largura] = useState(() => typeof window === 'undefined' ? null : window.matchMedia('(max-width: 600px)'));
  const [empilhar, setEmpilhar] = useState(largura?.matches ?? false);
  useEffect(() => {
    if (!largura) return;
    const atualizar = () => setEmpilhar(largura.matches);
    atualizar();
    largura.addEventListener('change', atualizar);
    return () => largura.removeEventListener('change', atualizar);
  }, [largura]);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  useDialogo(caixa, () => { if (!ocupado) aoResponder(null); });
  useEffect(() => {
    corpo.current?.scrollTo({ top: 0 });
    caixa.current?.querySelector<HTMLElement>('.folha-titulo')?.focus({ preventScroll: true });
  }, []);

  async function permitir() {
    setOcupado(true);
    setErro(null);
    try {
      aoResponder(await gravarAceiteIa(estado.consentimentoIa.versao));
    } catch (falha) {
      setErro(textoErro(falha instanceof Error ? falha.message : 'falha'));
      setOcupado(false);
    }
  }

  const confirmar = <Botao key="permitir" disabled={ocupado} onClick={() => void permitir()}>{ocupado ? t.permitindo : t.permitir}</Botao>;
  const cancelar = <Botao key="cancelar" variante="secundario" disabled={ocupado} onClick={() => aoResponder(null)}>{t.agoraNao}</Botao>;
  return (
    <div className="folha-fundo folha-fundo--centro" role="presentation" onClick={(e) => { if (e.target === e.currentTarget && !ocupado) aoResponder(null); }}>
      <div className="folha folha--confirmar folha--aceite" role="dialog" aria-modal="true" aria-labelledby={tituloId} aria-describedby={textoId} ref={caixa}>
        <h2 id={tituloId} className="folha-titulo" tabIndex={-1}>{t.aceiteTitulo}</h2>
        <div className="folha-aceite__corpo" ref={corpo}>
          <p id={textoId} className="folha-texto">{t.aceiteTexto}</p>
          <h3 className="privacidade-subtitulo">{t.aceiteQuem}</h3>
          <ListaProvedores estado={estado} />
          <p className="folha-texto folha-texto--miudo">{t.aceiteSemIa}</p>
        </div>
        <div className="folha-aceite__rodape">
          {erro && <p className="campo-erro" role="alert">{erro}</p>}
          <div className="folha-acoes folha-aceite__acoes" data-empilhadas={empilhar}>
            {empilhar ? [confirmar, cancelar] : [cancelar, confirmar]}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Montado uma vez no layout: escuta os pedidos de aceite e mostra a folha. */
export function AmbienteAceiteIa() {
  const [pedido, setPedido] = useState<Pedido | null>(null);
  useEffect(() => {
    ouvinte = setPedido;
    return () => { if (ouvinte === setPedido) ouvinte = null; };
  }, []);
  if (!pedido) return null;
  return <FolhaAceite estado={pedido.estado} aoResponder={(aceito) => { pedido.responder(aceito); setPedido(null); }} />;
}
