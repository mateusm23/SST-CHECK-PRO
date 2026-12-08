// Ponto de entrada da função serverless na Vercel.
// O build (npm run build) gera dist/vercel-handler.cjs a partir de server/vercel.ts.
import mod from "../dist/vercel-handler.cjs";

export default mod.default ?? mod;
