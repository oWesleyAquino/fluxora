import { test as base, expect, type Page } from "@playwright/test";
import { clinic, initialClinicData, patients, professionals } from "../../src/lib/clinic/fixtures";
import { appointmentConflict, isClinicData, saveAppointment, validateAppointment } from "../../src/lib/clinic/operations";
import { availableSlots, occupiesSlot, weekDates } from "../../src/lib/clinic/selectors";
import type { AppointmentInput } from "../../src/lib/clinic/types";
import { financeMetrics } from "../../src/lib/finance/selectors";

const test = base.extend<{ noErrors: void }>({
  noErrors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    await use();
    expect(errors).toEqual([]);
  }, { auto: true }],
});

const input: AppointmentInput = {
  patientId: "pat-ana", professionalId: "pro-camila", serviceId: "svc-retorno", roomId: "room-01",
  date: clinic.referenceDate, time: "16:15", duration: 45, status: "confirmed",
};

test("base sintética íntegra: vínculos, IDs, contatos, semana e disponibilidade", () => {
  expect(isClinicData(initialClinicData)).toBe(true);
  expect(patients).toHaveLength(12);
  expect(professionals).toHaveLength(4);
  expect(new Set(initialClinicData.appointments.map((entry) => entry.id)).size).toBe(initialClinicData.appointments.length);
  expect(patients.every((entry) => entry.email.endsWith(".example") && entry.phone.startsWith("(00)"))).toBe(true);
  expect(weekDates(clinic.referenceDate).map((date) => initialClinicData.appointments.filter((entry) => entry.date === date && entry.professionalId === clinic.doctorId && occupiesSlot(entry)).length)).toEqual([5, 6, 7, 8, 4, 0, 0]);
  expect(availableSlots(initialClinicData.appointments, clinic.doctorId, clinic.referenceDate)).toEqual(["14:45", "16:15", "17:00"]);
});

test("domínio: validações, conflitos e adjacência", () => {
  expect(validateAppointment(input)).toBeNull();
  expect(validateAppointment({ ...input, date: "2026-02-30" })).toMatch(/data válida/);
  expect(validateAppointment({ ...input, date: "2026-10-31" })).toMatch(/segunda a sexta/);
  expect(validateAppointment({ ...input, time: "12:00" })).toMatch(/funcionamento/);
  expect(validateAppointment({ ...input, duration: 0 })).toMatch(/duração/);
  expect(validateAppointment({ ...input, professionalId: "pro-rafael" })).toMatch(/serviço/);
  expect(validateAppointment({ ...input, roomId: "room-04" })).toMatch(/sala compatível/);
  expect(appointmentConflict(initialClinicData.appointments, { ...input, time: "09:30" })).toMatch(/paciente/);
  expect(appointmentConflict(initialClinicData.appointments, { ...input, patientId: "pat-bruno", time: "09:30" })).toMatch(/profissional/);
  expect(appointmentConflict([{ ...initialClinicData.appointments[0], professionalId: "pro-rafael", patientId: "pat-bruno", time: "16:15" }], input)).toMatch(/sala/);
  expect(saveAppointment(initialClinicData, { ...input, date: "2026-10-28" }).ok).toBe(false);
  expect(saveAppointment(initialClinicData, { ...input, time: "11:45", duration: 15 }).ok).toBe(true);
});

test("domínio: operações preservam histórico e invariantes, sem modificar a base", () => {
  const added = saveAppointment(initialClinicData, input);
  expect(added.ok).toBe(true);
  if (!added.ok) return;
  expect(added.data.appointments).toHaveLength(initialClinicData.appointments.length + 1);
  expect(isClinicData(added.data)).toBe(true);
  const created = added.data.appointments.find((entry) => entry.id === "apt-1000")!;
  const cancelled = saveAppointment(added.data, { ...created, status: "cancelled" }, created.id);
  expect(cancelled.ok).toBe(true);
  if (!cancelled.ok) return;
  expect(isClinicData(cancelled.data)).toBe(true);
  expect(cancelled.data.appointments).toHaveLength(added.data.appointments.length);
  expect(cancelled.data.activities[0].message).toContain("cancelou");
  expect(saveAppointment(cancelled.data, input, created.id).ok).toBe(false);
  expect(initialClinicData.appointments.find((entry) => entry.id === "apt-1000")).toBeUndefined();
  expect(isClinicData({ ...added.data, appointments: [...added.data.appointments, created] })).toBe(false);
  expect(isClinicData({ ...added.data, version: 99 })).toBe(false);
});

async function openReception(page: Page) {
  await page.goto("/workspace/recepcao/agenda");
  await expect(page.getByRole("heading", { name: "Agenda da recepção", exact: true })).toBeVisible();
}
async function openAna(page: Page) {
  await page.locator('[data-appointment-id="apt-003"]').click();
  const dialog = page.getByRole("dialog", { name: "Agendamento", exact: true });
  await expect(dialog).toContainText("Ana Martins");
  return dialog;
}

test("novo drawer mantém nome e campos acessíveis sem IDs duplicados", async ({ page }) => {
  await openReception(page);
  await page.getByRole("button", { name: "Novo agendamento", exact: true }).click();
  const open = page.locator("dialog[open]");
  const labels = await open.evaluate((element) => {
    const id = element.getAttribute("aria-labelledby")!;
    return { id, label: document.getElementById(id)?.textContent, matches: document.querySelectorAll(`[id="${id}"]`).length, name: element.querySelector("h2")?.textContent };
  });
  expect(labels).toMatchObject({ label: "Novo agendamento", matches: 1, name: "Novo agendamento" });
  await expect(page.getByRole("dialog", { name: "Novo agendamento", exact: true })).toBeVisible();
  await expect(open.getByRole("combobox", { name: "Paciente", exact: true })).toBeFocused();
});

test("criação pela recepção atualiza agenda, indicadores, médica, financeiro, ficha e portal", async ({ page }) => {
  await openReception(page);
  await page.getByRole("button", { name: "Novo agendamento", exact: true }).click();
  const form = page.getByRole("dialog", { name: "Novo agendamento", exact: true });
  await form.getByLabel("Paciente", { exact: true }).selectOption("pat-ana");
  await form.getByLabel("Horário", { exact: true }).fill("16:15");
  await form.getByRole("button", { name: "Salvar agendamento", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Agendamento salvo.");
  await expect(page.locator('[data-appointment-id="apt-1000"]')).toContainText("Ana Martins");
  await page.reload();
  await expect(page.locator('[data-appointment-id="apt-1000"]')).toContainText("Ana Martins");
  await page.goto("/workspace/recepcao");
  await expect(page.locator(".stat-card").filter({ hasText: "Agendamentos de hoje" }).locator(".stat-value")).toHaveText("14");
  await page.goto("/workspace/medico");
  await expect(page.locator(".stat-card").filter({ hasText: "Consultas agendadas" }).locator(".stat-value")).toHaveText("09");
  await expect(page.getByRole("group", { name: "Quinta: 9 consultas", exact: true })).toBeVisible();
  await page.goto("/workspace/medico/agenda");
  await expect(page.locator('[data-appointment-id="apt-1000"]')).toContainText("Ana Martins");
  await page.goto("/workspace/financeiro");
  const predicted = financeMetrics(initialClinicData, "2026-10-01", "2026-10-31").outstanding;
  await expect(page.locator('[data-finance-stat="A receber no período"]')).toContainText(new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(predicted / 100));
  // New bookings do not generate financial charges without an explicit billing action.
  await page.goto("/workspace/recepcao/pacientes");
  await page.getByRole("link", { name: "Ver ficha de Ana Martins", exact: true }).click();
  await page.getByRole("tab", { name: "Consultas", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("16:15–17:00");
  await page.goto("/portal/paciente");
  await expect(page.locator('[data-appointment-id="apt-1000"]')).toContainText("16:15–17:00");
  await page.getByRole("button", { name: "Reiniciar demonstração", exact: true }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await page.goto("/workspace/recepcao/agenda");
  await expect(page.locator('[data-appointment-id="apt-1000"]')).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem("fluxora-clinic-v1"))).toBeNull();
});

test("remarcação, confirmação e cancelamento atualizam as visualizações preservadas", async ({ page }) => {
  await page.goto("/portal/paciente");
  await expect(page.locator('[data-appointment-id="apt-003"]')).toContainText("09:30–10:15");
  await openReception(page);
  const dialog = await openAna(page);
  await dialog.getByRole("button", { name: "Editar ou remarcar", exact: true }).click();
  const edit = page.getByRole("dialog", { name: "Editar agendamento", exact: true });
  await edit.getByLabel("Horário", { exact: true }).fill("16:15");
  await edit.getByRole("button", { name: "Salvar agendamento", exact: true }).click();
  await page.goto("/portal/paciente");
  await expect(page.locator('[data-appointment-id="apt-003"]')).toContainText("16:15–17:00");
  await openReception(page);
  const selected = await openAna(page);
  await selected.getByRole("button", { name: "Cancelar agendamento", exact: true }).click();
  await selected.getByRole("button", { name: "Confirmar cancelamento", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Agendamento cancelado");
  await expect(page.locator('[data-appointment-id="apt-003"]')).toContainText("Cancelada");
  await page.goto("/workspace/medico");
  await expect(page.getByRole("group", { name: "Quinta: 7 consultas", exact: true })).toBeVisible();
  await expect(page.locator(".stat-card").filter({ hasText: "Consultas agendadas" }).locator(".stat-value")).toHaveText("07");
  await page.goto("/portal/paciente");
  await expect(page.locator('[data-appointment-id="apt-003"]')).toHaveCount(0);
  await expect(page.getByText("Cancelada", { exact: true })).toBeVisible();
});

test("formulário rejeita conflito sem perder valores ou exibir sucesso", async ({ page }) => {
  await openReception(page);
  await page.getByRole("button", { name: "Novo agendamento", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Novo agendamento", exact: true });
  await dialog.getByLabel("Paciente", { exact: true }).selectOption("pat-ana");
  await dialog.getByLabel("Horário", { exact: true }).fill("09:30");
  await dialog.getByRole("button", { name: "Salvar agendamento", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("paciente já possui");
  await expect(dialog.getByLabel("Horário", { exact: true })).toHaveValue("09:30");
  await expect(page.locator(".action-notice")).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem("fluxora-clinic-v1"))).toBeNull();
});

test("agenda: filtros, semana, datas e permissões de apresentação", async ({ page }) => {
  await openReception(page);
  await page.getByLabel("Profissional", { exact: true }).selectOption("pro-rafael");
  await expect(page.locator(".agenda-day .appointment-trigger")).toHaveCount(2);
  await page.getByLabel("Situação", { exact: true }).selectOption("scheduled");
  await expect(page.locator(".agenda-day .appointment-trigger")).toHaveCount(1);
  await page.getByRole("button", { name: "Semana", exact: true }).click();
  await expect(page.locator(".agenda-week .agenda-day-card")).toHaveCount(7);
  await page.getByRole("button", { name: "Dia", exact: true }).click();
  await page.getByLabel("Data da agenda", { exact: true }).fill("2026-10-31");
  await expect(page.getByRole("button", { name: "Novo agendamento", exact: true })).toBeDisabled();
  await page.goto("/workspace/medico/agenda");
  await expect(page.getByRole("button", { name: "Novo agendamento", exact: true })).toHaveCount(0);
  await expect(page.getByLabel("Profissional", { exact: true })).toHaveCount(0);
  const dialog = await openAna(page);
  await expect(dialog.getByRole("button", { name: "Editar ou remarcar", exact: true })).toHaveCount(0);
  await page.goto("/workspace/financeiro");
  await expect(page.locator("aside").getByRole("link", { name: "Agenda", exact: true })).toHaveCount(0);
  await page.goto("/portal/paciente");
  await expect(page.getByText("Carlos Oliveira", { exact: true })).toHaveCount(0);
});

test("dados corrompidos bloqueiam escrita e permitem reinício explícito", async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem("seeded-corruption")) { sessionStorage.setItem("fluxora-clinic-v1", '{"version":99}'); sessionStorage.setItem("seeded-corruption", "1"); } });
  await openReception(page);
  await expect(page.locator("main .storage-error")).toContainText("dados desta sessão são incompatíveis");
  await expect(page.getByRole("button", { name: "Novo agendamento", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Reiniciar demonstração", exact: true }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await openReception(page);
  await expect(page.getByRole("button", { name: "Novo agendamento", exact: true })).toBeEnabled();
});

test("isolamento dos dados entre abas da mesma sessão de navegador", async ({ page }) => {
  await openReception(page);
  await page.getByRole("button", { name: "Novo agendamento", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Novo agendamento", exact: true });
  await dialog.getByLabel("Paciente", { exact: true }).selectOption("pat-ana");
  await dialog.getByLabel("Horário", { exact: true }).fill("16:15");
  await dialog.getByRole("button", { name: "Salvar agendamento", exact: true }).click();
  await expect(page.locator('[data-appointment-id="apt-1000"]')).toBeVisible();
  const other = await page.context().newPage();
  try {
    await other.goto("/workspace/recepcao/agenda");
    await expect(other.locator('[data-appointment-id="apt-1000"]')).toHaveCount(0);
    expect(await other.evaluate(() => sessionStorage.getItem("fluxora-clinic-v1"))).toBeNull();
  } finally { await other.close(); }
});

test("confirmação e chegada administrativa atualizam a rotina médica", async ({ page }) => {
  await openReception(page);
  await page.locator('[data-appointment-id="apt-005"]').click();
  await page.getByRole("dialog", { name: "Agendamento", exact: true }).getByRole("button", { name: "Editar ou remarcar", exact: true }).click();
  const edit = page.getByRole("dialog", { name: "Editar agendamento", exact: true });
  await edit.getByLabel("Situação", { exact: true }).selectOption("confirmed");
  await edit.getByRole("button", { name: "Salvar agendamento", exact: true }).click();
  await expect(page.locator('[data-appointment-id="apt-005"]')).toContainText("Confirmada");
  await page.locator('[data-appointment-id="apt-005"]').click();
  await page.getByRole("dialog", { name: "Agendamento", exact: true }).getByRole("button", { name: "Editar ou remarcar", exact: true }).click();
  await edit.getByLabel("Situação", { exact: true }).selectOption("arrived");
  await edit.getByRole("button", { name: "Salvar agendamento", exact: true }).click();
  await page.goto("/workspace/medico");
  await expect(page.locator(".stat-card").filter({ hasText: "Pacientes aguardando" }).locator(".stat-value")).toHaveText("02");
});

test("falha de escrita mantém base e não apresenta sucesso", async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "fluxora-clinic-v1") throw new DOMException("Quota exceeded", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await openReception(page);
  await page.getByRole("button", { name: "Novo agendamento", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Novo agendamento", exact: true });
  await dialog.getByLabel("Paciente", { exact: true }).selectOption("pat-ana");
  await dialog.getByLabel("Horário", { exact: true }).fill("16:15");
  await dialog.getByRole("button", { name: "Salvar agendamento", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("Não foi possível salvar");
  await expect(dialog.getByRole("button", { name: "Salvar agendamento", exact: true })).toBeDisabled();
  expect(await page.evaluate(() => sessionStorage.getItem("fluxora-clinic-v1"))).toBeNull();
  await expect(page.locator(".action-notice")).toHaveCount(0);
});

test("cancelar um item removido da lista devolve foco ao conteúdo", async ({ page }) => {
  await page.goto("/workspace/recepcao");
  const dialog = await openAna(page);
  await dialog.getByRole("button", { name: "Cancelar agendamento", exact: true }).click();
  await dialog.getByRole("button", { name: "Confirmar cancelamento", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('[data-appointment-id="apt-003"]')).toHaveCount(0);
  await expect(page.locator("main")).toBeFocused();
});

test("conteúdo operacional usa a mesma clínica sem textos artificiais", async ({ page }) => {
  for (const path of ["/workspace/medico", "/workspace/recepcao", "/workspace/financeiro", "/portal/paciente"]) {
    await page.goto(path);
    await expect(page.getByLabel("Aviso sobre a demonstração")).toHaveCount(1);
    await expect(page.locator("main")).toContainText("Clínica Aurora");
    await expect(page.locator("main")).not.toContainText(/Pessoa fictícia|Atendimento demonstrativo|Horário ilustrativo|Situação fictícia|Consulta de exemplo|Dados fictícios desta demonstração|Volume inteiramente fictício|Próximo horário ilustrativo|Nenhum registro clínico real|Movimentações demonstrativas/);
  }
});

for (const width of [1440, 1024, 768, 390, 320]) {
  test(`Agenda e pacientes: viewport ${width}, conteúdo e teclado`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/workspace/recepcao/agenda", "/workspace/medico/agenda", "/workspace/recepcao/pacientes", "/workspace/medico/pacientes"]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect(page.locator("main")).not.toContainText(/Pessoa fictícia|Atendimento demonstrativo|Horário ilustrativo|Situação fictícia|Consulta de exemplo|Dados fictícios desta demonstração|Volume inteiramente fictício/);
    }
    await openReception(page);
    if (width === 390) {
      await page.emulateMedia({ colorScheme: "dark" });
      await expect(page.locator("html")).toHaveClass(/dark/);
      await page.screenshot({ path: "test-results/agenda-day-dark.png", fullPage: true, animations: "disabled" });
    }
    await page.getByRole("button", { name: "Novo agendamento", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Novo agendamento", exact: true });
    await expect(dialog.getByLabel("Paciente", { exact: true })).toBeFocused();
    expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
    if (width === 390) await page.screenshot({ path: "test-results/agenda-form-dark.png", animations: "disabled" });
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Novo agendamento", exact: true })).toBeFocused();
    await page.getByRole("button", { name: "Semana", exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/agenda-${width}.png`, fullPage: true, animations: "disabled" });
  });
}
