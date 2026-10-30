import { test as base, expect, type Page } from "@playwright/test";
import { initialClinicData, clinic } from "../../src/lib/clinic/fixtures";
import { isClinicData, saveAppointment } from "../../src/lib/clinic/operations";
import { canViewPatient, savePatient } from "../../src/lib/clinic/patients";
import { mutateFinance } from "../../src/lib/finance/operations";
import { chargeInstallments, chargeState, csvText, eligiblePayoutLines, financeMetrics, packageUses, payoutTotal } from "../../src/lib/finance/selectors";
import type { ClinicData } from "../../src/lib/clinic/types";
import type { ChargeInput, FinanceActor, FinanceCommand } from "../../src/lib/finance/types";

const test = base.extend<{ runtimeErrors: void }>({ runtimeErrors: [async ({ page }, use) => { const errors: string[] = []; page.on("pageerror", (error) => errors.push(error.message)); page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); }); await use(); expect(errors).toEqual([]); }, { auto: true }] });
const actor: FinanceActor = { role: "finance", professionalId: clinic.doctorId };
const input: ChargeInput = { patientId: "pat-carlos", serviceId: "svc-consulta", appointmentId: null, description: "Conferência administrativa de consulta", amountCents: 32000, discountCents: 2000, dueDate: clinic.referenceDate, method: "pix", installments: 1 };
const basePath = "/workspace/financeiro/financeiro";
function apply(data: ClinicData, command: FinanceCommand, profile = actor) { const result = mutateFinance(data, profile, command); expect(result.ok, result.ok ? "" : result.error).toBe(true); if (!result.ok) throw new Error(result.error); expect(isClinicData(result.data)).toBe(true); expect(result.data.encounters).toBe(data.encounters); expect(result.data.clinicalDocuments).toBe(data.clinicalDocuments); return result.data; }
const money = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value / 100);

test("financeiro: base íntegra, parcelas exatas, estados separados e sem cobrança automática", () => {
  expect(isClinicData(initialClinicData)).toBe(true);
  const charge = initialClinicData.finance.charges.find((entry) => entry.id === "charge-pkg-ana")!;
  expect(chargeInstallments(initialClinicData, charge).map((entry) => entry.amountCents)).toEqual([22000, 22000, 22000]);
  expect(chargeState(initialClinicData, initialClinicData.finance.charges.find((entry) => entry.id === "charge-apt-002")!).label).toBe("Vencida");
  const appointment = saveAppointment(initialClinicData, { patientId: "pat-ana", professionalId: "pro-camila", serviceId: "svc-retorno", roomId: "room-01", date: clinic.referenceDate, time: "16:15", duration: 45, status: "confirmed" });
  expect(appointment.ok).toBe(true); if (appointment.ok) expect(appointment.data.finance.charges).toHaveLength(initialClinicData.finance.charges.length);
  expect(financeMetrics(initialClinicData, "2026-10-01", "2026-10-31").pending.length).toBe(2);
  expect(csvText([["=HYPERLINK(1)", "+cmd", "@formula", "Ana Martins"]])).toContain("'=HYPERLINK");
});
test("financeiro: emitir, evitar duplicidade, conferir diferença, conciliar uma vez e reembolsar", () => {
  let data = apply(initialClinicData, { type: "save-charge", input, issue: false }); const id = "charge-1000";
  expect(chargeState(data, data.finance.charges.find((entry) => entry.id === id)!).label).toBe("Rascunho");
  expect(mutateFinance(data, actor, { type: "save-charge", input, issue: true }).ok).toBe(false);
  data = apply(data, { type: "save-charge", input, id, revision: 1, issue: true });
  expect(mutateFinance(data, actor, { type: "save-charge", input, id, revision: 1, issue: true }).ok).toBe(false);
  data = apply(data, { type: "payment", chargeId: id, method: "pix", outcome: "reported", amountCents: 31000, installment: 1 }); const tx = data.finance.transactions.at(-1)!;
  expect(mutateFinance(data, actor, { type: "confirm-transaction", id: tx.id }).ok).toBe(false);
  data = apply(data, { type: "adjust-transaction", id: tx.id, amountCents: 30000, reason: "Conferência sintética do valor informado" });
  data = apply(data, { type: "confirm-transaction", id: tx.id }); data = apply(data, { type: "reconcile", id: tx.id });
  expect(mutateFinance(data, actor, { type: "reconcile", id: tx.id }).ok).toBe(false);
  expect(chargeState(data, data.finance.charges.find((entry) => entry.id === id)!).paid).toBe(true);
  data = apply(data, { type: "refund-charge", id, reason: "Reembolso integral solicitado no cenário" });
  expect(chargeState(data, data.finance.charges.find((entry) => entry.id === id)!).label).toBe("Reembolsada");
  expect(mutateFinance(data, actor, { type: "payment", chargeId: id, method: "pix", outcome: "confirmed", amountCents: 30000, installment: 1 }).ok).toBe(false);
});
test("financeiro: uso explícito de pacote, rateio, repasse e bloqueios de estorno", () => {
  let data = apply(initialClinicData, { type: "use-package", packageId: "pkg-gabriela", appointmentId: "apt-fisio-2" }); const useId = data.finance.packageUses.at(-1)!.id;
  expect(packageUses(data, data.finance.packages.find((entry) => entry.id === "pkg-gabriela")!)).toHaveLength(1);
  expect(mutateFinance(data, actor, { type: "use-package", packageId: "pkg-gabriela", appointmentId: "apt-fisio-2" }).ok).toBe(false);
  const rule = data.finance.payoutRules.find((entry) => entry.professionalId === "pro-rafael")!;
  const lines = eligiblePayoutLines(data, "pro-rafael", "2026-10", rule); expect(lines.find((entry) => entry.useId === useId)!.baseCents).toBe(14400);
  data = apply(data, { type: "create-payout", professionalId: "pro-rafael", month: "2026-10", adjustmentCents: 1000, reason: "Ajuste administrativo sintético" }); const payout = data.finance.payouts.at(-1)!;
  expect(payoutTotal(payout.lines, payout.adjustmentCents)).toBe(payoutTotal(lines) + 1000);
  data = apply(data, { type: "pay-payout", id: payout.id, reason: "" });
  expect(mutateFinance(data, actor, { type: "refund-charge", id: "charge-pkg-gabriela", reason: "Conferência de bloqueio do repasse" }).ok).toBe(false);
  expect(mutateFinance(data, actor, { type: "reverse-use", id: useId, reason: "Conferência de bloqueio do repasse" }).ok).toBe(false);
  data = apply(data, { type: "reverse-payout", id: payout.id, reason: "Estorno administrativo sintético" }); data = apply(data, { type: "reverse-use", id: useId, reason: "Utilização vinculada incorretamente" });
  expect(packageUses(data, data.finance.packages.find((entry) => entry.id === "pkg-gabriela")!)).toHaveLength(0);
});
test("financeiro: permissões, descontos, vínculos e corrupção do armazenamento", () => {
  for (const role of ["patient", "reception"] as const) expect(mutateFinance(initialClinicData, { role, professionalId: "pro-camila" }, { type: "save-charge", input, issue: true }).ok).toBe(false);
  expect(mutateFinance(initialClinicData, { role: "doctor", professionalId: "pro-rafael" }, { type: "save-charge", input, issue: true }).ok).toBe(false);
  expect(mutateFinance(initialClinicData, { role: "patient", professionalId: "pro-camila" }, { type: "payment", chargeId: "charge-apt-004", method: "pix", outcome: "confirmed", amountCents: 32000, installment: 1 }).ok).toBe(false);
  expect(mutateFinance(initialClinicData, { role: "reception", professionalId: "pro-camila" }, { type: "payment", chargeId: "charge-apt-002", method: "cash", outcome: "confirmed", amountCents: 32000, installment: 1 }).ok).toBe(false);
  expect(mutateFinance(initialClinicData, actor, { type: "save-charge", input: { ...input, discountCents: 20000 }, issue: true }).ok).toBe(false);
  expect(mutateFinance(initialClinicData, actor, { type: "save-charge", input: { ...input, appointmentId: "apt-003" }, issue: true }).ok).toBe(false);
  const bad = structuredClone(initialClinicData); bad.finance.transactions[0].chargeId = "charge-unknown"; expect(isClinicData(bad)).toBe(false);
});
test("financeiro: parcelas preservam centavos, vencimentos e saldo do período", () => {
  let data = apply(initialClinicData, { type: "save-charge", issue: true, input: { ...input, amountCents: 10001, discountCents: 0, method: "card", installments: 3, dueDate: "2026-10-31" } });
  const charge = data.finance.charges.at(-1)!;
  expect(chargeInstallments(data, charge).map((entry) => [entry.amountCents, entry.dueDate])).toEqual([[3334, "2026-10-31"], [3334, "2026-11-30"], [3333, "2026-12-31"]]);
  const before = financeMetrics(data, "2026-10-01", "2026-10-31").outstanding;
  data = apply(data, { type: "payment", chargeId: charge.id, installment: 1, method: "card", amountCents: 3334, outcome: "confirmed" });
  expect(financeMetrics(data, "2026-10-01", "2026-10-31").outstanding).toBe(before - 3334);
  expect(chargeState(data, charge).remaining).toBe(6667);
});
test("financeiro: cobrança avulsa torna identificação disponível sem criar agendamento", () => {
  const result = savePatient(initialClinicData, { ...initialClinicData.patients[0], name: "Helena Campos", email: "helena.campos@pacientes.example", phone: "(00) 00000-0800" }, "reception");
  expect(result.ok).toBe(true); if (!result.ok) return;
  expect(canViewPatient(result.data, "finance", "pat-1000")).toBe(false);
  const data = apply(result.data, { type: "save-charge", input: { ...input, patientId: "pat-1000" }, issue: true });
  expect(canViewPatient(data, "finance", "pat-1000")).toBe(true); expect(data.appointments).toHaveLength(initialClinicData.appointments.length);
});

async function login(page: Page, profile = "financeiro", password = "financeiro123") { await page.goto("/login"); await page.getByLabel("E-mail", { exact: true }).fill(`${profile}@crmfluxora.com`); await page.getByLabel("Senha", { exact: true }).fill(password); await page.getByRole("button", { name: "Entrar na demonstração", exact: true }).click(); await expect(page).not.toHaveURL(/\/login$/); }
async function createCharge(page: Page) {
  await page.goto(`${basePath}/cobrancas/novo`); await page.getByRole("button", { name: "Revisar cobrança", exact: true }).click(); await expect(page.locator("main:visible").getByRole("alert")).toContainText("Revise os campos");
  await page.getByRole("combobox", { name: "Paciente da cobrança", exact: true }).selectOption("pat-carlos"); await page.getByLabel("Descrição administrativa", { exact: false }).fill("Conferência administrativa avulsa de outubro");
  await page.getByRole("button", { name: "Revisar cobrança", exact: true }).click(); await page.getByRole("button", { name: "Voltar aos dados", exact: true }).click(); await expect(page.getByLabel("Descrição administrativa", { exact: false })).toHaveValue("Conferência administrativa avulsa de outubro"); await page.getByRole("button", { name: "Revisar cobrança", exact: true }).click(); await page.getByRole("button", { name: "Confirmar emissão", exact: true }).click(); await expect(page).toHaveURL(/cobrancas\/charge-1000$/);
}
test("login financeiro, dashboard, criar cobrança, pagar, conciliar e atualizar indicadores", async ({ page }) => {
  await login(page); await expect(page.getByRole("heading", { name: "Resumo financeiro", exact: true })).toBeVisible();
  const initial = financeMetrics(initialClinicData, "2026-10-01", "2026-10-31"); await expect(page.locator('[data-finance-stat="Recebimentos do período"]')).toContainText(money(initial.received));
  await createCharge(page); await page.getByRole("button", { name: "Simular pagamento", exact: true }).click(); const payment = page.getByRole("dialog", { name: "Simular pagamento", exact: true });
  await payment.getByRole("button", { name: "Simular confirmação", exact: true }).click(); await expect(page.locator("main:visible")).toContainText("Paga");
  await page.getByRole("button", { name: "Detalhar transação", exact: true }).click(); const detail = page.getByRole("dialog", { name: "Detalhes da transação", exact: true }); await detail.getByRole("button", { name: "Conciliar transação", exact: true }).click(); await expect(detail).toContainText("Conciliado"); await detail.getByRole("button", { name: "Ver recibo fictício", exact: true }).click(); await expect(page.getByRole("dialog")).toContainText("SEM VALIDADE FISCAL"); await page.keyboard.press("Escape");
  await page.goto("/workspace/financeiro"); await expect(page.locator('[data-finance-stat="Recebimentos do período"]')).toContainText(money(initial.received + 32000));
});
test("cobranças: busca, filtros, ordenação, paginação, edição, duplicidade e CSV", async ({ page }) => {
  await login(page); await createCharge(page); await page.getByRole("button", { name: "Editar cobrança", exact: true }).click(); await page.getByLabel("Desconto autorizado", { exact: false }).fill("20.00"); await page.getByRole("button", { name: "Revisar cobrança", exact: true }).click(); await page.getByRole("button", { name: "Confirmar alterações", exact: true }).click(); await expect(page.locator("main:visible")).toContainText(money(30000));
  await page.goto(`${basePath}/cobrancas/novo`); await page.getByRole("combobox", { name: "Paciente da cobrança", exact: true }).selectOption("pat-carlos"); await page.getByLabel("Descrição administrativa", { exact: false }).fill("Conferência administrativa avulsa de outubro"); await page.getByRole("button", { name: "Revisar cobrança", exact: true }).click(); await page.getByRole("button", { name: "Confirmar emissão", exact: true }).click(); await expect(page.locator("main:visible").getByRole("alert")).toContainText("Já existe uma cobrança");
  page.once("dialog", (dialog) => dialog.accept()); await page.getByRole("link", { name: "Voltar às cobranças", exact: true }).click();
  await page.getByRole("button", { name: "Próxima", exact: true }).click(); await expect(page.getByRole("button", { name: "Anterior", exact: true })).toBeEnabled();
  await page.getByLabel("Buscar cobrança", { exact: true }).fill("charge-1000"); await expect(page.locator("tbody tr")).toHaveCount(1); await expect(page.getByRole("button", { name: "Anterior", exact: true })).toBeDisabled();
  const download = page.waitForEvent("download"); await page.getByRole("button", { name: "Exportar CSV sintético", exact: true }).click(); expect((await download).suggestedFilename()).toContain("sinteticas.csv");
  await page.getByRole("button", { name: "Limpar filtros", exact: true }).click(); await page.getByRole("combobox", { name: "Situação da cobrança", exact: true }).selectOption("Vencida"); await expect(page.locator("tbody")).toContainText("Vencida"); await page.getByRole("combobox", { name: "Ordenar cobranças", exact: true }).selectOption("value");
});
for (const method of ["pix", "card", "boleto", "cash"] as const) test(`pagamento ${method}: falha/cancelamento não liquidam e confirmação gera recibo`, async ({ page }) => {
  await login(page); await page.goto(`${basePath}/cobrancas/charge-apt-002`);
  for (const action of ["Simular falha", "Simular tentativa cancelada", "Simular confirmação"]) {
    await page.getByRole("button", { name: "Simular pagamento", exact: true }).click(); const dialog = page.getByRole("dialog", { name: "Simular pagamento", exact: true }); await dialog.getByRole("combobox", { name: "Forma do pagamento", exact: true }).selectOption(method); await expect(dialog.locator("input")).toHaveCount(1); await dialog.getByRole("button", { name: action, exact: true }).click();
  }
  await expect(page.getByRole("button", { name: "Simular pagamento", exact: true })).toHaveCount(0); await expect(page.locator("main:visible")).toContainText("Paga");
});
test("conciliação: diferença, ajuste com justificativa e confirmação separada", async ({ page }) => {
  await login(page); await page.goto(`${basePath}/conciliacao`); await page.locator('[data-transaction-id="tx-carlos-reported"]').getByRole("button", { name: "Detalhar transação", exact: true }).click(); const dialog = page.getByRole("dialog", { name: "Detalhes da transação", exact: true }); await expect(dialog).toContainText("Diferença em relação ao saldo");
  await dialog.getByLabel("Valor conferido (R$)", { exact: true }).fill("320.00"); await dialog.getByLabel("Justificativa do ajuste", { exact: true }).fill("Conferência sintética do valor informado"); await dialog.getByRole("button", { name: "Registrar ajuste", exact: true }).click(); await dialog.getByRole("button", { name: "Confirmar pagamento informado", exact: true }).click(); await expect(dialog.getByRole("button", { name: "Conciliar transação", exact: true })).toBeVisible(); await dialog.getByRole("button", { name: "Conciliar transação", exact: true }).click(); await expect(dialog.getByRole("button", { name: "Conciliar transação", exact: true })).toHaveCount(0);
});
test("pacote: cadastro com cobrança opcional e utilização manual de sessão elegível", async ({ page }) => {
  await login(page); await page.goto(`${basePath}/pacotes`); await page.getByRole("button", { name: "Cadastrar pacote", exact: true }).click(); let dialog = page.getByRole("dialog", { name: "Cadastrar pacote", exact: true });
  await dialog.getByRole("combobox", { name: "Paciente do pacote", exact: true }).selectOption("pat-carlos"); await dialog.getByRole("checkbox", { name: "Emitir cobrança deste pacote ao cadastrar", exact: true }).check(); await dialog.getByRole("button", { name: "Confirmar cadastro do pacote", exact: true }).click(); await expect(page.locator('[data-package-id="pkg-1000"]')).toContainText("Carlos Oliveira");
  await page.locator('[data-package-id="pkg-gabriela"]').getByRole("button", { name: "Abrir pacote", exact: true }).click(); dialog = page.getByRole("dialog", { name: "Acompanhamento em fisioterapia", exact: true }); await dialog.getByRole("combobox", { name: "Atendimento elegível", exact: true }).selectOption("apt-fisio-2"); await dialog.getByRole("button", { name: "Registrar utilização de sessão", exact: true }).click(); await expect(dialog).toContainText("1 de 5 sessões utilizadas"); await page.keyboard.press("Escape"); await page.reload(); await expect(page.locator('[data-package-id="pkg-gabriela"]')).toContainText("1 utilizadas");
});
test("repasse: regra, cálculo, apuração, pagamento e histórico", async ({ page }) => {
  await login(page); await page.goto(`${basePath}/repasses`); await page.getByRole("combobox", { name: "Profissional do repasse", exact: true }).selectOption("pro-rafael"); await page.getByLabel("Percentual (%)", { exact: true }).fill("50.00"); await page.getByRole("button", { name: "Salvar regra de repasse", exact: true }).click(); await page.getByRole("button", { name: "Gerar apuração", exact: true }).click(); await page.getByRole("button", { name: "Abrir apuração", exact: true }).click(); const dialog = page.getByRole("dialog", { name: "Apuração de repasse", exact: true }); await expect(dialog).toContainText("50.00%"); await dialog.getByRole("button", { name: "Registrar pagamento simulado do repasse", exact: true }).click(); await expect(dialog).toContainText("nenhum valor transferido");
});
test("portal: somente Ana, pagamento próprio, recibo e pacotes, sem relatório administrativo", async ({ page }) => {
  await login(page, "paciente", "paciente123"); await page.goto("/portal/paciente/financeiro?paciente=pat-carlos"); await expect(page.locator("tbody")).not.toContainText("Carlos Oliveira"); await page.goto("/portal/paciente/financeiro/cobrancas/charge-apt-004"); await expect(page.getByRole("heading", { name: "Acesso financeiro indisponível", exact: true })).toBeVisible();
  await page.goto("/portal/paciente/financeiro/cobrancas/charge-apt-003"); await page.getByRole("button", { name: "Simular pagamento", exact: true }).click(); await page.getByRole("button", { name: "Simular confirmação", exact: true }).click(); await expect(page.getByRole("button", { name: "Editar cobrança", exact: true })).toHaveCount(0); await page.goto("/portal/paciente/financeiro/pacotes"); await expect(page.locator("main:visible")).toContainText("Acompanhamento nutricional"); await expect(page.locator("main:visible")).not.toContainText("Gabriela Santos"); await page.goto("/portal/paciente/financeiro/relatorios"); await expect(page.getByRole("heading", { name: "Acesso financeiro indisponível", exact: true })).toBeVisible(); await page.goto(`${basePath}/cobrancas`); await expect(page.getByRole("heading", { name: "Acesso financeiro indisponível", exact: true })).toBeVisible();
});
test("recepção: somente situação e pagamento presencial informado; sem relatórios ou confirmação", async ({ page }) => {
  await login(page, "secretaria", "secretaria123"); await page.goto("/workspace/recepcao/financeiro/cobrancas/charge-apt-002"); await page.getByRole("button", { name: "Informar pagamento presencial", exact: true }).click(); const dialog = page.getByRole("dialog", { name: "Informar pagamento presencial", exact: true }); await expect(dialog.getByRole("button", { name: "Simular confirmação", exact: true })).toHaveCount(0); await dialog.getByRole("button", { name: "Registrar valor informado", exact: true }).click(); await expect(page.locator("main:visible")).toContainText("aguardando conferência");
  for (const path of ["/workspace/recepcao/financeiro/relatorios", "/workspace/recepcao/financeiro/cobrancas/novo", `${basePath}/conciliacao`]) { await page.goto(path); await expect(page.getByRole("heading", { name: "Acesso financeiro indisponível", exact: true })).toBeVisible(); }
});
test("financeiro: migração v3 mantém registros, sessão isolada e restauração", async ({ page, browser }) => {
  await page.addInitScript((data) => { if (!sessionStorage.getItem("fluxora-clinic-v1")) sessionStorage.setItem("fluxora-clinic-v1", JSON.stringify({ ...data, version: 3, finance: undefined })); }, initialClinicData);
  await page.goto(`${basePath}/cobrancas/charge-apt-002`); await page.getByRole("button", { name: "Simular pagamento", exact: true }).click(); await page.getByRole("button", { name: "Simular confirmação", exact: true }).click(); await page.reload(); await expect(page.locator("main:visible")).toContainText("Paga");
  const isolated = await browser.newContext(); const other = await isolated.newPage(); await other.goto(`http://127.0.0.1:3100${basePath}/cobrancas/charge-apt-002`); await expect(other.getByRole("button", { name: "Simular pagamento", exact: true })).toBeVisible(); await isolated.close();
  await page.getByRole("button", { name: "Reiniciar demonstração", exact: true }).click(); await expect(page).toHaveURL(/\/demo$/); await page.goto(`${basePath}/cobrancas/charge-apt-002`); await expect(page.getByRole("button", { name: "Simular pagamento", exact: true })).toBeVisible();
});
test("profissional em exploração consulta somente repasses próprios", async ({ page }) => {
  await page.goto("/demo"); await page.getByRole("button", { name: /Médico/ }).click(); await page.getByRole("link", { name: "Atendimentos", exact: true }).click();
  await page.getByRole("combobox", { name: /Profissional em demonstração/ }).selectOption("pro-rafael"); await page.goto("/workspace/medico/financeiro/repasses");
  await expect(page.getByRole("heading", { name: "Meus repasses", exact: true }).first()).toBeVisible(); await expect(page.getByRole("button", { name: "Gerar apuração", exact: true })).toHaveCount(0); await expect(page.locator("main:visible")).not.toContainText("Dra. Camila Nunes");
  await page.goto("/workspace/medico/financeiro/relatorios"); await expect(page.getByRole("heading", { name: "Acesso financeiro indisponível", exact: true })).toBeVisible();
});

for (const viewport of [{ width: 1920, height: 1080 }, { width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 375, height: 812 }]) for (const theme of ["light", "dark"]) {
  test(`financeiro responsivo ${viewport.width} ${theme}`, async ({ page }) => {
    await page.setViewportSize(viewport); await page.addInitScript((theme) => localStorage.setItem("theme", theme), theme);
    for (const path of ["/workspace/financeiro", `${basePath}/cobrancas`, `${basePath}/cobrancas/novo`, `${basePath}/pacotes`, `${basePath}/repasses`, "/portal/paciente/financeiro"]) {
      await page.goto(path); await expect(page.locator("main:visible h1")).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (path === `${basePath}/cobrancas`) { const cells = await page.locator("tbody tr").first().locator("td").evaluateAll((entries) => entries.map((entry) => { const r = entry.getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right, bottom: r.bottom }; })); for (let index = 1; index < cells.length; index++) expect(viewport.width <= 640 ? cells[index].y >= cells[index - 1].bottom - 1 : cells[index].x >= cells[index - 1].right - 1).toBe(true); await page.screenshot({ path: `test-results/finance-charges-${viewport.width}-${theme}.png`, animations: "disabled" }); }
    }
    await page.goto("/workspace/financeiro"); await page.screenshot({ path: `test-results/finance-dashboard-${viewport.width}-${theme}.png`, fullPage: true, animations: "disabled" }); const group = page.getByRole("group", { name: /^Recebimentos de/ }).first(); await group.focus(); await expect(page.getByRole("tooltip")).toBeVisible(); await page.keyboard.press("Escape"); await expect(page.getByRole("tooltip")).toHaveCount(0);
  });
}
