import { defineConfig, devices } from "@playwright/test";

const API = "http://localhost:5080";
const WEB = "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e/testes",
  globalSetup: "./e2e/support/global-setup.ts",
  fullyParallel: false,
  workers: 3,
  // Localmente, cada tela é compilada no primeiro acesso, o que pode passar dos 30 segundos padrão.
  timeout: 60_000,
  // Na pipeline, o teste que falha é repetido uma vez. Localmente, não.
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
      // Na pipeline, testa o build que acabou de ser gerado. Localmente, usa o servidor de desenvolvimento.
      command: `npm run ${process.env.CI ? "start" : "dev"} -- --port 3000`,
      cwd: __dirname,
      url: WEB,
      reuseExistingServer: false,
      timeout: 180_000,
      env: { NEXT_PUBLIC_API_URL: API },
    },
  ],
});
