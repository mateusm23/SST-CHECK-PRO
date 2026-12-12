// Catálogo dos produtos do hub SST Check.
// Usado pela página (vitrine) e pelo servidor (preço cobrado no Mercado Pago).
// O preço cobrado vem SEMPRE daqui, nunca do navegador.
//
// Para abrir a venda de um produto:
//   1. O conteúdo precisa existir (ver ENTREGAS em server/mercadopago.ts).
//   2. A variável MERCADOPAGO_ACCESS_TOKEN precisa estar no Railway.
//   3. Troque vendaAberta para true e publique.

export type ProdutoId = "tst-em-questoes" | "clube-sst-check";

export type Produto = {
  id: ProdutoId;
  nome: string;
  descricao: string;
  itens: string[];
  tipo: "avulso" | "assinatura";
  /** Preço cobrado, em reais. Na assinatura, valor por mês. */
  preco: number;
  /** Preço cheio riscado ao lado (opcional). */
  precoDe: number | null;
  /** Rótulo curto ao lado do preço (opcional). */
  selo: string | null;
  vendaAberta: boolean;
};

export const PRODUTOS: Produto[] = [
  {
    id: "tst-em-questoes",
    nome: "TST em Questões",
    descricao: "NRs essenciais em mapas mentais e banco de questões comentadas, com o item da norma em cada resposta.",
    itens: [
      "6 NRs cobertas: NR-01, NR-04, NR-05, NR-07, NR-15 e NR-35",
      "Questões autorais comentadas",
      "Gabarito com o item da norma",
      "Acesso imediato após a compra",
    ],
    tipo: "avulso",
    preco: 37,
    precoDe: 47,
    selo: "Preço de lançamento",
    vendaAberta: true,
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
    preco: 67,
    precoDe: null,
    selo: null,
    vendaAberta: false,
  },
];

export function acharProduto(id: string): Produto | undefined {
  return PRODUTOS.find((p) => p.id === id);
}
