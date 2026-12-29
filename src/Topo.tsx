import { useEffect, useState, type ReactNode } from 'react';
import { Icon, MenuLista, Vidro, type ItemMenu } from './ui.tsx';
import { acima, com, lerRota, type Rota } from './router.ts';
import { fatos, ordens, pedidos } from './sinais.ts';
import { ir, recuar, subir } from './store.tsx';

/** Telas que abrem de qualquer lugar pelo ⋮: o ‹ volta para onde a pessoa estava. */
const DE_QUALQUER_LUGAR = ['ajustes', 'comunidade', 'lixeira', 'ideias', 'ajuda'];
const deQualquerLugar = (r: Rota) => DE_QUALQUER_LUGAR.includes(r.tela) && (r.tela !== 'comunidade' || r.sub === 'feed');

/**
 * Barra de cima, igual em todas as telas: ‹ sobe um nível, o nome do nível de cima também é tocável, e o ⋮ guarda o que não
 * cabe na tela. O ⋮ mostra as ações da tela (`menu`), depois Como usar, Ajustes e Comunidade, e a busca por último (padrão do CP Hub).
 * `voltar`: o ‹ faz outra coisa (ex.: passo anterior). `noCima`: o nome de cima não é o nível de cima, e o toque nele faz isto. `casa`: põe "Ir para a Biblioteca" no ⋮, onde a barra de baixo some.
 */
export function Topo({ cima, tela, direita, voltar, noCima = voltar, menu = [], busca, casa }: { cima?: string; tela: string; direita?: ReactNode; voltar?: () => void; noCima?: () => void; menu?: ItemMenu[]; busca?: ItemMenu; casa?: boolean }) {
  const [aberto, setAberto] = useState(false);
  // o tutorial da barra acompanha o abrir e o fechar
  useEffect(() => ordens.ouve((o) => { if (o === 'fechar') setAberto(false); }), []);
  useEffect(() => { if (aberto) return () => fatos.avisa('fecha:pontos'); }, [aberto]);
  const rota = lerRota(location.hash);
  const pai = acima(rota);
  const app: ItemMenu[] = [];
  if (casa) app.push({ ic: 'casa', t: 'Ir para a Biblioteca', fn: () => ir({ tela: 'biblioteca' }) });
  if (rota.tela !== 'ajuda') app.push({ ic: 'ajuda', t: 'Como usar', fn: () => pedidos.avisa('desta-tela') });
  if (rota.tela !== 'ajustes') app.push({ ic: 'ajustes', t: 'Ajustes', fn: () => ir({ tela: 'ajustes' }) });
  if (rota.tela !== 'comunidade') app.push({ ic: 'globo', t: 'Comunidade', fn: () => ir(com()) });
  return (
    <>
      <header className="top">
        <Vidro />
        {pai && (
          <button className="ib back" aria-label="Voltar" onClick={voltar ?? (() => (deQualquerLugar(rota) ? recuar(pai) : subir(pai)))}>
            <Icon n="voltar" />
          </button>
        )}
        <div className={`t${pai ? '' : ' so'}`}>
          {cima && pai && <><button onClick={noCima ?? (() => subir(pai))}>{cima}</button><i>/</i></>}
          <b>{tela}</b>
        </div>
        {direita}
        <button className={`ib${aberto ? ' on' : ''}`} aria-label="Mais opções" aria-expanded={aberto} onClick={() => setAberto(!aberto)}><Icon n="opcoes" /></button>
      </header>
      {aberto && <MenuLista lado="cima" rotulo="Mais opções" grupos={[menu, app, busca ? [{ ...busca, tom: 'destaque' }] : []]} onClose={() => setAberto(false)} />}
    </>
  );
}
