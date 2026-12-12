import { useState } from "react";
import { Check, Download, FileText, ListChecks, BookOpen, Send, Instagram, ClipboardCheck, ArrowRight, Loader2, Lock } from "lucide-react";
import { PRODUTOS, CANAIS, type Produto } from "@/config/hub";
import "./hub.css";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function rolarPara(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function Logo() {
  return (
    <a href="/" className="flex items-center gap-2" aria-label="SST Check, início">
      <span className="w-8 h-8 rounded-lg bg-[#FFD500] flex items-center justify-center shrink-0">
        <Check className="w-5 h-5 text-[#0B1220] stroke-[3]" />
      </span>
      <span className="font-extrabold text-lg">
        SST <span className="text-[#FFD500]">Check</span>
      </span>
    </a>
  );
}

function FormularioMaterial() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [aceite, setAceite] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [download, setDownload] = useState<string | null>(null);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");
    if (!aceite) {
      setErro("Marque o aceite para receber o material.");
      return;
    }
    setEnviando(true);
    try {
      const r = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, email, origem: "nr-06", aceitouNovidades: true }),
      });
      const dados = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErro(dados.message || "Não foi possível enviar agora. Tente de novo.");
        return;
      }
      setDownload(dados.download);
    } catch {
      setErro("Sem conexão. Confira a internet e tente de novo.");
    } finally {
      setEnviando(false);
    }
  };

  if (download) {
    return (
      <div className="sucesso rounded-2xl bg-[#131C2E] border border-[#FFD500]/40 p-6 md:p-8" role="status">
        <div className="w-11 h-11 rounded-full bg-[#FFD500] flex items-center justify-center mb-4">
          <Check className="w-6 h-6 text-[#0B1220] stroke-[3]" />
        </div>
        <h3 className="text-xl font-bold mb-2">Pronto, o material é seu</h3>
        <p className="text-[#A9B2C3] mb-6">Baixe agora e salve no celular. Quando sair material novo, avisamos por e-mail.</p>
        <a
          href={download}
          download="Mapa-NR-06-SST-Check.pdf"
          className="botao botao-primario inline-flex items-center justify-center gap-2 w-full sm:w-auto bg-[#FFD500] text-[#0B1220] font-bold px-6 py-3.5 rounded-xl"
        >
          <Download className="w-5 h-5" /> Baixar o mapa da NR-06
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="rounded-2xl bg-[#131C2E] border border-white/10 p-6 md:p-8" noValidate>
      <h3 className="text-xl font-bold mb-1">Receba o mapa grátis</h3>
      <p className="text-sm text-[#A9B2C3] mb-6">PDF de 6 páginas. O download libera na hora.</p>

      <label className="block text-sm font-medium mb-1.5" htmlFor="hub-nome">Seu nome <span className="text-[#A9B2C3] font-normal">(opcional)</span></label>
      <input
        id="hub-nome"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        autoComplete="given-name"
        maxLength={80}
        className="w-full rounded-xl bg-[#0B1220] border border-white/15 px-4 py-3 mb-4 text-base placeholder-[#5F6B80] focus:outline-none focus:border-[#FFD500]"
        placeholder="Como podemos te chamar"
      />

      <label className="block text-sm font-medium mb-1.5" htmlFor="hub-email">Seu melhor e-mail</label>
      <input
        id="hub-email"
        type="email"
        inputMode="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
        maxLength={200}
        className="w-full rounded-xl bg-[#0B1220] border border-white/15 px-4 py-3 mb-4 text-base placeholder-[#5F6B80] focus:outline-none focus:border-[#FFD500]"
        placeholder="voce@email.com"
      />

      <label className="flex gap-3 items-start text-sm text-[#C9D0DC] mb-5 cursor-pointer">
        <input
          type="checkbox"
          checked={aceite}
          onChange={(e) => { setAceite(e.target.checked); setErro(""); }}
          className="mt-0.5 w-5 h-5 accent-[#FFD500] shrink-0"
        />
        <span>
          Aceito receber o material e novidades do SST Check por e-mail. Posso pedir para sair quando quiser.{" "}
          <a href="/privacidade" className="underline text-[#FFD500]">Política de privacidade</a>
        </span>
      </label>

      {erro && <p className="text-sm text-[#FF8A8A] mb-4" role="alert">{erro}</p>}

      <button
        type="submit"
        disabled={enviando}
        className="botao botao-primario w-full inline-flex items-center justify-center gap-2 bg-[#FFD500] text-[#0B1220] font-bold px-6 py-3.5 rounded-xl disabled:opacity-70"
      >
        {enviando ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
        {enviando ? "Enviando" : "Quero o mapa da NR-06"}
      </button>
      <p className="text-xs text-[#7D879A] mt-3 flex items-center gap-1.5"><Lock className="w-3.5 h-3.5" /> Seu e-mail não é vendido nem repassado.</p>
    </form>
  );
}

function CartaoProduto({ p }: { p: Produto }) {
  const [abrindo, setAbrindo] = useState(false);
  const [email, setEmail] = useState("");
  const [aceite, setAceite] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const rotuloCompra = p.tipo === "assinatura" ? "Assinar" : "Comprar";

  const pagar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");
    if (!aceite) {
      setErro("Marque o aceite para continuar.");
      return;
    }
    setEnviando(true);
    try {
      const r = await fetch(`/api/checkout/${p.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, aceite: true }),
      });
      const dados = await r.json().catch(() => ({}));
      if (!r.ok || !dados.url) {
        setErro(dados.message || "Não foi possível abrir o pagamento. Tente de novo.");
        setEnviando(false);
        return;
      }
      window.location.href = dados.url;
    } catch {
      setErro("Sem conexão. Confira a internet e tente de novo.");
      setEnviando(false);
    }
  };

  return (
    <div className="rounded-2xl bg-[#131C2E] border border-white/10 p-6 md:p-7 flex flex-col">
      <div className="flex items-center justify-between gap-3 mb-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#FFD500]">
          {p.tipo === "assinatura" ? "Assinatura mensal" : "Material completo"}
        </span>
        {!p.vendaAberta && <span className="text-xs font-semibold bg-white/10 text-[#C9D0DC] px-2.5 py-1 rounded-full">Em breve</span>}
      </div>
      <h3 className="text-2xl font-extrabold mb-2">{p.nome}</h3>
      <p className="text-[#A9B2C3] mb-5">{p.descricao}</p>
      <ul className="space-y-2.5 mb-6">
        {p.itens.map((i) => (
          <li key={i} className="flex gap-2.5 text-sm"><Check className="w-4 h-4 text-[#FFD500] mt-0.5 shrink-0" />{i}</li>
        ))}
      </ul>
      <div className="mt-auto">
        <p className="mb-4">
          {p.precoDe !== null && <span className="text-sm text-[#7D879A] line-through mr-2">{brl(p.precoDe)}</span>}
          <span className="text-3xl font-black" style={{ fontVariantNumeric: "tabular-nums" }}>{brl(p.preco)}</span>
          {p.tipo === "assinatura" && <span className="text-sm text-[#A9B2C3]">/mês</span>}
          {p.selo && <span className="block text-xs font-semibold text-[#FFD500] mt-1">{p.selo}</span>}
        </p>
        {!p.vendaAberta ? (
          <button
            type="button"
            onClick={() => rolarPara("material")}
            className="botao botao-secundario w-full inline-flex items-center justify-center gap-2 border border-white/20 font-semibold px-6 py-3.5 rounded-xl"
          >
            Me avise quando abrir
          </button>
        ) : !abrindo ? (
          <button
            type="button"
            onClick={() => setAbrindo(true)}
            className="botao botao-primario w-full inline-flex items-center justify-center gap-2 bg-[#FFD500] text-[#0B1220] font-bold px-6 py-3.5 rounded-xl"
          >
            {rotuloCompra} <ArrowRight className="w-5 h-5" />
          </button>
        ) : (
          <form onSubmit={pagar} noValidate>
            <label className="block text-sm font-medium mb-1.5" htmlFor={`email-${p.id}`}>E-mail para receber o acesso</label>
            <input
              id={`email-${p.id}`}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoFocus
              maxLength={200}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl bg-[#0B1220] border border-white/15 px-4 py-3 mb-3 text-base placeholder-[#5F6B80] focus:outline-none focus:border-[#FFD500]"
              placeholder="voce@email.com"
            />
            <label className="flex gap-3 items-start text-sm text-[#C9D0DC] mb-4 cursor-pointer">
              <input
                type="checkbox"
                checked={aceite}
                onChange={(e) => { setAceite(e.target.checked); setErro(""); }}
                className="mt-0.5 w-5 h-5 accent-[#FFD500] shrink-0"
              />
              <span>
                Li e aceito a <a href="/privacidade" className="underline text-[#FFD500]">política de privacidade</a>.
                {p.tipo === "assinatura" && " A cobrança é mensal e posso cancelar quando quiser."}
              </span>
            </label>
            {erro && <p className="text-sm text-[#FF8A8A] mb-3" role="alert">{erro}</p>}
            <button
              type="submit"
              disabled={enviando}
              className="botao botao-primario w-full inline-flex items-center justify-center gap-2 bg-[#FFD500] text-[#0B1220] font-bold px-6 py-3.5 rounded-xl disabled:opacity-70"
            >
              {enviando ? <Loader2 className="w-5 h-5 animate-spin" /> : <Lock className="w-5 h-5" />}
              {enviando ? "Abrindo o pagamento" : "Ir para o pagamento"}
            </button>
            <p className="text-xs text-[#7D879A] mt-3">Pagamento seguro pelo Mercado Pago, com Pix ou cartão.</p>
          </form>
        )}
      </div>
    </div>
  );
}

export default function HubPage() {
  const canais = [
    { icone: Instagram, titulo: "Instagram", texto: "Questões, mapas e dicas de estudo todo dia.", href: CANAIS.instagram, acao: "Seguir @sstcheck" },
    { icone: Send, titulo: "Canal no Telegram", texto: "Questão comentada, resumo de NR e editais, 4 vezes por semana.", href: CANAIS.telegram, acao: "Entrar no canal" },
    { icone: BookOpen, titulo: "Blog", texto: "Artigos sobre NRs, editais e provas de técnico de segurança.", href: "", acao: "Ler artigos" },
  ];

  return (
    <div className="hub min-h-screen">
      <nav className="sticky top-0 z-40 bg-[#0B1220]/90 backdrop-blur-md border-b border-white/5">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-1 sm:gap-2 text-sm">
            <button onClick={() => rolarPara("produtos")} className="hidden sm:inline px-3 py-2 text-[#C9D0DC]">Materiais</button>
            <a href="/laudos" className="hidden sm:inline px-3 py-2 text-[#C9D0DC]">Laudos</a>
            <button
              onClick={() => rolarPara("material")}
              className="botao botao-primario bg-[#FFD500] text-[#0B1220] font-bold px-4 py-2 rounded-lg"
            >
              Mapa grátis
            </button>
          </div>
        </div>
      </nav>

      {/* Primeira dobra */}
      <header className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_80%_20%,rgba(255,213,0,0.10),transparent_45%)]" />
        <div className="relative max-w-6xl mx-auto px-5 pt-12 pb-16 md:pt-20 md:pb-24 grid md:grid-cols-[1.15fr_0.85fr] gap-12 items-center">
          <div>
            <p className="entra entra-1 inline-block bg-[#FFD500]/15 text-[#FFD500] text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-full mb-5">
              Para quem estuda para técnico de segurança do trabalho
            </p>
            <h1 className="entra entra-2 text-4xl sm:text-5xl md:text-6xl font-black leading-[1.05] mb-5">
              Estude as NRs do jeito que a <span className="text-[#FFD500]">banca cobra</span>
            </h1>
            <p className="entra entra-3 leitura text-lg text-[#A9B2C3] mb-8">
              Mapas mentais, questões comentadas e o item da norma em cada resposta. Comece pelo mapa grátis da NR-06.
            </p>
            <div className="entra entra-4 flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => rolarPara("material")}
                className="botao botao-primario inline-flex items-center justify-center gap-2 bg-[#FFD500] text-[#0B1220] font-bold px-6 py-4 rounded-xl text-base"
              >
                <Download className="w-5 h-5" /> Baixar o mapa grátis da NR-06
              </button>
              <button
                onClick={() => rolarPara("produtos")}
                className="botao botao-secundario inline-flex items-center justify-center gap-2 border border-white/20 font-semibold px-6 py-4 rounded-xl"
              >
                Ver os materiais
              </button>
            </div>
          </div>

          <div className="entra entra-capa capa-material mx-auto w-[220px] sm:w-[260px] md:w-[300px]">
            <img
              src="/materiais/capa-nr06.png"
              alt="Capa do material: Mapa da NR-06 e 10 questões comentadas"
              width={794}
              height={1123}
              className="w-full h-auto rounded-xl shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] ring-1 ring-white/10"
            />
          </div>
        </div>
      </header>

      {/* Material grátis */}
      <section id="material" className="scroll-mt-20 bg-[#0E1626] border-y border-white/5">
        <div className="max-w-6xl mx-auto px-5 py-16 md:py-20 grid md:grid-cols-2 gap-10 items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#FFD500] mb-3">Material grátis</p>
            <h2 className="text-3xl md:text-4xl font-black mb-4">Mapa da NR-06 + 10 questões comentadas</h2>
            <p className="leitura text-[#A9B2C3] mb-7">
              A NR-06 inteira em duas páginas, com as pegadinhas que mais aparecem. Depois, 10 questões autorais para testar o que ficou.
            </p>
            <ul className="space-y-4">
              {[
                { icone: FileText, t: "Mapa mental dos 10 capítulos", d: "Organização, trabalhador, CA, seleção, fabricante e órgão de SST." },
                { icone: ListChecks, t: "Os 9 grupos do Anexo I", d: "Da cabeça à proteção contra quedas, com as diferenças entre PFF1, PFF2 e PFF3." },
                { icone: ClipboardCheck, t: "Gabarito com o item da norma", d: "Cada resposta aponta o item da NR-06 que a justifica." },
              ].map(({ icone: Icone, t, d }) => (
                <li key={t} className="flex gap-4">
                  <span className="w-10 h-10 rounded-xl bg-[#FFD500]/12 border border-[#FFD500]/25 flex items-center justify-center shrink-0">
                    <Icone className="w-5 h-5 text-[#FFD500]" />
                  </span>
                  <span>
                    <span className="block font-semibold">{t}</span>
                    <span className="block text-sm text-[#A9B2C3]">{d}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-[#7D879A] mt-7">
              Feito a partir do texto oficial da NR-06 (Portaria MTP nº 2.175/2022, com alteração da Portaria MTP nº 4.219/2022).
            </p>
          </div>
          <FormularioMaterial />
        </div>
      </section>

      {/* Produtos */}
      <section id="produtos" className="scroll-mt-20 max-w-6xl mx-auto px-5 py-16 md:py-20">
        <p className="text-xs font-bold uppercase tracking-wider text-[#FFD500] mb-3">Materiais de estudo</p>
        <h2 className="text-3xl md:text-4xl font-black mb-3">Para ir além do mapa grátis</h2>
        <p className="leitura text-[#A9B2C3] mb-10">Estamos preparando os materiais completos. Deixe seu e-mail no mapa grátis para saber quando abrir.</p>
        <div className="grid md:grid-cols-2 gap-6">
          {PRODUTOS.map((p) => <CartaoProduto key={p.id} p={p} />)}
        </div>
      </section>

      {/* Canais */}
      <section className="bg-[#0E1626] border-y border-white/5">
        <div className="max-w-6xl mx-auto px-5 py-16 md:py-20">
          <h2 className="text-3xl md:text-4xl font-black mb-10">Estude com a gente todo dia</h2>
          <div className="grid md:grid-cols-3 gap-5">
            {canais.map(({ icone: Icone, titulo, texto, href, acao }) => {
              const ativo = Boolean(href);
              const conteudo = (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <Icone className="w-7 h-7 text-[#FFD500]" />
                    {!ativo && <span className="text-xs font-semibold bg-white/10 text-[#C9D0DC] px-2.5 py-1 rounded-full">Em breve</span>}
                  </div>
                  <h3 className="text-lg font-bold mb-1.5">{titulo}</h3>
                  <p className="text-sm text-[#A9B2C3] mb-4">{texto}</p>
                  {ativo && <span className="text-sm font-semibold text-[#FFD500] inline-flex items-center gap-1.5">{acao} <ArrowRight className="w-4 h-4" /></span>}
                </>
              );
              return ativo ? (
                <a key={titulo} href={href} target="_blank" rel="noopener noreferrer" className="cartao-link botao block rounded-2xl bg-[#131C2E] border border-white/10 p-6">{conteudo}</a>
              ) : (
                <div key={titulo} className="rounded-2xl bg-[#131C2E]/60 border border-white/5 p-6">{conteudo}</div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Laudos */}
      <section className="max-w-6xl mx-auto px-5 py-16 md:py-20">
        <div className="rounded-3xl bg-gradient-to-br from-[#131C2E] to-[#0E1626] border border-white/10 p-7 md:p-12 grid md:grid-cols-[1fr_auto] gap-8 items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#FFD500] mb-3">Já trabalha na área?</p>
            <h2 className="text-2xl md:text-3xl font-black mb-3">SST Check Pro: laudos de inspeção no celular</h2>
            <p className="leitura text-[#A9B2C3]">
              Checklist de NR, fotos das não conformidades e PDF com plano de ação no fim da inspeção. Grátis até 3 laudos por mês.
            </p>
          </div>
          <a href="/laudos" className="botao botao-secundario inline-flex items-center justify-center gap-2 border border-white/20 font-semibold px-6 py-4 rounded-xl whitespace-nowrap">
            Conhecer o SST Check Pro <ArrowRight className="w-5 h-5" />
          </a>
        </div>
      </section>

      <footer className="border-t border-white/5">
        <div className="max-w-6xl mx-auto px-5 py-10 flex flex-col md:flex-row gap-6 md:items-center justify-between text-sm">
          <div>
            <Logo />
            <p className="text-[#7D879A] mt-3 max-w-md">
              Conteúdo de estudo feito a partir do texto oficial das Normas Regulamentadoras. Confira sempre a versão publicada no Diário Oficial da União.
            </p>
          </div>
          <div className="flex gap-5 text-[#A9B2C3]">
            <a href="/privacidade">Privacidade</a>
            <a href="/laudos">Laudos</a>
            <a href={CANAIS.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
