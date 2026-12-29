/** Barra de baixo da Comunidade (prévias P1 e P7, no vidro da P8): Início · Descobrir · Feed · Salvos · Perfil. No Feed, o do meio vira + e abre o que se publica. */
import { useEffect, useState } from 'react';
import { useSomeAoRolar } from './Barra.tsx';
import { entrou } from './comunidade.ts';
import { acesoCom, type AcesoCom } from './navegacao.ts';
import { com, type Rota, type RotaCom } from './router.ts';
import { ir, useApp } from './store.tsx';
import { Icon, MenuLista, Vidro, type IconName, type ItemMenu } from './ui.tsx';

const PUBLICAR: ItemMenu[] = [
  { ic: 'imagem', t: 'Nova prévia', fn: () => ir(com('previa')) },
  { ic: 'livro', t: 'Publicar capítulo', fn: () => ir(com('publicar')) },
  { ic: 'lib', t: 'Publicar livro', fn: () => ir(com('publicar-livro')) },
];

export function BarraComunidade({ rota }: { rota: RotaCom }) {
  const { dados } = useApp();
  const [aberto, setAberto] = useState(false);
  const some = useSomeAoRolar(dados.ajustes.barraRecolhe, rota);
  useEffect(() => setAberto(false), [rota]);
  if (rota.sub === 'ler' || !entrou(dados.comunidade, Date.now())) return null;

  const on = acesoCom(rota), noFeed = rota.sub === 'feed';
  const item = (ic: IconName, nome: string, para: Rota, onde?: AcesoCom) => {
    const nela = rota.sub === onde;
    return (
      <button className={`tb${on === onde ? ' on' : ''}`} aria-current={nela ? 'page' : undefined} onClick={() => (nela ? scrollTo({ top: 0, behavior: 'smooth' }) : ir(para))}><i><Icon n={ic} /></i>{nome}</button>
    );
  };
  return (
    <>
      <nav className={`tabbar da-com${some ? ' some' : ''}`} aria-label="Navegação da Comunidade">
        <div className="peca">
          <Vidro />
          {item('casa', 'Início', { tela: 'biblioteca' })}
          {item('bussola', 'Descobrir', com('descobrir'), 'descobrir')}
          <span className="vao" />
          {item('marcador', 'Salvos', com('salvos'), 'salvos')}
          {item('pessoa', 'Perfil', com('perfil'), 'perfil')}
          <button className={`mais${aberto ? ' on' : ''}${on === 'feed' ? ' aqui' : ''}`} aria-label={noFeed ? 'Publicar na Comunidade' : 'Feed'} aria-expanded={noFeed ? aberto : undefined} onClick={() => (noFeed ? setAberto(true) : ir(com()))}>
            <Icon n={noFeed ? 'mais' : 'feed'} />
          </button>
        </div>
      </nav>
      {aberto && <MenuLista lado="meio" rotulo="Publicar na Comunidade" grupos={[PUBLICAR]} onClose={() => setAberto(false)} />}
    </>
  );
}
