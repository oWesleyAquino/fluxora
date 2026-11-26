import { defineConfig } from "@playwright/test";

// Deliberately no webServer: this configuration must exercise the hosted demo.
export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: ["demo.spec.ts", "final-audit.spec.ts", "post-deploy.spec.ts"],
  grep: /login público|login inválido|visitante alterna|URLs diretas|links oferecidos|pós-deploy|drawer: seleção|sidebar recolhida|movimento reduzido|tema .*hidratação/,
  workers: 2,
  timeout: 60_000,
  use: {
    baseURL: "https://fluxora-alpha.vercel.app",
    browserName: "chromium",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
});
