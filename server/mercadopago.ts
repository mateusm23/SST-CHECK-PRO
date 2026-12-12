// Integração com o Mercado Pago (Checkout Pro e assinaturas).
//
// Variáveis no Railway:
//   MERCADOPAGO_ACCESS_TOKEN   obrigatória para vender (Suas integrações > Credenciais de produção)
//   MERCADOPAGO_WEBHOOK_SECRET opcional; se existir, os avisos sem assinatura válida são recusados
//   SITE_URL                   opcional; padrão https://www.sstcheckpro.com.br
//
// Regra de segurança: o status de um pedido só muda depois de consultar
// o próprio Mercado Pago. O conteúdo do aviso (webhook) nunca é confiado.

import crypto from "crypto";
import path from "path";
import type { Express, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { pedidos, checkoutInputSchema } from "@shared/schema";
import { acharProduto, type ProdutoId } from "@shared/produtos";

// MERCADOPAGO_API_URL existe só para testes locais com um simulador.
const API = process.env.MERCADOPAGO_API_URL || "https://api.mercadopago.com";

// O que cada produto entrega depois do pagamento aprovado.
// "arquivo": PDF guardado em site/produtos/ (fora da pasta pública).
// "link": endereço de acesso, por exemplo o grupo fechado do clube.
// null: ainda não existe; a venda não deve ser aberta.
type Entrega =
  | { tipo: "arquivo"; arquivo: string; nomeDownload: string }
  | { tipo: "link"; url: string; texto: string }
  | null;

export const ENTREGAS: Record<ProdutoId, Entrega> = {
  "tst-em-questoes": { tipo: "arquivo", arquivo: "tst-em-questoes.pdf.enc", nomeDownload: "TST-em-Questoes-SST-Check.pdf" },
  "clube-sst-check": null,
};

const STATUS_LIBERADO = new Set(["aprovado", "ativo"]);

function token() {
  return process.env.MERCADOPAGO_ACCESS_TOKEN || "";
}

function siteUrl() {
  return (process.env.SITE_URL || "https://www.sstcheckpro.com.br").replace(/\/$/, "");
}

async function mp(metodo: "GET" | "POST", caminho: string, corpo?: unknown) {
  const r = await fetch(API + caminho, {
    method: metodo,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      ...(metodo === "POST" ? { "X-Idempotency-Key": crypto.randomUUID() } : {}),
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const dados: any = await r.json().catch(() => ({}));
  if (!r.ok) {
    throw new Error(`Mercado Pago ${metodo} ${caminho} respondeu ${r.status}: ${dados?.message || "sem mensagem"}`);
  }
  return dados;
}

// Status da order (API de Orders, Checkout Pro):
// https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-orders/payment-management/status/order-status
function statusDaOrder(o: any): string {
  const s = String(o?.status || "");
  if (s === "processed") return "aprovado"; // accredited ou partially_refunded
  if (s === "refunded" || s === "charged_back") return "reembolsado";
  if (s === "canceled" || s === "expired" || s === "failed") return "recusado";
  return "pendente"; // created, processing, action_required
}

function statusDaAssinatura(s: string): string {
  if (s === "authorized") return "ativo";
  if (s === "cancelled" || s === "paused") return "cancelado";
  return "pendente";
}

async function atualizar(referencia: string, status: string, mpId?: string) {
  await db
    .update(pedidos)
    .set({ status, ...(mpId ? { mpId } : {}), updatedAt: new Date() })
    .where(eq(pedidos.referencia, referencia));
}

// Consulta o Mercado Pago e grava o status certo do pedido.
async function sincronizarPedido(referencia: string) {
  const [pedido] = await db.select().from(pedidos).where(eq(pedidos.referencia, referencia));
  if (!pedido || !token()) return pedido;

  if (pedido.tipo === "assinatura" && pedido.mpId) {
    const a = await mp("GET", `/preapproval/${encodeURIComponent(pedido.mpId)}`);
    await atualizar(referencia, statusDaAssinatura(a.status));
  } else if (pedido.tipo === "avulso" && pedido.mpId) {
    const o = await mp("GET", `/v1/orders/${encodeURIComponent(pedido.mpId)}`);
    await atualizar(referencia, statusDaOrder(o));
  }
  const [novo] = await db.select().from(pedidos).where(eq(pedidos.referencia, referencia));
  return novo;
}

// Assinatura do aviso: https://www.mercadopago.com.br/developers/pt/docs/your-integrations/notifications/webhooks
function assinaturaValida(req: Request, dataId: string): boolean {
  const segredo = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (!segredo) return true;
  const cabecalho = String(req.headers["x-signature"] || "");
  const requestId = String(req.headers["x-request-id"] || "");
  const partes = Object.fromEntries(cabecalho.split(",").map((p) => p.trim().split("=") as [string, string]));
  if (!partes.ts || !partes.v1) return false;
  const id = /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId;
  const manifesto = `id:${id};request-id:${requestId};ts:${partes.ts};`;
  const esperado = crypto.createHmac("sha256", segredo).update(manifesto).digest("hex");
  const a = Buffer.from(esperado);
  const b = Buffer.from(partes.v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function registrarRotasMercadoPago(app: Express) {
  // 1. Cria o pedido e devolve o link de pagamento do Mercado Pago.
  app.post("/api/checkout/:produto", async (req: Request, res: Response) => {
    const produto = acharProduto(req.params.produto);
    if (!produto) return res.status(404).json({ message: "Produto não encontrado" });
    if (!produto.vendaAberta) return res.status(409).json({ message: "Este produto ainda não está à venda" });
    if (!token()) return res.status(503).json({ message: "Pagamento indisponível no momento. Tente mais tarde." });

    const entrada = checkoutInputSchema.safeParse(req.body);
    if (!entrada.success) return res.status(400).json({ message: entrada.error.errors[0]?.message || "Dados inválidos" });

    const referencia = crypto.randomUUID();
    const voltar = `${siteUrl()}/obrigado?ref=${referencia}`;
    await db.insert(pedidos).values({
      referencia,
      produto: produto.id,
      tipo: produto.tipo,
      email: entrada.data.email,
      valorCentavos: Math.round(produto.preco * 100),
    });

    try {
      if (produto.tipo === "avulso") {
        // Checkout Pro pela API de Orders. O aviso de pagamento (webhook "Order")
        // é cadastrado no painel do Mercado Pago, não aqui.
        const valor = produto.preco.toFixed(2);
        const order = await mp("POST", "/v1/orders", {
          type: "online",
          processing_mode: "manual",
          total_amount: valor,
          external_reference: referencia,
          payer: { email: entrada.data.email },
          items: [{ title: produto.nome, unit_price: valor, quantity: 1 }],
          config: {
            online: { success_url: voltar, failure_url: voltar, pending_url: voltar, auto_return: "approved" },
            payment_methods: { excluded_payment_types: [], excluded_payment_methods: [] },
          },
        });
        if (!order.checkout_url) throw new Error("order sem checkout_url");
        await atualizar(referencia, "pendente", String(order.id));
        return res.status(201).json({ url: order.checkout_url, referencia });
      }

      const assinatura = await mp("POST", "/preapproval", {
        reason: produto.nome,
        external_reference: referencia,
        payer_email: entrada.data.email,
        back_url: voltar,
        status: "pending",
        auto_recurring: {
          frequency: 1,
          frequency_type: "months",
          transaction_amount: produto.preco,
          currency_id: "BRL",
        },
      });
      await atualizar(referencia, "pendente", String(assinatura.id));
      return res.status(201).json({ url: assinatura.init_point, referencia });
    } catch (e: any) {
      console.error("[checkout]", e?.message);
      await atualizar(referencia, "recusado");
      return res.status(502).json({ message: "Não foi possível abrir o pagamento. Tente de novo." });
    }
  });

  // 2. Aviso do Mercado Pago (webhook). Responde 200 sempre que entender o aviso.
  app.post("/api/mercadopago/webhook", async (req: Request, res: Response) => {
    const tipo = String(req.body?.type || req.query.type || req.query.topic || "");
    const dataId = String(req.body?.data?.id || req.query["data.id"] || req.query.id || "");
    if (!dataId) return res.sendStatus(200);
    if (!assinaturaValida(req, dataId)) return res.sendStatus(401);
    if (!token()) return res.sendStatus(200);

    try {
      let referencia = "";
      if (tipo === "order" || tipo === "orders_v2") {
        const o = await mp("GET", `/v1/orders/${encodeURIComponent(dataId)}`);
        referencia = o.external_reference || "";
      } else if (tipo === "subscription_preapproval" || tipo === "preapproval") {
        const a = await mp("GET", `/preapproval/${encodeURIComponent(dataId)}`);
        referencia = a.external_reference || "";
      } else if (tipo === "subscription_authorized_payment") {
        const pg = await mp("GET", `/authorized_payments/${encodeURIComponent(dataId)}`);
        if (pg.preapproval_id) {
          const a = await mp("GET", `/preapproval/${encodeURIComponent(pg.preapproval_id)}`);
          referencia = a.external_reference || "";
        }
      }
      if (referencia) await sincronizarPedido(referencia);
      return res.sendStatus(200);
    } catch (e: any) {
      console.error("[webhook mercadopago]", e?.message);
      return res.sendStatus(500); // o Mercado Pago tenta de novo
    }
  });

  // 3. Página de obrigado consulta o pedido pelo código.
  app.get("/api/pedidos/:ref", async (req: Request, res: Response) => {
    const ref = String(req.params.ref);
    if (!/^[0-9a-f-]{36}$/i.test(ref)) return res.status(404).json({ message: "Pedido não encontrado" });
    try {
      let [pedido] = await db.select().from(pedidos).where(eq(pedidos.referencia, ref));
      if (!pedido) return res.status(404).json({ message: "Pedido não encontrado" });
      if (pedido.status === "pendente" || pedido.status === "recusado") pedido = (await sincronizarPedido(ref)) || pedido;

      const produto = acharProduto(pedido.produto);
      const entrega = ENTREGAS[pedido.produto as ProdutoId] || null;
      const liberado = STATUS_LIBERADO.has(pedido.status);
      return res.json({
        status: pedido.status,
        produto: produto?.nome || pedido.produto,
        tipo: pedido.tipo,
        entrega: !liberado || !entrega
          ? null
          : entrega.tipo === "arquivo"
            ? { tipo: "arquivo", url: `/api/pedidos/${ref}/download`, texto: "Baixar o material" }
            : { tipo: "link", url: entrega.url, texto: entrega.texto },
      });
    } catch (e: any) {
      console.error("[pedido]", e?.message);
      return res.status(500).json({ message: "Não foi possível consultar o pedido agora" });
    }
  });

  // 4. Download do material pago, só para pedido aprovado.
  app.get("/api/pedidos/:ref/download", async (req: Request, res: Response) => {
    const ref = String(req.params.ref);
    if (!/^[0-9a-f-]{36}$/i.test(ref)) return res.sendStatus(404);
    const [pedido] = await db.select().from(pedidos).where(eq(pedidos.referencia, ref));
    const entrega = pedido ? ENTREGAS[pedido.produto as ProdutoId] : null;
    if (!pedido || !STATUS_LIBERADO.has(pedido.status) || !entrega || entrega.tipo !== "arquivo") return res.sendStatus(404);
    const chaveHex = process.env.PRODUTOS_CHAVE || "";
    if (chaveHex.length !== 64) return res.sendStatus(503);
    try {
      const { createDecipheriv } = await import("crypto");
      const chave = Buffer.from(chaveHex, "hex");
      const { readFileSync: rf } = await import("fs");
      const enc = rf(path.resolve(process.cwd(), "produtos", entrega.arquivo));
      if (enc.slice(0, 5).toString() !== "SSTC1") return res.sendStatus(500);
      const iv = enc.slice(5, 17);
      const tag = enc.slice(17, 33);
      const cipher = enc.slice(33);
      const dec = createDecipheriv("aes-256-gcm", chave, iv);
      dec.setAuthTag(tag);
      const pdf = Buffer.concat([dec.update(cipher), dec.final()]);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", 'attachment; filename="' + entrega.nomeDownload + '"');
      return res.send(pdf);
    } catch { return res.sendStatus(500); }
  });
}
