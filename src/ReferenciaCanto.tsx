/** Imagem de referência no cantinho, enquanto se escreve (prévia P11): toque amplia, recolhe para a beirada, × tira.
 * Ela sai da frente da linha que está sendo escrita e se recolhe sozinha enquanto uma imagem do texto está selecionada. */
import { useEffect, useRef, useState } from 'react';
import { ativo } from './editorAtivo.ts';
import { Figura, nomeImagem } from './Figura.tsx';
import { porReferencia, referenciaDe } from './imagens.ts';
import { imagemNoTexto } from './sinais.ts';
import { useApp } from './store.tsx';
import { avisar, Icon } from './ui.tsx';

/** A que foi recolhida para a beirada: continua assim ao trocar de capítulo, até a pessoa abrir ou escolher outra. */
let recolhida = '';
/** Escolheram a imagem no +: ela aparece aberta, mesmo que seja a que estava recolhida. */
export const mostrarReferencia = () => { recolhida = ''; };

/** A linha do cursor passa por trás da imagem? (No computador ela fica ao lado da página e nunca cobre o texto.) */
function cobreALinha(canto: HTMLElement): boolean {
  const s = getSelection(), texto = document.activeElement?.closest('.ed-texto');
  if (!s?.focusNode || !texto?.contains(s.focusNode)) return false;
  const c = canto.getBoundingClientRect();
  if (c.left >= texto.getBoundingClientRect().right) return false;
  const r = document.createRange();
  r.setStart(s.focusNode, s.focusOffset);
  // parágrafo vazio não tem medida de texto: vale a do próprio parágrafo
  const linha = r.getClientRects()[0] ?? (s.focusNode instanceof Element ? s.focusNode : s.focusNode.parentElement!).getBoundingClientRect();
  return linha.bottom > c.top - 4 && linha.top < c.bottom + 4;
}

export function ReferenciaCanto({ livroId }: { livroId: string }) {
  const { dados, mudar } = useApp();
  const [grande, setGrande] = useState(false);
  const [, redesenhar] = useState(0);
  const [emCima, setEmCima] = useState(false);
  const [daVez, setDaVez] = useState(false);
  const canto = useRef<HTMLElement>(null);
  useEffect(() => imagemNoTexto.ouve(setDaVez), []);
  useEffect(() => {
    let q = 0;
    const olhar = () => {
      cancelAnimationFrame(q);
      q = requestAnimationFrame(() => { if (canto.current && cobreALinha(canto.current)) setEmCima((v) => !v); });
    };
    olhar();
    document.addEventListener('selectionchange', olhar);
    window.addEventListener('resize', olhar);
    return () => { cancelAnimationFrame(q); document.removeEventListener('selectionchange', olhar); window.removeEventListener('resize', olhar); };
  }, [grande, daVez]);
  const livro = dados.livros.find((l) => l.id === livroId);
  const r = livro && referenciaDe(dados, livro);
  if (!r) return null;
  const recolher = (sim: boolean) => { recolhida = sim ? r.id : ''; setGrande(false); redesenhar((n) => n + 1); };
  // o toque não tira o cursor do texto (o teclado continua aberto)
  const semFoco = { onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault() };
  if (daVez || recolhida === r.id) return <button type="button" className="ref-aba" aria-label="Mostrar a referência" {...semFoco} onClick={() => { ativo.soltarImagem?.(); recolher(false); }}><Icon n="imagem" /></button>;
  return (
    <aside ref={canto} className={`ref-canto${grande ? ' aberto' : ''}${emCima ? ' em-cima' : ''}`} aria-label="Imagem de referência" {...semFoco}>
      <button type="button" className="ver" aria-label={`${grande ? 'Diminuir' : 'Ampliar'}: ${nomeImagem(r)}`} onClick={() => setGrande(!grande)}><Figura imagem={r} inteira enfeite /></button>
      <div>
        <button type="button" aria-label={grande ? 'Diminuir a referência' : 'Recolher a referência'} onClick={() => (grande ? setGrande(false) : recolher(true))}><Icon n={grande ? 'menor' : 'avancar'} /></button>
        <button type="button" aria-label="Tirar a referência" onClick={() => { mudar((d) => porReferencia(d, livroId, null)); avisar('Referência tirada. A imagem continua na galeria.'); }}><Icon n="fechar" /></button>
      </div>
    </aside>
  );
}
