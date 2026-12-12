import { IconeCamera, IconeFolha, IconeLampada } from './icones';
import { textos } from './textos';

const iconesDasEntradas = [IconeCamera, IconeFolha, IconeLampada] as const;

/** A ilustração é decorativa. A apresentação do Stu é texto, mesmo sem imagens. */
export function StuNoCaderno() {
  return (
    <div className="cn-stu-caderno">
      <p className="cn-stu-caderno__ola">
        <span className="somente-leitor">{textos.falaDoStu}</span>{textos.heroi.ola}
      </p>
      <svg className="cn-stu-caderno__rabiscos" focusable="false" viewBox="0 0 600 508" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
        <path d="M48 56C62 108 106 132 162 117m-14-8 15 8-10 13" stroke="#365fcb" strokeWidth="3" strokeLinejoin="round" />
        <path d="M505 214c-34 44 27 41 22 93-5 38-50-22 28-30 58-6 57 62 128 22" strokeDasharray="6 10" />
        <path d="M-31 360C-17 318 9 317 15 332s-27 24-19-6c5-21 31-33 65-38" strokeDasharray="5 9" />
        <path d="M564 68l-4 24M550 78l24 4M-6 212l10 15M-9 225l16-11" strokeWidth="4" />
      </svg>
      <img className="cn-stu-caderno__imagem" src="/landing/stu-caderno-480.webp" width={480} height={406} alt=""
        srcSet="/landing/stu-caderno-480.webp 480w, /landing/stu-caderno-780.webp 780w, /landing/stu-caderno-1200.webp 1200w"
        sizes="(min-width: 1200px) 520px, (min-width: 740px) 44vw, (min-width: 540px) 420px, 82vw"
        loading="eager" fetchPriority="high" decoding="async" draggable={false} />
      <ul className="cn-entradas" aria-hidden="true">
        {textos.heroi.entradas.map((entrada, indice) => {
          const Icone = iconesDasEntradas[indice];
          return <li key={entrada} className="cn-entrada"><span className="cn-entrada__icone"><Icone /></span>{entrada}</li>;
        })}
      </ul>
    </div>
  );
}
