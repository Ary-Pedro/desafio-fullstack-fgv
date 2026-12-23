import { defineConfig, devices } from "@playwright/test";

const API = "http://localhost:5080";
const WEB = "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e/testes",
  globalSetup: "./e2e/support/global-setup.ts",
  fullyParallel: false,
  workers: 3,
  // O servidor de desenvolvimento compila cada tela no primeiro acesso, o que pode passar de 30 s numa máquina fria.
  timeout: 60_000,
  // No CI, o teste que falha é repetido uma vez; localmente, nenhuma.
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: WEB,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "dotnet run --project ../api/Vendas.Api/Vendas.Api.csproj --no-launch-profile -- --urls http://localhost:5080",
      cwd: __dirname,
      url: `${API}/health`,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        ASPNETCORE_ENVIRONMENT: "Development",
        ConnectionStrings__Vendas:
          "Server=(localdb)\\MSSQLLocalDB;Database=VendasE2E;Integrated Security=true;TrustServerCertificate=true;Connect Timeout=60",
        Banco__CriarAoIniciar: "false",
      },
    },
    {
      command: "npm run dev -- --port 3000",
      cwd: __dirname,
      url: WEB,
      reuseExistingServer: false,
      timeout: 180_000,
      env: { NEXT_PUBLIC_API_URL: API },
    },
  ],
});
