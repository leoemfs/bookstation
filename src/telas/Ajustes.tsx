import { useEffect, useState } from 'react';
import type { Ajustes as A, Tema } from '../data.ts';
import { comImagens } from '../arquivos.ts';
import { exportar, nomeArquivo } from '../backup.ts';
import { espacoUsado } from '../db.ts';
import { naLixeira } from '../livros.ts';
import { capsNaLixeira } from '../capitulos.ts';
import { fichasNaLixeira } from '../fichas.ts';
import { espacoDasImagens, imagensNaLixeira, tamanhoEmTexto } from '../imagens.ts';
import { Importar } from '../Importar.tsx';
import { ir, useApp } from '../store.tsx';
import { Topo } from '../Topo.tsx';
import { avisar, baixarArquivo, Sheet } from '../ui.tsx';
import { VERSAO } from '../versao.ts';

export function Ajustes() {
  const { dados, mudar } = useApp();
  const [espaco, setEspaco] = useState<number | null>(null);
  const [politica, setPolitica] = useState(false);
  useEffect(() => { espacoUsado().then(setEspaco); }, [dados]);
  const set = (p: Partial<A>) => mudar((d) => ({ ...d, ajustes: { ...d.ajustes, ...p } }));
  const lixo = naLixeira(dados.livros).length + capsNaLixeira(dados.capitulos).length + fichasNaLixeira(dados.fichas).length + imagensNaLixeira(dados.imagens).length;
  const nImg = dados.imagens.length;
  const backup = async () => {
    const agora = Date.now();
    if (nImg) avisar('Preparando o backup com as imagens…');
    const { partes, faltam } = await comImagens(exportar(dados, agora), dados.imagens);
    baixarArquivo(nomeArquivo('backup', agora), partes);
    avisar(faltam ? `Backup baixado, mas ${faltam === 1 ? '1 imagem não foi junto' : `${faltam} imagens não foram junto`}.` : 'Backup baixado. Guarde o arquivo num lugar seguro.');
  };
  const breve = <span className="pill t-azul">Em breve</span>;
  return (
    <>
      <Topo cima="Biblioteca" tela="Ajustes" menu={[{ ic: 'lixo', t: lixo ? `Lixeira (${lixo})` : 'Lixeira', fn: () => ir({ tela: 'lixeira' }) }]} />
      <main className="scroll">
        <div className="lbl primeiro">Personalização</div>
        <div className="set">
          <Liga on={dados.ajustes.vidro} onChange={(v) => set({ vidro: v })} nome="Vidro fosco" dica="A barra de cima, a de baixo e os menus deixam ver, embaçado, o que passa por trás. Desligado, ficam com fundo sólido." />
          <Liga on={dados.ajustes.barraRecolhe} onChange={(v) => set({ barraRecolhe: v })} nome="Barra de baixo se recolhe ao rolar" />
          <div className="srow"><span>Tema</span>
            <div className="seg">{(['escuro', 'claro', 'sistema'] as Tema[]).map((t) => <button key={t} aria-pressed={dados.ajustes.tema === t} className={dados.ajustes.tema === t ? 'on' : ''} onClick={() => set({ tema: t })}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
          </div>
        </div>
        <div className="lbl">Sincronização e integrações</div>
        <div className="set">
          <div className="srow"><span>Conta Google</span>{breve}</div>
          <div className="srow"><span>IA dentro do app</span>{breve}</div>
        </div>
        <div className="lbl">Armazenamento</div>
        <div className="set">
          <div className="srow"><span>Espaço usado neste aparelho{nImg > 0 && <small>{tamanhoEmTexto(espacoDasImagens(dados.imagens))} {nImg === 1 ? 'é da imagem' : 'são das imagens'}</small>}</span><span className="sv">{espaco === null ? '—' : `${(espaco / 1048576).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`}</span></div>
          <button className="srow" onClick={backup}><span>Fazer backup em arquivo{nImg > 0 && <small>Vai com {nImg === 1 ? 'a imagem' : `as ${nImg} imagens`}, por isso o arquivo fica maior.</small>}</span><span className="sv">›</span></button>
          <Importar className="srow"><span>Restaurar backup</span><span className="sv">›</span></Importar>
          <button className="srow" onClick={() => ir({ tela: 'lixeira' })}><span>Lixeira</span><span className="sv">{lixo} {lixo === 1 ? 'item' : 'itens'} ›</span></button>
        </div>
        <div className="meta" style={{ margin: '8px 2px' }}>Seus livros ficam só neste aparelho. Faça backup de vez em quando.</div>
        <div className="lbl">Privacidade</div>
        <div className="set"><button className="srow" onClick={() => setPolitica(true)}><span>Política de privacidade</span><span className="sv">›</span></button></div>
        <div className="meta" style={{ textAlign: 'center', margin: '24px 0 8px' }}>BookStation · versão {VERSAO}</div>
      </main>
      {politica && (
        <Sheet titulo="Política de privacidade" onClose={() => setPolitica(false)}>
          <div style={{ fontSize: 14, lineHeight: 1.6 }}>
            <p style={{ marginTop: 0 }}>O BookStation guarda seus livros e imagens <b>somente neste aparelho</b>, no armazenamento do navegador.</p>
            <p>Nada é enviado para servidores, e não há contas, anúncios ou rastreamento.</p>
            <p>Ao guardar uma foto, o app tira dela os dados escondidos, como o lugar onde foi feita.</p>
            <p>O backup é um arquivo que você baixa e guarda onde quiser.</p>
            <p style={{ marginBottom: 0 }} className="meta">Quando houver sincronização com o Google ou comunidade, esta política será atualizada antes, e você poderá escolher se quer usar.</p>
          </div>
        </Sheet>
      )}
    </>
  );
}

/** Linha que liga e desliga: a linha inteira é o botão. */
function Liga({ nome, dica, on, onChange }: { nome: string; dica?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" className="srow" role="switch" aria-checked={on} aria-label={nome} onClick={() => onChange(!on)}>
      <span>{nome}{dica && <small>{dica}</small>}</span><i className={`tgl${on ? ' on' : ''}`} />
    </button>
  );
}
