import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { initialClinicData } from "../../src/lib/clinic/fixtures";
import { isClinicData } from "../../src/lib/clinic/operations";

const accounts = [
  ["visitante", "visita123", "/demo"], ["medico", "medico123", "/workspace/medico"],
  ["secretaria", "secretaria123", "/workspace/recepcao"], ["financeiro", "financeiro123", "/workspace/financeiro"],
  ["paciente", "paciente123", "/portal/paciente"],
] as const;
async function login(page: Page, index: number) {
  const [name, password, destination] = accounts[index];
  await page.goto("/login");
  await page.getByLabel("E-mail", { exact: true }).fill(`${name}@crmfluxora.com`);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar na demonstração", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${destination}$`));
}
for (let index = 0; index < accounts.length; index++) test(`auditoria: saída e retomada ${accounts[index][0]}`, async ({ page }) => {
  await login(page, index);
  await page.getByRole("button", { name: "Sair da demonstração", exact: true }).first().click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/workspace/recepcao/agenda");
  await expect(page.getByRole("heading", { name: "Sessão demonstrativa encerrada" })).toBeVisible();
  await expect(page.locator(".appointment-trigger")).toHaveCount(0);
  await login(page, index);
  expect(await page.evaluate(() => sessionStorage.getItem("fluxora-demo-ended"))).toBeNull();
});
test("auditoria: URLs diretas não ampliam leitura administrativa ou portal", async ({ page }) => {
  for (const index of [3, 4]) {
    await login(page, index);
    await page.goto("/workspace/recepcao/agenda");
    await expect(page.getByRole("heading", { name: "Área indisponível neste perfil" })).toBeVisible();
    await expect(page.locator(".appointment-trigger")).toHaveCount(0);
    await page.goto("/workspace/recepcao/pacientes");
    await expect(page.getByRole("heading", { name: "Área indisponível neste perfil" })).toBeVisible();
  }
  await page.goto("/workspace/recepcao/pacientes");
  await expect(page.getByRole("heading", { name: "Área indisponível neste perfil" })).toBeVisible();
  await login(page, 2);
  await page.goto("/portal/paciente");
  await expect(page.locator("main").getByRole("alert")).toContainText("Portal indisponível");
  await expect(page.getByRole("heading", { name: "Olá, Ana" })).toHaveCount(0);
});
test("auditoria: integridade rejeita referências quebradas sem alterar seed", () => {
  expect(isClinicData(initialClinicData)).toBe(true);
  for (const field of ["patientId", "professionalId", "serviceId", "unitId", "roomId"] as const) {
    const copy = structuredClone(initialClinicData);
    copy.appointments[0][field] = "missing-reference";
    expect(isClinicData(copy), field).toBe(false);
  }
  const copy = structuredClone(initialClinicData);
  copy.appointments.push(copy.appointments[0]);
  expect(isClinicData(copy)).toBe(false);
  expect(isClinicData(initialClinicData)).toBe(true);
});

const sizes = [[1920,1080],[1440,900],[1280,800],[1024,768],[768,1024],[390,844],[375,812]];
const routes = [
  ["painel", "/workspace/medico"], ["agenda", "/workspace/recepcao/agenda"],
  ["pacientes", "/workspace/recepcao/pacientes"], ["financeiro", "/workspace/financeiro/financeiro"],
  ["kanban", "/workspace/medico/projetos/project-centro"], ["gestao", "/workspace/medico/gestao"],
  ["permissoes", "/workspace/medico/configuracoes/permissoes"], ["portal", "/portal/paciente"],
] as const;
for (const [width, height] of sizes) for (const theme of ["light", "dark"]) test(`auditoria: interfaces ${width}x${height} ${theme}`, async ({ page }, info) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width, height });
  await page.addInitScript(theme => localStorage.setItem("theme", theme), theme);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto("/login");
  const metrics = [];
  for (const [name, path] of routes) {
    const account = name === "agenda" || name === "pacientes" ? 2 : name === "financeiro" ? 3 : name === "portal" ? 4 : 1;
    await login(page, account);
    await page.goto(path);
    await expect(page.locator("main h1").first()).toBeVisible();
    if (name === "kanban") await page.getByRole("button", { name: "Kanban", exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path}: overflow`).toBe(true);
    expect(await page.locator("main a[href]").evaluateAll(links => links.every(link => !["#", ""].includes(link.getAttribute("href") ?? "")))).toBe(true);
    metrics.push(await page.evaluate(() => ({ path: location.pathname, domContentLoadedMs: performance.getEntriesByType("navigation").map(e => (e as PerformanceNavigationTiming).domContentLoadedEventEnd)[0], resources: performance.getEntriesByType("resource").length })));
    if ((width === 1440 && theme === "light" || width === 390 && theme === "dark") && ["painel", "pacientes", "kanban", "gestao", "portal"].includes(name)) {
      mkdirSync("docs/screenshots", { recursive: true });
      // Switching to Kanban scrolls its control into view. Reset before capturing
      // so sticky headers and the skip link do not cover the portfolio image.
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        window.scrollTo({ top: 0, behavior: "instant" });
      });
      await page.screenshot({ path: `docs/screenshots/${name}-${width}-${theme}.png`, fullPage: true, animations: "disabled" });
    }
  }
  expect(errors).toEqual([]);
  await info.attach("local-navigation-measurements", { body: JSON.stringify(metrics, null, 2), contentType: "application/json" });
  mkdirSync("test-results", { recursive: true });
  writeFileSync(`test-results/audit-performance-${width}-${theme}.json`, JSON.stringify(metrics, null, 2));
});

test("auditoria: texto ampliado, teclado e entrada HTML permanecem texto", async ({ page }) => {
  await login(page, 1);
  await page.goto("/workspace/medico/projetos/project-centro");
  await page.getByRole("button", { name: "Configurar agendas da unidade", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const payload = '<img src=x onerror="window.__injected=true">';
  await dialog.getByLabel("Novo comentário", { exact: true }).fill(payload);
  await dialog.getByRole("button", { name: "Adicionar comentário", exact: true }).click();
  await expect(dialog.getByText(payload, { exact: true })).toBeVisible();
  expect(await page.evaluate(() => Reflect.get(window, "__injected"))).toBeUndefined();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await page.goto("/workspace/recepcao/pacientes");
  await login(page, 2);
  await page.goto("/workspace/recepcao/pacientes");
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Pular para o conteúdo", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});

for (const theme of ["light", "dark"]) test(`auditoria: contraste dos tokens de texto ${theme}`, async ({ page }) => {
  await page.addInitScript(theme => localStorage.setItem("theme", theme), theme);
  await page.goto("/login");
  await expect(page.locator("html")).toHaveClass(new RegExp(theme));
  const ratios = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    const luminance = (hex: string) => {
      let normalized = hex.trim().replace("#", "");
      if (normalized.length === 3) normalized = normalized.split("").map(c => c+c).join("");
      const rgb = normalized.match(/.{2}/g)!.map(v => parseInt(v,16)/255).map(v => v <= .04045 ? v / 12.92 : ((v+.055)/1.055)**2.4);
      return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
    };
    const ratio = (a: string,b: string) => { const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
    const token = (name: string) => style.getPropertyValue(`--${name}`);
    return ["text","muted","primary","danger","warning","success"].flatMap(text => ["surface","canvas"].map(bg => ({ pair: `${text}/${bg}`,ratio:ratio(token(text),token(bg)) })));
  });
  for (const result of ratios) expect(result.ratio, result.pair).toBeGreaterThanOrEqual(4.5);
});
test("auditoria: links oferecidos pelos cinco perfis respondem sem 404", async ({ page }) => {
  test.setTimeout(60000);
  const checked = new Set<string>();
  for (let index=0;index<accounts.length;index++) {
    await login(page,index);
    const links = await page.locator('a[href^="/"]').evaluateAll(elements => elements.map(e => e.getAttribute("href")!));
    for (const href of links) if (!checked.has(href)) {
      const response = await page.request.get(href);
      expect(response.status(),href).toBeLessThan(400);
      checked.add(href);
    }
  }
  expect(checked.size).toBeGreaterThan(15);
});
