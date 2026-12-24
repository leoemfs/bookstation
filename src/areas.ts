/** As áreas de um livro, na ordem do Painel e da gaveta da barra: ícone, nome, área e a linha de apoio do Painel. */
import type { IconName } from './ui.tsx';

export const AREAS_LIVRO: [IconName, string, string, string][] = [
  ['lista', 'Capítulos', 'capitulos', ''],
  ['rascunho', 'Rascunhos', 'rascunhos', ''],
  ['ideia', 'Ideias', 'ideias', ''],
  ['pessoa', 'Personagens', 'personagens', ''],
  ['local', 'Locais', 'locais', ''],
  ['clima', 'Climas', 'climas', ''],
  ['objeto', 'Objetos', 'objetos', ''],
  ['evento', 'Eventos', 'eventos', ''],
  ['imagem', 'Imagens', 'imagens', 'chega na F7'],
  ['bussola', 'Guia do livro', 'guia', 'identidade e tom'],
  ['estrela', 'Bíblia do universo', 'biblia', 'regras do mundo'],
];
