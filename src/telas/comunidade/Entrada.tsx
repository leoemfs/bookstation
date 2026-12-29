/** Primeira entrada na Comunidade (prévia P7): data de nascimento, o que muda com a idade e os dois aceites. */
import { useState } from 'react';
import { dataDeNascimento, entrar, faixaDe, idade } from '../../comunidade.ts';
import { ir, recuar, useApp } from '../../store.tsx';
import { Topo } from '../../Topo.tsx';
import { Icon } from '../../ui.tsx';
import { useTextos } from './textos.tsx';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const RESPOSTAS = {
  menor: ['n', 'A Comunidade é a partir de 12 anos.', 'Você pode continuar usando o BookStation para escrever seus livros normalmente.'],
  protegido: ['y', 'Modo protegido (12 a 17 anos)', 'O perfil começa discreto e o conteúdo 16+ e 18+ fica escondido. Vale conversar com um responsável sobre isso.'],
  adulto: ['g', '', 'O conteúdo 18+ começa escondido. Para ver, ligue em Perfil › Meu painel.'],
} as const;

export function Entrada() {
  const { mudar } = useApp();
  const textos = useTextos();
  const [dia, setDia] = useState(''), [mes, setMes] = useState(''), [ano, setAno] = useState('');
  const [termos, setTermos] = useState(false), [diretrizes, setDiretrizes] = useState(false);
  const agora = Date.now();
  const completa = dia && mes && ano.length === 4;
  const data = completa ? dataDeNascimento(+dia, +mes, +ano, agora) : '';
  const faixa = data ? faixaDe(idade(data, agora)) : null;
  const resposta = faixa && RESPOSTAS[faixa];
  const numero = (v: string, n: number) => v.replace(/\D/g, '').slice(0, n);
  const voltar = () => recuar({ tela: 'biblioteca' });
  return (
    <>
      <Topo cima="Biblioteca" tela="Comunidade" voltar={voltar} />
      <main className="scroll">
        <div className="vazio c-oi">
          <div className="ic"><Icon n="globo" /></div>
          <h1 className="h">Boas-vindas à Comunidade</h1>
          Leia outros autores e publique capítulos seus. Seus livros continuam privados até você publicar.
        </div>
        <div className="c-resp y"><b>Por enquanto é uma demonstração</b>Os autores e os livros daqui são inventados. O que você publicar, curtir ou salvar fica só neste aparelho.</div>
        <div className="lbl">Sua data de nascimento</div>
        <div className="c-data">
          <label><small>Dia</small><input className="inp" inputMode="numeric" autoComplete="bday-day" placeholder="00" value={dia} onChange={(e) => setDia(numero(e.target.value, 2))} /></label>
          <label><small>Mês</small><select className="inp" autoComplete="bday-month" value={mes} onChange={(e) => setMes(e.target.value)}><option value="" disabled>Escolha</option>{MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label>
          <label><small>Ano</small><input className="inp" inputMode="numeric" autoComplete="bday-year" placeholder="0000" value={ano} onChange={(e) => setAno(numero(e.target.value, 4))} /></label>
        </div>
        <div aria-live="polite">
          {completa && !data && <div className="c-resp n">Essa data não existe. Confira o dia, o mês e o ano.</div>}
          {resposta && <div className={`c-resp ${resposta[0]}`}>{resposta[1] && <b>{resposta[1]}</b>}{resposta[2]}</div>}
        </div>
        {faixa === 'menor' ? <button className="btn ghost full" style={{ marginTop: 14 }} onClick={() => ir({ tela: 'biblioteca' })}>Voltar para a Biblioteca</button> : (
          <>
            <div className="lbl">Para entrar</div>
            <div className="card c-marcar">
              <div><label><input type="checkbox" checked={termos} onChange={(e) => setTermos(e.target.checked)} /><span>Li e aceito os Termos de uso e a Política de privacidade</span></label><p><button className="link-btn" onClick={() => textos.abrir('termos')}>Ler os termos</button><button className="link-btn" onClick={() => textos.abrir('politica')}>Ler a política</button></p></div>
              <div><label><input type="checkbox" checked={diretrizes} onChange={(e) => setDiretrizes(e.target.checked)} /><span>Vou seguir as Diretrizes da comunidade</span></label><p><button className="link-btn" onClick={() => textos.abrir('diretrizes')}>Ler as diretrizes</button></p></div>
            </div>
            <button className="btn full" style={{ marginTop: 14 }} disabled={!data || !termos || !diretrizes} onClick={() => { scrollTo(0, 0); mudar((d) => ({ ...d, comunidade: entrar(d.comunidade, data, Date.now()) })); }}>Entrar na Comunidade</button>
            {(!data || !termos || !diretrizes) && <p className="meta c-falta">Falta {[!data && 'a data de nascimento', !(termos && diretrizes) && (termos || diretrizes ? 'marcar o outro aceite' : 'marcar os dois aceites')].filter(Boolean).join(' e ')}.</p>}
          </>
        )}
      </main>
      {textos.janela}
    </>
  );
}
