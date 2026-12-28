import { useState } from 'react';
import { diasRestantes, excluirDeVez, naLixeira, restaurar } from '../livros.ts';
import { capRestaurar, capsNaLixeira } from '../capitulos.ts';
import { fichaRestaurar, fichasNaLixeira, tipoInfo } from '../fichas.ts';
import { Figura, nomeImagem } from '../Figura.tsx';
import { imagemRestaurar, imagensNaLixeira } from '../imagens.ts';
import { useApp } from '../store.tsx';
import { Topo } from '../Topo.tsx';
import { avisar, Capa, Icon, Sheet } from '../ui.tsx';

export function Lixeira() {
  const { dados, mudar } = useApp();
  const [apagar, setApagar] = useState<string | 'tudo' | null>(null);
  const lista = naLixeira(dados.livros);
  const caps = capsNaLixeira(dados.capitulos).filter((c) => dados.livros.some((l) => l.id === c.livroId && l.excluidoEm === null));
  const fichas = fichasNaLixeira(dados.fichas).filter((f) => dados.livros.some((l) => l.id === f.livroId && l.excluidoEm === null));
  const imagens = imagensNaLixeira(dados.imagens).filter((i) => dados.livros.some((l) => l.id === i.livroId && l.excluidoEm === null));
  const outros = caps.length + fichas.length + imagens.length;
  const [apagarImagem, setApagarImagem] = useState<string | null>(null);
  const [apagarCap, setApagarCap] = useState<string | null>(null);
  const [apagarFicha, setApagarFicha] = useState<string | null>(null);
  const agora = Date.now();
  const alvo = apagar && apagar !== 'tudo' ? lista.find((l) => l.id === apagar) : null;
  return (
    <>
      <Topo cima="Biblioteca" tela="Lixeira" />
      <main className="scroll">
        <div className="sub" style={{ marginTop: 0 }}>Livros, capítulos, fichas e imagens excluídos ficam aqui por 30 dias. Depois saem de vez.</div>
        {caps.length > 0 && (
          <>
            <div className="lbl">Capítulos</div>
            <div className="stack" style={{ marginBottom: 18 }}>
              {caps.map((c) => (
                <div key={c.id} className="card">
                  <b style={{ fontSize: 15 }}>{c.titulo || 'Capítulo sem título'}</b>
                  <div className="meta">de “{dados.livros.find((l) => l.id === c.livroId)?.titulo}” · {c.palavras.toLocaleString('pt-BR')} palavras · sai de vez em {Math.max(0, Math.ceil((c.excluidoEm! + 30 * 86_400_000 - agora) / 86_400_000))} dias</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <button className="chip on" onClick={() => { mudar((d) => ({ ...d, capitulos: capRestaurar(d.capitulos, c.id) })); avisar('Capítulo recuperado'); }}>Recuperar</button>
                    <button className="chip" onClick={() => setApagarCap(c.id)}>Excluir de vez</button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
        {fichas.length > 0 && (
          <>
            <div className="lbl">Fichas</div>
            <div className="stack" style={{ marginBottom: 18 }}>
              {fichas.map((f) => (
                <div key={f.id} className="card">
                  <b style={{ fontSize: 15 }}>{f.nome || 'Ficha sem nome'}</b>
                  <div className="meta">{tipoInfo(f.tipo).l} de “{dados.livros.find((l) => l.id === f.livroId)?.titulo}” · sai de vez em {Math.max(0, Math.ceil((f.excluidoEm! + 30 * 86_400_000 - agora) / 86_400_000))} dias</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <button className="chip on" onClick={() => { mudar((d) => ({ ...d, fichas: fichaRestaurar(d.fichas, f.id) })); avisar('Ficha recuperada'); }}>Recuperar</button>
                    <button className="chip" onClick={() => setApagarFicha(f.id)}>Excluir de vez</button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
        {imagens.length > 0 && (
          <>
            <div className="lbl">Imagens</div>
            <div className="stack" style={{ marginBottom: 18 }}>
              {imagens.map((i) => (
                <div key={i.id} className="card com-img">
                  <span className="av foto"><Figura imagem={i} enfeite /></span>
                  <div>
                    <b style={{ fontSize: 15 }}>{nomeImagem(i)}</b>
                    <div className="meta">de “{dados.livros.find((l) => l.id === i.livroId)?.titulo}” · sai de vez em {Math.max(0, Math.ceil((i.excluidoEm! + 30 * 86_400_000 - agora) / 86_400_000))} dias</div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <button className="chip on" onClick={() => { mudar((d) => ({ ...d, imagens: imagemRestaurar(d.imagens, i.id) })); avisar('Imagem recuperada'); }}>Recuperar</button>
                      <button className="chip" onClick={() => setApagarImagem(i.id)}>Excluir de vez</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
        {outros > 0 && <div className="lbl">Livros</div>}
        {lista.length === 0 ? (
          outros ? <div className="meta">Nenhum livro na lixeira.</div> : <div className="vazio"><div className="ic"><Icon n="lixo" /></div><b>A lixeira está vazia</b></div>
        ) : (
          <div className="stack">
            {lista.map((l) => (
              <div key={l.id} className="card livro">
                <Capa livro={l} w={54} h={78} fonte={9} />
                <div className="info" style={{ flex: 1 }}>
                  <h3 style={{ fontSize: 15.5 }}>{l.titulo}</h3>
                  <div className="meta">sai de vez em {diasRestantes(l, agora)} {diasRestantes(l, agora) === 1 ? 'dia' : 'dias'}</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                    <button className="chip on" onClick={() => { mudar((d) => ({ ...d, livros: restaurar(d.livros, l.id) })); avisar('Livro recuperado'); }}>Recuperar</button>
                    <button className="chip" onClick={() => setApagar(l.id)}>Excluir de vez</button>
                  </div>
                </div>
              </div>
            ))}
            {lista.length > 1 && <button className="btn ghost full" onClick={() => setApagar('tudo')}>Esvaziar lixeira</button>}
          </div>
        )}
      </main>
      {apagarCap && (
        <Sheet onClose={() => setApagarCap(null)}>
          <div className="confirm">
            <h4>Excluir o capítulo de vez?</h4>
            <p>O texto, as cenas e o histórico dele saem. Isso não pode ser desfeito.</p>
            <div className="row2">
              <button className="btn ghost" onClick={() => setApagarCap(null)}>Cancelar</button>
              <button className="btn danger" onClick={() => { const id = apagarCap; mudar((d) => ({ ...d, capitulos: d.capitulos.filter((x) => x.id !== id) })); setApagarCap(null); avisar('Excluído de vez'); }}>Excluir</button>
            </div>
          </div>
        </Sheet>
      )}
      {apagarFicha && (
        <Sheet onClose={() => setApagarFicha(null)}>
          <div className="confirm">
            <h4>Excluir a ficha de vez?</h4>
            <p>Tudo o que foi escrito nela sai, com as relações e ligações. No texto, o nome citado continua como palavra comum. Isso não pode ser desfeito.</p>
            <div className="row2">
              <button className="btn ghost" onClick={() => setApagarFicha(null)}>Cancelar</button>
              <button className="btn danger" onClick={() => { const id = apagarFicha; mudar((d) => ({ ...d, fichas: d.fichas.filter((x) => x.id !== id) })); setApagarFicha(null); avisar('Excluída de vez'); }}>Excluir</button>
            </div>
          </div>
        </Sheet>
      )}
      {apagarImagem && (
        <Sheet onClose={() => setApagarImagem(null)}>
          <div className="confirm">
            <h4>Excluir a imagem de vez?</h4>
            <p>O arquivo sai do aparelho e dos textos em que estava, e as fichas que a usavam voltam a mostrar a letra. Isso não pode ser desfeito.</p>
            <div className="row2">
              <button className="btn ghost" onClick={() => setApagarImagem(null)}>Cancelar</button>
              <button className="btn danger" onClick={() => { const id = apagarImagem; mudar((d) => ({ ...d, imagens: d.imagens.filter((x) => x.id !== id) })); setApagarImagem(null); avisar('Excluída de vez'); }}>Excluir</button>
            </div>
          </div>
        </Sheet>
      )}
      {apagar && (
        <Sheet onClose={() => setApagar(null)}>
          <div className="confirm">
            <h4>{apagar === 'tudo' ? 'Esvaziar a lixeira?' : `Excluir “${alvo?.titulo}” de vez?`}</h4>
            <p>Isso não pode ser desfeito.</p>
            <div className="row2">
              <button className="btn ghost" onClick={() => setApagar(null)}>Cancelar</button>
              <button className="btn danger" onClick={() => { mudar((d) => ({ ...d, livros: apagar === 'tudo' ? d.livros.filter((x) => x.excluidoEm === null) : excluirDeVez(d.livros, apagar) })); setApagar(null); avisar('Excluído de vez'); }}>Excluir</button>
            </div>
          </div>
        </Sheet>
      )}
    </>
  );
}
