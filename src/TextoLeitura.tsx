/** O texto de um capítulo como sai num livro: sem as marcas do editor, com o nome atual de cada ficha citada. */
import { memo, type ReactNode } from 'react';
import type { Doc } from './data.ts';
import { textoDoc } from './ideias.ts';
import { blocosParaLer, capitular, papeis, type Papel } from './leitura.ts';
import { nomeDaRef, type MapaFichas } from './refsDoc.ts';

const MARCAS: Record<string, 'strong' | 'em' | 'u' | 's' | 'mark'> = { bold: 'strong', italic: 'em', underline: 'u', strike: 's', highlight: 'mark' };

function linha(n: Doc, k: number, fichas: MapaFichas): ReactNode {
  if (n.type === 'hardBreak') return <br key={k} />;
  let x: ReactNode = n.type === 'ref' ? nomeDaRef(n, fichas) : n.text ?? '';
  for (const m of [...(n.marks ?? [])].reverse()) { const T = MARCAS[m.type]; if (T) x = <T>{x}</T>; }
  return <span key={k}>{x}</span>;
}

/* Tudo que não é texto do livro (⁂, ☐) é desenhado pelo CSS: assim as letras da tela batem com as do editor. */
function bloco(b: Doc, k: number, fichas: MapaFichas, papel: Papel | null): ReactNode {
  const dentro = () => (b.content ?? []).map((c, j) => bloco(c, j, fichas, null));
  const linhas = () => (b.content ?? []).map((c, j) => linha(c, j, fichas));
  switch (b.type) {
    case 'horizontalRule': return <div className="orn" key={k} role="separator" />;
    case 'heading': { const T = `h${Math.min(6, Number(b.attrs?.level ?? 1) + 2)}` as 'h3'; return <T key={k}>{linhas()}</T>; }
    case 'blockquote': return <blockquote key={k}>{dentro()}</blockquote>;
    case 'bulletList': return <ul key={k}>{dentro()}</ul>;
    case 'orderedList': return <ol key={k} start={Number(b.attrs?.start ?? 1)}>{dentro()}</ol>;
    case 'taskList': return <ul key={k} className="tarefas">{dentro()}</ul>;
    case 'taskItem': return <li key={k} className={b.attrs?.checked ? 'feito' : ''}>{dentro()}</li>;
    case 'listItem': return <li key={k}>{dentro()}</li>;
    default: {
      if (papel === 'vazio') return <p className="vazia" key={k} />;
      const mao = b.attrs?.manuscrito === true;
      const c = mao ? 'mao' : papel === 'abre' ? (capitular(textoDoc({ type: 'doc', content: [b] }, fichas)) ? 'abre grande' : 'abre') : papel === 'segue' ? 'abre' : '';
      return <p className={c || undefined} key={k}>{linhas()}</p>;
    }
  }
}

export const TextoLeitura = memo(function TextoLeitura({ doc, fichas }: { doc: Doc | null; fichas: MapaFichas }) {
  const blocos = blocosParaLer(doc), p = papeis(blocos);
  return <>{blocos.map((b, k) => bloco(b, k, fichas, p[k]))}</>;
});
