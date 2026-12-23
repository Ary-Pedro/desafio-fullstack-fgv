import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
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
