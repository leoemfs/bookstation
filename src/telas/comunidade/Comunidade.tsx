/** Comunidade de exemplo (F12x, prévias P1 e P7): o segundo ambiente do app. Sem servidor nem conta; tudo fica neste aparelho. */
import { useMemo, useState } from 'react';
import { entrou, faixaDe, idade, vitrine, type Exemplos } from '../../comunidade.ts';
import { AUTORES, LIVROS, PREVIAS } from '../../exemplos.ts';
import type { RotaCom } from '../../router.ts';
import { useApp } from '../../store.tsx';
import { Descobrir } from './Descobrir.tsx';
import { Entrada } from './Entrada.tsx';
import { Feed } from './Feed.tsx';
import { LerPublicado } from './LerPublicado.tsx';
import { Autor, LivroPublicado } from './LivroPublicado.tsx';
import { NovaPrevia } from './NovaPrevia.tsx';
import { Painel } from './Painel.tsx';
import { CtxCom, type Com } from './pecas.tsx';
import { Perfil } from './Perfil.tsx';
import { Publicar } from './Publicar.tsx';
import { Salvos } from './Salvos.tsx';

const EX: Exemplos = { autores: AUTORES, livros: LIVROS, previas: PREVIAS };

export function Comunidade({ rota }: { rota: RotaCom }) {
  const { dados, mudar } = useApp();
  const c = dados.comunidade, { sub, ref } = rota;
  // a hora é a de quando a tela abriu
  const agora = useMemo(() => Date.now(), [rota]);
  const v = useMemo(() => vitrine(dados, EX, agora), [c, dados.livros, dados.capitulos, agora]);
  const [filtro, setFiltro] = useState('');
  if (!entrou(c, agora)) return <Entrada />;
  const x: Com = { c, v, agora, protegido: faixaDe(idade(c.nascimento, agora)) === 'protegido', mudarCom: (fn) => mudar((d) => ({ ...d, comunidade: fn(d.comunidade) })) };
  return (
    <CtxCom.Provider value={x}>
      {sub === 'feed' && <Feed filtro={filtro} setFiltro={setFiltro} />}
      {sub === 'descobrir' && <Descobrir />}
      {sub === 'salvos' && <Salvos />}
      {sub === 'perfil' && <Perfil />}
      {sub === 'painel' && <Painel />}
      {sub === 'livro' && <LivroPublicado id={ref} key={ref} />}
      {sub === 'autor' && <Autor id={ref} nome={AUTORES.find((a) => a.id === ref)?.nome} key={ref} />}
      {sub === 'ler' && <LerPublicado id={ref} key={ref} />}
      {(sub === 'publicar' || sub === 'publicar-livro') && <Publicar livroId={ref} tudo={sub === 'publicar-livro'} key={`${sub}/${ref}`} />}
      {sub === 'previa' && <NovaPrevia livroId={ref} key={ref} />}
    </CtxCom.Provider>
  );
}
