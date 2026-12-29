/** Textos que a pessoa aceita ao entrar na Comunidade. As diretrizes vêm de docs/futuro/DIRETRIZES-COMUNIDADE.md. */
import { useState } from 'react';
import { Sheet } from '../../ui.tsx';

export type Leitura = 'termos' | 'politica' | 'diretrizes';

const DIRETRIZES: [string, string[]][] = [
  ['Seu texto é seu', ['Você continua dono do que publica. Despublicou, saiu.', 'Publique só o que é seu ou o que você tem direito de publicar. Plágio é removido.', 'Fanfic é bem-vinda, desde que marcada como fanfic e sem copiar trechos da obra original.']],
  ['Respeito', ['Critique o texto, não a pessoa.', 'Ofensas, assédio, ameaças e discurso de ódio são proibidos.', 'Não exponha dados de ninguém: nome completo, endereço, telefone ou fotos.']],
  ['Ficção pode ser sombria, com aviso', ['Escolha a classificação do livro: Livre, 12+, 14+, 16+ ou 18+.', 'Marque os avisos de conteúdo, como luto ou violência.', 'Conteúdo 18+ só aparece para adultos que escolheram ver.']],
  ['Proibido sempre', ['Qualquer conteúdo sexual com menores de 18 anos, inclusive em ficção.', 'Incentivo real a violência, automutilação ou suicídio. Tratar o tema numa história é diferente.', 'Golpes, spam e se passar por outra pessoa.']],
  ['Inteligência artificial', ['Pode usar IA como ajuda. Se boa parte do texto foi feita por ela, marque “Feito com IA”.']],
  ['Denúncias', ['Qualquer pessoa pode denunciar. Conforme a gravidade, o conteúdo sai ou a conta é suspensa.', 'Você é avisado do motivo e pode pedir revisão uma vez.']],
];

const TEXTOS: Record<Leitura, { t: string; x: () => React.ReactNode }> = {
  termos: { t: 'Termos de uso', x: () => (
    <>
      <p>A Comunidade do BookStation é, por enquanto, uma <b>demonstração</b>. Os autores, os livros e os números que aparecem nela são inventados.</p>
      <p>Não há conta nem servidor. O que você publica, curte, salva ou segue fica <b>só neste aparelho</b>: outras pessoas não veem.</p>
      <p>Publicar faz uma cópia do capítulo como ele está na hora. O seu livro continua igual, e você pode tirar a cópia quando quiser.</p>
      <p>Quando a Comunidade de verdade existir, estes termos serão refeitos e você escolhe se quer entrar.</p>
    </>
  ) },
  politica: { t: 'Política de privacidade', x: () => (
    <>
      <p>O BookStation guarda seus livros e imagens <b>somente neste aparelho</b>, no armazenamento do navegador.</p>
      <p>Nada é enviado para servidores, e não há contas, anúncios ou rastreamento.</p>
      <p>A Comunidade é uma demonstração. A sua data de nascimento, o seu perfil e tudo o que você publica, curte, salva ou segue nela também ficam só neste aparelho. Em <b>Perfil › Meu painel › Sair da Comunidade</b> você apaga isso.</p>
      <p>Ao guardar uma foto, o app tira dela os dados escondidos, como o lugar onde foi feita.</p>
      <p>O backup é um arquivo que você baixa e guarda onde quiser. Ele leva também o que está na Comunidade.</p>
      <p className="meta">Quando houver sincronização com o Google ou uma Comunidade de verdade, esta política será atualizada antes, e você poderá escolher se quer usar.</p>
    </>
  ) },
  diretrizes: { t: 'Diretrizes da comunidade', x: () => (
    <>
      <p>Um lugar para escrever, ler e incentivar. Trate as histórias e as pessoas com respeito.</p>
      {DIRETRIZES.map(([t, itens]) => <section key={t}><h6>{t}</h6><ul>{itens.map((i) => <li key={i}>{i}</li>)}</ul></section>)}
    </>
  ) },
};

export const FolhaTexto = ({ qual, onClose }: { qual: Leitura; onClose: () => void }) => <Sheet titulo={TEXTOS[qual].t} onClose={onClose}><div className="c-textao">{TEXTOS[qual].x()}</div></Sheet>;

/** Abre um dos textos de dentro de uma frase. */
export function useTextos() {
  const [qual, setQual] = useState<Leitura | null>(null);
  return { abrir: setQual, janela: qual && <FolhaTexto qual={qual} onClose={() => setQual(null)} /> };
}
