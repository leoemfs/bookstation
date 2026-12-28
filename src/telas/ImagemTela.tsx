import { useState } from 'react';
import { arquivoInteiro, guardarArquivo, type Preparado } from '../arquivos.ts';
import { doLivro, ultimoEditado } from '../capitulos.ts';
import { doCapitulo } from '../cenas.ts';
import { CATEGORIAS_IMAGEM, TIPOS_FICHA, type Ficha, type Imagem } from '../data.ts';
import { ativo } from '../editorAtivo.ts';
import { Figura, nomeImagem } from '../Figura.tsx';
import { fichasDoLivro, porTipoENome, tipoInfo } from '../fichas.ts';
import { alternarLigada, atualizarImagem, etiquetasDeImagens, imagemParaLixeira, porFoto, porReferencia, tamanhoEmTexto, type Alvo } from '../imagens.ts';
import { quando } from '../livros.ts';
import { ir, useApp } from '../store.tsx';
import { Texto } from '../Texto.tsx';
import { Topo } from '../Topo.tsx';
import { avisar, baixarArquivo, Icon, Sheet, TelaCheia } from '../ui.tsx';
import { abrirFicha, nomeDe } from './Aparece.tsx';
import { PreviaArquivo, useArquivoDoCelular } from './EscolherImagem.tsx';
import { Inicial } from './Fichas.tsx';
import { EscolherTags } from './Ideias.tsx';

type Folha = null | 'cheia' | 'categoria' | 'etiquetas' | 'ligar' | 'foto' | 'texto' | 'excluir';

/** Página da imagem (prévia P11): ver inteira, descrever, ligar e usar como referência ao escrever. */
export function ImagemTela({ livroId, imagemId }: { livroId: string; imagemId: string }) {
  const { dados, mudar } = useApp();
  const [folha, setFolha] = useState<Folha>(null);
  const [troca, setTroca] = useState<Preparado | null>(null);
  const doCelular = useArquivoDoCelular((p) => setTroca(p));
  const livro = dados.livros.find((l) => l.id === livroId);
  const m = dados.imagens.find((x) => x.id === imagemId && x.livroId === livroId && x.excluidoEm === null);
  if (!m || !livro) return (<><Topo cima="Imagens" tela="Imagem" /><main className="scroll"><div className="vazio"><b>Imagem não encontrada</b>Ela pode ter ido para a lixeira.</div></main></>);

  const set = (p: Partial<Omit<Imagem, 'id' | 'livroId'>>) => mudar((d) => ({ ...d, imagens: atualizarImagem(d.imagens, m.id, p, Date.now()) }));
  const alternar = (a: Alvo, id: string) => mudar((d) => ({ ...d, imagens: alternarLigada(d.imagens, m.id, a, id) }));
  const fechar = () => setFolha(null);
  const fixa = livro.referencia === m.id;
  const caps = doLivro(dados.capitulos, livroId);
  const cenas = caps.flatMap((c, n) => doCapitulo(dados.cenas, c.id).map((s) => ({ s, n: n + 1 })));
  const nomeCap = (n: number, titulo: string) => `Cap. ${n}${titulo.trim() ? ` · ${titulo.trim()}` : ''}`;
  const ligadas = dados.fichas.filter((f) => f.excluidoEm === null && m.fichas.includes(f.id)).sort(porTipoENome);
  // as arquivadas que já estão ligadas também aparecem, para dar para desligar
  const opcoes = [...fichasDoLivro(dados.fichas, livroId), ...ligadas.filter((f) => f.arquivada)];
  const porTipo = TIPOS_FICHA.map((t) => [tipoInfo(t).pl, opcoes.filter((f) => f.tipo === t)] as const).filter(([, fs]) => fs.length);
  const chip = (id: string, nome: string, on: boolean, a: Alvo) => <button key={id} aria-pressed={on} className={`chip${on ? ' on' : ''}`} onClick={() => alternar(a, id)}>{on && '✓ '}{nome}</button>;

  const baixar = async () => {
    const b = await arquivoInteiro(m.arquivo);
    if (!b) return avisar('O arquivo desta imagem não está no aparelho.');
    baixarArquivo(`${nomeImagem(m).replace(/[\\/:*?"<>|]+/g, ' ').trim()}.jpg`, b);
    avisar('Imagem baixada');
  };
  const trocar = async (p: Preparado) => {
    try {
      await guardarArquivo(p);
      set({ arquivo: p.arquivo, largura: p.largura, altura: p.altura, bytes: p.bytes });
      avisar('Arquivo trocado');
    } catch (e) {
      avisar((e as Error).message);
    }
    setTroca(null);
  };
  const porNoTexto = (cap: string) => { ativo.por = { chave: cap, imagem: m.id }; ir({ tela: 'editor', id: livroId, cap }); };
  const usarNaFicha = (f: Ficha) => {
    const tira = f.foto === m.id;
    mudar((d) => porFoto(d, f.id, tira ? null : m.id, Date.now()));
    avisar(tira ? `${nomeDe(f)} volta a mostrar a letra` : `Agora é a foto de ${nomeDe(f)}`);
  };

  return (
    <>
      <Topo
        cima="Imagens"
        tela={nomeImagem(m)}
        menu={[
          { ic: 'imagem', t: 'Trocar o arquivo', fn: doCelular.escolher },
          { ic: 'camera', t: 'Usar como foto de uma ficha', off: !opcoes.length, fn: () => setFolha('foto') },
          { ic: 'baixar', t: 'Baixar a imagem', fn: baixar },
          { ic: 'lixo', t: 'Excluir', tom: 'perigo', fn: () => setFolha('excluir') },
        ]}
      />
      <main className="scroll">
        <button className="img-grande" style={m.largura && m.altura ? { aspectRatio: `${m.largura} / ${m.altura}` } : undefined} aria-label="Ver em tela cheia" onClick={() => setFolha('cheia')}><Figura imagem={m} inteira /><u><Icon n="foco" /></u></button>
        <Texto className="nome" valor={m.titulo} mudar={(v) => set({ titulo: v.replace(/\n/g, ' ') })} placeholder="Título da imagem" rotulo="Título" />
        <div className="img-tags">
          <button className="chip on" onClick={() => setFolha('categoria')} aria-label={`Categoria: ${CATEGORIAS_IMAGEM.find((c) => c.v === m.categoria)!.l}. Trocar`}>{CATEGORIAS_IMAGEM.find((c) => c.v === m.categoria)!.l} ▾</button>
          {m.tags.map((t) => <button key={t} className="chip" onClick={() => setFolha('etiquetas')}>{t}</button>)}
          <button className="chip" onClick={() => setFolha('etiquetas')}>+ etiqueta</button>
        </div>
        <div className={`gf${m.descricao.trim() ? ' cheio' : ''}`}><div className="k">Descrição</div><Texto valor={m.descricao} mudar={(v) => set({ descricao: v })} placeholder="Toque para descrever" rotulo="Descrição" /></div>
        <div className="lbl">Ligada a</div>
        <div className="peo">
          {ligadas.map((f) => <button key={f.id} onClick={() => abrirFicha(f)}><Inicial ficha={f} />{nomeDe(f)}</button>)}
          {caps.map((c, i) => m.capitulos.includes(c.id) && <button key={c.id} onClick={() => ir({ tela: 'capitulo', id: livroId, cap: c.id })}><span className="av num">{i + 1}</span>{c.titulo.trim() || `Cap. ${i + 1}`}</button>)}
          {cenas.map(({ s }) => m.cenas.includes(s.id) && <button key={s.id} onClick={() => ir({ tela: 'cena', id: livroId, cap: s.capituloId, cena: s.id })}><span className="av num"><Icon n="lista" /></span>{s.titulo.trim() || 'Cena sem título'}</button>)}
          <button className="add" onClick={() => setFolha('ligar')}>+ ligar</button>
        </div>
        <button className={`btn full${fixa ? ' ghost' : ''}`} style={{ marginTop: 20 }} onClick={() => { mudar((d) => porReferencia(d, livroId, fixa ? null : m.id)); avisar(fixa ? 'Referência tirada' : 'Fica à vista quando você escrever'); }}><Icon n="marcador" /> {fixa ? 'Tirar da referência' : 'Usar como referência ao escrever'}</button>
        <button className="btn full ghost" style={{ marginTop: 8 }} onClick={() => (!caps.length ? avisar('Crie um capítulo primeiro') : caps.length === 1 ? porNoTexto(caps[0].id) : setFolha('texto'))}><Icon n="imagem" /> Pôr no texto</button>
        <div className="meta" style={{ margin: '14px 4px 0' }}>{[m.largura && m.altura && `${m.largura} × ${m.altura}`, tamanhoEmTexto(m.bytes), `guardada ${quando(m.criadoEm, Date.now())}`].filter(Boolean).join(' · ')}</div>
      </main>
      {doCelular.campo}

      {folha === 'cheia' && <TelaCheia titulo={m.titulo.trim()} onClose={fechar}><Figura imagem={m} inteira /></TelaCheia>}
      {folha === 'categoria' && (
        <Sheet titulo="Categoria" onClose={fechar}>
          <div className="menu">{CATEGORIAS_IMAGEM.map((c) => <button key={c.v} className={m.categoria === c.v ? 'on' : ''} onClick={() => { set({ categoria: c.v }); fechar(); }}>{c.l}</button>)}</div>
        </Sheet>
      )}
      {folha === 'etiquetas' && (
        <Sheet titulo="Etiquetas da imagem" onClose={fechar}>
          <EscolherTags tags={m.tags} setTags={(tags) => set({ tags })} todas={etiquetasDeImagens(dados.imagens.filter((i) => i.livroId === livroId))} />
          <button className="btn full" style={{ marginTop: 18 }} onClick={fechar}>Pronto</button>
        </Sheet>
      )}
      {folha === 'ligar' && (
        <Sheet titulo="Ligar esta imagem a" onClose={fechar}>
          {porTipo.length + caps.length === 0 && <div className="meta" style={{ margin: '4px 6px 12px' }}>Crie fichas ou capítulos para ligar aqui.</div>}
          {porTipo.map(([g, fs]) => <section key={g}><div className="lbl" style={{ marginTop: 10 }}>{g}</div><div className="wrapchips">{fs.map((f) => chip(f.id, nomeDe(f), m.fichas.includes(f.id), 'fichas'))}</div></section>)}
          {caps.length > 0 && <section><div className="lbl" style={{ marginTop: 10 }}>Capítulos</div><div className="wrapchips">{caps.map((c, i) => chip(c.id, nomeCap(i + 1, c.titulo), m.capitulos.includes(c.id), 'capitulos'))}</div></section>}
          {cenas.length > 0 && <section><div className="lbl" style={{ marginTop: 10 }}>Cenas</div><div className="wrapchips">{cenas.map(({ s, n }) => chip(s.id, `${s.titulo.trim() || 'Cena sem título'} (cap. ${n})`, m.cenas.includes(s.id), 'cenas'))}</div></section>}
          <button className="btn full" style={{ marginTop: 18 }} onClick={fechar}>Pronto</button>
        </Sheet>
      )}
      {folha === 'foto' && (
        <Sheet titulo="Usar como foto de" onClose={fechar}>
          <div className="menu">
            {opcoes.map((f) => <button key={f.id} className={f.foto === m.id ? 'on' : ''} aria-pressed={f.foto === m.id} onClick={() => { usarNaFicha(f); fechar(); }}><Inicial ficha={f} />{nomeDe(f)}<span className="meta" style={{ marginLeft: 'auto' }}>{f.foto === m.id ? 'tirar' : tipoInfo(f.tipo).l}</span></button>)}
          </div>
        </Sheet>
      )}
      {folha === 'texto' && (
        <Sheet titulo="Pôr no texto de" onClose={fechar}>
          <div className="menu">
            {caps.map((c, i) => <button key={c.id} onClick={() => porNoTexto(c.id)}>{nomeCap(i + 1, c.titulo)}{c.id === ultimoEditado(dados.capitulos, livroId)?.id && <span className="meta" style={{ marginLeft: 'auto' }}>o último que você mexeu</span>}</button>)}
          </div>
        </Sheet>
      )}
      {troca && (
        <Sheet onClose={() => setTroca(null)}>
          <div className="confirm">
            <h4>Trocar por esta?</h4>
            <PreviaArquivo de={troca} />
            <p>O arquivo de antes sai do aparelho. O título, as etiquetas e as ligações continuam.</p>
            <div className="row2">
              <button className="btn ghost" onClick={() => setTroca(null)}>Cancelar</button>
              <button className="btn" onClick={() => trocar(troca)}>Trocar</button>
            </div>
          </div>
        </Sheet>
      )}
      {folha === 'excluir' && (
        <Sheet onClose={fechar}>
          <div className="confirm">
            <h4>Mover imagem para a lixeira?</h4>
            <p>Ela some da galeria, das fichas, das cenas e do texto. Se você recuperar (até 30 dias), tudo volta como estava.</p>
            <div className="row2">
              <button className="btn ghost" onClick={fechar}>Cancelar</button>
              <button className="btn danger" onClick={() => { mudar((d) => ({ ...d, imagens: imagemParaLixeira(d.imagens, m.id, Date.now()) })); avisar('Imagem na lixeira'); ir({ tela: 'area', id: livroId, area: 'imagens' }, true); }}>Excluir</button>
            </div>
          </div>
        </Sheet>
      )}
    </>
  );
}
