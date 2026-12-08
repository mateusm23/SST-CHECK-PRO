# Estado do projeto: SST Check Pro

Atualizado em 07/12/2026. Leia este arquivo primeiro em toda sessão.

## Onde está

- Código: `C:\dev\SST-CHECK-PRO` (fora do OneDrive), repositório `mateusm23/SST-CHECK-PRO`.
- Branch de trabalho: `vercel` (adaptação para a Vercel). A `main` ainda é a versão do Railway.
- Domínio: `www.sstcheckpro.com.br`. Hoje aponta (CNAME) para o Railway, que responde "Application not found". O site está fora do ar.

## Pilha

Express + React (Vite) + Drizzle + Postgres. Login Google (passport) e login de admin por e-mail e senha. Stripe para planos pagos. Gemini para plano de ação por IA. Fotos e logo em base64 dentro do banco.

## O que foi feito em 07/12/2026

1. `server/app.ts` monta o app sem escutar porta. `server/index.ts` (servidor tradicional) e `server/vercel.ts` (função serverless) usam o mesmo app.
2. `api/index.js` + `vercel.json`: front estático em `dist/public`, `/api/*` vai para a função, região `gru1` (São Paulo).
3. Sessão usa o mesmo pool do banco e não cria tabela sozinha. A tabela `sessions` vem do schema (`npm run db:push`).
4. Fotos comprimidas no navegador (1280 px, JPEG): de 3 a 8 MB para cerca de 200 KB. A Vercel limita cada envio a 4,5 MB.
5. Log da API sem o corpo da resposta (antes gravava foto e dado do usuário no log).
6. Erro do Express não derruba mais o processo (`throw err` removido).
7. Testado localmente simulando a Vercel com Postgres temporário: páginas, planos, checklists de NR, login admin, criar e salvar inspeção com 10 fotos (2,5 MB).

## Variáveis de ambiente (Vercel → Settings → Environment Variables)

| Variável | Obrigatória | De onde vem |
|---|---|---|
| `DATABASE_URL` | Sim | Criada sozinha ao ligar o Postgres (Neon) na aba Storage |
| `SESSION_SECRET` | Sim | Gerar: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Sim, para login Google | Google Cloud Console → Credenciais |
| `STRIPE_SECRET_KEY` / `STRIPE_PUBLISHABLE_KEY` | Sim, para planos pagos | Stripe → Developers → API keys |
| `STRIPE_WEBHOOK_SECRET` | Sim, para planos pagos | Stripe → Webhooks, endpoint `https://www.sstcheckpro.com.br/api/stripe/webhook` |
| `STRIPE_PROFESSIONAL_PRICE_ID` / `STRIPE_BUSINESS_PRICE_ID` | Sim, para planos pagos | Stripe → Products |
| `GEMINI_API_KEY` | Não | Google AI Studio (sem ela, o plano de ação por IA não funciona) |
| `ADMIN_TEST_EMAIL` / `ADMIN_TEST_PASSWORD` | Não | Login de admin sem Google. Senha forte |
| `VIP_EMAILS` | Não | E-mails com acesso ilimitado, separados por vírgula |

## O que falta (precisa do Mateus)

1. Logar a Vercel CLI nesta máquina (`npx vercel login`). O token antigo expirou.
2. Dizer se o banco antigo do Railway ainda existe e se tem usuário ou laudo para migrar.
3. Passar as chaves do Google OAuth e do Stripe (ou exportar as variáveis do Railway).
4. No Google Cloud Console, conferir que o URI de redirecionamento `https://www.sstcheckpro.com.br/api/auth/google/callback` está autorizado.
5. Trocar o DNS: onde o domínio está registrado, apontar `www` para a Vercel (o valor aparece em Vercel → Domains).
6. Trocar a senha do banco antigo do Railway (ou apagá-lo): um `.env` com a senha foi commitado em 26/12/2025 e segue no histórico público do GitHub.

## Depois que a Vercel estiver logada (roteiro da IA)

1. `npx vercel link --yes --project sst-check-pro`
2. Criar o Postgres na aba Storage do projeto e rodar `npx vercel env pull .env.local`.
3. `node --env-file=.env.local node_modules/drizzle-kit/bin.cjs push` para criar as tabelas.
4. Cadastrar as variáveis da tabela acima.
5. `npx vercel deploy --prod --yes` e conferir `/api/health` com 200.
6. Conferir que a proteção de login da Vercel não bloqueia o site público.
7. `npx vercel domains add www.sstcheckpro.com.br` (nunca `vercel alias set`).

## Próximas melhorias, sem urgência

- Fotos no Vercel Blob em vez de base64 no banco. Hoje cada salvar manda todas as fotos de novo; com mais de 20 fotos numa inspeção pode passar de 4,5 MB.
- Bundle do front tem 2,2 MB: dividir por página para a landing abrir mais rápido no celular (quem vem do Instagram).
- Repositório público com histórico de `.env`: avaliar tornar privado.
