'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ritmoDaLetra, trechoDecodificando } from '@studoo/contratos';
import { mensagens } from '../mensagens/pt-BR';
import type { TrilhaEmGeracao } from './geracao-ao-vivo';

const t = mensagens.geracao;

/**
 * Fita (docs/ui/DIRECAO-FITA.md §3 e §4, M4 e M9), a criação ao vivo como impressora: a fenda na tinta com a luz verde e o
 * olho "Imprimindo · lição N", o papel que desce uma linha por lição, em mono, e o recorte em zigue-zague embaixo. A lição
 * da vez se escreve letra a letra, num ritmo irregular, com o trecho ainda decodificando; as anteriores ganham o visto.
 * Embaixo, o contador grande das lições prontas e o Stu da impressora. Com movimento reduzido, cada lição sai já impressa.
 * Só a montagem: com a proposta pronta, a tela volta ao mapa da prévia. Entre as partes, o picote com furos.
 */
export function Impressora({ fluxos, aoImprimir, stu }: {
  fluxos: TrilhaEmGeracao['fluxos'];
  /** Uma lição terminou de sair no papel: o anúncio do leitor de tela e o som. */
  aoImprimir: (numero: number, titulo: string) => void;
  /** O único Stu da tela, ao lado do contador. */
  stu: ReactNode;
}) {
  const linhas = fluxos.flatMap((fluxo, parte) => fluxo.licoes.map((titulo, licao) => ({
    titulo, parte, novaParte: licao === 0, tituloDaParte: fluxo.titulo,
  })));
  const [impressas, setImpressas] = useState(0);
  const [letras, setLetras] = useState(0);
  const avisar = useRef(aoImprimir);
  avisar.current = aoImprimir;
  const atual = linhas[impressas];

  useEffect(() => {
    if (!atual) return;
    const terminar = () => {
      setLetras(0);
      setImpressas(impressas + 1);
      avisar.current(impressas + 1, atual.titulo);
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { terminar(); return; }
    let digitadas = 0;
    let relogio: number;
    const passo = () => {
      digitadas += 1;
      setLetras(digitadas);
      relogio = digitadas < atual.titulo.length ? window.setTimeout(passo, ritmoDaLetra(atual.titulo, digitadas)) : window.setTimeout(terminar, 160);
    };
    relogio = window.setTimeout(passo, 120);
    return () => window.clearTimeout(relogio);
  }, [impressas, atual?.titulo]);

  // O papel é só para ver: o leitor de tela ouve cada lição pela região viva da prévia ("Lição N: …").
  return (
    <div className="impressora">
      <div className="impressora__maquina" aria-hidden="true">
        <div className="impressora__fenda">
          <span className="impressora__luz" />
          <span className="olho">{t.imprimindo(Math.min(impressas + 1, Math.max(linhas.length, 1)))}</span>
        </div>
        <div className="impressora__papel">
          <ol>
            {linhas.slice(0, impressas + 1).map((linha, indice) => {
              const escrevendo = indice === impressas;
              const numero = String(indice + 1).padStart(2, '0');
              return (
                <li key={`${linha.parte}-${indice}`} className="impressora__linha" data-escrevendo={escrevendo || undefined}>
                  {linha.novaParte && linha.parte > 0 && <div className="picote" aria-hidden="true" />}
                  {linha.novaParte && <p className="olho impressora__parte">{mensagens.trilha.parte(linha.parte + 1)}{linha.tituloDaParte ? ` · ${linha.tituloDaParte}` : ''}</p>}
                  <div className="impressora__item">
                    <span className="impressora__numero">{numero}</span>
                    <span className="impressora__titulo">{escrevendo ? <Escrevendo titulo={linha.titulo} letras={letras} /> : linha.titulo}</span>
                    {!escrevendo && <span className="impressora__visto">✓</span>}
                  </div>
                </li>
              );
            })}
            {impressas >= linhas.length && (
              <li className="impressora__linha impressora__linha--vazia">
                <div className="impressora__item"><span className="impressora__numero">{String(linhas.length + 1).padStart(2, '0')}</span><span className="impressora__vazio" /></div>
              </li>
            )}
          </ol>
        </div>
      </div>
      <div className="impressora__contador">
        <div>
          <p className="olho">{t.licoesProntas}</p>
          <p key={impressas} className="impressora__numero-grande" aria-hidden="true">{impressas}</p>
        </div>
        <div className="impressora__stu" aria-hidden="true">{stu}</div>
      </div>
    </div>
  );
}

/** A lição da vez: as letras já impressas, algumas ainda embaralhadas em blocos (M9), e o cursor. */
function Escrevendo({ titulo, letras }: { titulo: string; letras: number }) {
  return <>{trechoDecodificando(titulo, letras).map((pedaco, indice) => pedaco.bloco ? <em key={indice}>{pedaco.texto}</em> : pedaco.texto)}<i className="impressora__cursor" /></>;
}
