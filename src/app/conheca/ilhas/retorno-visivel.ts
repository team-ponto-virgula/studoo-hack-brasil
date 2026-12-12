'use client';

import { useEffect, useRef } from 'react';

/** Ao abrir uma pista, revele o fim do cartão sem tirar as opções da tela nem mudar o foco. */
export function useRetornoVisivel<Controle extends HTMLElement = HTMLDivElement, Cartao extends HTMLElement = HTMLDivElement>(resposta: unknown) {
  const controle = useRef<Controle>(null);
  const cartao = useRef<Cartao>(null);

  useEffect(() => {
    if (!resposta || !controle.current || !cartao.current) return;
    const inicio = controle.current.getBoundingClientRect();
    // Durante a pausa do Stu, a pessoa pode ter saído da atividade.
    if (inicio.top >= window.innerHeight || inicio.bottom <= 0) return;
    const cabecalho = document.querySelector('.cn-cabecalho')?.getBoundingClientRect().height ?? 0;
    const falta = cartao.current.getBoundingClientRect().bottom + 16 - window.innerHeight;
    const distancia = Math.min(falta, inicio.top - cabecalho - 16);
    if (distancia > 0) {
      const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollBy({ top: distancia, behavior: reduzir ? 'instant' : 'smooth' });
    }
  }, [resposta]);

  return { controle, cartao };
}
