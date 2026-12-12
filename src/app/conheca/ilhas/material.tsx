'use client';

import { useState } from 'react';
import { Mascote } from '../../../ui/mascote';
import { REPOSITORIO_PUBLICO } from '../dados-estruturados';
import { textos } from '../textos';

const t = textos.material;

/**
 * O trecho vem do teste com fracoes.docx. A explicação foi adaptada para esta página.
 * O botão [1] destaca o trecho e abre a fonte. Sem JavaScript, a fonte já vem aberta pelo CSS.
 */
export function MaterialVivo() {
  const [aberta, setAberta] = useState(false);
  return (
    <div className="cn-material" data-fonte-aberta={aberta || undefined}>
      <figure className="cn-anotacao" data-revelar>
        <figcaption>{t.anotacao.legenda}</figcaption>
        <blockquote>
          <strong>{t.anotacao.titulo}</strong>
          <p><mark className="cn-marca" id="cn-trecho-1">{t.anotacao.marcada}</mark></p>
        </blockquote>
      </figure>

      <p className="cn-vira" aria-hidden="true">
        <svg viewBox="0 0 120 44" width="120" height="44" fill="none" focusable="false">
          <path d="M4 30C30 6 70 4 108 22" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 9" />
          <path d="M96 12l13 10-15 6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>{t.vira}</span>
      </p>

      <article className="cn-licao-exemplo" aria-labelledby="cn-licao-exemplo-titulo" data-revelar>
        <p className="cn-selo">{t.licao.selo}</p>
        <h3 id="cn-licao-exemplo-titulo">{t.licao.titulo}</h3>
        <div className="cn-explica">
          <Mascote expressao="stu-feliz" tamanho={56} animado="uma-vez" className="cn-explica__stu" />
          <div className="cn-explica__balao">
            <p className="cn-explica__quem">{t.licao.quem}</p>
            <p>{t.licao.texto}</p>
            <button type="button" className="cn-citar" aria-expanded={aberta} aria-controls="cn-fonte-1" onClick={() => setAberta(!aberta)}>
              {t.licao.baseado}<span className="cn-citar__numero"><span className="somente-leitor">, fonte </span><span aria-hidden="true">[</span>1<span aria-hidden="true">]</span></span>
            </button>
          </div>
        </div>
        <div className="cn-fonte" id="cn-fonte-1" hidden={!aberta}>
          <p className="cn-fonte__origem"><span className="cn-citar__numero" aria-hidden="true">[1]</span>{t.licao.fonte} · {t.licao.origem}</p>
          <blockquote>“{t.anotacao.marcada}”</blockquote>
          <a className="cn-fonte__link" href={`${REPOSITORIO_PUBLICO}/blob/main/docs/avaliacao-citacao/materiais/fracoes.txt`}>Ler o texto original de frações</a>
        </div>
        <p className="cn-legenda">{t.licao.legenda}</p>
      </article>
    </div>
  );
}
