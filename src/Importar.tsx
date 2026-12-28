/** Restaurar backup: escolhe o arquivo, confere e pergunta antes de trocar tudo. `useImportar` serve aos menus, que fecham no toque. */
import { useRef, useState, type ReactNode } from 'react';
import { guardarArquivos } from './arquivos.ts';
import { importar, juntarLivro, type Importado } from './backup.ts';
import type { Dados } from './data.ts';
import { novoId } from './livros.ts';
import { useApp } from './store.tsx';
import { avisar, Sheet } from './ui.tsx';

const eImagens = (n: number) => (n ? ` e ${n} ${n === 1 ? 'imagem' : 'imagens'}` : '');

export function Importar({ children, className }: { children: ReactNode; className?: string }) {
  const { escolher, janela } = useImportar();
  return <><button type="button" className={className} onClick={escolher}>{children}</button>{janela}</>;
}

/** `escolher` abre a escolha do arquivo; `janela` precisa estar na tela (campo do arquivo e perguntas). */
export function useImportar(): { escolher: () => void; janela: ReactNode } {
  const { mudar } = useApp();
  const inp = useRef<HTMLInputElement>(null);
  const [lido, setLido] = useState<Importado | null>(null);
  const [trazendo, setTrazendo] = useState(false);
  /** Primeiro os arquivos das imagens: se não couberem, nada muda. */
  async function aplicar(p: Importado, fn: (d: Dados) => Dados, feito: string) {
    if (trazendo) return;
    setTrazendo(true);
    if (Object.keys(p.arquivos).length) avisar('Trazendo as imagens…');
    try {
      await guardarArquivos(p.arquivos);
      mudar(fn);
      setLido(null);
      avisar(feito);
    } catch (e) {
      avisar((e as Error).message);
    }
    setTrazendo(false);
  }
  async function escolheu(f: File | undefined) {
    if (!f) return;
    try {
      setLido(importar(await f.text(), Date.now()));
    } catch (e) {
      avisar((e as Error).message);
    }
    if (inp.current) inp.current.value = '';
  }
  const janela = (
    <>
      <input ref={inp} type="file" accept="application/json,.json" hidden onChange={(e) => escolheu(e.target.files?.[0])} />
      {lido?.tipo === 'livro' && (
        <Sheet onClose={() => setLido(null)}>
          <div className="confirm">
            <h4>Importar “{lido.livro.titulo}”?</h4>
            <p>O livro entra na Biblioteca com {lido.capitulos.length} {lido.capitulos.length === 1 ? 'capítulo' : 'capítulos'}{eImagens(lido.imagens.length)}. Nada do que você já tem é apagado.</p>
            <div className="row2">
              <button className="btn ghost" onClick={() => setLido(null)}>Cancelar</button>
              <button className="btn" disabled={trazendo} onClick={() => aplicar(lido, (d) => juntarLivro(d, lido, novoId), 'Livro importado')}>Importar</button>
            </div>
          </div>
        </Sheet>
      )}
      {lido?.tipo === 'tudo' && (
        <Sheet onClose={() => setLido(null)}>
          <div className="confirm">
            <h4>Restaurar este backup?</h4>
            <p>Tem {lido.dados.livros.length} {lido.dados.livros.length === 1 ? 'livro' : 'livros'}{eImagens(lido.dados.imagens.length)}. Ele <b>substitui</b> tudo o que está neste aparelho agora. Se tiver dúvida, faça um backup antes.</p>
            <div className="row2">
              <button className="btn ghost" onClick={() => setLido(null)}>Cancelar</button>
              <button className="btn danger" disabled={trazendo} onClick={() => aplicar(lido, () => lido.dados, 'Backup restaurado')}>Substituir tudo</button>
            </div>
          </div>
        </Sheet>
      )}
    </>
  );
  return { escolher: () => inp.current?.click(), janela };
}
