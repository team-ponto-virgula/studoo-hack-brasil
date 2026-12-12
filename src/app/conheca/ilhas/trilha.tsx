'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { textos } from '../textos';

/** A parada em que a pessoa está: a última cuja região já passou do meio da janela (0 = ainda no alto da página). */
export function paradaAtual(topos: readonly { numero: number; topo: number }[], alturaDaJanela: number): number {
  let atual = 0;
  for (const { numero, topo } of topos) if (topo <= alturaDaJanela * 0.5) atual = Math.max(atual, numero);
  return atual;
}

/** O estado de um marco para quem está na parada `atual`: as que ficaram para trás viram ouro, como as lições concluídas do mapa. */
export const estadoDoMarco = (numero: number, atual: number) => (numero < atual ? 'feito' : numero === atual ? 'atual' : 'adiante');

/** A mesma lista serve à navegação no computador e ao menu recolhível do celular. */
export function Trilha() {
  const [atual, setAtual] = useState(0);
  const total = textos.paradas.length;
  const [aberto, setAberto] = useState(false);
  const menu = useRef<HTMLElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    function fecharFora(evento: Event) {
      if (evento.target instanceof Node && !menu.current?.contains(evento.target)) setAberto(false);
    }
    function fecharComEscape(evento: KeyboardEvent) {
      if (evento.key !== 'Escape') return;
      setAberto(false);
      botao.current?.focus();
    }
    document.addEventListener('pointerdown', fecharFora);
    document.addEventListener('focusin', fecharFora);
    document.addEventListener('keydown', fecharComEscape);
    return () => {
      document.removeEventListener('pointerdown', fecharFora);
      document.removeEventListener('focusin', fecharFora);
      document.removeEventListener('keydown', fecharComEscape);
    };
  }, [aberto]);

  useEffect(() => {
    const cabecalho = document.querySelector<HTMLElement>('.cn-cabecalho');
    const heroi = document.getElementById('conteudo');
    const regioes = Array.from(document.querySelectorAll<HTMLElement>('[data-parada]'));
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      setAtual(paradaAtual(regioes.map((regiao) => ({ numero: Number(regiao.dataset.parada), topo: regiao.getBoundingClientRect().top })), window.innerHeight));
      cabecalho?.toggleAttribute('data-rolou', window.scrollY > 8);
      // No celular, o convite fixo só entra quando o início da página já saiu da tela.
      cabecalho?.toggleAttribute('data-passou-do-alto', heroi !== null && heroi.getBoundingClientRect().bottom < 120);
    };
    const pedir = () => { if (!quadro) quadro = window.requestAnimationFrame(medir); };
    medir();
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    return () => {
      window.removeEventListener('scroll', pedir);
      window.removeEventListener('resize', pedir);
      window.cancelAnimationFrame(quadro);
    };
  }, []);

  useEffect(() => {
    for (const marco of document.querySelectorAll<HTMLElement>('[data-marco]')) marco.dataset.estado = estadoDoMarco(Number(marco.dataset.marco), atual);
  }, [atual]);

  return (
    <nav ref={menu} className="cn-trilha" aria-label={textos.trilha.rotulo}>
      <button ref={botao} type="button" className="cn-trilha__menu" aria-label={textos.trilha.menu}
        aria-expanded={aberto} aria-controls="cn-navegacao" onClick={() => setAberto(!aberto)}>
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.3">
          <path d={aberto ? 'M5 5l14 14M19 5L5 19' : 'M3 5h18M3 12h18M3 19h18'} />
        </svg>
      </button>
      <ol className="cn-trilha__lista" id="cn-navegacao">
        {textos.paradas.map((parada, indice) => {
          const estado = estadoDoMarco(indice + 1, atual);
          return (
            <li key={parada.id} className="cn-trilha__parada" data-estado={estado}>
              <a href={`#${parada.id}`} aria-current={estado === 'atual' ? 'step' : undefined} onClick={() => setAberto(false)}>{parada.atalho}</a>
            </li>
          );
        })}
      </ol>
      <span className="cn-trilha__barra" aria-hidden="true" style={{ '--feito': Math.min(1, atual / (total + 1)) } as CSSProperties} />
    </nav>
  );
}
