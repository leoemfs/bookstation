import type { ReactNode } from 'react';
import { Icon } from './ui.tsx';
import { acima, lerRota } from './router.ts';
import { subir } from './store.tsx';

/** Barra de cima: ‹ sobe um nível; título com no máximo dois níveis ("Livro / Tela"). `voltar`: o ‹ faz outra coisa (ex.: passo anterior). */
export function Topo({ cima, tela, direita, voltar }: { cima?: string; tela: string; direita?: ReactNode; voltar?: () => void }) {
  const pai = acima(lerRota(location.hash));
  return (
    <header className="top">
      {pai && (
        <button className="ib back" aria-label="Voltar" onClick={voltar ?? (() => subir(pai))}>
          <Icon n="voltar" />
        </button>
      )}
      <div className={`t${cima ? '' : ' solo'}`} style={pai ? undefined : { paddingLeft: 8 }}>
        {cima && <span>{cima} / </span>}
        <b>{tela}</b>
      </div>
      {direita}
    </header>
  );
}
