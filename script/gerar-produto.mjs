// Gera o PDF pago "TST em Questões" e o criptografa para o repositório.
//
// Uso: npm run produto
//
// O conteúdo fica em materiais-pagos/ (fora do Git, porque o repositório é público).
// Saídas:
//   materiais-pagos/tst-em-questoes/saida/tst-em-questoes.pdf   (PDF aberto, só local)
//   produtos/tst-em-questoes.pdf.enc                            (criptografado, vai para o Git)
// A chave fica em materiais-pagos/chave-produtos.txt e no Railway (PRODUTOS_CHAVE).
// Usa o Edge instalado no computador (sem baixar navegador).

import { chromium } from "playwright-core";
import { mkdir, readFile, writeFile, stat } from "fs/promises";
import { existsSync } from "fs";
import crypto from "crypto";
import path from "path";
import { pathToFileURL } from "url";

const raiz = path.resolve(import.meta.dirname, "..");
const pastaConteudo = path.join(raiz, "materiais-pagos", "tst-em-questoes");
const pastaSaida = path.join(pastaConteudo, "saida");
const arquivoChave = path.join(raiz, "materiais-pagos", "chave-produtos.txt");
const destinoCriptografado = path.join(raiz, "produtos", "tst-em-questoes.pdf.enc");

// PRODUTO_NRS=nr-01 gera uma prévia só com as NRs indicadas (não criptografa).
const ORDEM = process.env.PRODUTO_NRS ? process.env.PRODUTO_NRS.split(",") : ["nr-01", "nr-04", "nr-05", "nr-07", "nr-15", "nr-35"];
const PREVIA = Boolean(process.env.PRODUTO_NRS);
const LETRAS = ["A", "B", "C", "D", "E"];

const nrs = [];
for (const id of ORDEM) {
  const modulo = await import(pathToFileURL(path.join(pastaConteudo, `${id}.mjs`)).href);
  nrs.push({ id, ...modulo.default });
}
const arquivoNumeros = path.join(pastaConteudo, "numeros.mjs");
const numeros = existsSync(arquivoNumeros) ? (await import(pathToFileURL(arquivoNumeros).href)).default : [];

// Conferência do gabarito antes de gerar.
const erros = [];
for (const nr of nrs) {
  if (nr.questoes.length !== 10) erros.push(`${nr.numero}: ${nr.questoes.length} questões (esperado 10)`);
  nr.questoes.forEach((q, i) => {
    if (q.a.length !== 5) erros.push(`${nr.numero} Q${i + 1}: ${q.a.length} alternativas`);
    if (!LETRAS.includes(q.c)) erros.push(`${nr.numero} Q${i + 1}: gabarito inválido ${q.c}`);
  });
}
if (erros.length) {
  console.error("Conteúdo com problema:\n" + erros.join("\n"));
  process.exit(1);
}

const totalQuestoes = nrs.reduce((s, n) => s + n.questoes.length, 0);

// ---------- Montagem do HTML ----------
let pagina = 0;
const rodape = (rotulo) => {
  pagina += 1;
  return `<div class="rodape"><span class="marca">SST <b>Check</b> · TST em Questões</span><span>${rotulo} · Página ${pagina}</span></div>`;
};

function ramoHtml(r) {
  const classes = ["ramo", ...(r.estilo ? r.estilo.split(" ") : [])].join(" ");
  const estiloLista = r.colunas === 2 ? ' style="grid-template-columns: 1fr 1fr; column-gap: 5mm;"' : "";
  return `<div class="${classes}">
    <h3>${r.t}${r.i ? ` <em>${r.i}</em>` : ""}</h3>
    <ul${estiloLista}>${r.itens.map((x) => `<li>${x}</li>`).join("")}</ul>
  </div>`;
}

function paginaMapa(nr) {
  return `<section class="pagina">
  <h2><small>${nr.numero} · Mapa de revisão</small>${nr.titulo}</h2>
  <div class="centro"><strong>${nr.mapa.centro.titulo}</strong><span>${nr.mapa.centro.sub}</span></div>
  <div class="ramos">${nr.mapa.ramos.map(ramoHtml).join("")}</div>
  ${rodape(nr.numero)}
</section>`;
}

function paginaQuestoes(nr, inicio, fim) {
  const qs = nr.questoes.slice(inicio, fim);
  return `<section class="pagina">
  <h2><small>${nr.numero} · Questões ${inicio + 1} a ${fim}</small>${inicio === 0 ? "Teste o que você revisou" : "Continue sem consultar o mapa"}</h2>
  <p class="instrucao">Marque uma alternativa por questão. O gabarito comentado está na página seguinte às questões.</p>
  ${qs
    .map(
      (q, k) => `<div class="q">
    <p class="enunciado"><span>${inicio + k + 1}</span>${q.e}</p>
    <ol>${q.a.map((alt, j) => `<li><b>${LETRAS[j]})</b>${alt}</li>`).join("")}</ol>
  </div>`,
    )
    .join("")}
  ${rodape(nr.numero)}
</section>`;
}

function paginaGabarito(nr) {
  return `<section class="pagina">
  <h2><small>${nr.numero} · Gabarito comentado</small>Confira e volte ao item da norma</h2>
  <div class="gabarito-resumo">${nr.questoes.map((q, i) => `<span><b>${i + 1}</b>${q.c}</span>`).join("")}</div>
  ${nr.questoes
    .map(
      (q, i) => `<div class="g">
    <div class="letra">${q.c}<small>Questão ${i + 1}</small></div>
    <p>${q.g} <span class="item-nr">${nr.numero}, ${q.i}</span></p>
  </div>`,
    )
    .join("")}
  ${rodape(nr.numero)}
</section>`;
}

const PAGINAS_POR_NR = 4;
const PRIMEIRA_NR = 3; // capa = 1, como usar = 2
const inicioDe = (idx) => PRIMEIRA_NR + idx * PAGINAS_POR_NR;
const paginaNumeros = PRIMEIRA_NR + nrs.length * PAGINAS_POR_NR;

const capa = `<section class="pagina capa">
  <div class="faixa"></div>
  <span class="selo">Material de estudo · Concursos para TST</span>
  <h1>TST em <span>Questões</span></h1>
  <p class="sub">${nrs.length} Normas Regulamentadoras essenciais em mapas de revisão, com ${totalQuestoes} questões autorais e o item da norma em cada resposta.</p>
  <div class="itens">
    <div class="item"><span class="num">${nrs.length}</span>Mapas de revisão: ${nrs.map((n) => n.numero).join(", ")}</div>
    <div class="item"><span class="num">${totalQuestoes}</span>Questões autorais de múltipla escolha</div>
    <div class="item"><span class="num">✓</span>Gabarito comentado com o item da norma</div>
    <div class="item"><span class="num">#</span>Página final com os números para revisar</div>
  </div>
  <p class="fonte">Conteúdo conferido nos textos consolidados das NRs publicados pelo Ministério do Trabalho e Emprego no portal gov.br, consultados em dezembro de 2026: NR-01 (até a Portaria MTE nº 765/2025), NR-04 e NR-05 (até a Portaria MTP nº 4.219/2022), NR-07 (até a Portaria MTP nº 567/2022), NR-15 (até a Portaria MTE nº 2.021/2025) e NR-35 (até a Portaria MTE nº 1.259/2026). Este material não substitui o texto oficial publicado no Diário Oficial da União.<br /><br />Material de uso individual. É proibido reproduzir, revender ou compartilhar este arquivo (Lei nº 9.610/1998).</p>
  ${rodape("Capa")}
</section>`;

const comoUsar = `<section class="pagina">
  <h2><small>Antes de começar</small>Como usar este material</h2>
  <div class="passos">
    <div class="passo"><span>1</span><div><b>Leia o mapa da NR</b><p>Uma página por norma, com os prazos, os números, as responsabilidades e as pegadinhas. O número ao lado de cada bloco é o item da norma.</p></div></div>
    <div class="passo"><span>2</span><div><b>Resolva as 10 questões sem consultar</b><p>Marque a resposta antes de olhar o gabarito. Assim você descobre o que ainda não fixou.</p></div></div>
    <div class="passo"><span>3</span><div><b>Corrija e volte ao item da norma</b><p>Cada comentário indica o item exato. Nos erros, releia o item no texto oficial e refaça a questão alguns dias depois.</p></div></div>
    <div class="passo"><span>4</span><div><b>Feche com a revisão de números</b><p>A página ${paginaNumeros} reúne os prazos e valores das ${nrs.length} normas em um só lugar, para revisar na véspera.</p></div></div>
  </div>
  <h3 class="sumario-titulo">Sumário</h3>
  <div class="sumario">
    ${nrs
      .map(
        (n, idx) => `<div><span><b>${n.numero}</b> · ${n.titulo}</span><i>${inicioDe(idx)}</i></div>`,
      )
      .join("")}
    <div><span><b>Revisão</b> · Os números das ${nrs.length} NRs em uma página</span><i>${paginaNumeros}</i></div>
  </div>
  ${rodape("Como usar")}
</section>`;

// A capa e o "como usar" já consumiram as páginas 1 e 2 no rodapé acima.
const corpoNrs = nrs
  .map((nr) => [paginaMapa(nr), paginaQuestoes(nr, 0, 5), paginaQuestoes(nr, 5, 10), paginaGabarito(nr)].join("\n"))
  .join("\n");

const paginaRevisao = `<section class="pagina">
  <h2><small>Revisão final</small>Os números das ${nrs.length} NRs em uma página</h2>
  <div class="numeros">
    ${numeros
      .map(
        (bloco) => `<div class="bloco-num">
      <h3>${bloco.nr}</h3>
      <ul>${bloco.itens.map(([valor, texto]) => `<li><b>${valor}</b><span>${texto}</span></li>`).join("")}</ul>
    </div>`,
      )
      .join("")}
  </div>
  <div class="fim">
    <strong>Achou algum erro ou ficou com dúvida?</strong>
    <p>Fale com a gente pelo Instagram <b>@sstcheck</b>. As NRs mudam com frequência; confira sempre a redação vigente no portal gov.br antes da prova.</p>
  </div>
  ${rodape("Revisão")}
</section>`;

const css = await readFile(path.join(import.meta.dirname, "produto.css"), "utf8");
const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<title>TST em Questões | SST Check</title>
<style>${css}</style>
</head>
<body>
${capa}
${comoUsar}
${corpoNrs}
${paginaRevisao}
</body>
</html>`;

await mkdir(pastaSaida, { recursive: true });
const arquivoHtml = path.join(pastaSaida, "tst-em-questoes.html");
const arquivoPdf = path.join(pastaSaida, "tst-em-questoes.pdf");
await writeFile(arquivoHtml, html, "utf8");

// ---------- PDF ----------
const navegador = await chromium.launch({ channel: "msedge", headless: true });
let estouros = [];
let totalPaginas = 0;
try {
  const p = await navegador.newPage();
  await p.goto(pathToFileURL(arquivoHtml).href, { waitUntil: "load" });
  // Conteúdo que passa do limite útil da página (acima do rodapé) é cortado no PDF.
  estouros = await p.$$eval("section.pagina", (secoes) =>
    secoes
      .map((s, i) => {
        const caixa = s.getBoundingClientRect();
        const limite = caixa.top + caixa.height - (16 / 25.4) * 96; // 16 mm de margem inferior
        let maior = 0;
        s.querySelectorAll(":scope > *:not(.rodape)").forEach((el) => {
          maior = Math.max(maior, el.getBoundingClientRect().bottom);
        });
        return maior > limite + 1 ? `página ${i + 1}: passou ${((maior - limite) * 25.4 / 96).toFixed(1)} mm` : null;
      })
      .filter(Boolean),
  );
  totalPaginas = await p.$$eval("section.pagina", (s) => s.length);
  await p.pdf({ path: arquivoPdf, format: "A4", printBackground: true, preferCSSPageSize: true });
  if (process.argv.includes("--previa")) {
    await p.setViewportSize({ width: 794, height: 1123 });
    const secoes = await p.$$("section.pagina");
    for (let i = 0; i < secoes.length; i++) {
      await secoes[i].screenshot({ path: path.join(pastaSaida, `pag-${String(i + 1).padStart(2, "0")}.png`) });
    }
  }
} finally {
  await navegador.close();
}

const { size } = await stat(arquivoPdf);
console.log(`PDF: ${totalPaginas} páginas, ${(size / 1024).toFixed(0)} KB, ${totalQuestoes} questões`);
if (estouros.length) {
  console.error("Conteúdo cortado:\n" + estouros.join("\n"));
  process.exit(2);
}

if (PREVIA) {
  console.log("Prévia gerada (sem criptografia).");
  process.exit(0);
}

// ---------- Criptografia (AES-256-GCM) ----------
if (!existsSync(arquivoChave)) {
  await writeFile(arquivoChave, crypto.randomBytes(32).toString("hex"), "utf8");
  console.log("Chave nova criada em materiais-pagos/chave-produtos.txt. Cadastre-a no Railway como PRODUTOS_CHAVE.");
}
const chave = Buffer.from((await readFile(arquivoChave, "utf8")).trim(), "hex");
if (chave.length !== 32) throw new Error("Chave inválida em materiais-pagos/chave-produtos.txt");
const iv = crypto.randomBytes(12);
const cifra = crypto.createCipheriv("aes-256-gcm", chave, iv);
const conteudo = Buffer.concat([cifra.update(await readFile(arquivoPdf)), cifra.final()]);
await mkdir(path.dirname(destinoCriptografado), { recursive: true });
await writeFile(destinoCriptografado, Buffer.concat([Buffer.from("SSTC1"), iv, cifra.getAuthTag(), conteudo]));
console.log(`Criptografado: produtos/${path.basename(destinoCriptografado)}`);
