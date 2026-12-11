// Configuração do hub SST Check.
//
// CHECKOUT: cole aqui o link de venda de cada produto quando ele for criado
// na plataforma de pagamento. Enquanto o link estiver vazio (""), o botão
// aparece como "Em breve" e leva para o cadastro do material grátis.
// O preço só aparece na página quando estiver preenchido (em reais).

export type Produto = {
  id: string;
  nome: string;
  descricao: string;
  itens: string[];
  tipo: "avulso" | "assinatura";
  checkoutUrl: string;
  preco: number | null;
  precoDe: number | null;
};

export const PRODUTOS: Produto[] = [
  {
    id: "tst-em-questoes",
    nome: "TST em Questões",
    descricao: "NRs essenciais em mapas mentais e banco de questões comentadas, com o item da norma em cada resposta.",
    itens: [
      "Mapas mentais das NRs mais cobradas",
      "Questões autorais comentadas",
      "Gabarito com o item da norma",
      "Acesso imediato após a compra",
    ],
    tipo: "avulso",
    checkoutUrl: "",
    preco: null,
    precoDe: null,
  },
  {
    id: "clube-sst-check",
    nome: "Clube SST Check",
    descricao: "Assinatura mensal com material novo toda semana e revisão das NRs que mudaram.",
    itens: [
      "Material novo toda semana",
      "Revisões das NRs alteradas",
      "Grupo fechado para assinantes",
      "Cancele quando quiser",
    ],
    tipo: "assinatura",
    checkoutUrl: "",
    preco: null,
    precoDe: null,
  },
];

export const CANAIS = {
  instagram: "https://www.instagram.com/sstcheck/",
  // Preencher quando o canal for criado (ex.: https://t.me/sstcheckconcursos)
  telegram: "",
};
