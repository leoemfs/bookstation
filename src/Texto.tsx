import { useLayoutEffect, useRef } from 'react';

/** Caixa de texto que cresce com o que se escreve. */
export function Texto({ id, valor, mudar, placeholder, rotulo, className = '' }: { id?: string; valor: string; mudar: (v: string) => void; placeholder: string; rotulo?: string; className?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // vazia, a altura é a do exemplo (que pode ter mais de uma linha)
    const ajustar = () => { el.style.height = '0'; el.style.height = `${el.scrollHeight}px`; };
    ajustar();
    addEventListener('resize', ajustar);
    return () => removeEventListener('resize', ajustar);
  }, [valor, placeholder]);
  return <textarea ref={ref} id={id} rows={1} className={`txt-livre ${className}`} value={valor} placeholder={placeholder} aria-label={rotulo} onChange={(e) => mudar(e.target.value)} />;
}
