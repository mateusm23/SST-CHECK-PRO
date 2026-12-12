import express, { type Request, Response, NextFunction, type Express } from "express";
import { createServer, type Server } from "http";
import { registerRoutes, seedDatabase } from "./routes";
import { setupAuth, registerAuthRoutes } from "./auth";
import { WebhookHandlers } from "./webhookHandlers";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import cors from "cors";

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

/**
 * Monta o app Express completo (middlewares, auth, rotas de API), sem
 * escutar porta e sem servir o front. Usado por dois caminhos:
 * - server/index.ts: servidor tradicional (dev local, ou host com processo fixo)
 * - api/index.js -> server/vercel.ts: função serverless na Vercel
 */
export async function createApp(): Promise<{ app: Express; httpServer: Server }> {
  const app = express();
  const httpServer = createServer(app);

  app.use(helmet({ contentSecurityPolicy: false }));

  const allowedOrigins = process.env.NODE_ENV === "production"
    ? [
        process.env.FRONTEND_URL || "https://www.sstcheckpro.com.br",
        "https://www.sstcheckpro.com.br",
        "https://sstcheckpro.com.br",
        ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
        ...(process.env.VERCEL_PROJECT_PRODUCTION_URL ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`] : []),
      ]
    : ["http://localhost:5000", "http://localhost:5173"];

  app.use(cors({ origin: allowedOrigins, credentials: true }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: "Muitas tentativas de login, tente novamente em 15 minutos",
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use("/api/auth", authLimiter);

  const checkoutLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    message: "Muitas tentativas de checkout, tente novamente em 15 minutos",
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use("/api/subscription/checkout", checkoutLimiter);

  // Cadastro do material grátis: 10 envios a cada 15 minutos por IP.
  const leadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { message: "Muitas tentativas. Tente de novo em alguns minutos." },
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use("/api/leads", leadLimiter);
  app.use("/api/checkout", rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: { message: "Muitas tentativas. Tente de novo em alguns minutos." }, standardHeaders: true, legacyHeaders: false }));
  app.use("/api/pedidos", rateLimit({ windowMs: 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false }));

  app.post(
    "/api/stripe/webhook",
    express.raw({ type: "application/json" }),
    async (req, res) => {
      const signature = req.headers["stripe-signature"];
      if (!signature) {
        return res.status(400).json({ error: "Missing stripe-signature" });
      }
      try {
        const sig = Array.isArray(signature) ? signature[0] : signature;
        if (!Buffer.isBuffer(req.body)) {
          console.error("STRIPE WEBHOOK ERROR: req.body is not a Buffer");
          return res.status(500).json({ error: "Webhook processing error" });
        }
        await WebhookHandlers.processWebhook(req.body as Buffer, sig);
        res.status(200).json({ received: true });
      } catch (error: any) {
        console.error("Webhook error:", error.message);
        res.status(400).json({ error: "Webhook processing error" });
      }
    }
  );

  app.use(
    express.json({
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      },
      limit: "50mb",
    }),
  );
  app.use(express.urlencoded({ extended: false, limit: "50mb" }));

  await setupAuth(app);
  registerAuthRoutes(app);

  // Log enxuto: só método, rota, status e tempo (sem corpo da resposta,
  // que pode conter foto em base64 e dado do usuário).
  app.use((req, res, next) => {
    const start = Date.now();
    const path = req.path;
    res.on("finish", () => {
      if (path.startsWith("/api")) {
        log(`${req.method} ${path} ${res.statusCode} in ${Date.now() - start}ms`);
      }
    });
    next();
  });

  app.get(["/health", "/api/health"], (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  await seedDatabase();
  await registerRoutes(httpServer, app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    console.error(err);
    if (!res.headersSent) res.status(status).json({ message });
  });

  return { app, httpServer };
}
