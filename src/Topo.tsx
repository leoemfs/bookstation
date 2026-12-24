import { useState, type ReactNode } from 'react';
import { Icon, MenuLista, Vidro, type ItemMenu } from './ui.tsx';
import { acima, lerRota } from './router.ts';
import { ir, recuar, subir } from './store.tsx';

/** Telas que abrem de qualquer lugar pelo ⋮: o ‹ volta para onde a pessoa estava. */
const DE_QUALQUER_LUGAR = ['ajustes', 'comunidade', 'lixeira', 'ideias'];

/**
 * Barra de cima, igual em todas as telas: ‹ sobe um nível, o nome do nível de cima também é tocável, e o ⋮ guarda o que não
 * cabe na tela. O ⋮ mostra as ações da tela (`menu`), depois Ajustes e Comunidade, e a busca por último (padrão do CP Hub).
 * `voltar`: o ‹ faz outra coisa (ex.: passo anterior). `casa`: põe "Ir para a Biblioteca" no ⋮, onde a barra de baixo some.
 */
export function Topo({ cima, tela, direita, voltar, menu = [], busca, casa }: { cima?: string; tela: string; direita?: ReactNode; voltar?: () => void; menu?: ItemMenu[]; busca?: ItemMenu; casa?: boolean }) {
  const [aberto, setAberto] = useState(false);
  const rota = lerRota(location.hash);
  const pai = acima(rota);
  const app: ItemMenu[] = [];
  if (casa) app.push({ ic: 'casa', t: 'Ir para a Biblioteca', fn: () => ir({ tela: 'biblioteca' }) });
  if (rota.tela !== 'ajustes') app.push({ ic: 'ajustes', t: 'Ajustes', fn: () => ir({ tela: 'ajustes' }) });
  if (rota.tela !== 'comunidade') app.push({ ic: 'globo', t: 'Comunidade', breve: true, fn: () => ir({ tela: 'comunidade' }) });
  return (
    <>
      <header className="top">
        <Vidro />
        {pai && (
          <button className="ib back" aria-label="Voltar" onClick={voltar ?? (() => (DE_QUALQUER_LUGAR.includes(rota.tela) ? recuar(pai) : subir(pai)))}>
            <Icon n="voltar" />
          </button>
        )}
        <div className={`t${pai ? '' : ' so'}`}>
          {cima && pai && <><button onClick={voltar ?? (() => subir(pai))}>{cima}</button><i>/</i></>}
          <b>{tela}</b>
        </div>
        {direita}
        <button className={`ib${aberto ? ' on' : ''}`} aria-label="Mais opções" aria-expanded={aberto} onClick={() => setAberto(!aberto)}><Icon n="opcoes" /></button>
      </header>
      {aberto && <MenuLista lado="cima" rotulo="Mais opções" grupos={[menu, app, busca ? [{ ...busca, tom: 'destaque' }] : []]} onClose={() => setAberto(false)} />}
    </>
  );
}
