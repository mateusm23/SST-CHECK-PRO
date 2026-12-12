import { useEffect, useState } from "react";
import { Check, Clock, Download, ExternalLink, Instagram, Loader2, X } from "lucide-react";
import { CANAIS } from "@/config/hub";
import "./hub.css";

type Pedido = {
  status: string;
  produto: string;
  tipo: "avulso" | "assinatura";
  entrega: { tipo: "arquivo" | "link"; url: string; texto: string } | null;
};

const ESPERA_MS = 4000;
const TENTATIVAS = 15; // cerca de 1 minuto conferindo o pagamento

export default function ObrigadoPage() {
  const ref = new URLSearchParams(window.location.search).get("ref") || "";
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!ref) {
      setErro("Não encontramos o seu pedido neste endereço.");
      return;
    }
    let ativo = true;
    fetch(`/api/pedidos/${encodeURIComponent(ref)}`)
      .then(async (r) => {
        const dados = await r.json().catch(() => ({}));
        if (!ativo) return;
        if (!r.ok) {
          setErro(dados.message || "Não encontramos o seu pedido.");
          return;
        }
        setPedido(dados);
        if (dados.status === "pendente" && tentativa < TENTATIVAS) {
          setTimeout(() => ativo && setTentativa((t) => t + 1), ESPERA_MS);
        }
      })
      .catch(() => ativo && setErro("Sem conexão. Recarregue a página em instantes."));
    return () => {
      ativo = false;
    };
  }, [ref, tentativa]);

  const liberado = pedido && (pedido.status === "aprovado" || pedido.status === "ativo");
  const recusado = pedido && (pedido.status === "recusado" || pedido.status === "cancelado" || pedido.status === "reembolsado");

  return (
    <div className="hub min-h-screen bg-[#0B1220] text-white flex items-center justify-center px-5 py-16">
      <div className="w-full max-w-md rounded-2xl bg-[#131C2E] border border-white/10 p-7 text-center" role="status">
        {!pedido && !erro && (
          <>
            <Loader2 className="w-10 h-10 animate-spin text-[#FFD500] mx-auto mb-4" />
            <h1 className="text-xl font-bold">Conferindo o seu pagamento</h1>
          </>
        )}

        {erro && (
          <>
            <h1 className="text-xl font-bold mb-2">Pedido não encontrado</h1>
            <p className="text-[#A9B2C3] mb-6">{erro}</p>
          </>
        )}

        {liberado && (
          <>
            <div className="w-12 h-12 rounded-full bg-[#FFD500] flex items-center justify-center mx-auto mb-4">
              <Check className="w-7 h-7 text-[#0B1220] stroke-[3]" />
            </div>
            <h1 className="text-2xl font-extrabold mb-2">
              {pedido.tipo === "assinatura" ? "Assinatura ativa" : "Pagamento aprovado"}
            </h1>
            <p className="text-[#A9B2C3] mb-6">{pedido.produto} já é seu. Guarde o link desta página para voltar ao acesso.</p>
            {pedido.entrega ? (
              <a
                href={pedido.entrega.url}
                {...(pedido.entrega.tipo === "link" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="botao botao-primario inline-flex items-center justify-center gap-2 w-full bg-[#FFD500] text-[#0B1220] font-bold px-6 py-3.5 rounded-xl"
              >
                {pedido.entrega.tipo === "arquivo" ? <Download className="w-5 h-5" /> : <ExternalLink className="w-5 h-5" />}
                {pedido.entrega.texto}
              </a>
            ) : (
              <p className="text-sm text-[#C9D0DC]">Vamos liberar o seu acesso em breve. Qualquer dúvida, fale com a gente no Instagram.</p>
            )}
          </>
        )}

        {pedido && pedido.status === "pendente" && (
          <>
            <Clock className="w-10 h-10 text-[#FFD500] mx-auto mb-4" />
            <h1 className="text-xl font-bold mb-2">Aguardando a confirmação</h1>
            <p className="text-[#A9B2C3]">
              {tentativa < TENTATIVAS
                ? "Assim que o Mercado Pago confirmar, o acesso aparece aqui. No Pix costuma levar poucos segundos."
                : "O pagamento ainda não foi confirmado. Se você pagou por boleto, pode levar até 2 dias úteis. Volte a esta página mais tarde."}
            </p>
          </>
        )}

        {recusado && (
          <>
            <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-4">
              <X className="w-7 h-7 text-[#FF8A8A]" />
            </div>
            <h1 className="text-xl font-bold mb-2">Pagamento não concluído</h1>
            <p className="text-[#A9B2C3] mb-6">
              {pedido.status === "reembolsado"
                ? "Este pedido foi reembolsado."
                : "O pagamento deste pedido não foi aprovado. Você pode tentar de novo pela página inicial."}
            </p>
            <a href="/#produtos" className="botao botao-primario inline-flex items-center justify-center w-full bg-[#FFD500] text-[#0B1220] font-bold px-6 py-3.5 rounded-xl">
              Voltar e tentar de novo
            </a>
          </>
        )}

        <a
          href={CANAIS.instagram}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-2 text-sm text-[#A9B2C3] underline"
        >
          <Instagram className="w-4 h-4" /> Dúvidas? Fale com @sstcheck
        </a>
      </div>
    </div>
  );
}
