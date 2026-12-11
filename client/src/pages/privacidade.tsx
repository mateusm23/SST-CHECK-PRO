import { Check } from "lucide-react";
import { CANAIS } from "@/config/hub";
import "./hub.css";

const ATUALIZADA_EM = "11/12/2026";

export default function PrivacidadePage() {
  return (
    <div className="hub min-h-screen">
      <nav className="border-b border-white/5">
        <div className="max-w-3xl mx-auto px-5 h-16 flex items-center">
          <a href="/" className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-[#FFD500] flex items-center justify-center">
              <Check className="w-5 h-5 text-[#0B1220] stroke-[3]" />
            </span>
            <span className="font-extrabold text-lg">SST <span className="text-[#FFD500]">Check</span></span>
          </a>
        </div>
      </nav>
      <main className="max-w-3xl mx-auto px-5 py-12 md:py-16 leading-relaxed text-[#C9D0DC]">
        <h1 className="text-3xl md:text-4xl font-black text-white mb-2">Política de privacidade</h1>
        <p className="text-sm text-[#7D879A] mb-10">Atualizada em {ATUALIZADA_EM}</p>

        <h2 className="text-xl font-bold text-white mt-8 mb-3">Quais dados coletamos</h2>
        <p className="mb-3">Para enviar um material grátis, pedimos o seu e-mail e, se você quiser, o seu nome. Guardamos também qual material você pediu, a data do pedido e o seu aceite.</p>
        <p>Quem usa o SST Check Pro (laudos) entra com a conta Google. Nesse caso guardamos nome, e-mail e foto do perfil do Google, além dos laudos que a própria pessoa cria.</p>

        <h2 className="text-xl font-bold text-white mt-8 mb-3">Para que usamos</h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>Liberar o material que você pediu.</li>
          <li>Avisar por e-mail sobre materiais novos e sobre a abertura dos materiais pagos, porque você aceitou receber.</li>
          <li>No SST Check Pro, permitir o login e guardar os seus laudos.</li>
        </ul>

        <h2 className="text-xl font-bold text-white mt-8 mb-3">O que não fazemos</h2>
        <p>Não vendemos, não alugamos e não repassamos o seu e-mail a terceiros.</p>

        <h2 className="text-xl font-bold text-white mt-8 mb-3">Onde os dados ficam</h2>
        <p>Os dados ficam num banco de dados privado, na infraestrutura de hospedagem do site, com acesso pela internet só por conexão segura (HTTPS). Pagamentos, quando existirem, são feitos na plataforma de pagamento escolhida, que trata os dados de cobrança.</p>

        <h2 className="text-xl font-bold text-white mt-8 mb-3">Seus direitos</h2>
        <p className="mb-3">Pela Lei Geral de Proteção de Dados (Lei nº 13.709/2018), você pode pedir para ver, corrigir ou apagar os seus dados, e pode deixar de receber e-mails a qualquer momento.</p>
        <p>Para isso, mande uma mensagem direta para o perfil{" "}
          <a href={CANAIS.instagram} target="_blank" rel="noopener noreferrer" className="text-[#FFD500] underline">@sstcheck no Instagram</a>.
        </p>

        <p className="mt-12"><a href="/" className="text-[#FFD500] underline">Voltar para o início</a></p>
      </main>
    </div>
  );
}
