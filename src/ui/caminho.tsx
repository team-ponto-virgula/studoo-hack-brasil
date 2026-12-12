'use client';

import { folgaDaLegenda, trechosDoLetreiro } from '../../packages/contratos/src/fita-letreiro';
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { CATALOGO_STU, textosPreparo, type AssuntoDoStu, type MotivoRever, type NomeStu } from '@studoo/contratos';
import { mensagens } from '../mensagens/pt-BR';
import { Botao } from './componentes';
import { Mascote } from './mascote';
import { Confete } from './festa';
import { Desenho, Fronteira, coresDaRegiao } from './mundo';
import { desenhosQueBalancam, enfeitesDaLinha, regiaoDoTrecho, type NomeDesenho } from './mundo-desenhos';
import { enquadrarLicao } from './enquadrar-licao';
import './caminho.css';

export type EstadoNo = 'concluida' | 'atual' | 'bloqueada' | 'previa';
/** Lição no caminho; `trecho` é a posição do fluxo e só serve para desenhar o marco e a região do mundo. */
/**
 * `andamento`: a lição atual foi começada e tem o andamento guardado (o balão diz Continuar, não Começar).
 * `rever`: por que vale rever a lição concluída (`motivoParaRever`); o mapa marca "Vale rever" e o balão diz o motivo.
 */
/** `resumo`: na prévia, o que a lição ensina (o balão do toque mostra). */
export type NoCaminho = { id: string; titulo: string; estado: EstadoNo; trecho: number; emPreparo?: true; ponte?: { concluida: boolean }; andamento?: boolean; rever?: MotivoRever; resumo?: string; assunto?: AssuntoDoStu };

/** O título sem quebra no meio de uma palavra com hífen (“check-" numa linha e “in” na outra). */
/**
 * A pose do Stu do assunto da lição (o bilhete da prévia e a etiqueta da lição atual). Na revisão, sem assunto ou com uma
 * chave cuja imagem ainda não entrou no kit, nenhuma (fica o glifo, ou nada).
 */
export function poseDoNo(no: NoCaminho): NomeStu | null {
  const nome = `assunto-${no.assunto}`;
  return no.assunto && !no.titulo.startsWith('Revis') && nome in CATALOGO_STU ? (nome as NomeStu) : null;
}

export function semQuebrarHifen(texto: string): ReactNode {
  const partes = texto.split(/(\S*\p{L}-\p{L}\S*)/u);
  return partes.length === 1 ? texto : partes.map((parte, indice) => (indice % 2 ? <span key={indice} className="sem-quebra">{parte}</span> : parte));
}

/** Os selos embaixo do nó: reforço pendente; se concluído, a marca da ponte feita vem primeiro e "Vale rever" segue junto quando houver. */
function selosDoNo(no: NoCaminho): { icone: NomeIcone; texto: string }[] {
  if (no.ponte && !no.ponte.concluida) return [{ icone: 'revisao', texto: mensagens.estudio.ponteMapa }];
  const selos: { icone: NomeIcone; texto: string }[] = [];
  if (no.ponte) selos.push({ icone: 'check', texto: mensagens.estudio.ponteMapaFeita });
  if (no.rever && no.estado === 'concluida') selos.push({ icone: 'revisao', texto: mensagens.trilha.valeRever });
  return selos;
}

export type NomeIcone = 'check' | 'livro' | 'revisao' | 'cadeado' | 'bandeira' | 'trofeu' | 'fechar' | 'olho' | 'olhoFechado' | 'seta'
  | 'lampada' | 'relogio' | 'alvo' | 'som' | 'pessoa' | 'compartilhar' | 'copiar' | 'camera' | 'imagem' | 'lapis' | 'grafico' | 'lixeira' | 'bussola' | 'valeu' | 'mais' | 'bandeirinha'
  | 'elo' | 'telaCheia' | 'alerta' | 'setaVoltar' | 'pessoaMais' | 'engrenagem' | 'novo'
  | 'somUmaOnda' | 'somCortado' | 'ondas' | 'chuva' | 'fones' | 'livros' | 'folha' | 'info';

const desenhos: Record<NomeIcone, ReactNode> = {
  // Controle de som (spec 12): o alto-falante com uma onda e cortado, e os ícones dos climas.
  somUmaOnda: <><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.5 9a4 4 0 0 1 0 6" /></>,
  somCortado: <><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.5 9.5l5 5M20.5 9.5l-5 5" /></>,
  ondas: <path d="M3.5 9.5c2.8-2.4 5.7-2.4 8.5 0s5.7 2.4 8.5 0M3.5 14.5c2.8-2.4 5.7-2.4 8.5 0s5.7 2.4 8.5 0" />,
  chuva: <><path d="M7 14.5a4 4 0 0 1 .4-8 5 5 0 0 1 9.6 1.5 3.3 3.3 0 0 1-.5 6.5z" /><path d="M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5" /></>,
  fones: <><path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2" /><rect x="3.5" y="13.5" width="4" height="6.5" rx="1.8" /><rect x="16.5" y="13.5" width="4" height="6.5" rx="1.8" /></>,
  livros: <><rect x="4" y="5" width="4" height="14.5" rx="1" /><rect x="9.5" y="7" width="4" height="12.5" rx="1" /><path d="M15.2 8.4l3.6-1 3 11.8-3.6 1z" /></>,
  folha: <><path d="M5.5 18.5C5 11 9.5 5.5 19 5c.3 8.8-4.7 13.6-13.5 13.5z" /><path d="M5.5 18.5L13 11" /></>,
  info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5" /><circle cx="12" cy="7.8" r="0.6" fill="currentColor" /></>,
  check: <path d="M5 12.5l4.2 4.2L19 7" />,
  livro: <><path d="M12 6.5C10.3 5.3 8 4.8 4.5 5v12.5c3.5-.2 5.8.3 7.5 1.5 1.7-1.2 4-1.7 7.5-1.5V5c-3.5-.2-5.8.3-7.5 1.5z" /><path className="icone__detalhe" d="M12 6.5V19" /></>,
  // Repetir: arco de três quartos com uma seta, o mesmo desenho do app.
  revisao: <path d="M6.7 6.7A7.5 7.5 0 1 1 6.7 17.3M10.6 15.5H5.8v4.7" />,
  cadeado: <><rect x="5.5" y="10.5" width="13" height="9" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></>,
  // Bandeira cheia (pano preenchido), legível mesmo pequena; a mesma do app.
  bandeira: <><path d="M6 20V4.5" /><path d="M6 5h10.5l-2 3.5 2 3.5H6z" fill="currentColor" /></>,
  trofeu: <path d="M8 4.5h8V10a4 4 0 0 1-8 0V4.5zM8 6.5H5.5a2.5 2.5 0 0 0 2.5 3.5M16 6.5h2.5a2.5 2.5 0 0 1-2.5 3.5M12 14v3.5M8.5 20h7" />,
  fechar: <path d="M7 7l10 10M17 7L7 17" />,
  olho: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>,
  olhoFechado: <path d="M4 4l16 16M9.9 5.8A9.6 9.6 0 0 1 12 5.5C18 5.5 21.5 12 21.5 12a17 17 0 0 1-3 3.7M6.4 7.4A17 17 0 0 0 2.5 12S6 18.5 12 18.5a9.4 9.4 0 0 0 4-.9M9.9 9.9a3 3 0 0 0 4.2 4.2" />,
  seta: <path d="M5 12h14M13 6l6 6-6 6" />,
  lampada: <path d="M9.5 18h5M10.5 21h3M12 3.5a5.5 5.5 0 0 0-3.2 10c.7.5 1.2 1.3 1.2 2.2v.3h4v-.3c0-.9.5-1.7 1.2-2.2A5.5 5.5 0 0 0 12 3.5z" />,
  relogio: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  alvo: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="0.8" /></>,
  // Alto-falante com duas ondas: ouvir uma frase, um áudio ou um acorde.
  som: <><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.5 9a4 4 0 0 1 0 6M18.3 6.3a8 8 0 0 1 0 11.4" /></>,
  pessoa: <><circle cx="12" cy="8.5" r="3.8" /><path d="M4.8 20c.9-3.8 3.7-5.8 7.2-5.8s6.3 2 7.2 5.8" /></>,
  // Três pontos ligados: compartilhar.
  compartilhar: <><circle cx="17.5" cy="5.5" r="2.5" /><circle cx="6.5" cy="12" r="2.5" /><circle cx="17.5" cy="18.5" r="2.5" /><path d="M8.7 10.8l6.6-4M8.7 13.2l6.6 4" /></>,
  copiar: <><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" /><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" /></>,
  camera: <><path d="M4 8.5A2 2 0 0 1 6 6.5h2l1.5-2h5l1.5 2h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /><circle cx="12" cy="13" r="3.5" /></>,
  imagem: <><rect x="4" y="4.5" width="16" height="15" rx="3" /><circle cx="9" cy="9.5" r="1.6" /><path d="M4.5 17l4.5-4.5 3.5 3.5 2.5-2.5 4.5 4.5" /></>,
  lapis: <path d="M14.5 5.5l4 4M5 19l1-4.5L15.5 5a1.4 1.4 0 0 1 2 0l1.5 1.5a1.4 1.4 0 0 1 0 2L9.5 18z" />,
  // Gráfico (spec 15, seção 13): os eixos e uma linha que sobe, na frente do alt da figura que não coube.
  grafico: <path d="M5 4.5V19h14.5M8.5 15l3.5-4 3 2.5 4-5.5" />,
  lixeira: <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10.5 10.5v5M13.5 10.5v5" />,
  bussola: <><circle cx="12" cy="12" r="8.5" /><path className="icone__detalhe" d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
  // Valeu: coração com a curva de um sorriso (agradecer, não "curtir" uma pessoa).
  valeu: <path d="M12 19.5s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10z" />,
  // Fita: o "+" de Nova trilha, na barra de baixo e na lateral (protótipo B).
  novo: <path d="M12 5v14M5 12h14" />,
  mais: <><circle cx="6" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="18" cy="12" r="1.3" fill="currentColor" /></>,
  bandeirinha: <><path d="M6 20.5V4" /><path d="M6 4.5h11l-2.5 4 2.5 4H6" /></>,
  // Elo de corrente: "Só com o link" (estado), diferente de "Copiar link" (ação).
  elo: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  // Quatro cantos: tela cheia (Apresentar).
  telaCheia: <path d="M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15" />,
  // Alerta: círculo com exclamação (erro no campo).
  alerta: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5v5.5" /><circle cx="12" cy="16.3" r="0.6" fill="currentColor" /></>,
  setaVoltar: <path d="M19 12H5M11 6l-6 6 6 6" />,
  // Pessoa com "+": Seguir.
  // Engrenagem: configurações da trilha.
  engrenagem: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
  pessoaMais: <><circle cx="10" cy="8.5" r="3.8" /><path d="M3 20c.9-3.8 3.6-5.8 7-5.8 1.6 0 3 .4 4.2 1.2M18.5 13.5v6M15.5 16.5h6" /></>,
};

export function Icone({ nome }: { nome: NomeIcone }) {
  return (
    <svg className="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {desenhos[nome]}
    </svg>
  );
}

/**
 * Ícone do nó: concluída mostra o visto; as outras mostram o tipo da lição (a bloqueada ganha o cadeado como selo).
 * O contrato ainda não tem o tipo da lição, então a revisão é reconhecida pelo título ("Revisão…").
 */
function iconeDoNo(no: NoCaminho): NomeIcone {
  if (no.estado === 'concluida') return 'check';
  return no.titulo.trim().toLocaleLowerCase('pt-BR').startsWith('revis') ? 'revisao' : 'livro';
}

/**
 * Posição horizontal do nó, em % da coluna do caminho: uma serpentina suave (como as trilhas dos apps de idiomas),
 * deslocada meio passo para nenhum nó ficar exatamente no centro (o rótulo ao lado sempre tem espaço).
 */
export function posicaoX(indice: number) {
  return Math.round((50 + 23 * Math.sin(((indice + 0.5) * Math.PI) / 4)) * 10) / 10;
}

/** Curva da ligação: do centro de um nó ao centro do próximo (ou da chegada, no meio). */
function tracado(de: number, ate: number) {
  return `M${de} 0C${de} 55 ${ate} 45 ${ate} 100`;
}

/** Lições de cada trecho e quantas já foram concluídas, para as faixas de "Parte". */
function resumoDosTrechos(nos: readonly NoCaminho[]) {
  const resumo = new Map<number, { total: number; feitas: number; previa: boolean }>();
  for (const no of nos) {
    const atual = resumo.get(no.trecho) ?? { total: 0, feitas: 0, previa: false };
    atual.total += 1;
    if (no.estado === 'concluida') atual.feitas += 1;
    if (no.estado === 'previa') atual.previa = true;
    resumo.set(no.trecho, atual);
  }
  return resumo;
}

/** O andamento de uma parte: "2 lições" na prévia, "1 de 2 concluídas" ou "Parte concluída". */
function textoDaParte(resumo: { total: number; feitas: number; previa: boolean }) {
  if (resumo.previa) return mensagens.trilha.parteLicoes(resumo.total);
  return resumo.feitas === resumo.total ? mensagens.trilha.parteVencida : mensagens.trilha.parteProgresso(resumo.feitas, resumo.total);
}

/** Faixa que abre cada parte da trilha: número, andamento e, quando vencida, o dourado. Sem nome de assunto. */
function FaixaParte({ numero, resumo, trecho }: { numero: number; trecho: number; resumo?: { total: number; feitas: number; previa: boolean } }) {
  if (!resumo) return null;
  const vencida = !resumo.previa && resumo.feitas === resumo.total;
  const texto = textoDaParte(resumo);
  return (
    <span className="caminho-parte" data-vencida={vencida || undefined} aria-hidden="true" style={coresDaRegiao(trecho)}>
      <span className="caminho-parte__selo"><Icone nome={vencida ? 'trofeu' : 'bandeira'} /></span>
      <span className="caminho-parte__texto">
        <span className="caminho-parte__numero">{mensagens.trilha.parte(numero)}</span>
        <span className="caminho-parte__andamento">{texto}</span>
      </span>
    </span>
  );
}

/** O que falta para liberar um nó: as lições pendentes antes dele, a começar pela atual. */
function explicar(nos: readonly NoCaminho[], indice: number, preparoParado = false) {
  if (nos[indice].emPreparo) return preparoParado ? textosPreparo.licaoParada : textosPreparo.licaoEmPreparo;
  // Na prévia, a lição ainda não existe: o balão diz como abri-la (antes, o toque não fazia nada).
  if (nos[indice].estado === 'previa') {
    const { resumo } = nos[indice];
    return resumo ? mensagens.licao.audio.previaResumo(resumo) : mensagens.licao.audio.previaAbre;
  }
  if (nos[indice].estado === 'concluida') {
    const motivo = nos[indice].rever;
    if (motivo) return mensagens.trilha.concluidaRever(motivo);
    return nos[indice].ponte ? mensagens.trilha.concluidaComReforco : mensagens.trilha.concluidaTexto;
  }
  const pendentes = nos.slice(0, indice).filter((anterior) => anterior.estado !== 'concluida');
  const comeco = pendentes.find((anterior) => anterior.estado === 'atual') ?? pendentes[0];
  if (!comeco) return mensagens.trilha.bloqueadaSemPasso;
  return pendentes.length === 1
    ? mensagens.trilha.bloqueadaUma(comeco.titulo)
    : mensagens.trilha.bloqueadaVarias(pendentes.length, comeco.titulo);
}

function classeDoEnfeite(nome: NomeDesenho, base: string) {
  return desenhosQueBalancam.has(nome) ? `${base} caminho-enfeite--balanca` : base;
}

/** Um trecho está vencido quando todas as suas lições estão concluídas: o marco que o fecha fica dourado. */
function trechoVencido(nos: readonly NoCaminho[], trecho: number) {
  return nos.every((no) => no.trecho !== trecho || no.estado === 'concluida');
}

/** O número da lição com dois dígitos ("03"), no nó e no numeral vazado da Fita. */
const doisDigitos = (numero: number) => String(numero).padStart(2, '0');

/**
 * A fita da direção Fita (docs/ui/DIRECAO-FITA.md §3, mapa): uma curva contínua pelo centro de cada nó, com tangentes
 * verticais (o zigue-zague da serpentina atual), que sai um pouco acima do primeiro e, com chegada, termina no meio, no troféu.
 */
export function tracadoDaFita(pontos: readonly { x: number; y: number }[], fimX: number | null, fimY: number) {
  const [primeiro] = pontos;
  let d = `M${primeiro.x} 34L${primeiro.x} ${primeiro.y}`;
  for (let i = 1; i < pontos.length; i += 1) {
    const a = pontos[i - 1];
    const b = pontos[i];
    const meio = (b.y - a.y) / 2;
    d += `C${a.x} ${a.y + meio} ${b.x} ${b.y - meio} ${b.x} ${b.y}`;
  }
  const ultimo = pontos[pontos.length - 1];
  if (fimX !== null) {
    const meio = (fimY - ultimo.y) / 2;
    d += `C${ultimo.x} ${ultimo.y + meio} ${fimX} ${fimY - meio} ${fimX} ${fimY}`;
  }
  return d;
}

/**
 * Caminho único e contínuo de lições, na ordem de aprendizado, com nós que alternam de lado, sobre um mundo ilustrado:
 * cada trecho da trilha é uma região (campos, floresta, montanhas…), com enfeites nas bordas e uma fronteira ondulada.
 * Não agrupa por assunto: entre um trecho e outro aparece só o marco, sem nome, sobre a fronteira.
 * O leitor de tela ouve o marco como "Marco 1", "Marco 2"…, logo depois do último nó do trecho; o cenário fica de fora.
 * O nó atual abre a lição; concluído ou bloqueado abre um balão que explica o estado.
 * O Stu acompanha a pessoa: fica ao lado do nó atual (e, com tudo concluído, ao lado do troféu); a frase `stu` vai numa
 * placa no alto do mapa. Sem nó atual (a prévia da geração), o Stu abre o mapa com a frase num balão e, enquanto a IA
 * monta a trilha, as `dicas` se revezam embaixo dela.
 * Com `chegada`, o caminho termina no topo, com o troféu, que fica dourado quando todas as lições estão concluídas.
 * Com `montando`, a trilha ainda está sendo gerada: cada nó novo cai no lugar e o cenário brota junto, a posição não tem
 * total e um nó em esqueleto marca onde a próxima lição vai aparecer. A tela acompanha esse nó enquanto a pessoa está
 * olhando o fim do caminho. Quando a montagem termina, o troféu entra com confete.
 * Ao abrir, os nós entram em sequência. Com `recemConcluida`, o nó da lição que a pessoa acabou de concluir comemora,
 * a linha até o próximo se desenha e só então o próximo nó se abre.
 */
export function Caminho({ nos, stu, dicas = [], chegada = true, montando = false, ocupado = false, abrindo = null, liberadas = [],
  rolarPara = null, recemConcluida = null, aoAbrir, aoRetomarPreparo }: {
  nos: readonly NoCaminho[];
  stu?: string;
  dicas?: readonly string[];
  recemConcluida?: string | null;
  chegada?: boolean;
  montando?: boolean;
  ocupado?: boolean;
  abrindo?: string | null;
  liberadas?: readonly string[];
  rolarPara?: string | null;
  aoAbrir?: (no: NoCaminho) => void;
  /** Só com o preparo das próximas lições interrompido: o balão da lição em preparo diz que parou e oferece a mesma retomada do topo (X21). */
  aoRetomarPreparo?: () => void;
}) {
  const [aberto, setAberto] = useState<string | null>(null);
  const [anuncio, setAnuncio] = useState('');
  // A entrada em sequência só acontece numa trilha que já abre pronta, não quando a geração termina.
  const [entrada] = useState(() => !montando);
  const [dica, setDica] = useState(0);
  const [festaNaChegada, setFestaNaChegada] = useState(false);
  const [trofeuTocado, setTrofeuTocado] = useState(0);
  const botoes = useRef(new Map<string, HTMLButtonElement>());
  const balao = useRef<HTMLDivElement>(null);
  const vindo = useRef<HTMLLIElement>(null);
  const fim = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLOListElement>(null);
  const [fita, setFita] = useState<{ d: string; trechos: ReturnType<typeof trechosDoLetreiro>; largura: number; altura: number } | null>(null);
  const estavaMontando = useRef(montando);
  const base = useId();
  const idFita = `fita${base.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const primeiraLiberada = liberadas[0] ?? null;
  const total = nos.length;
  const comChegada = chegada && total > 0;
  const trechos = Array.from(new Set(nos.map((no) => no.trecho)));
  const tudoFeito = total > 0 && nos.every((no) => no.estado === 'concluida');
  const primeiroTrecho = nos[0]?.trecho ?? 0;
  const ultimoTrecho = nos[total - 1]?.trecho ?? 0;
  const guiaNoCaminho = !montando && nos.some((no) => no.estado === 'atual');
  const stuNaChegada = !montando && tudoFeito;
  const comRecem = recemConcluida !== null && nos.some((no) => no.id === recemConcluida);
  const resumoTrechos = resumoDosTrechos(nos);
  // Fita: o Stu fica embaixo à direita, abaixo da legenda de duas lições depois da atual (ou da última), como no protótipo.
  const indiceAtual = nos.findIndex((no) => no.estado === 'atual');
  const indiceStu = guiaNoCaminho && indiceAtual >= 0 ? Math.min(indiceAtual + 2, total - 1) : -1;

  // A fita passa pelo centro de cada nó: mede as posições do layout (offset*, relativas ao .caminho, sem as transformações
  // da entrada). Trocar de balão pode mover os nós sem mudar a altura total da lista.
  useEffect(() => {
    const ol = lista.current;
    if (!ol) return;
    const legendas = ol.querySelectorAll<HTMLElement>('.caminho-no__texto, .caminho-no__etiqueta');
    const medir = () => {
      const folgas = Array.from(legendas, legenda => folgaDaLegenda(legenda.offsetHeight, legenda.classList.contains('caminho-no__etiqueta')));
      legendas.forEach((legenda, indice) => {
        legenda.closest('li')?.style.setProperty('--folga-legenda', `${folgas[indice]}px`);
      });
      const pontos = Array.from(ol.children).flatMap((li) => {
        const alvo = li.querySelector<HTMLElement>(':scope > .caminho-no__alvo');
        if (!(li instanceof HTMLElement) || !alvo) return [];
        return [{ x: alvo.offsetLeft + alvo.offsetWidth / 2, y: li.offsetTop + alvo.offsetTop + alvo.offsetHeight / 2 }];
      });
      if (pontos.length === 0) { setFita(null); return; }
      const largura = ol.offsetWidth;
      const altura = ol.offsetTop + ol.offsetHeight + 48;
      const titulos = nos.map(no => no.id === aberto ? '' : no.titulo);
      setFita({ trechos: trechosDoLetreiro(pontos, comChegada ? { x: largura / 2, y: altura - 8 } : null, titulos), d: tracadoDaFita(pontos, comChegada ? largura / 2 : null, altura - 8), largura, altura });
    };
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(medir);
    observador.observe(ol);
    legendas.forEach(legenda => observador.observe(legenda));
    if (ol.parentElement) observador.observe(ol.parentElement);
    return () => observador.disconnect();
  }, [nos, montando, comChegada, aberto]);

  // Enquanto a IA monta a trilha, uma dica nova a cada poucos segundos.
  useEffect(() => {
    if (!montando || dicas.length < 2) return;
    const intervalo = window.setInterval(() => setDica((atual) => (atual + 1) % dicas.length), 3600);
    return () => window.clearInterval(intervalo);
  }, [montando, dicas.length]);

  useEffect(() => {
    if (!primeiraLiberada) return;
    const titulo = nos.find((no) => no.id === primeiraLiberada)?.titulo;
    if (!titulo) return;
    const espera = window.setTimeout(() => setAnuncio(mensagens.trilha.liberada(titulo)), 900);
    return () => window.clearTimeout(espera);
  }, [primeiraLiberada, nos]);

  useEffect(() => {
    if (!rolarPara) return;
    const quadro = window.requestAnimationFrame(() => {
      const botao = botoes.current.get(rolarPara);
      if (botao) enquadrarLicao(botao);
    });
    return () => window.cancelAnimationFrame(quadro);
  }, [rolarPara]);

  useEffect(() => {
    if (ocupado) setAberto(null);
  }, [ocupado]);

  // Com o nó atual (e o balão "Começar") à vista, o cartão fixo da próxima lição sai de cena: uma ação só por vez.
  const idAtual = nos.find((no) => no.estado === 'atual')?.id ?? null;
  useEffect(() => {
    const raiz = document.documentElement;
    const lente = idAtual ? botoes.current.get(idAtual) : undefined;
    if (!lente || typeof IntersectionObserver === 'undefined') return;
    // A faixa do título e as abas podem crescer com a fonte. O cartão sai assim que a lição entra na área livre.
    const alvos = [lente, lente.querySelector<HTMLElement>('.caminho-no__etiqueta')].filter((alvo): alvo is HTMLElement => alvo !== null);
    const topo = document.querySelector<HTMLElement>('.trilha-topo');
    const abas = document.querySelector<HTMLElement>('.navegacao-mobile');
    let observador: IntersectionObserver;
    function medirArea() {
      const cima = topo && getComputedStyle(topo).position === 'sticky' ? topo.offsetHeight : 0;
      const baixo = abas?.offsetHeight ?? 0;
      observador?.disconnect();
      const vistos = new Set<Element>();
      observador = new IntersectionObserver((entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) vistos.add(entrada.target);
          else vistos.delete(entrada.target);
        }
        raiz.toggleAttribute('data-atual-visivel', vistos.size > 0);
      }, { rootMargin: `-${cima}px 0px -${baixo}px 0px` });
      alvos.forEach((alvo) => observador.observe(alvo));
    }
    medirArea();
    const medidas = new ResizeObserver(medirArea);
    if (topo) medidas.observe(topo);
    if (abas) medidas.observe(abas);
    return () => {
      medidas.disconnect();
      observador.disconnect();
      raiz.removeAttribute('data-atual-visivel');
    };
  }, [idAtual]);

  // Enquanto a trilha é montada, o nó em esqueleto fica à vista se a pessoa estava vendo o último nó que chegou.
  useEffect(() => {
    const item = vindo.current;
    const anterior = item?.previousElementSibling;
    if (!montando || !item || !anterior) return;
    const limite = window.innerHeight - (Number.parseFloat(getComputedStyle(item).scrollMarginBottom) || 0);
    const caixaAnterior = anterior.getBoundingClientRect();
    if (caixaAnterior.top > limite || caixaAnterior.bottom < 0) return;
    if (item.getBoundingClientRect().bottom <= limite) return;
    const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    item.scrollIntoView({ block: 'nearest', behavior: reduzido ? 'auto' : 'smooth' });
  }, [montando, total]);

  // Quando a montagem termina, a chegada entra no lugar do esqueleto e fica à vista pela mesma regra: só se a pessoa
  // estava vendo o fim do caminho.
  useEffect(() => {
    const acabouDeMontar = estavaMontando.current && !montando;
    estavaMontando.current = montando;
    if (acabouDeMontar) setFestaNaChegada(true);
    const item = fim.current;
    const ultimo = item?.previousElementSibling?.lastElementChild;
    if (!acabouDeMontar || !item || !ultimo) return;
    const limite = window.innerHeight - (Number.parseFloat(getComputedStyle(item).scrollMarginBottom) || 0);
    const caixaUltimo = ultimo.getBoundingClientRect();
    if (caixaUltimo.top > limite || caixaUltimo.bottom < 0) return;
    if (item.getBoundingClientRect().bottom <= limite) return;
    const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    item.scrollIntoView({ block: 'nearest', behavior: reduzido ? 'auto' : 'smooth' });
  }, [montando]);

  useEffect(() => {
    if (!aberto) return;
    const id = aberto;
    const dialogo = balao.current;
    const no = botoes.current.get(id);
    if (!dialogo || !no) return;
    const medir = () => enquadrarLicao(no, dialogo);
    const quadro = requestAnimationFrame(() => {
      medir();
      dialogo.focus({ preventScroll: true });
    });
    const observador = new ResizeObserver(medir);
    for (const elemento of [dialogo, document.querySelector('.trilha-topo'), document.querySelector('.navegacao-mobile')]) {
      if (elemento) observador.observe(elemento);
    }
    window.visualViewport?.addEventListener('resize', medir);

    // Fechar no início do toque moveria os botões abaixo do balão antes de receberem o clique.
    function aoTocarFora(evento: MouseEvent) {
      const item = botoes.current.get(id)?.closest('li');
      if (item && evento.target instanceof Node && !item.contains(evento.target)) {
        setAberto((atual) => atual === id ? null : atual);
      }
    }

    document.addEventListener('click', aoTocarFora);
    return () => {
      cancelAnimationFrame(quadro);
      observador.disconnect();
      window.visualViewport?.removeEventListener('resize', medir);
      document.removeEventListener('click', aoTocarFora);
    };
  }, [aberto]);

  function tocar(no: NoCaminho) {
    if (no.estado === 'atual' && aoAbrir) {
      setAberto(null);
      aoAbrir(no);
      return;
    }
    setAberto((atual) => atual === no.id ? null : no.id);
  }

  /** O atalho de uma lição bloqueada leva o foco para a lição disponível. */
  function irParaAtual() {
    const atual = nos.find((item) => item.estado === 'atual');
    if (atual) {
      setAberto(null);
      const botao = botoes.current.get(atual.id);
      if (botao) {
        botao.focus({ preventScroll: true });
        requestAnimationFrame(() => enquadrarLicao(botao));
      }
    }
  }

  function fechar() {
    const id = aberto;
    setAberto(null);
    if (id) botoes.current.get(id)?.focus();
  }

  function guardarBotao(id: string, elemento: HTMLButtonElement | null) {
    if (elemento) botoes.current.set(id, elemento);
    else botoes.current.delete(id);
  }

  return (
    <div className="caminho" data-montando={montando || undefined} data-comeco-atual={nos[0]?.estado === 'atual' || undefined} data-entrada={(entrada && !comRecem) || undefined}
      data-recem={comRecem || undefined}>
      <div className="caminho-inicio" style={coresDaRegiao(primeiroTrecho)} data-regiao={regiaoDoTrecho(primeiroTrecho).id}>
        <span className="caminho-inicio__ceu" aria-hidden="true">
          <Desenho nome="nuvem" className="caminho-inicio__nuvem caminho-inicio__nuvem--1" />
          <Desenho nome="nuvem" className="caminho-inicio__nuvem caminho-inicio__nuvem--2" />
          <Desenho nome="sol" className="caminho-inicio__sol" />
        </span>
        <svg className="caminho-inicio__colinas" viewBox="0 0 400 64" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M0 30C50 6 96 4 148 22S236 52 292 30 368 8 400 18V64H0Z" fill="var(--relevo)" />
          <path d="M0 44C44 28 90 26 140 38S228 60 286 44 364 26 400 34V64H0Z" fill="var(--chao)" />
        </svg>
        {stu && (guiaNoCaminho || stuNaChegada) && (
          <div className="caminho-inicio__conteudo caminho-inicio__conteudo--placa">
            <p className="caminho-placa">{stu}</p>
          </div>
        )}
        {stu && !guiaNoCaminho && !stuNaChegada && (
          <div className="caminho-inicio__conteudo">
            <p className="caminho-inicio__fala">
              <span>{stu}{montando && <span className="caminho-digitando" aria-hidden="true"><span /><span /><span /></span>}</span>
              {montando && dicas.length > 0 && <span className="caminho-inicio__dica" key={dica}>{dicas[dica]}</span>}
            </p>
            <Mascote expressao={montando ? 'stu-curioso' : 'stu-feliz'} tamanho={92} sombra animado={montando ? 'laco' : 'uma-vez'} className="stu" />
          </div>
        )}
        {total > 0 && <FaixaParte numero={1} trecho={primeiroTrecho} resumo={resumoTrechos.get(primeiroTrecho)} />}
      </div>
      {/* A fita: faixa azul larga na tinta, com o assunto impresso ao longo dela; uma máscara a desenha na entrada (M5). */}
      {fita && (
        <div className="caminho-fita" aria-hidden="true">
          <svg width={fita.largura} height={fita.altura} focusable="false">
            <defs>
              <path id={`${idFita}-trilho`} d={fita.d} />
              {fita.trechos.map(({ d }, i) => <path key={i} id={`${idFita}-letra-${i}`} d={d} />)}
              <mask id={`${idFita}-mascara`} maskUnits="userSpaceOnUse" x={-200} y={-200} width={fita.largura + 400} height={fita.altura + 400}>
                <path className="caminho-fita__revela" d={fita.d} pathLength={1} />
              </mask>
            </defs>
            <g mask={`url(#${idFita}-mascara)`}>
              <use href={`#${idFita}-trilho`} className="caminho-fita__borda" />
              <use href={`#${idFita}-trilho`} className="caminho-fita__faixa" />
              {fita.trechos.map(({ titulo }, i) => <text key={i} className="caminho-fita__texto" dy="4.5" textAnchor="middle">
                <textPath href={`#${idFita}-letra-${i}`} startOffset="50%">{titulo}</textPath>
              </text>)}
            </g>
          </svg>
        </div>
      )}
      <ol className="caminho-nos" role="list" aria-label={mensagens.trilha.licoes} ref={lista}>
        {nos.map((no, indice) => {
          const seguinte = nos[indice + 1];
          const fimDoTrecho = seguinte !== undefined && seguinte.trecho !== no.trecho;
          const vaiAteChegada = seguinte === undefined && comChegada;
          const vaiAteVindo = seguinte === undefined && montando;
          const ligado = seguinte !== undefined || vaiAteChegada || vaiAteVindo;
          const x = posicaoX(indice);
          const xSeguinte = seguinte !== undefined || vaiAteVindo ? posicaoX(indice + 1) : 50;
          // Lado para onde o nó pende: o rótulo e o cenário vão para o lado livre, o Stu fica do lado do nó.
          const lado = x >= 50 ? 'direita' : 'esquerda';
          // Só a prévia mostra o título ao lado; as outras mostram um título curto embaixo (o atual, em destaque).
          // Prévia e trilha mostram o título do mesmo jeito: curto, embaixo do nó.
          const comRotulo = false;
          const atual = no.estado === 'atual';
          const estaAberto = aberto === no.id;
          const liberada = liberadas.includes(no.id);
          const idBalao = `${base}-balao-${indice}`;
          const posicao = montando ? mensagens.trilha.posicaoParcial(indice + 1) : mensagens.trilha.posicao(indice + 1, total);
          const estado = mensagens.trilha.estados[no.estado];
          const selos = selosDoNo(no);
          const pose = atual ? poseDoNo(no) : null;
          const selosTexto = selos.map((selo) => selo.texto).join('. ');
          const nomeBase = atual
            ? (no.andamento ? mensagens.trilha.nomeNoContinuar(no.titulo, posicao) : mensagens.trilha.nomeNoAtual(no.titulo, posicao))
            : (selos.length > 0
              ? `${no.titulo}. ${selosTexto}. ${posicao}, ${estado.toLocaleLowerCase('pt-BR')}.`
              : mensagens.trilha.nomeNo(no.titulo, posicao, estado.toLocaleLowerCase('pt-BR')));
          // Fita (alvo B): à vista, só "PARTE N" da segunda em diante; o leitor de tela ouve a parte e o andamento no nome do
          // primeiro nó de cada parte, inclusive a primeira ("Parte 1, 1 de 2 concluídas. …") e a única de uma trilha de uma
          // parte só, como no app (a faixa é aria-hidden; sem o prefixo, o andamento sumia para o leitor de tela).
          const resumoDaParte = resumoTrechos.get(no.trecho);
          const abreParte = resumoDaParte && (indice === 0 || nos[indice - 1].trecho !== no.trecho);
          const prefixoParte = abreParte ? `${mensagens.trilha.parte(trechos.indexOf(no.trecho) + 1)}, ${textoDaParte(resumoDaParte)}. ` : '';
          const nome = prefixoParte + (atual && selos.length > 0 ? `${nomeBase} ${selosTexto}.` : nomeBase);
          let linha = no.estado === 'previa' ? posicao : estado;
          if (abrindo === no.id) linha = mensagens.trilha.abrindo;
          const enfeites = enfeitesDaLinha(no.trecho, indice);
          const lateral = enfeitesDaLinha(no.trecho, indice + 2);
          const marcoVencido = fimDoTrecho && trechoVencido(nos, no.trecho);
          const numeroMarco = trechos.indexOf(no.trecho) + 1;
          // Fita: a parte nova vem como olho mono, com o fio na tinta em cima, sobre a legenda (ou a etiqueta) da primeira lição
          // dela. O marco continua para o leitor de tela; este olho é só visual.
          const olhoParte = indice > 0 && nos[indice - 1].trecho !== no.trecho
            ? <span className="caminho-no__parte" aria-hidden="true">{mensagens.trilha.parte(numeroMarco)}{'​'}</span> : null;
          const recem = no.id === recemConcluida;
          const desenhar = recem && no.estado === 'concluida' && ligado;

          const conteudo = (
            <>
              <span className="caminho-no__lente" aria-hidden="true">
                {atual && <span className="caminho-no__halo" />}
                <Icone nome={iconeDoNo(no)} />
                <span className="caminho-no__numero">{doisDigitos(indice + 1)}</span>
                {liberada && <span className="caminho-no__cadeado"><Icone nome="cadeado" /></span>}
                {recem && <Confete quantidade={12} />}
                {/* Um balão só no nó atual: a ação e o nome da lição juntos (\u200B evita colar palavras no axe). */}
                {atual && <span className="caminho-no__etiqueta">{olhoParte}{pose && <span className="caminho-no__etiqueta-stu"><Mascote expressao={pose} tamanho={48} /></span>}<span className="caminho-no__etiqueta-olho">{mensagens.trilha.olhoAgora(indice + 1)}{'​'}</span><span className="caminho-no__etiqueta-acao">{no.andamento ? mensagens.trilha.continuarNo : mensagens.trilha.comecar}{'\u200B'}</span><span className="caminho-no__etiqueta-titulo">{semQuebrarHifen(no.titulo)}</span>{selos.map((selo) => <span key={selo.texto} className="caminho-ponte" data-rever={selo.texto === mensagens.trilha.valeRever || undefined}>{'​'}<Icone nome={selo.icone} />{selo.texto}</span>)}</span>}
                {no.estado === 'bloqueada' && <span className="caminho-no__selo"><Icone nome="cadeado" /></span>}
              </span>
              {/* O nome de cada lição fica à vista embaixo do nó (o atual já mostra o nome no balão "Começar"): dá para achar uma lição para rever sem tocar uma por uma. */}
              {(!atual || no.estado === 'previa') && <span className="caminho-no__texto" aria-hidden="true">
                {!atual && olhoParte}
                <span className="caminho-no__olho">{mensagens.trilha.olhoLicao(indice + 1)}{no.estado === 'concluida' ? ' ✓' : ''}{'​'}</span>
                <span className="caminho-no__titulo">{semQuebrarHifen(no.titulo)}{selos.length > 0 ? '\u200B' : ''}</span>
                {comRotulo && !atual && <span className="caminho-no__estado">{linha}</span>}
                {/* O reforço e o "vale rever" são selos com ícone (a marca da ponte feita vem antes do "Vale rever"). */}
                {selos.map((selo, sIdx) => (
                  <span key={selo.texto} className="caminho-ponte" data-rever={selo.texto === mensagens.trilha.valeRever || undefined}><Icone nome={selo.icone} />{selo.texto}{sIdx < selos.length - 1 ? '\u200B' : ''}</span>
                ))}
              </span>}
            </>
          );

          return (
            <li key={no.id} className="caminho-no" data-estado={no.estado} data-lado={lado} data-revisao={iconeDoNo(no) === 'revisao' || undefined}
              style={{ ...coresDaRegiao(no.trecho), '--ordem': indice, '--x': x } as CSSProperties}
              data-ligado={ligado || undefined} data-fim-trecho={fimDoTrecho || undefined} data-rotulo={comRotulo || undefined} data-discreto={!comRotulo || undefined} data-liberada={liberada || undefined}
              data-aberto={estaAberto || undefined} data-recem={recem || undefined}
              onKeyDown={(evento) => {
                if (evento.key !== 'Escape' || !estaAberto) return;
                evento.stopPropagation();
                fechar();
              }}
              onBlur={(evento) => {
                const destino = evento.relatedTarget;
                if (destino instanceof Element && destino.matches(':active')) return;
                if (estaAberto && destino instanceof Node && !evento.currentTarget.contains(destino)) setAberto(null);
              }}>
              {indice === indiceStu && !estaAberto && <span className="caminho-stu-fita" data-na-atual={atual || undefined} aria-hidden="true"><Mascote expressao="stu-feliz" tamanho={76} animado="uma-vez" className="stu" /></span>}
              <span className="caminho-terreno" aria-hidden="true">
                {atual && guiaNoCaminho
                  // De três quartos, olhando para o próximo nó: espelhado quando o caminho vira à esquerda.
                  ? <span className="caminho-guia" data-olha={xSeguinte < x ? 'esquerda' : 'direita'}><Mascote expressao="stu-tres-quartos" tamanho={96} animado="periodico" className="stu" /></span>
                  : !comRotulo && <Desenho nome={enfeites.grande} className={classeDoEnfeite(enfeites.grande, 'caminho-enfeite caminho-enfeite--grande')} />}
                <Desenho nome={enfeites.miudo} className={classeDoEnfeite(enfeites.miudo, 'caminho-enfeite caminho-enfeite--miudo')} />
                <Desenho nome={lateral.grande} className={classeDoEnfeite(lateral.grande, 'caminho-enfeite caminho-enfeite--lateral')} />
                <Desenho nome={lateral.miudo} className={classeDoEnfeite(lateral.miudo, 'caminho-enfeite caminho-enfeite--lateral-miudo')} />
              </span>
              {fimDoTrecho && <Fronteira trechoSeguinte={seguinte.trecho} />}
              {ligado && (
                <span className="caminho-ligacao" data-feita={(no.estado === 'concluida' && !desenhar) || undefined} aria-hidden="true">
                  <svg className="caminho-conector" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
                    <path className="caminho-conector__estrada" d={tracado(x, xSeguinte)} />
                    <path className="caminho-conector__linha" d={tracado(x, xSeguinte)} />
                  </svg>
                  {desenhar && (
                    <span className="caminho-ligacao__desenho">
                      <svg className="caminho-conector" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
                        <path className="caminho-conector__linha caminho-conector__linha--feita" d={tracado(x, xSeguinte)} />
                      </svg>
                    </span>
                  )}
                </span>
              )}
              {no.estado === 'previa' ? (
                <button type="button" className="caminho-no__alvo" aria-label={nome} aria-haspopup="dialog" aria-expanded={estaAberto}
                  ref={(elemento) => guardarBotao(no.id, elemento)} aria-controls={estaAberto ? idBalao : undefined} onClick={() => tocar(no)}>
                  {conteudo}
                </button>
              ) : (
                <button type="button" className="caminho-no__alvo" ref={(elemento) => guardarBotao(no.id, elemento)}
                  aria-label={nome} aria-haspopup={atual && aoAbrir ? undefined : "dialog"} aria-expanded={atual && aoAbrir ? undefined : estaAberto}
                  aria-controls={estaAberto ? idBalao : undefined} disabled={ocupado} onClick={() => tocar(no)}>
                  {conteudo}
                </button>
              )}
              {estaAberto && (
                <>
                  <span className="caminho-balao__seta" aria-hidden="true" />
                  <div className="caminho-balao" id={idBalao} ref={balao} role="dialog" tabIndex={-1} data-estado={no.estado}
                    aria-labelledby={`${idBalao}-titulo`} aria-describedby={atual ? undefined : `${idBalao}-texto`}>
                    <div className="caminho-balao__topo">
                      <p className="caminho-balao__titulo" id={`${idBalao}-titulo`}>{no.titulo}</p>
                      <button type="button" className="caminho-balao__fechar" aria-label={mensagens.trilha.fechar} onClick={fechar}>
                        <Icone nome="fechar" />
                      </button>
                    </div>
                    {!atual && <p className="caminho-balao__texto" id={`${idBalao}-texto`}>{explicar(nos, indice, Boolean(aoRetomarPreparo))}</p>}
                    {no.emPreparo && aoRetomarPreparo && (
                      <Botao disabled={ocupado} onClick={() => { setAberto(null); aoRetomarPreparo(); }}>{textosPreparo.retomar}</Botao>
                    )}
                    {(atual || no.estado === 'concluida') && aoAbrir && (
                      <Botao variante={atual ? "primario" : "secundario"} onClick={() => {
                        setAberto(null);
                        aoAbrir(no);
                      }}>{atual ? (no.andamento ? mensagens.trilha.continuarNo : mensagens.trilha.comecar) : mensagens.trilha.refazer}</Botao>
                    )}
                    {no.estado === 'bloqueada' && nos.some((item) => item.estado === 'atual') && (
                      <Botao variante="secundario" onClick={irParaAtual}>{mensagens.trilha.irParaAtual}<Icone nome="seta" /></Botao>
                    )}
                  </div>
                </>
              )}
              {/* A faixa da próxima parte vem depois do nó na leitura: quem usa leitor de tela ouve a lição antes da parte seguinte. */}
              {fimDoTrecho && (
                <span className="caminho-marco" data-vencido={marcoVencido || undefined}>
                  <FaixaParte numero={numeroMarco + 1} trecho={seguinte.trecho} resumo={resumoTrechos.get(seguinte.trecho)} />
                </span>
              )}
              {fimDoTrecho && (
                <span className="somente-leitor">
                  {marcoVencido ? mensagens.trilha.marcoVencido(numeroMarco) : mensagens.trilha.marco(numeroMarco)}
                </span>
              )}
            </li>
          );
        })}
        {montando && (
          <li className="caminho-no caminho-no--vindo" data-lado={posicaoX(total) >= 50 ? 'direita' : 'esquerda'} data-rotulo ref={vindo}
            style={{ ...coresDaRegiao(ultimoTrecho), '--x': posicaoX(total) } as CSSProperties} aria-hidden="true">
            <div className="caminho-no__alvo">
              <span className="caminho-no__lente" />
              <span className="caminho-no__texto"><span /><span /></span>
            </div>
          </li>
        )}
      </ol>
      {comChegada && (
        <div className="caminho-chegada" data-feita={tudoFeito || undefined} ref={fim} style={coresDaRegiao(ultimoTrecho)}
          data-festa={festaNaChegada || (comRecem && tudoFeito) || undefined}>
          <span className="caminho-chegada__cenario" aria-hidden="true">
            <span className="caminho-chegada__colina" />
            <Desenho nome="bandeira" className="caminho-chegada__bandeira caminho-chegada__bandeira--1" />
            <Desenho nome="bandeira" className="caminho-chegada__bandeira caminho-chegada__bandeira--2" />
            {/* Estrelas também antes da conquista: o troféu já parece um prêmio desejável. */}
            {(
              <>
                <Desenho nome="estrela" className="caminho-chegada__brilho caminho-chegada__brilho--1" />
                <Desenho nome="estrela" className="caminho-chegada__brilho caminho-chegada__brilho--2" />
                <Desenho nome="estrela" className="caminho-chegada__brilho caminho-chegada__brilho--3" />
              </>
            )}
          </span>
          {stuNaChegada && <span className="caminho-chegada__stu" aria-hidden="true"><Mascote expressao="stu-comemorando" tamanho={64} sombra /></span>}
          <button type="button" className="caminho-chegada__lente" aria-label={mensagens.trilha.trofeu} disabled={montando}
            data-tocado={trofeuTocado ? (trofeuTocado % 2 ? 'a' : 'b') : undefined}
            onClick={() => {
              setTrofeuTocado((anterior) => anterior + 1);
              const faltam = nos.filter((no) => no.estado !== 'concluida').length;
              setAnuncio(tudoFeito ? mensagens.trilha.trofeuConquistado : mensagens.trilha.trofeuProgresso(total - faltam, total));
            }}>
            {/* O troféu do kit (spec 13, §B4): em silhueta antes da conquista e em cor cheia depois, com o pop de hoje. */}
            <Mascote expressao="acessorio-trofeu" tamanho={73} className="caminho-chegada__trofeu" />
            {(festaNaChegada || (comRecem && tudoFeito)) && <Confete quantidade={18} />}
            {trofeuTocado > 0 && (
              <span key={trofeuTocado} className="caminho-chegada__bolha" aria-hidden="true">
                {tudoFeito ? mensagens.trilha.trofeuConquistado : mensagens.trilha.trofeuProgresso(nos.filter((no) => no.estado === 'concluida').length, total)}
              </span>
            )}
            {trofeuTocado > 0 && tudoFeito && <Confete key={`t${trofeuTocado}`} quantidade={14} />}
          </button>
          <p className="caminho-chegada__texto">{tudoFeito ? mensagens.trilha.chegadaFeita : mensagens.trilha.chegada}</p>
          {!tudoFeito && !montando && <p className="caminho-chegada__meta">{mensagens.trilha.chegadaMeta(total)}</p>}
        </div>
      )}
      <p className="somente-leitor" role="status">{anuncio}</p>
    </div>
  );
}

/** Esqueleto da trilha: a faixa do topo e o mapa com a forma do caminho, nas cores dos campos. */
export function SkeletonTrilha() {
  return (
    <div className="skeleton-trilha" role="status">
      <p className="somente-leitor">{mensagens.trilha.carregando}</p>
      <div className="skeleton-trilha__cabecalho" aria-hidden="true">
        <span /><span /><span />
      </div>
      <div className="skeleton-trilha__caminho" style={coresDaRegiao(0) as CSSProperties} aria-hidden="true">
        <span className="skeleton-trilha__no" data-lado="esquerda" />
        <span className="skeleton-trilha__no" data-lado="direita" />
        <span className="skeleton-trilha__no" data-lado="esquerda" />
        <span className="skeleton-trilha__no" data-lado="direita" />
      </div>
    </div>
  );
}
