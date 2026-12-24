import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { normalize, TIPOS_FICHA, type Dados, type TipoFicha } from './data.ts';
import { dbGet, dbSet, gravarEmergencia, lerEmergencia, pedirPersistencia } from './db.ts';
import { limparLixeira } from './livros.ts';
import { Importar } from './Importar.tsx';
import { lerRota, type Rota } from './router.ts';
import { Ctx, ir } from './store.tsx';
import { avisar, Icon, Sheet, Toasts, type IconName } from './ui.tsx';
import { Ajustes } from './telas/Ajustes.tsx';
import { Biblioteca } from './telas/Biblioteca.tsx';
import { EmBreve } from './telas/EmBreve.tsx';
import { Lixeira } from './telas/Lixeira.tsx';
import { NovoLivro } from './telas/NovoLivro.tsx';
import { Painel } from './telas/Painel.tsx';
const Escrever = lazy(() => import('./telas/Escrever.tsx').then((m) => ({ default: m.Escrever })));
const RascunhoTela = lazy(() => import('./telas/RascunhoTela.tsx').then((m) => ({ default: m.RascunhoTela })));
import { CapturaIdeia, Ideias } from './telas/Ideias.tsx';
import { criarRascunho, Rascunhos } from './telas/Rascunhos.tsx';
import { CopiarIA } from './telas/CopiarIA.tsx';
import { Capitulos } from './telas/Capitulos.tsx';
import { CapituloTela } from './telas/CapituloTela.tsx';
import { CenaTela } from './telas/CenaTela.tsx';
import { Estrutura } from './telas/Estrutura.tsx';
import { Guia } from './telas/Guia.tsx';
import { Fichas, ICONE_FICHA, NovaFicha } from './telas/Fichas.tsx';
import { FolhaRelacao, Relacoes } from './telas/Relacoes.tsx';
import { FichaTela } from './telas/FichaTela.tsx';
import { limparFichasLixeira, tipoDaArea, tipoInfo, TIPOS } from './fichas.ts';
import { conferirRefs, mapaFichas } from './refsDoc.ts';
import { semVinculosSoltos } from './relacoes.ts';
import { limparCapsLixeira, novoCapitulo, semOrfaos } from './capitulos.ts';
import { semOrfas } from './versoes.ts';
import { novoId } from './livros.ts';
import { ativo as edAtivo } from './editorAtivo.ts';
import { alternarManuscrito } from './manuscrito.ts';

const CHAVE = 'dados';

export function App() {
  const [dados, setDados] = useState<Dados | null>(null);
  const [rota, setRota] = useState<Rota>(() => lerRota(location.hash));
  const [mais, setMais] = useState(false);
  const [captura, setCaptura] = useState(false);
  const [trazer, setTrazer] = useState(false);
  const [novaFicha, setNovaFicha] = useState<TipoFicha | null>(null);
  const [novaRelacao, setNovaRelacao] = useState(false);
  const [some, setSome] = useState(false);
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
      const ok = semVinculosSoltos({ ...d, livros: limparLixeira(d.livros, Date.now()), capitulos: limparCapsLixeira(d.capitulos, Date.now()), fichas: limparFichasLixeira(d.fichas, Date.now()) }, d.fichas);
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
    const onHash = () => { setRota(lerRota(location.hash)); setMais(false); setCaptura(false); setTrazer(false); setNovaFicha(null); setNovaRelacao(false); scrollTo(0, 0); setSome(false); };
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
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'claro' ? '#f6f4ef' : '#0b0b0d');
      try { localStorage.setItem('bookstation:tema', t); } catch { /* ignora */ }
    };
    aplicar();
    const mq = matchMedia('(prefers-color-scheme: light)');
    mq.addEventListener('change', aplicar);
    return () => mq.removeEventListener('change', aplicar);
  }, [tema]);

  // barra de baixo some ao rolar para baixo e volta ao subir
  const recolhe = dados?.ajustes.barraRecolhe ?? true;
  useEffect(() => {
    if (!recolhe) { setSome(false); return; }
    let y0 = scrollY;
    const f = () => { const y = scrollY; if (y > y0 + 6 && y > 60) setSome(true); else if (y < y0 - 6) setSome(false); y0 = y; };
    addEventListener('scroll', f, { passive: true });
    return () => removeEventListener('scroll', f);
  }, [recolhe]);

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
    atual.current = n;
    setDados(n);
    dbSet(CHAVE, n).then((r) => {
      if (r === 'reserva' && !avisouReserva.current) { avisouReserva.current = true; avisar('Salvo no modo reserva do navegador. Faça um backup.'); }
    }, () => avisar('Não deu para salvar. Faça um backup agora.'));
    pedirPersistencia();
  };

  const noLivro = rota.tela === 'livro' || rota.tela === 'area' || rota.tela === 'editor' || rota.tela === 'rascunho' || rota.tela === 'ia' || rota.tela === 'capitulo' || rota.tela === 'cena' || rota.tela === 'ficha';
  const noEditor = rota.tela === 'editor';
  const livroId = noLivro ? rota.id : '';
  const barra: [IconName, string, Rota | null | (() => void)][] = noEditor
    ? [['lista', 'Capítulos', { tela: 'area', id: livroId, area: 'capitulos' }], ['pessoa', 'Fichas', { tela: 'area', id: livroId, area: 'fichas' }], ['mais', '', null], ['copia', 'Copiar p/ IA', { tela: 'ia', id: livroId, alvo: `cap.${rota.cap}` }], ['livro', 'Ler', () => avisar('A leitura chega na F8')]]
    : noLivro
    ? [['casa', 'Painel', { tela: 'livro', id: livroId }], ['lista', 'Capítulos', { tela: 'area', id: livroId, area: 'capitulos' }], ['mais', '', null], ['pessoa', 'Fichas', { tela: 'area', id: livroId, area: 'fichas' }], ['ideia', 'Ideias', { tela: 'area', id: livroId, area: 'ideias' }]]
    : [['lib', 'Biblioteca', { tela: 'biblioteca' }], ['ideia', 'Ideias', { tela: 'ideias' }], ['mais', '', null], ['globo', 'Comunidade', { tela: 'comunidade' }], ['engrenagem', 'Ajustes', { tela: 'ajustes' }]];
  // aba aberta em Fichas (um dos tipos, imagens ou relações); null fora de Fichas
  const abaFichas = (rota.tela === 'area' && (['fichas', 'imagens', 'relacoes'].includes(rota.area) || tipoDaArea(rota.area))) || rota.tela === 'ficha' ? rota.area : null;
  const ativo = (r: Rota | null | (() => void)) => !!r && typeof r !== 'function' && (r.tela === 'area' && r.area === 'fichas' ? !!abaFichas : r.tela === 'livro' && rota.tela === 'area' && rota.area === 'guia' ? true : JSON.stringify(r) === JSON.stringify(rota));
  const novoCap = () => {
    const id = novoId();
    mudar((d) => ({ ...d, capitulos: [...d.capitulos, novoCapitulo(d.capitulos, livroId, Date.now(), id)] }));
    setMais(false);
    ir({ tela: 'editor', id: livroId, cap: id });
  };
  const inserir = (fn: () => void) => () => { setMais(false); setTimeout(fn, 0); };
  const breve = (fase: string) => () => { setMais(false); avisar(`Chega na fase ${fase}`); };

  const botaoFicha = (t: TipoFicha) => <button key={t} className="act" onClick={() => { setMais(false); setNovaFicha(t); }}><span className="ic"><Icon n={ICONE_FICHA[t]} /></span>{tipoInfo(t).l}</button>;
  // o tipo da aba vem primeiro
  const criarNaAba: readonly TipoFicha[] = abaFichas === 'imagens' ? TIPOS_FICHA : [...new Set<TipoFicha>([tipoDaArea(abaFichas ?? '') ?? 'personagem', 'personagem', 'objeto', 'evento'])];
  const botaoRelacao = <button className="act" onClick={() => { setMais(false); setNovaRelacao(true); }}><span className="ic"><Icon n="ligar" /></span>Relação</button>;

  return (
    <Ctx.Provider value={{ dados, mudar }}>
      {rota.tela === 'biblioteca' && <Biblioteca />}
      {rota.tela === 'novo' && <NovoLivro />}
      {rota.tela === 'livro' && <Painel id={rota.id} key={rota.id} />}
      {rota.tela === 'area' && rota.area === 'ideias' && <Ideias livroId={rota.id} key={rota.id} />}
      {rota.tela === 'area' && rota.area === 'rascunhos' && <Rascunhos livroId={rota.id} />}
      {rota.tela === 'area' && rota.area === 'capitulos' && <Capitulos livroId={rota.id} />}
      {rota.tela === 'area' && rota.area === 'estrutura' && <Estrutura livroId={rota.id} />}
      {rota.tela === 'area' && rota.area === 'guia' && <Guia livroId={rota.id} key={rota.id} />}
      {rota.tela === 'area' && !['ideias', 'rascunhos', 'capitulos', 'estrutura', 'guia', 'fichas', 'relacoes'].includes(rota.area) && !tipoDaArea(rota.area) && <EmBreve area={rota.area} livroId={rota.id} />}
      {rota.tela === 'area' && (rota.area === 'fichas' || tipoDaArea(rota.area)) && <Fichas livroId={rota.id} area={rota.area} key={rota.area} />}
      {rota.tela === 'area' && rota.area === 'relacoes' && <Relacoes livroId={rota.id} />}
      {rota.tela === 'ficha' && <FichaTela livroId={rota.id} fichaId={rota.ficha} key={rota.ficha} />}
      {rota.tela === 'capitulo' && <CapituloTela livroId={rota.id} capId={rota.cap} key={rota.cap} />}
      {rota.tela === 'cena' && <CenaTela livroId={rota.id} cenaId={rota.cena} key={rota.cena} />}
      {rota.tela === 'rascunho' && <Suspense fallback={null}><RascunhoTela livroId={rota.id} rascId={rota.rasc} key={rota.rasc} /></Suspense>}
      {rota.tela === 'ia' && <CopiarIA livroId={rota.id} alvo={rota.alvo} key={rota.alvo} />}
      {rota.tela === 'editor' && <Suspense fallback={null}><Escrever livroId={rota.id} capId={rota.cap} key={rota.cap} /></Suspense>}
      {rota.tela === 'lixeira' && <Lixeira />}
      {rota.tela === 'ajustes' && <Ajustes />}
      {rota.tela === 'ideias' && <Ideias livroId={null} key="soltas" />}
      {rota.tela === 'comunidade' && <EmBreve area="comunidade" />}

      {rota.tela !== 'novo' && (
        <nav className={`tabbar${some ? ' some' : ''}`} aria-label="Navegação">
          {barra.map(([ic, nome, r]) =>
            r ? (
              <button key={nome} className={ativo(r) ? 'on' : ''} aria-current={ativo(r) ? 'page' : undefined} onClick={() => (typeof r === 'function' ? r() : ir(r))}>
                <Icon n={ic} />{nome}
              </button>
            ) : (
              <button key="mais" className="mais" aria-label="Criar" onClick={() => setMais(true)}><Icon n="mais" /></button>
            ),
          )}
        </nav>
      )}

      {mais && (
        <Sheet titulo={noEditor ? 'Inserir no capítulo' : abaFichas ? 'Criar em Fichas' : noLivro ? `Criar em ${dados.livros.find((l) => l.id === livroId)?.titulo ?? 'livro'}` : 'Criar na Biblioteca'} onClose={() => setMais(false)}>
          <div className="acts">
            {noEditor ? (
              <>
                <button className="act" onClick={inserir(() => edAtivo.editor?.chain().focus().setHorizontalRule().run())}><span className="ic" style={{ fontSize: 18 }}>⁂</span>Separador</button>
                <button className="act" onClick={inserir(() => edAtivo.editor?.chain().focus().toggleBlockquote().run())}><span className="ic" style={{ fontSize: 18 }}>❝</span>Citação</button>
                <button className="act" onClick={inserir(() => { if (edAtivo.editor) alternarManuscrito(edAtivo.editor); })}><span className="ic" style={{ fontFamily: 'var(--f-mao)', fontSize: 20 }}>Aa</span>Bloco manuscrito</button>
                <button className="act" onClick={novoCap}><span className="ic"><Icon n="lista" /></span>Novo capítulo</button>
                <button className="act" onClick={() => { setMais(false); setTrazer(true); }}><span className="ic"><Icon n="rascunho" /></span>Trazer rascunho</button>
                <button className="act" onClick={() => { setMais(false); setCaptura(true); }}><span className="ic"><Icon n="ideia" /></span>Ideia rápida</button>
                {TIPOS.map((t) => <button key={t.v} className="act" onClick={inserir(() => edAtivo.citar?.(t.v))}><span className="ic"><Icon n={ICONE_FICHA[t.v]} /></span>{t.l}</button>)}
              </>
            ) : abaFichas ? (
              <>
                {abaFichas === 'relacoes' && botaoRelacao}
                {criarNaAba.map(botaoFicha)}
                {abaFichas !== 'relacoes' && botaoRelacao}
                <button className="act breve" onClick={breve('F7')}><span className="ic"><Icon n="imagem" /></span>Imagem<small>em breve</small></button>
              </>
            ) : noLivro ? (
              <>
                <button className="act" onClick={novoCap}><span className="ic"><Icon n="lista" /></span>Capítulo</button>
                <button className="act" onClick={() => { setMais(false); setCaptura(true); }}><span className="ic"><Icon n="ideia" /></span>Ideia rápida</button>
                <button className="act" onClick={() => { setMais(false); const id = criarRascunho(mudar, livroId); ir({ tela: 'rascunho', id: livroId, rasc: id }); }}><span className="ic"><Icon n="rascunho" /></span>Rascunho</button>
                {TIPOS_FICHA.map(botaoFicha)}
                {([['imagem', 'Imagem', 'F7']] as [IconName, string, string][]).map(([ic, t, f]) => (
                  <button key={t} className="act breve" onClick={breve(f)}><span className="ic"><Icon n={ic} /></span>{t}<small>em breve</small></button>
                ))}
                <div className="sep" />
                <button className="act breve" onClick={() => { setMais(false); avisar('Ainda sem fase definida'); }}><span className="ic"><Icon n="estrela" /></span>Categorias<small>em breve</small></button>
              </>
            ) : (
              <>
                <button className="act" onClick={() => { setMais(false); ir({ tela: 'novo' }); }}><span className="ic"><Icon n="livro" /></span>Novo livro</button>
                <button className="act" onClick={() => { setMais(false); setCaptura(true); }}><span className="ic"><Icon n="ideia" /></span>Ideia solta</button>
                <Importar className="act"><span className="ic"><Icon n="enviar" /></span>Importar backup</Importar>
              </>
            )}
          </div>
        </Sheet>
      )}
      {captura && (
        <Sheet titulo={noLivro ? 'Ideia rápida' : 'Ideia solta'} onClose={() => setCaptura(false)}>
          <CapturaIdeia livroId={noLivro ? livroId : null} autoFocus aoSalvar={() => setCaptura(false)} />
        </Sheet>
      )}
      {novaFicha && <NovaFicha livroId={livroId} tipo={novaFicha} onClose={() => setNovaFicha(null)} key={novaFicha} />}
      {novaRelacao && <FolhaRelacao livroId={livroId} de={rota.tela === 'ficha' && dados.fichas.some((f) => f.id === rota.ficha && f.tipo === 'personagem' && f.excluidoEm === null) ? rota.ficha : undefined} onClose={() => setNovaRelacao(false)} />}
      {trazer && (
        <Sheet titulo="Trazer rascunho para o capítulo" onClose={() => setTrazer(false)}>
          <div className="menu">
            {dados.rascunhos.filter((r) => r.livroId === livroId).sort((a, b) => b.editadoEm - a.editadoEm).map((r) => (
              <button key={r.id} onClick={() => { setTrazer(false); const doc = conferirRefs(r.conteudo, mapaFichas(dados.fichas)); setTimeout(() => { if (doc?.content?.length) edAtivo.editor?.chain().focus().insertContent(doc.content).run(); avisar('Rascunho trazido. O original continua guardado.'); }, 0); }}>
                <span className="ic"><Icon n="rascunho" /></span>{r.titulo || 'Sem título'}<span className="meta" style={{ marginLeft: 'auto' }}>{r.palavras}</span>
              </button>
            ))}
            {!dados.rascunhos.some((r) => r.livroId === livroId) && <div className="meta" style={{ padding: 10 }}>Este livro ainda não tem rascunhos.</div>}
          </div>
        </Sheet>
      )}
      <Toasts />
    </Ctx.Provider>
  );
}
