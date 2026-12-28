/** Barra de baixo (prévia P8, medidas do CP Hub): casa · peça com 3 atalhos e gaveta · +. Também abre o que o + cria. */
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { AREAS_LIVRO } from './areas.ts';
import { novoCapitulo } from './capitulos.ts';
import { TIPOS_FICHA, type TipoFicha } from './data.ts';
import { ativo as edAtivo } from './editorAtivo.ts';
import { tipoDaArea, tipoInfo, TIPOS } from './fichas.ts';
import { useImportar } from './Importar.tsx';
import { novoId } from './livros.ts';
import { ABAS_FICHAS, aceso, areaAberta, continuar, livrosRecentes } from './navegacao.ts';
import { mostrarReferencia } from './ReferenciaCanto.tsx';
import { conferirRefs, mapaFichas } from './refsDoc.ts';
import { hashDe, type Rota } from './router.ts';
import { categoriaDaFicha, porReferencia, type Alvo } from './imagens.ts';
import { fatos, ordens } from './sinais.ts';
import { ir, useApp } from './store.tsx';
import { ICONE_FICHA, NovaFicha } from './telas/Fichas.tsx';
import { FolhaImagens, useNovaImagem } from './telas/EscolherImagem.tsx';
import { CapturaIdeia } from './telas/Ideias.tsx';
import { criarRascunho } from './telas/Rascunhos.tsx';
import { FolhaRelacao } from './telas/Relacoes.tsx';
import { avisar, Capa, Icon, MenuLista, Sheet, Vidro, type IconName, type ItemMenu } from './ui.tsx';

type Aberto = null | 'mais' | 'gaveta' | 'ideia' | 'trazer' | 'relacao' | 'referencia' | 'no-texto' | TipoFicha;

export function Barra({ rota, buscando, onBuscar }: { rota: Rota; buscando: boolean; onBuscar: () => void }) {
  const { dados, mudar } = useApp();
  const [aberto, setAberto] = useState<Aberto>(null);
  const some = useSomeAoRolar(dados.ajustes.barraRecolhe, rota);
  const importar = useImportar();
  const arrasto = useArrastarParaCima(() => setAberto('gaveta'));
  // mudou de tela: nada continua aberto por cima dela
  const onde = hashDe(rota);
  useEffect(() => setAberto(null), [onde]);
  // o tutorial da barra acompanha os dois menus, e "Próximo" abre e fecha por ela
  useEffect(() => ordens.ouve((o) => setAberto(o === 'fechar' ? null : o)), []);
  const menu = aberto === 'gaveta' || aberto === 'mais' ? aberto : null;
  useEffect(() => {
    if (!menu) return;
    fatos.avisa(`abre:${menu}`);
    return () => fatos.avisa(`fecha:${menu}`);
  }, [menu]);
  const livroId = 'id' in rota ? rota.id : '';
  const livro = dados.livros.find((l) => l.id === livroId);
  // numa ficha, cena ou capítulo, a imagem nova já fica ligada a ele
  const aqui: [Alvo, string] | null = rota.tela === 'ficha' ? ['fichas', rota.ficha] : rota.tela === 'cena' ? ['cenas', rota.cena] : rota.tela === 'capitulo' ? ['capitulos', rota.cap] : null;
  const imagem = useNovaImagem({
    livroId,
    categoria: rota.tela === 'ficha' ? categoriaDaFicha(tipoDaArea(rota.area)!) : undefined,
    ligar: aqui ? { [aqui[0]]: [aqui[1]] } : undefined,
    aoGuardar: () => { avisar(aqui ? 'Imagem guardada e ligada aqui' : 'Imagem guardada'); if (!aqui) ir({ tela: 'area', id: livroId, area: 'imagens' }); },
  });
  if (rota.tela === 'novo' || rota.tela === 'ler') return null;

  const fechar = () => setAberto(null);
  const on = aceso(rota);
  const irArea = (area: string) => ir({ tela: 'area', id: livroId, area });
  const abaFichas = (rota.tela === 'area' && ABAS_FICHAS.includes(rota.area)) || rota.tela === 'ficha' ? rota.area : rota.tela === 'imagem' ? 'imagens' : null;

  const atalho = (ic: IconName, nome: string, fn: () => void, ligado: boolean, meio = false) => (
    <button key={nome} className={`tb${ligado ? ' on' : ''}${meio ? ' meio' : ''}`} aria-current={ligado ? 'page' : undefined} onClick={fn}><i><Icon n={ic} /></i>{nome}</button>
  );

  /* o que o + cria em cada lugar */
  const novoCap = () => {
    const id = novoId();
    mudar((d) => ({ ...d, capitulos: [...d.capitulos, novoCapitulo(d.capitulos, livroId, Date.now(), id)] }));
    ir({ tela: 'editor', id: livroId, cap: id });
  };
  const ideia: ItemMenu = { ic: 'ideia', t: livroId ? 'Ideia rápida' : 'Ideia solta', fn: () => setAberto('ideia') };
  const ficha = (v: TipoFicha): ItemMenu => ({ ic: ICONE_FICHA[v], t: tipoInfo(v).l, fn: () => setAberto(v) });
  const relacao: ItemMenu = { ic: 'ligar', t: 'Relação', fn: () => setAberto('relacao') };
  const novaImagem: ItemMenu = { ic: 'imagem', t: 'Imagem', fn: imagem.escolher };
  const breve = (ic: IconName, t: string, quando: string): ItemMenu => ({ ic, t, breve: true, fn: () => avisar(quando) });
  // em Fichas, o tipo da aba vem primeiro
  const criarNaAba: readonly TipoFicha[] = [...new Set<TipoFicha>([tipoDaArea(abaFichas ?? '') ?? 'personagem', 'personagem', 'objeto', 'evento'])];
  // no editor, espera o menu sair para o texto receber o cursor de volta
  const noTexto = (fn: () => void) => () => void setTimeout(fn, 0);
  const criar: ItemMenu[][] = rota.tela === 'editor'
    ? [[
        { ic: 'imagem', t: 'Imagem no texto', fn: () => setAberto('no-texto') },
        { ic: 'marcador', t: 'Imagem de referência', fn: () => setAberto('referencia') },
        ...TIPOS.map((t): ItemMenu => ({ ic: ICONE_FICHA[t.v], t: `Citar ${t.l.toLowerCase()}`, fn: noTexto(() => edAtivo.citar?.(t.v)) })),
        { ic: 'separador', t: 'Separador', fn: noTexto(() => edAtivo.editor?.chain().focus().setHorizontalRule().run()) },
        { ic: 'rascunho', t: 'Trazer rascunho', fn: () => setAberto('trazer') },
        ideia,
        { ic: 'lista', t: 'Novo capítulo', fn: novoCap },
      ]]
    : abaFichas
    ? [[
        ...(abaFichas === 'imagens' ? [novaImagem] : []),
        ...(abaFichas === 'relacoes' ? [relacao, ...criarNaAba.map(ficha)] : [...criarNaAba.map(ficha), relacao]),
        ...(abaFichas === 'imagens' ? [] : [novaImagem]),
      ]]
    : livroId
    ? [
        [
          ...(aqui ? [novaImagem] : []),
          { ic: 'lista', t: 'Capítulo', fn: novoCap },
          ideia,
          { ic: 'rascunho', t: 'Rascunho', fn: () => ir({ tela: 'rascunho', id: livroId, rasc: criarRascunho(mudar, livroId) }) },
          ...TIPOS.map((t) => ficha(t.v)),
          ...(aqui ? [] : [novaImagem]),
        ],
        [breve('estrela', 'Categorias', 'Ainda sem fase definida')],
      ]
    : [[{ ic: 'livro', t: 'Novo livro', fn: () => ir({ tela: 'novo' }) }, ideia, { ic: 'enviar', t: 'Importar backup', fn: importar.escolher }]];

  const novaFicha = TIPOS_FICHA.find((t) => t === aberto);
  const outros = livrosRecentes(dados).filter((l) => l.id !== livroId).slice(0, 2);

  return (
    <>
      <nav className={`tabbar${some ? ' some' : ''}${aberto === 'gaveta' ? ' fora' : ''}`} aria-label="Navegação" {...arrasto}>
        <button className={`casa${on === 'casa' ? ' on' : ''}`} aria-label="Biblioteca (início)" aria-current={on === 'casa' ? 'page' : undefined} onClick={() => (on === 'casa' ? scrollTo({ top: 0, behavior: 'smooth' }) : ir({ tela: 'biblioteca' }))}><Vidro /><Icon n="casa" /></button>
        <div className="peca">
          <Vidro />
          <button className="alca" aria-label={livroId ? 'Abrir as áreas do livro' : 'Abrir o menu'} onClick={() => setAberto('gaveta')} />
          {livroId ? (
            <>
              {atalho('lista', 'Capítulos', () => irArea('capitulos'), on === 'capitulos')}
              {atalho('livro', 'Painel', () => ir({ tela: 'livro', id: livroId }), on === 'painel', true)}
              {atalho('pessoa', 'Fichas', () => irArea('fichas'), on === 'fichas')}
            </>
          ) : (
            <>
              {atalho('ideia', 'Ideias', () => ir({ tela: 'ideias' }), on === 'ideias')}
              {atalho('caneta', 'Continuar', () => ir(continuar(dados)), false)}
              {atalho('busca', 'Buscar', onBuscar, buscando)}
            </>
          )}
        </div>
        <button className={`mais${aberto === 'mais' ? ' on' : ''}`} aria-label={rota.tela === 'editor' ? 'Inserir no capítulo' : 'Criar'} aria-expanded={aberto === 'mais'} onClick={() => setAberto('mais')}><Icon n="mais" /></button>
      </nav>

      {aberto === 'mais' && <MenuLista lado="baixo" rotulo={rota.tela === 'editor' ? 'Inserir no capítulo' : 'Criar'} grupos={criar} onClose={fechar} />}
      {aberto === 'gaveta' && (
        <Sheet vidro titulo={livro?.titulo ?? 'Menu'} onClose={fechar}>
          <div className="acts">
            {livroId ? AREAS_LIVRO.map(([ic, nome, area]) => {
              const nesta = areaAberta(rota) === area;
              return <button key={area} className={`act${nesta ? ' on' : ''}`} aria-current={nesta ? 'page' : undefined} onClick={() => { fechar(); irArea(area); }}><Icon n={ic} />{nome}</button>;
            }) : (
              <>
                <button className="act" onClick={() => { fechar(); ir(continuar(dados)); }}><Icon n="caneta" />Continuar</button>
                <button className={`act${on === 'ideias' ? ' on' : ''}`} onClick={() => { fechar(); ir({ tela: 'ideias' }); }}><Icon n="ideia" />Ideias soltas</button>
                <button className={`act${rota.tela === 'lixeira' ? ' on' : ''}`} onClick={() => { fechar(); ir({ tela: 'lixeira' }); }}><Icon n="lixo" />Lixeira</button>
              </>
            )}
          </div>
          {outros.length > 0 && (
            <>
              <div className="lbl">{livroId ? 'Outros livros' : 'Livros recentes'}</div>
              <div className="outros">
                {outros.map((l) => <button key={l.id} onClick={() => { fechar(); ir({ tela: 'livro', id: l.id }); }}><Capa livro={{ ...l, titulo: '' }} w={34} h={48} /><span>{l.titulo}</span></button>)}
              </div>
            </>
          )}
        </Sheet>
      )}
      {aberto === 'ideia' && (
        <Sheet titulo={ideia.t} onClose={fechar}>
          <CapturaIdeia livroId={livroId || null} autoFocus aoSalvar={fechar} />
        </Sheet>
      )}
      {novaFicha && <NovaFicha livroId={livroId} tipo={novaFicha} onClose={fechar} key={novaFicha} />}
      {aberto === 'relacao' && <FolhaRelacao livroId={livroId} de={rota.tela === 'ficha' && dados.fichas.some((f) => f.id === rota.ficha && f.tipo === 'personagem' && f.excluidoEm === null) ? rota.ficha : undefined} onClose={fechar} />}
      {aberto === 'referencia' && livro && (
        <FolhaImagens livroId={livroId} titulo="Imagem de referência" marcadas={livro.referencia ? [livro.referencia] : []} onClose={fechar}
          aoEscolher={(img) => { mudar((d) => porReferencia(d, livroId, img)); mostrarReferencia(); }} />
      )}
      {aberto === 'no-texto' && (
        <FolhaImagens livroId={livroId} titulo="Pôr uma imagem no texto" marcadas={[]} onClose={fechar} aoEscolher={(img) => noTexto(() => edAtivo.porImagem?.(img))()} />
      )}
      {aberto === 'trazer' && (
        <Sheet titulo="Trazer rascunho para o capítulo" onClose={fechar}>
          <div className="menu">
            {dados.rascunhos.filter((r) => r.livroId === livroId).sort((a, b) => b.editadoEm - a.editadoEm).map((r) => (
              <button key={r.id} onClick={() => { fechar(); const doc = conferirRefs(r.conteudo, mapaFichas(dados.fichas)); setTimeout(() => {
                const ed = edAtivo.editor;
                if (ed && doc?.content?.length) {
                  // com uma imagem selecionada, o rascunho entra depois dela, e não no lugar
                  const { from, to } = ed.state.selection;
                  ed.chain().focus().insertContentAt('node' in ed.state.selection ? to : { from, to }, doc.content).run();
                }
                avisar('Rascunho trazido. O original continua guardado.'); }, 0); }}>
                <span className="ic"><Icon n="rascunho" /></span>{r.titulo || 'Sem título'}<span className="meta" style={{ marginLeft: 'auto' }}>{r.palavras}</span>
              </button>
            ))}
            {!dados.rascunhos.some((r) => r.livroId === livroId) && <div className="meta" style={{ padding: 10 }}>Este livro ainda não tem rascunhos.</div>}
          </div>
        </Sheet>
      )}
      {importar.janela}
      {imagem.janela}
    </>
  );
}

/** A barra some ao rolar para baixo e volta ao subir ou ao trocar de tela. */
function useSomeAoRolar(recolhe: boolean, rota: Rota): boolean {
  const [some, setSome] = useState(false);
  useEffect(() => setSome(false), [rota]);
  useEffect(() => {
    if (!recolhe) { setSome(false); return; }
    let y0 = scrollY;
    const f = () => { const y = scrollY; if (y > y0 + 6 && y > 60) setSome(true); else if (y < y0 - 6 || y < 10) setSome(false); y0 = y; };
    addEventListener('scroll', f, { passive: true });
    return () => removeEventListener('scroll', f);
  }, [recolhe]);
  return some;
}

/** Puxar a barra para cima abre a gaveta (regra do CP Hub: mais de 28px). O toque que sobra do arrasto não conta. */
function useArrastarParaCima(abrir: () => void) {
  const y0 = useRef<number | null>(null);
  const arrastou = useRef(-1000);
  const solta = () => { y0.current = null; };
  return {
    onPointerDown: (e: PointerEvent) => { y0.current = e.clientY; },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (y0.current === null) return;
      const d = y0.current - e.clientY;
      if (d > 5) e.currentTarget.setPointerCapture(e.pointerId);
      if (d > 28) { solta(); arrastou.current = performance.now(); abrir(); }
    },
    onPointerUp: solta,
    onPointerCancel: solta,
    onClickCapture: (e: { stopPropagation: () => void }) => { if (performance.now() - arrastou.current < 350) e.stopPropagation(); },
  };
}
