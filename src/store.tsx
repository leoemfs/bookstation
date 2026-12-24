/** Estado do app: dados carregados do aparelho, gravação automática e navegação. */
import { createContext, useContext } from 'react';
import type { Dados } from './data.ts';
import { hashDe, lerRota, type Rota } from './router.ts';
import { passoPara, trilhaCom } from './trilha.ts';
import { consumirEntradaFolha } from './ui.tsx';

export interface App {
  dados: Dados;
  mudar: (fn: (d: Dados) => Dados) => void;
}
export const Ctx = createContext<App | null>(null);
export function useApp(): App {
  const a = useContext(Ctx);
  if (!a) throw new Error('fora do app');
  return a;
}

/* ---------- navegação ----------
 * `trilha` guarda as telas abertas; cada entrada do histórico leva a posição dela em `state.pos` (regras em trilha.ts). */
const GUARDADA = 'bookstation:trilha';
const atualHash = () => hashDe(lerRota(location.hash));
let trilha: string[] = [];
let pos = 0;
/** Voltando no histórico (leva alguns ms): outro toque nesse meio tempo não conta. */
let voltando = 0;
/** A próxima mudança de endereço troca a tela atual em vez de abrir em cima. */
let trocando = false;

function guardar() {
  history.replaceState({ ...history.state, pos }, '');
  try { sessionStorage.setItem(GUARDADA, JSON.stringify(trilha)); } catch { /* só não lembra ao recarregar */ }
}
if (typeof window !== 'undefined') {
  const p = history.state?.pos;
  try {
    const t: unknown = JSON.parse(sessionStorage.getItem(GUARDADA) ?? 'null');
    if (Array.isArray(t) && typeof p === 'number' && t[p] === atualHash()) { trilha = t; pos = p; }
  } catch { /* começa uma trilha nova */ }
  if (!trilha.length) trilha = [atualHash()];
  // recarregou com uma folha aberta: ela não abre de novo
  history.replaceState({ pos }, '');
  guardar();
  addEventListener('hashchange', () => {
    const p = history.state?.pos;
    if (typeof p === 'number') pos = p; // voltou (ou avançou) no histórico
    else {
      trilha = trilhaCom(trilha, pos, atualHash(), trocando);
      pos = trilha.length - 1;
    }
    trocando = false;
    voltando = 0;
    guardar();
  });
}

/** Vai para uma tela. Se ela já está na trilha, volta até ela; `trocar`: a tela atual sai do histórico. */
export function ir(r: Rota, trocar = false) {
  if (Date.now() - voltando < 400) return;
  const h = hashDe(r);
  const folha = consumirEntradaFolha();
  const passo = passoPara(trilha, pos, h, trocar);
  if (passo.faz === 'voltar' || (passo.faz === 'nada' && folha)) {
    if (passo.faz === 'voltar') voltando = Date.now();
    history.go(-((passo.faz === 'voltar' ? passo.n : 0) + (folha ? 1 : 0)));
  } else if (passo.faz !== 'nada') {
    trocando = passo.faz === 'trocar';
    // com uma folha aberta, a nova tela ocupa o lugar dela no histórico
    if (trocando && folha) { voltando = Date.now(); addEventListener('popstate', () => location.replace(h), { once: true }); history.back(); }
    else if (trocando || folha) location.replace(h);
    else location.hash = h;
  }
}

/** Seta ‹: sobe um nível. Nunca empilha, para o voltar do celular não trazer de volta a tela que se deixou. */
export const subir = (r: Rota) => ir(r, true);

/** ‹ das telas que abrem de qualquer lugar (Ajustes, Comunidade, Lixeira): volta para onde a pessoa estava. */
export function recuar(pai: Rota) {
  if (pos === 0) return subir(pai);
  if (Date.now() - voltando < 400) return;
  voltando = Date.now();
  history.back();
}
