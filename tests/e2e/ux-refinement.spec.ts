import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { initialClinicData } from "../../src/lib/clinic/fixtures";
import { chargeState } from "../../src/lib/finance/selectors";
import { isClinicData } from "../../src/lib/clinic/operations";

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("E-mail", { exact: true }).fill("medico@crmfluxora.com");
  await page.getByLabel("Senha", { exact: true }).fill("medico123");
  await page.getByRole("button", { name: "Entrar na demonstração", exact: true }).click();
  await expect(page).toHaveURL(/workspace\/medico$/);
}

test("refinamento: atividades têm linha inteira acionável e destino contextual", async ({ page }) => {
  await login(page);
  const link = page.locator('a[href*="?tarefa="]').first();
  await expect(link).toContainText("Conferir cadastro da equipe");
  await expect(link.locator(".badge")).toHaveCount(3);
  const bounds = await link.boundingBox();
  expect(bounds!.height).toBeGreaterThanOrEqual(60);
  await page.keyboard.press("Tab");
  await link.focus();
  expect(await link.evaluate(e => getComputedStyle(e).outlineStyle)).toBe("solid");
  await link.click({ position: { x: bounds!.width - 12, y: 12 } });
  await expect(page.getByRole("dialog", { name: "Detalhes da tarefa", exact: true })).toBeVisible();
});

test("refinamento: navegação administrativa completa, rota ativa e reload mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  for (const [path, label] of [["/workspace/medico/configuracoes/horarios", "Funcionamento"], ["/workspace/medico/equipe/profissionais", "Profissionais"], ["/workspace/medico/configuracoes/permissoes", "Perfis e permissões"]]) {
    await page.goto(path);
    await page.reload();
    const nav = page.getByRole("navigation", { name: "Áreas administrativas", exact: true });
    await expect(nav.getByRole("link")).toHaveCount(15);
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(nav.locator('[aria-current="page"]')).toHaveText(label);
    expect(await nav.evaluate(e => e.closest("details"))).toBeNull();
    expect(await nav.evaluate(e => { const a=e.querySelector('[aria-current="page"]')!.getBoundingClientRect(), n=e.getBoundingClientRect(); return a.left >= n.left && a.right <= n.right; })).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("refinamento: concluir com pendências exige confirmação e preserva itens e histórico", async ({ page }) => {
  await login(page);
  await page.goto("/workspace/medico/projetos/project-centro");
  const select = page.locator('[data-task-row="task-1-1"]').getByLabel("Mover Configurar agendas da unidade", { exact: true });
  await expect(select).toHaveClass(/status-info/);
  await expect(page.locator('[data-task-row="task-1-1"] .badge-danger')).toContainText("Atrasada");
  page.once("dialog", async d => { expect(d.message()).toContain("2 item(ns) de checklist e 1 subtarefa(s)"); await d.dismiss(); });
  await select.selectOption("done");
  await expect(select).toHaveValue("doing");
  page.once("dialog", d => d.accept());
  await select.selectOption("done");
  await expect(select).toHaveClass(/status-success/);
  await page.reload();
  await expect(select).toHaveValue("done");
  const task = await page.evaluate(() => JSON.parse(sessionStorage.getItem("fluxora-clinic-v1")!).work.tasks.find((t: {id:string}) => t.id === "task-1-1"));
  expect(task.checklist.every((i: {done:boolean}) => !i.done)).toBe(true);
  expect(task.subtasks.every((i: {done:boolean}) => !i.done)).toBe(true);
  await page.getByRole("button", { name: "Configurar agendas da unidade", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Histórico da tarefa");
});

test("refinamento: cobrança parcial vencida mantém dois indicadores e ID completo nos detalhes", async ({ page }) => {
  const data = structuredClone(initialClinicData);
  const charge = data.finance.charges.find(c => { const s=chargeState(data,c); return s.received>0 && s.remaining>0; })!;
  expect(charge).toBeTruthy();
  charge.dueDate = "2026-10-01";
  expect(isClinicData(data)).toBe(true);
  await page.addInitScript(data => sessionStorage.setItem("fluxora-clinic-v1", JSON.stringify(data)), data);
  await login(page);
  await page.goto("/workspace/medico/financeiro/cobrancas");
  await page.getByRole("searchbox", { name: "Buscar cobrança" }).fill(charge.id);
  const row = page.locator(`[data-charge-id="${charge.id}"]`);
  await expect(row.locator(".badge-primary")).toHaveText("Parcialmente paga");
  await expect(row.locator(".badge-danger")).toHaveText("Saldo vencido");
  const id = row.locator("strong[title]");
  await expect(id).toHaveAttribute("title", charge.id.toUpperCase());
  expect(await id.evaluate(e => getComputedStyle(e).whiteSpace)).toBe("nowrap");
  await row.getByRole("link", { name: `Abrir cobrança ${charge.id}`, exact: true }).click();
  await expect(page.getByRole("heading", { name: charge.id.toUpperCase(), exact: true })).toBeVisible();
});

for (const [width, height, theme] of [[1440,900,"light"],[390,844,"dark"]] as const) test(`refinamento: visual ${width} ${theme}`, async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width, height });
  await page.addInitScript(theme => localStorage.setItem("theme", theme), theme);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors: string[]=[];
  page.on("pageerror", e => errors.push(e.message));
  await login(page);
  mkdirSync("docs/screenshots/ux-after", { recursive:true });
  for (const [name,path] of [["painel","/workspace/medico"],["gestao","/workspace/medico/configuracoes/servicos"],["financeiro","/workspace/medico/financeiro/cobrancas"],["agenda","/workspace/medico/agenda"],["tarefas","/workspace/medico/projetos/project-centro"]]) {
    await page.goto(path);
    await expect(page.locator("main h1").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),path).toBe(true);
    if (name === "agenda") {
      expect(await page.locator(".appointment-state .badge").evaluateAll(elements => elements.every(e => e.scrollWidth <= e.clientWidth + 1)), `${path}: texto contido nos badges`).toBe(true);
    }
    if (name === "financeiro" || name === "tarefas") {
      expect(await page.locator("td .badge").evaluateAll(elements => elements.filter(e => e.getBoundingClientRect().width > 0).every(e => {
        const badge=e.getBoundingClientRect(), cell=e.closest("td")!.getBoundingClientRect();
        return badge.right <= cell.right + 1 && badge.left >= cell.left - 1;
      })), `${path}: badges dentro das células`).toBe(true);
    }
    await page.screenshot({ path:`docs/screenshots/ux-after/${name}-${width}-${theme}.png`, fullPage:true, animations:"disabled" });
  }
  const contrasts = await page.evaluate(() => {
    const canvas = document.createElement("canvas"); canvas.width=1;canvas.height=1;
    const context=canvas.getContext("2d")!;
    const lum=(color:string) => { context.clearRect(0,0,1,1);context.fillStyle=color;context.fillRect(0,0,1,1);const rgb=Array.from(context.getImageData(0,0,1,1).data).slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722; };
    return ["neutral","primary","info","success","warning","danger"].map(tone=>{
      const el=document.createElement("span"); el.className=`badge${tone==="neutral"?"":` badge-${tone}`}`;document.body.append(el);
      const style=getComputedStyle(el), a=lum(style.color), b=lum(style.backgroundColor);el.remove();return {tone,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
    });
  });
  for (const item of contrasts) expect(item.ratio,`${theme}: ${item.tone}`).toBeGreaterThanOrEqual(4.5);
  expect(errors).toEqual([]);
});
