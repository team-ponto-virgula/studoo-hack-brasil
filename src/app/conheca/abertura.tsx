import { Fragment } from 'react';
import { AcoesDeInstalar, type DadosDeInstalar } from './ilhas/instalar';
import { IconeTrofeu } from './icones';
import { linhasDoTitulo, textos } from './textos';

const t = textos.heroi;

/** A ilustração é decorativa. A apresentação do Stu é texto, mesmo sem imagens. */
function StuNoCaderno() {
  return (
    <div className="cn-heroi__palco">
      <p className="cn-heroi__ola">
        <span className="somente-leitor">{textos.falaDoStu}</span>{t.ola}
      </p>
      <svg className="cn-heroi__rabiscos" viewBox="0 0 600 508" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
        <path d="M48 56C62 108 106 132 162 117m-14-8 15 8-10 13" stroke="#365fcb" strokeWidth="3" strokeLinejoin="round" />
        <path d="M505 214c-34 44 27 41 22 93-5 38-50-22 28-30 58-6 57 62 128 22" strokeDasharray="6 10" />
        <path d="M-31 360C-17 318 9 317 15 332s-27 24-19-6c5-21 31-33 65-38" strokeDasharray="5 9" />
        <path d="M564 68l-4 24M550 78l24 4M-6 212l10 15M-9 225l16-11" strokeWidth="4" />
      </svg>
      <img className="cn-heroi__stu" src="/landing/stu-caderno-480.webp" width={480} height={406} alt=""
        srcSet="/landing/stu-caderno-480.webp 480w, /landing/stu-caderno-780.webp 780w, /landing/stu-caderno-1200.webp 1200w"
        sizes="(min-width: 1320px) 600px, (min-width: 740px) 46vw, (min-width: 510px) 420px, 84vw"
        loading="eager" fetchPriority="high" decoding="async" draggable={false} />
    </div>
  );
}

function EtapasDaLicao() {
  return (
    <nav className="cn-secao cn-etapas" aria-label={t.etapas}>
      {textos.paradas.map((parada) => 'resumo' in parada && (
        <a key={parada.id} className="cn-etapa" href={`#${parada.id}`}>
          <img src={`/landing/${parada.resumo.imagem}.webp`} alt="" width={216} height={216} loading="lazy" decoding="async" />
          <span>
            <strong>{parada.resumo.titulo}</strong>
            {parada.resumo.texto}
          </span>
          <svg className="cn-etapa__seta" viewBox="0 0 58 28" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 18Q27 -4 54 16" strokeDasharray="4 6" />
            <path d="M45 5l10 12-15 3" />
          </svg>
        </a>
      ))}
    </nav>
  );
}

export function Abertura({ dados, reservarIpad }: { dados: DadosDeInstalar; reservarIpad: boolean }) {
  return (
    <section id="conteudo" className="cn-heroi" aria-labelledby="cn-titulo-heroi" tabIndex={-1}>
      <div className="cn-secao cn-heroi__miolo">
        <div className="cn-heroi__texto">
          <p className="cn-heroi__evento"><IconeTrofeu />{t.evento}<span>{t.categoria}</span></p>
          <h1 id="cn-titulo-heroi" className="cn-heroi__titulo">
            {linhasDoTitulo.map((linha, indice) => <Fragment key={linha}>{indice > 0 && ' '}<span className="cn-heroi__frase">{linha}</span></Fragment>)}
          </h1>
          <p className="cn-heroi__subtitulo">{t.subtitulo}</p>
          <AcoesDeInstalar {...dados} lugar="heroi" reservarIpad={reservarIpad} />
        </div>
        <StuNoCaderno />
      </div>
      <EtapasDaLicao />
    </section>
  );
}
