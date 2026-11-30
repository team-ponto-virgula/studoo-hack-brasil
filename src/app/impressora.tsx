'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { agendaDaLinha, trechoDecodificando } from '@studoo/contratos';
import { mensagens } from '../mensagens/pt-BR';
import { Icone } from '../ui';
import type { TrilhaEmGeracao } from './geracao-ao-vivo';
import { DURACAO_ACOMPANHAR_MS, rolarAte } from './previa-trilha-regras';

const t = mensagens.geracao;

/** Movimento reduzido, ao vivo: ligar no meio da impressão para o relógio e imprime o resto de uma vez. */
function useMovimentoReduzido() {
  const [reduzir, setReduzir] = useState(false);
  useEffect(() => {
    const consulta = window.matchMedia('(prefers-reduced-motion: reduce)');
    const atualizar = () => setReduzir(consulta.matches);
    atualizar();
    consulta.addEventListener('change', atualizar);
    return () => consulta.removeEventListener('change', atualizar);
  }, []);
  return reduzir;
}

/**
 * Fita (docs/ui/DIRECAO-FITA.md §3 e §4, M4 e M9), a criação ao vivo como impressora: a fenda na tinta com a luz verde e o
 * olho "Imprimindo · lição N", o papel que desce uma linha por lição, em mono, e o recorte em zigue-zague embaixo. A lição
 * da vez se escreve letra a letra, num ritmo irregular, com o trecho ainda decodificando; as anteriores ganham o visto. Com a
 * proposta inteira já na mão (`completa`, como chega da IA real), cada linha sai em até ~200 ms (agendaDaLinha), sem segurar a prévia.
 * Embaixo, o contador grande das lições prontas e o Stu da impressora. Com movimento reduzido, cada lição sai já impressa.
 * Só a montagem: com a proposta pronta, a tela volta ao mapa da prévia. Entre as partes, o picote com furos.
 * Como os nós do mapa: cada lição impressa é um botão que abre o resumo, e a área acompanha a lição nova até a pessoa
 * subir para ler, focar ou abrir uma linha (aí aparece "Ver a lição nova", que retoma).
 */
export function Impressora({ fluxos, completa = false, aoImprimir, aoMudarEstado, stu }: {
  fluxos: TrilhaEmGeracao['fluxos'];
  /** A proposta chegou inteira: as linhas que faltam se imprimem depressa (M4, agendaDaLinha). */
  completa?: boolean;
  /** Uma lição terminou de sair no papel: o anúncio do leitor de tela e o som. */
  aoImprimir: (numero: number, titulo: string) => void;
  /** Para a prévia trocar para o mapa só quando a fila terminou e a pessoa não está lendo (revisão da Garça, 28/11). */
  aoMudarEstado?: (estado: { terminou: boolean; lendo: boolean }) => void;
  /** O único Stu da tela, ao lado do contador. */
  stu: ReactNode;
}) {
  const linhas = fluxos.flatMap((fluxo, parte) => fluxo.licoes.map((titulo, licao) => ({
    titulo, parte, novaParte: licao === 0, tituloDaParte: fluxo.titulo, resumo: fluxo.resumos?.[licao],
  })));
  const [impressas, setImpressas] = useState(0);
  const [letras, setLetras] = useState(0);
  /** As letras à mostra agora: se a proposta completa no meio de uma linha, ela segue dali, sem recomeçar. */
  const letrasAgora = useRef(0);
  const mostrar = (quantas: number) => { letrasAgora.current = quantas; setLetras(quantas); };
  const [aberta, setAberta] = useState<number | null>(null);
  const [acompanhando, setAcompanhando] = useState(true);
  const reduzir = useMovimentoReduzido();
  const area = useRef<HTMLDivElement>(null);
  const maiorRolagem = useRef(0);
  const cancelarRolagem = useRef<(() => void) | null>(null);
  /** A pausa veio do foco ou de abrir uma linha: só a pílula retoma (rolar até o fim, que o próprio foco pode causar, não). */
  const lendoUmaLinha = useRef(false);
  const avisar = useRef(aoImprimir);
  avisar.current = aoImprimir;
  const avisarEstado = useRef(aoMudarEstado);
  avisarEstado.current = aoMudarEstado;
  const atual = linhas[impressas];
  const licaoNova = Math.min(impressas + 1, linhas.length);

  useEffect(() => {
    if (!atual) return;
    const terminar = () => {
      mostrar(0);
      setImpressas(impressas + 1);
      avisar.current(impressas + 1, atual.titulo);
    };
    if (reduzir) { terminar(); return; }
    const { passos, fim } = agendaDaLinha(atual.titulo, completa, letrasAgora.current);
    let proximo = 0;
    let relogio: number;
    const seguir = () => {
      const passo = passos[proximo++];
      relogio = passo ? window.setTimeout(() => { mostrar(passo.letras); seguir(); }, passo.espera) : window.setTimeout(terminar, fim);
    };
    seguir();
    return () => window.clearTimeout(relogio);
  }, [impressas, atual?.titulo, reduzir, completa]); // eslint-disable-line react-hooks/exhaustive-deps

  /** A linha mais nova a 60% da área (a mesma conta do mapa da prévia). */
  function irAteALinhaNova(duracao: number) {
    const caixa = area.current;
    const linha = caixa?.querySelector<HTMLElement>('[data-mais-nova]');
    if (!caixa || !linha) return;
    const centro = linha.getBoundingClientRect().top - caixa.getBoundingClientRect().top + caixa.scrollTop + linha.offsetHeight / 2;
    cancelarRolagem.current?.();
    cancelarRolagem.current = rolarAte(caixa, Math.max(0, centro - caixa.clientHeight * 0.6), duracao, () => undefined);
  }
  useLayoutEffect(() => {
    if (acompanhando) irAteALinhaNova(reduzir ? 0 : DURACAO_ACOMPANHAR_MS);
  }, [impressas, acompanhando]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => cancelarRolagem.current?.(), []);
  const terminou = linhas.length > 0 && impressas >= linhas.length;
  useEffect(() => { avisarEstado.current?.({ terminou, lendo: !acompanhando }); }, [terminou, acompanhando]);

  /** Focar ou abrir uma linha impressa: para de acompanhar, para a próxima impressão não rolar a linha para fora. */
  function pausarParaLer() {
    lendoUmaLinha.current = true;
    cancelarRolagem.current?.();
    setAcompanhando(false);
  }

  function voltarAAcompanhar() {
    lendoUmaLinha.current = false;
    maiorRolagem.current = 0;
    area.current?.focus({ preventScroll: true });
    setAcompanhando(true);
  }

  return (
    <div className="impressora" ref={area} tabIndex={-1} onScroll={(evento) => {
      const { scrollTop, scrollHeight, clientHeight } = evento.currentTarget;
      if (lendoUmaLinha.current) return;
      if (scrollHeight - clientHeight - scrollTop < 24) { maiorRolagem.current = scrollTop; setAcompanhando(true); }
      else if (scrollTop < maiorRolagem.current - 40) setAcompanhando(false);
      else maiorRolagem.current = Math.max(maiorRolagem.current, scrollTop);
    }}>
      <div className="impressora__maquina">
        <div className="impressora__fenda" aria-hidden="true">
          <span className="impressora__luz" />
          <span className="olho">{t.imprimindo(Math.max(licaoNova, 1))}</span>
        </div>
        <div className="impressora__papel">
          {/* As lições impressas, para ler e abrir; a da vez fica fora do leitor até sair inteira (aí a prévia anuncia "Lição N: …"). */}
          <ol aria-label={t.contexto}>
            {linhas.slice(0, impressas + 1).map((linha, indice) => {
              const escrevendo = indice === impressas;
              const numero = String(indice + 1).padStart(2, '0');
              const mostrar = aberta === indice && !escrevendo;
              return (
                <li key={`${linha.parte}-${indice}`} className="impressora__linha" data-escrevendo={escrevendo || undefined}
                  data-mais-nova={indice === Math.min(impressas, linhas.length - 1) || undefined}>
                  {linha.novaParte && linha.parte > 0 && <div className="picote" aria-hidden="true" />}
                  {linha.novaParte && <p className="olho impressora__parte">{mensagens.trilha.parte(linha.parte + 1)}{linha.tituloDaParte ? ` · ${linha.tituloDaParte}` : ''}</p>}
                  {escrevendo
                    ? <div className="impressora__item" aria-hidden="true">
                      <span className="impressora__numero">{numero}</span>
                      <span className="impressora__titulo"><Escrevendo titulo={linha.titulo} letras={letras} /></span>
                    </div>
                    : <button type="button" className="impressora__item" aria-expanded={mostrar} onFocus={pausarParaLer}
                      onClick={() => { pausarParaLer(); setAberta(mostrar ? null : indice); }}>
                      <span className="impressora__numero">{numero}</span>
                      <span className="impressora__titulo">{linha.titulo}</span>
                      <span className="impressora__visto" aria-hidden="true">✓</span>
                    </button>}
                  {mostrar && <p className="impressora__resumo">{linha.resumo || mensagens.licao.audio.previaAbre}</p>}
                </li>
              );
            })}
            {impressas >= linhas.length && (
              <li className="impressora__linha impressora__linha--vazia" aria-hidden="true">
                <div className="impressora__item"><span className="impressora__numero">{String(linhas.length + 1).padStart(2, '0')}</span><span className="impressora__vazio" /></div>
              </li>
            )}
          </ol>
        </div>
      </div>
      <div className="impressora__contador">
        <div>
          <p className="olho">{t.licoesProntas}</p>
          <p key={impressas} className="impressora__numero-grande">{impressas}</p>
        </div>
        <div className="impressora__stu" aria-hidden="true">{stu}</div>
      </div>
      {!acompanhando && linhas.length > 0 && (
        <button type="button" className="previa-seguir" onClick={voltarAAcompanhar}>
          <Icone nome="seta" />{t.verLicaoNova(licaoNova)}
        </button>
      )}
    </div>
  );
}

/** A lição da vez: as letras já impressas, algumas ainda embaralhadas em blocos (M9), e o cursor. */
function Escrevendo({ titulo, letras }: { titulo: string; letras: number }) {
  return <>{trechoDecodificando(titulo, letras).map((pedaco, indice) => pedaco.bloco ? <em key={indice}>{pedaco.texto}</em> : pedaco.texto)}<i className="impressora__cursor" /></>;
}
