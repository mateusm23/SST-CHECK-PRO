import type { IncomingMessage, ServerResponse } from "http";
import type { Express } from "express";
import { createApp } from "./app";

// A Vercel reaproveita a mesma instância entre requisições enquanto a
// função está "quente": o app é montado uma vez só por instância.
let appPromise: Promise<Express> | null = null;

function getApp() {
  if (!appPromise) {
    appPromise = createApp()
      .then(({ app }) => app)
      .catch((err) => {
        appPromise = null;
        throw err;
      });
  }
  return appPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const app = await getApp();
    (app as any)(req, res);
  } catch (err) {
    console.error("Falha ao iniciar o app:", err);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ message: "Falha ao iniciar o servidor" }));
  }
}
