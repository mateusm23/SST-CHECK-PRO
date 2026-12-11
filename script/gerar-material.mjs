// Gera os PDFs dos materiais gratuitos a partir dos HTMLs em materiais/.
// Uso: npm run material
// Usa o Edge instalado no computador (sem baixar navegador).
import { chromium } from "playwright-core";
import { mkdir, stat } from "fs/promises";
import path from "path";
import { pathToFileURL } from "url";

const raiz = path.resolve(import.meta.dirname, "..");
const materiais = [
  { origem: "materiais/nr-06/mapa-nr06.html", destino: "client/public/materiais/mapa-nr06.pdf" },
];

const navegador = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const m of materiais) {
    const origem = path.join(raiz, m.origem);
    const destino = path.join(raiz, m.destino);
    await mkdir(path.dirname(destino), { recursive: true });
    const pagina = await navegador.newPage();
    await pagina.goto(pathToFileURL(origem).href, { waitUntil: "load" });
    const paginas = await pagina.$$eval("section.pagina", (s) => s.length);
    await pagina.pdf({ path: destino, format: "A4", printBackground: true, preferCSSPageSize: true });
    const { size } = await stat(destino);
    console.log(`${m.destino}: ${paginas} páginas, ${(size / 1024).toFixed(0)} KB`);
    await pagina.close();
  }
} finally {
  await navegador.close();
}
