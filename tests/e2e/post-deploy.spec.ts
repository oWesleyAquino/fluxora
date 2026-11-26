import { test, expect } from "@playwright/test";

for (const width of [1440, 768, 390]) {
  test(`pós-deploy: módulos e recarga ${width}px`, async ({ page }, info) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    const routes = [
      ["medico", "medico123", "/workspace/medico", "/workspace/medico/agenda", "/workspace/medico/pacientes", "/workspace/medico/atendimentos/apt-002", "/workspace/medico/projetos/project-centro", "/workspace/medico/configuracoes/permissoes"],
      ["secretaria", "secretaria123", "/workspace/recepcao", "/workspace/recepcao/agenda", "/workspace/recepcao/pacientes"],
      ["financeiro", "financeiro123", "/workspace/financeiro", "/workspace/financeiro/financeiro/cobrancas", "/workspace/financeiro/pacientes", "/workspace/financeiro/projetos"],
      ["paciente", "paciente123", "/portal/paciente", "/portal/paciente/consultas", "/portal/paciente/financeiro"],
    ];
    for (const [account, password, home, ...paths] of routes) {
      await page.goto("/login");
      await page.getByLabel("E-mail", { exact: true }).fill(`${account}@crmfluxora.com`);
      await page.getByLabel("Senha", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Entrar na demonstração", exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${home}$`));
      if (account === "medico" && width === 390) {
        const menu = page.getByRole("button", { name: "Abrir navegação", exact: true });
        await menu.click();
        await expect(page.getByRole("dialog", { name: "Navegação", exact: true })).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(menu).toBeFocused();
      }
      for (const path of [home, ...paths]) {
        const response = await page.goto(path);
        expect(response?.status(), path).toBe(200);
        await expect(page.locator("main h1").first()).toBeVisible();
        await page.reload();
        await expect(page.locator("main h1").first()).toBeVisible();
        await expect(page.locator("main")).not.toContainText("Área indisponível neste perfil");
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
        if (path.endsWith("project-centro")) {
          await page.getByRole("button", { name: "Configurar agendas da unidade", exact: true }).click();
          await expect(page.getByRole("dialog", { name: "Detalhes da tarefa", exact: true })).toBeVisible();
          await page.keyboard.press("Escape");
          await expect(page.getByRole("dialog")).toHaveCount(0);
        }
        const screenshot = info.outputPath(`${account}-${path.split("/").pop()}-${width}.png`);
        await page.screenshot({ path: screenshot, fullPage: true });
        await info.attach(`${account}-${path.split("/").pop()}-${width}`, { path: screenshot, contentType: "image/png" });
      }
    }
    expect(errors).toEqual([]);
  });
}

test("pós-deploy: restrições clínicas e administrativas dos perfis", async ({ page }) => {
  for (const [account, password] of [["secretaria", "secretaria123"], ["financeiro", "financeiro123"], ["paciente", "paciente123"]]) {
    await page.goto("/login");
    await page.getByLabel("E-mail", { exact: true }).fill(`${account}@crmfluxora.com`);
    await page.getByLabel("Senha", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Entrar na demonstração", exact: true }).click();
    await expect(page).not.toHaveURL(/\/login$/);
    await page.goto("/workspace/medico/atendimentos/apt-002");
    await expect(page.getByRole("heading", { name: "Acesso clínico indisponível", exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Acesso clínico indisponível", exact: true })).toBeVisible();
    await page.goto("/workspace/medico/configuracoes/permissoes");
    await expect(page.getByRole("heading", { name: "Gestão indisponível neste perfil", exact: true })).toBeVisible();
  }
});

test("pós-deploy: endereço financeiro canônico e URL inexistente", async ({ request }) => {
  expect((await request.get("/demo/financeiro")).status()).toBe(404);
  expect((await request.get("/workspace/financeiro")).status()).toBe(200);
});

test("validação local: português, foco e recuperação pelo preenchimento", async ({ page }) => {
  await page.goto("/login");
  const email = page.getByLabel("E-mail", { exact: true });
  const password = page.getByLabel("Senha", { exact: true });
  const submit = page.getByRole("button", { name: "Entrar na demonstração", exact: true });
  await submit.click();
  await expect(email).toBeFocused();
  expect(await email.evaluate((e: HTMLInputElement) => e.validationMessage)).toBe("Informe o e-mail da conta demonstrativa.");
  await email.fill("invalido");
  await submit.click();
  expect(await email.evaluate((e: HTMLInputElement) => e.validationMessage)).toContain("Informe um e-mail válido");
  await email.fill("visitante@crmfluxora.com");
  await submit.click();
  await expect(password).toBeFocused();
  expect(await password.evaluate((e: HTMLInputElement) => e.validationMessage)).toBe("Informe a senha da conta demonstrativa.");
  await page.getByRole("button", { name: "Preencher", exact: true }).click();
  await submit.click();
  await expect(page).toHaveURL(/\/demo$/);
});
