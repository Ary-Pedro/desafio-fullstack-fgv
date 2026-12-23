import type { NextConfig } from "next";

// A Vercel define a variável VERCEL em todo build. Sem o endereço da API, o site publicado procuraria a API no computador de quem o abre.
if (process.env.VERCEL && !process.env.NEXT_PUBLIC_API_URL) {
  throw new Error("Defina NEXT_PUBLIC_API_URL com o endereço da API antes de publicar.");
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Só o Dockerfile define BUILD_DOCKER. Neste modo, o Next separa em uma pasta apenas os arquivos que o site usa para rodar.
  output: process.env.BUILD_DOCKER ? "standalone" : undefined,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
      ],
    },
  ],
  // Estas duas opções impedem o Next de criar arquivos extras na pasta do projeto ao rodar em desenvolvimento.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  // Processa o Tailwind direto no Turbopack, sem precisar do PostCSS.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
