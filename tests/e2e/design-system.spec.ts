import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const screenshots = resolve("../../02 - Projetos/Design System Fluxora e Pets/evidencias/depois");
async function enter(page: Page) {
  await page.goto("/demo");
  await page.getByRole("button", { name: /Médico/ }).click();
  await expect(page).toHaveURL(/workspace\/medico$/);
  await expect(page.getByRole("heading", { name: "Minha rotina clínica", exact: true })).toBeVisible();
}

test("design system: contexto da rota, sidebar e foco no mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enter(page);
  await expect(page.getByRole("navigation", { name: "Localização na aplicação" })).toContainText("Visão geral");
  const button = page.getByRole("button", { name: "Abrir navegação", exact: true });
  await button.click();
  const dialog = page.getByRole("dialog", { name: "Navegação", exact: true });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await page.goto("/workspace/medico/agenda");
  await expect(page.getByRole("navigation", { name: "Localização na aplicação" })).toContainText("Agenda");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("design system: foundations, contraste e redução de movimento", async ({ page }) => {
  await enter(page);
  for (const theme of ["light", "dark"]) {
    await page.evaluate(theme => { localStorage.setItem("theme", theme); }, theme);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(theme === "dark" ? /dark/ : /light/);
    const foundations = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      return { color: root.getPropertyValue("--primary").trim(), space: root.getPropertyValue("--space-6").trim(), radius: root.getPropertyValue("--radius-card").trim() };
    });
    expect(foundations).toEqual({ color: theme === "dark" ? "#8d85ff" : "#6258e8", space: "24px", radius: "12px" });
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  const duration = await page.locator(".button").first().evaluate(el => getComputedStyle(el).transitionDuration);
  expect(duration.split(",").every(item => parseFloat(item) <= .01)).toBe(true);
});

for (const [width, theme] of [[390, "light"], [390, "dark"], [1440, "light"], [1440, "dark"]] as const) {
  test(`design system: revisão de telas ${width}px ${theme}`, async ({ page }) => {
    test.setTimeout(90_000);
    mkdirSync(screenshots, { recursive: true });
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(theme => localStorage.setItem("theme", theme), theme);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await enter(page);
    for (const [name, path] of [
      ["painel", "/workspace/medico"],
      ["agenda", "/workspace/medico/agenda"],
      ["pacientes", "/workspace/medico/pacientes"],
      ["kanban", "/workspace/medico/projetos/project-centro"],
      ["financeiro", "/workspace/medico/financeiro/cobrancas"],
      ["configuracoes", "/workspace/medico/configuracoes"],
    ]) {
      await page.goto(path);
      await expect(page.locator("main h1").first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
      await page.evaluate(() => document.fonts.ready);
      await page.mouse.move(0, 0);
      await page.screenshot({ path: resolve(screenshots, `fluxora-${name}-${width}-${theme}.png`), fullPage: true, animations: "disabled" });
    }
    expect(errors).toEqual([]);
  });
}
