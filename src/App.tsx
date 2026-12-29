import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { normalize, type Dados } from './data.ts';
import { dbGet, dbSet, gravarEmergencia, lerEmergencia, pedirPersistencia } from './db.ts';
import { apagarArquivos, limparArquivos } from './arquivos.ts';
import { arquivosSoltos, arquivosUsados, arrumarImagens, limparImagensLixeira } from './imagens.ts';
import { limparLixeira } from './livros.ts';
import { Barra } from './Barra.tsx';
import { BarraComunidade } from './BarraComunidade.tsx';
import { arrumarComunidade } from './comunidade.ts';
import { lerRota, type Rota } from './router.ts';
import { Ctx, ir } from './store.tsx';
import { Tutoriais } from './Tutoriais.tsx';
import { avisar, Toasts } from './ui.tsx';
import { Ajustes } from './telas/Ajustes.tsx';
import { Biblioteca } from './telas/Biblioteca.tsx';
import { ComoUsar } from './telas/ComoUsar.tsx';
import { Comunidade } from './telas/comunidade/Comunidade.tsx';
import { EmBreve } from './telas/EmBreve.tsx';
import { Leitor } from './telas/Leitor.tsx';
import { Lixeira } from './telas/Lixeira.tsx';
import { NovoLivro } from './telas/NovoLivro.tsx';
import { Painel } from './telas/Painel.tsx';
const Escrever = lazy(() => import('./telas/Escrever.tsx').then((m) => ({ default: m.Escrever })));
const RascunhoTela = lazy(() => import('./telas/RascunhoTela.tsx').then((m) => ({ default: m.RascunhoTela })));
import { Ideias } from './telas/Ideias.tsx';
import { Rascunhos } from './telas/Rascunhos.tsx';
import { CopiarIA } from './telas/CopiarIA.tsx';
import { Capitulos } from './telas/Capitulos.tsx';
import { CapituloTela } from './telas/CapituloTela.tsx';
import { CenaTela } from './telas/CenaTela.tsx';
import { Estrutura } from './telas/Estrutura.tsx';
import { Guia } from './telas/Guia.tsx';
import { Fichas } from './telas/Fichas.tsx';
import { Relacoes } from './telas/Relacoes.tsx';
import { Imagens } from './telas/Imagens.tsx';
import { ImagemTela } from './telas/ImagemTela.tsx';
import { FichaTela } from './telas/FichaTela.tsx';
import { limparFichasLixeira, tipoDaArea } from './fichas.ts';
import { semVinculosSoltos } from './relacoes.ts';
import { limparCapsLixeira, semOrfaos } from './capitulos.ts';
import { semOrfas } from './versoes.ts';

const CHAVE = 'dados';

export function App() {
  const [dados, setDados] = useState<Dados | null>(null);
  const [rota, setRota] = useState<Rota>(() => lerRota(location.hash));
  const [buscando, setBuscando] = useState(false);
  /** "Buscar" tocado fora da Biblioteca: a busca abre quando ela chegar. */
  const chegaBuscando = useRef(false);
  const avisouReserva = useRef(false);
  const atual = useRef<Dados | null>(null);

  useEffect(() => {
    dbGet<unknown>(CHAVE).then((raw) => {
      // usa a cópia mais nova: a do banco ou a de emergência (gravada ao fechar o app)
      const banco = normalize(raw);
      const emerg = lerEmergencia();
      const e = emerg ? normalize(emerg) : null;
      const d = e && e.salvoEm > banco.salvoEm ? e : banco;
      if (d === e) dbSet(CHAVE, e);
      const ok = arrumarComunidade(arrumarImagens(semVinculosSoltos({ ...d, livros: limparLixeira(d.livros, Date.now()), capitulos: limparCapsLixeira(d.capitulos, Date.now()), fichas: limparFichasLixeira(d.fichas, Date.now()), imagens: limparImagensLixeira(d.imagens, Date.now()) }, d.fichas)));
      // só com uma galeria lida de verdade: se a leitura falhou, nenhum arquivo é apagado
      if (ok.imagens.length) limparArquivos(arquivosUsados(ok.imagens)).catch(() => undefined);
      atual.current = ok;
      setDados(ok);
    }, () => {
      atual.current = normalize(undefined);
      setDados(atual.current);
    });
    const aoFechar = () => { if (document.visibilityState === 'hidden' && atual.current) gravarEmergencia(atual.current); };
    const aoSair = () => { if (atual.current) gravarEmergencia(atual.current); };
    document.addEventListener('visibilitychange', aoFechar);
    addEventListener('pagehide', aoSair);
    const onHash = () => {
      const r = lerRota(location.hash);
      setRota(r);
      setBuscando(chegaBuscando.current && r.tela === 'biblioteca');
      chegaBuscando.current = false;
      scrollTo(0, 0);
    };
    addEventListener('hashchange', onHash);
    return () => {
      removeEventListener('hashchange', onHash);
      document.removeEventListener('visibilitychange', aoFechar);
      removeEventListener('pagehide', aoSair);
    };
  }, []);

  // tema
  const tema = dados?.ajustes.tema ?? 'escuro';
  useEffect(() => {
    const aplicar = () => {
      const t = tema === 'sistema' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'claro' : 'escuro') : tema;
      document.documentElement.dataset.theme = t;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'claro' ? '#f4f5f7' : '#000000');
      try { localStorage.setItem('bookstation:tema', t); } catch { /* ignora */ }
    };
    aplicar();
    const mq = matchMedia('(prefers-color-scheme: light)');
    mq.addEventListener('change', aplicar);
    return () => mq.removeEventListener('change', aplicar);
  }, [tema]);

  // vidro fosco nas barras e nos menus
  const vidro = dados?.ajustes.vidro ?? true;
  useEffect(() => {
    if (!dados) return;
    document.documentElement.dataset.vidro = vidro ? 'sim' : 'nao';
    try { localStorage.setItem('bookstation:vidro', vidro ? 'sim' : 'nao'); } catch { /* ignora */ }
  }, [vidro, !dados]);

  // na Comunidade, o app fica violeta: antes de pintar, para não piscar em dourado
  const naComunidade = rota.tela === 'comunidade';
  useLayoutEffect(() => { document.documentElement.dataset.ambiente = naComunidade ? 'comunidade' : ''; }, [naComunidade]);

  // no texto, a cor da página pode ser o contrário do tema: o vidro fica mais fechado para dar para ler
  const pagina = rota.tela === 'editor' || rota.tela === 'rascunho' ? dados?.livros.find((l) => l.id === rota.id)?.aparencia.pagina : rota.tela === 'ler' || (rota.tela === 'comunidade' && rota.sub === 'ler') ? dados?.ajustes.leitura.pagina : undefined;
  useEffect(() => { document.documentElement.dataset.pagina = !pagina ? '' : pagina === 'preta' ? 'escura' : 'clara'; }, [pagina]);

  if (!dados) return null;

  // Cada mudança é gravada na hora (também ao fechar o app no meio da digitação).
  const mudar = (fn: (d: Dados) => Dados) => {
    const d = atual.current!;
    let n = { ...fn(d), salvoEm: Date.now() };
    // capítulos de livros que saíram de vez também saem
    if (n.livros !== d.livros) n = { ...n, capitulos: semOrfaos(n.capitulos, new Set(n.livros.map((l) => l.id))) };
    if (n.livros !== d.livros) {
      const ls = new Set(n.livros.map((l) => l.id));
      n = { ...n, ideias: n.ideias.filter((i) => !i.livroId || ls.has(i.livroId)), rascunhos: n.rascunhos.filter((r) => ls.has(r.livroId)), fichas: n.fichas.filter((f) => ls.has(f.livroId)) };
    }
    // relações e ligações de fichas que saíram de vez também saem; no texto, fica o nome
    if (n.fichas !== d.fichas) n = semVinculosSoltos(n, d.fichas);
    if (n.capitulos !== d.capitulos) {
      const cs = new Set(n.capitulos.map((c) => c.id));
      if (n.versoes.length) n = { ...n, versoes: semOrfas(n.versoes, cs) };
      if (n.cenas.some((c) => !cs.has(c.capituloId))) n = { ...n, cenas: n.cenas.filter((c) => cs.has(c.capituloId)) };
      if (n.rascunhos.some((r) => r.capituloId && !cs.has(r.capituloId))) n = { ...n, rascunhos: n.rascunhos.map((r) => (r.capituloId && !cs.has(r.capituloId) ? { ...r, capituloId: null } : r)) };
    }
    // o mesmo com fotos, referências e ligações de imagens
    if (n.imagens !== d.imagens || n.livros !== d.livros || n.fichas !== d.fichas || n.capitulos !== d.capitulos || n.cenas !== d.cenas) n = arrumarImagens(n);
    // e com o que está publicado na Comunidade
    if (n.livros !== d.livros || n.capitulos !== d.capitulos || n.imagens !== d.imagens || n.comunidade !== d.comunidade) n = arrumarComunidade(n);
    const soltos = arquivosSoltos(d.imagens, n.imagens);
    atual.current = n;
    setDados(n);
    dbSet(CHAVE, n).then((r) => {
      if (soltos.length) apagarArquivos(soltos);
      if (r === 'reserva' && !avisouReserva.current) { avisouReserva.current = true; avisar('Salvo no modo reserva do navegador. Faça um backup.'); }
    }, () => avisar('Não deu para salvar. Faça um backup agora.'));
    pedirPersistencia();
  };

  const buscar = () => {
    if (rota.tela === 'biblioteca') return setBuscando(!buscando);
    chegaBuscando.current = true;
    ir({ tela: 'biblioteca' });
  };

  return (
    <Ctx.Provider value={{ dados, mudar }}>
      {rota.tela === 'biblioteca' && <Biblioteca buscando={buscando} setBuscando={setBuscando} />}
      {rota.tela === 'novo' && <NovoLivro />}
      {rota.tela === 'livro' && <Painel id={rota.id} key={rota.id} />}
      {rota.tela === 'area' && rota.area === 'ideias' && <Ideias livroId={rota.id} key={rota.id} />}
      {rota.tela === 'area' && rota.area === 'rascunhos' && <Rascunhos livroId={rota.id} />}
      {rota.tela === 'area' && rota.area === 'capitulos' && <Capitulos livroId={rota.id} />}
      {rota.tela === 'area' && rota.area === 'estrutura' && <Estrutura livroId={rota.id} />}
      {rota.tela === 'area' && rota.area === 'guia' && <Guia livroId={rota.id} key={rota.id} />}
      {rota.tela === 'area' && !['ideias', 'rascunhos', 'capitulos', 'estrutura', 'guia', 'fichas', 'relacoes', 'imagens'].includes(rota.area) && !tipoDaArea(rota.area) && <EmBreve area={rota.area} livroId={rota.id} />}
      {rota.tela === 'area' && (rota.area === 'fichas' || tipoDaArea(rota.area)) && <Fichas livroId={rota.id} area={rota.area} key={rota.area} />}
      {rota.tela === 'area' && rota.area === 'relacoes' && <Relacoes livroId={rota.id} />}
      {rota.tela === 'area' && rota.area === 'imagens' && <Imagens livroId={rota.id} />}
      {rota.tela === 'imagem' && <ImagemTela livroId={rota.id} imagemId={rota.img} key={rota.img} />}
      {rota.tela === 'ficha' && <FichaTela livroId={rota.id} fichaId={rota.ficha} key={rota.ficha} />}
      {rota.tela === 'capitulo' && <CapituloTela livroId={rota.id} capId={rota.cap} key={rota.cap} />}
      {rota.tela === 'cena' && <CenaTela livroId={rota.id} cenaId={rota.cena} key={rota.cena} />}
      {rota.tela === 'rascunho' && <Suspense fallback={null}><RascunhoTela livroId={rota.id} rascId={rota.rasc} key={rota.rasc} /></Suspense>}
      {rota.tela === 'ler' && <Leitor livroId={rota.id} key={rota.id} />}
      {rota.tela === 'ia' && <CopiarIA livroId={rota.id} alvo={rota.alvo} key={rota.alvo} />}
      {rota.tela === 'editor' && <Suspense fallback={null}><Escrever livroId={rota.id} capId={rota.cap} key={rota.cap} /></Suspense>}
      {rota.tela === 'lixeira' && <Lixeira />}
      {rota.tela === 'ajustes' && <Ajustes />}
      {rota.tela === 'ideias' && <Ideias livroId={null} key="soltas" />}
      {rota.tela === 'comunidade' && <Comunidade rota={rota} />}
      {rota.tela === 'ajuda' && <ComoUsar />}

      {rota.tela === 'comunidade' ? <BarraComunidade rota={rota} /> : <Barra rota={rota} buscando={buscando} onBuscar={buscar} />}
      <Tutoriais rota={rota} />
      <Toasts />
    </Ctx.Provider>
  );
}
