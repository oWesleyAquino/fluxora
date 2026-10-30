import { test as base, expect, type Page } from "@playwright/test";

const test = base.extend<{ runtimeErrors: void }>({
  runtimeErrors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await use();
    expect(errors, "No runtime or hydration errors").toEqual([]);
  }, { auto: true }],
});

const profiles = [
  { email: "visitante", password: "visita123", role: "visitor", path: "/demo", heading: "Como você quer conhecer o Fluxora?" },
  { email: "medico", password: "medico123", role: "doctor", path: "/workspace/medico", heading: "Minha rotina clínica" },
  { email: "secretaria", password: "secretaria123", role: "reception", path: "/workspace/recepcao", heading: "Rotina da recepção" },
  { email: "financeiro", password: "financeiro123", role: "finance", path: "/workspace/financeiro", heading: "Resumo financeiro" },
  { email: "paciente", password: "paciente123", role: "patient", path: "/portal/paciente", heading: "Olá, Ana" },
];

async function login(page: Page, profile: (typeof profiles)[number]) {
  await page.goto("/login");
  await page.getByLabel("E-mail", { exact: true }).fill(`${profile.email}@crmfluxora.com`);
  await page.getByLabel("Senha", { exact: true }).fill(profile.password);
  await page.getByRole("button", { name: "Entrar na demonstração", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${profile.path}$`));
  await expect(page.getByRole("heading", { name: profile.heading, exact: true })).toBeVisible();
}

for (const profile of profiles) {
  test(`login público: ${profile.role}`, async ({ page }) => {
    await login(page, profile);
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("fluxora-demo-role"))).toBe(profile.role);
    await page.reload();
    await expect(page.getByRole("heading", { name: profile.heading, exact: true })).toBeVisible();
    if (["reception", "finance"].includes(profile.role)) {
      await expect(page.getByLabel("Prontuários: indisponível nesta etapa")).toHaveCount(0);
      if (profile.role === "finance") await expect(page.locator(".appointment-trigger")).toHaveCount(0);
    }
  });
}

test("login inválido preserva entradas e informa erro", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-mail", { exact: true }).fill("medico@crmfluxora.com");
  await page.getByLabel("Senha", { exact: true }).fill("incorreta");
  await page.getByRole("button", { name: "Entrar na demonstração", exact: true }).click();
  await expect(page.locator(".login-error")).toContainText("Confira o e-mail e a senha");
  await expect(page.getByLabel("E-mail", { exact: true })).toHaveValue("medico@crmfluxora.com");
  await expect(page).toHaveURL(/\/login$/);
});

test("visitante alterna quatro experiências, reinicia e isola sessões", async ({ page }) => {
  await login(page, profiles[0]);
  const names = ["Médico", "Recepção", "Financeiro", "Paciente"];
  for (const [index, name] of names.entries()) {
    await page.getByRole("button", { name: new RegExp(name) }).click();
    await expect(page).toHaveURL(new RegExp(`${profiles[index + 1].path}$`));
    const switcher = page.getByRole("link", { name: /Trocar perfil|Trocar experiência/ });
    await switcher.click();
    await expect(page).toHaveURL(/\/demo$/);
  }
  await page.getByRole("button", { name: /Médico/ }).click();
  await expect(page).toHaveURL(/\/workspace\/medico$/);
  const other = await page.context().newPage();
  try {
    await other.goto("/demo");
    expect(await other.evaluate(() => sessionStorage.getItem("fluxora-demo-role"))).toBeNull();
    await other.getByRole("button", { name: /Financeiro/ }).click();
    await expect(other).toHaveURL(/\/workspace\/financeiro$/);
    expect(await page.evaluate(() => sessionStorage.getItem("fluxora-demo-role"))).toBe("doctor");
  } finally { await other.close(); }

  await page.getByRole("button", { name: "Recolher navegação", exact: true }).click();
  await page.getByRole("button", { name: "Reiniciar demonstração", exact: true }).click();
  await expect(page).toHaveURL(/\/demo$/);
  expect(await page.evaluate(() => sessionStorage.getItem("fluxora-demo-role"))).toBe("visitor");

  await page.getByRole("button", { name: /Médico/ }).click();
  await expect(page).toHaveURL(/\/workspace\/medico$/);
  await expect(page.getByRole("button", { name: "Recolher navegação", exact: true })).toBeVisible();
  await expect(page.locator(".appointment-trigger[aria-expanded=true]")).toHaveCount(0);
});

test("sidebar recolhida mantém nomes e tooltips acessíveis", async ({ page }) => {
  await page.goto("/workspace/medico");
  await page.getByRole("button", { name: "Recolher navegação", exact: true }).click();
  await expect(page.locator(".workspace-sidebar")).toHaveClass(/is-collapsed/);
  const agenda = page.locator("aside").getByRole("link", { name: "Agenda", exact: true });
  await agenda.focus();
  await expect(page.getByRole("tooltip")).toHaveText("Agenda");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await page.getByRole("button", { name: "Expandir navegação", exact: true }).click();
  await expect(page.locator(".workspace-sidebar")).not.toHaveClass(/is-collapsed/);
  await expect(page.locator("aside a")).toHaveCount(8);
  await expect(page.locator("aside").getByRole("link", { name: "Prontuários", exact: true })).toBeVisible();
});

test("drawer: seleção, teclado, contenção e retorno de foco, botão e overlay", async ({ page }) => {
  await page.goto("/workspace/medico");
  const trigger = page.getByRole("button", { name: /09:30.*Ana Martins/ });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Agendamento", exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Ana Martins");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(dialog.getByRole("button", { name: "Fechar painel" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("link", { name: "Abrir atendimento", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Fechar painel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await dialog.getByRole("button", { name: "Fechar painel" }).click();
  await expect(dialog).not.toBeVisible();
  await trigger.click();
  await page.mouse.click(10, 300);
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await page.getByRole("button", { name: /10:15.*Carlos Oliveira/ }).click();
  await expect(dialog).toContainText("Carlos Oliveira");
});

test("gráfico: valores por hover, foco e Escape", async ({ page }) => {
  await page.goto("/workspace/medico");
  const day = page.getByRole("group", { name: "Quarta: 7 consultas", exact: true });
  await day.hover();
  await expect(page.getByRole("tooltip")).toHaveText("Qua: 7 consultas · 28/10/2026");
  await page.getByRole("tooltip").hover();
  await expect(page.getByRole("tooltip")).toBeVisible();
  await page.mouse.move(0, 0);
  await day.focus();
  await expect(day).toHaveAttribute("aria-describedby", /.+/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
});

for (const theme of ["light", "dark", "system"]) {
  test(`tema ${theme}: hidratação, alternância e persistência`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.addInitScript((theme) => {
      if (!localStorage.getItem("theme")) localStorage.setItem("theme", theme);
    }, theme);
    await page.goto("/login");
    const dark = theme !== "light";
    await expect(page.locator("html")).toHaveClass(dark ? /dark/ : /light/);
    await page.getByRole("button", { name: dark ? "Ativar tema claro" : "Ativar tema escuro", exact: true }).click();
    await expect(page.locator("html")).toHaveClass(dark ? /light/ : /dark/);
    await page.reload();
    await expect(page.getByRole("button", { name: dark ? "Ativar tema escuro" : "Ativar tema claro", exact: true })).toBeVisible();
    await page.getByRole("button", { name: dark ? "Ativar tema escuro" : "Ativar tema claro", exact: true }).click();
    await expect(page.locator("html")).toHaveClass(dark ? /dark/ : /light/);
  });
}

test("armazenamento bloqueado informa indisponibilidade", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "sessionStorage", {
    get() { throw new DOMException("Storage disabled", "SecurityError"); },
  }));
  await page.goto("/login");
  await page.getByRole("button", { name: "Preencher", exact: true }).click();
  await page.getByRole("button", { name: "Entrar na demonstração", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText(/O navegador bloqueou o armazenamento/).first()).toBeVisible();
});

for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 1024, height: 768 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 320, height: 720 }]) {
  test(`layout ${viewport.width}px: cinco destinos sem overflow`, async ({ page }) => {
    await page.setViewportSize(viewport);
    for (const profile of profiles) {
      await page.goto(profile.path);
      await expect(page.getByRole("heading", { name: profile.heading, exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
    if (viewport.width <= 760) {
      await page.goto("/workspace/medico");
      await expect(page.locator(".workspace-sidebar")).not.toBeVisible();
      const menu = page.getByRole("button", { name: "Abrir navegação", exact: true });
      await menu.click();
      const drawer = page.getByRole("dialog", { name: "Navegação", exact: true });
      await expect(drawer).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(drawer).not.toBeVisible();
      await expect(menu).toBeFocused();
    }
    await page.goto("/workspace/medico");
    await page.screenshot({ path: `test-results/layout-${viewport.width}.png`, fullPage: true, animations: "disabled" });
  });
}

test("movimento reduzido desativa animações e mantém drawer funcional", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/workspace/medico");
  const duration = await page.locator(".week-bar").first().evaluate((bar) => getComputedStyle(bar).animationDuration);
  expect(parseFloat(duration)).toBeLessThan(0.001);
  await page.locator(".appointment-trigger").first().click();
  await expect(page.getByRole("dialog", { name: "Agendamento", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
});

test("acesso direto mantém identidade e navegação da experiência visitada", async ({ page }) => {
  await login(page, profiles[1]);
  await page.goto("/workspace/recepcao");
  await expect(page.locator("aside .profile-copy")).toContainText("Marina Costa");
  await page.goto("/portal/paciente");
  await expect(page.locator(".portal-user-name")).toHaveText("Ana Martins");
  const reset = page.getByRole("button", { name: "Reiniciar demonstração", exact: true });
  await reset.hover();
  const trigger = await reset.boundingBox();
  const tooltip = await page.getByRole("tooltip").boundingBox();
  expect(tooltip!.y).toBeGreaterThanOrEqual(trigger!.y + trigger!.height);
  await reset.click();
  await expect(page).toHaveURL(/\/demo$/);
});

test("mobile escuro: toque no gráfico, drawer e redimensionamento do menu", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: "dark" });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.goto("http://127.0.0.1:3100/workspace/medico");
    await expect(page.locator("html")).toHaveClass(/dark/);
    const day = page.getByRole("group", { name: "Segunda: 5 consultas", exact: true });
    await day.scrollIntoViewIfNeeded();
    await day.tap();
    await expect(page.getByRole("tooltip")).toHaveText("Seg: 5 consultas · 26/10/2026");
    await page.getByRole("button", { name: /09:30.*Ana Martins/ }).tap();
    const appointment = page.getByRole("dialog", { name: "Agendamento", exact: true });
    await expect(appointment).toBeVisible();
    await page.screenshot({ path: "test-results/mobile-drawer-dark.png", animations: "disabled" });
    await appointment.getByRole("button", { name: "Fechar painel", exact: true }).tap();
    await page.getByRole("button", { name: "Abrir navegação", exact: true }).tap();
    const menu = page.getByRole("dialog", { name: "Navegação", exact: true });
    await expect(menu).toBeVisible();
    await page.screenshot({ path: "test-results/mobile-navigation-dark.png", animations: "disabled" });
    await page.mouse.click(380, 300);
    await expect(menu).not.toBeVisible();
    await page.getByRole("button", { name: "Abrir navegação", exact: true }).tap();
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(menu).not.toBeVisible();
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
    await page.screenshot({ path: "test-results/desktop-dark.png", animations: "disabled", fullPage: true });
    await page.goto("http://127.0.0.1:3100/portal/paciente");
    await page.setViewportSize({ width: 320, height: 720 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: "test-results/portal-dark-320.png", animations: "disabled", fullPage: true });
    expect(errors).toEqual([]);
  } finally { await context.close(); }
});


