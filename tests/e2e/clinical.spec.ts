import { test as base, expect, type Page } from "@playwright/test";
import { initialClinicData, clinic } from "../../src/lib/clinic/fixtures";
import { clinicalModels, mutateClinical, emptyClinicalFields, type ClinicalActor, type ClinicalCommand } from "../../src/lib/clinic/clinical";
import { isClinicData, saveAppointment } from "../../src/lib/clinic/operations";
import type { ClinicData } from "../../src/lib/clinic/types";

const test = base.extend<{ runtimeErrors: void }>({ runtimeErrors: [async ({ page }, use) => {
  const errors: string[] = []; page.on("pageerror", (error) => errors.push(error.message)); page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  await use(); expect(errors).toEqual([]);
}, { auto: true }] });
const camila: ClinicalActor = { role: "doctor", professionalId: clinic.doctorId };
const sampleFields = (professionalId: string) => Object.fromEntries(clinicalModels[professionalId].map((field) => [field.key, `Registro sintético de interface: ${field.label}.`]));
function apply(data: ClinicData, command: ClinicalCommand, actor = camila) {
  const result = mutateClinical(data, actor, command); expect(result.ok, result.ok ? "" : result.error).toBe(true); if (!result.ok) throw new Error(result.error); expect(isClinicData(result.data)).toBe(true); return result.data;
}
const anaAppointment = initialClinicData.appointments.find((entry) => entry.patientId === "pat-ana" && entry.professionalId === clinic.doctorId && entry.date < clinic.referenceDate)!;

test("domínio clínico: rascunho, revisões, finalização atômica, retificação e documentos", () => {
  let data = apply(initialClinicData, { type: "start", appointmentId: "apt-002" });
  const id = data.encounters[0].id;
  expect(mutateClinical(data, camila, { type: "start", appointmentId: "apt-002" }).ok).toBe(false);
  expect(mutateClinical(data, camila, { type: "finalize", encounterId: id, fields: emptyClinicalFields(clinic.doctorId), expectedRevision: 1 }).ok).toBe(false);
  data = apply(data, { type: "save", encounterId: id, fields: sampleFields(clinic.doctorId), expectedRevision: 1 });
  expect(mutateClinical(data, camila, { type: "save", encounterId: id, fields: sampleFields(clinic.doctorId), expectedRevision: 1 }).ok).toBe(false);
  const appointment = data.appointments.find((entry) => entry.id === "apt-002")!;
  expect(saveAppointment(data, { ...appointment, time: "16:15" }, appointment.id).ok).toBe(false);
  data = apply(data, { type: "finalize", encounterId: id, fields: sampleFields(clinic.doctorId), expectedRevision: 2 });
  expect(data.appointments.find((entry) => entry.id === "apt-002")!.status).toBe("completed");
  expect(mutateClinical(data, camila, { type: "save", encounterId: id, fields: sampleFields(clinic.doctorId), expectedRevision: 3 }).ok).toBe(false);
  const original = structuredClone(data.encounters[0].fields);
  data = apply(data, { type: "amend", encounterId: id, reason: "Correção sintética de transcrição", note: "Acréscimo demonstrativo sem conteúdo clínico real.", expectedRevision: 3 });
  expect(data.encounters[0].fields).toEqual(original); expect(data.encounters[0].revisions).toHaveLength(4);
  data = apply(data, { type: "document", encounterId: id, category: "guidance", title: "Acompanhamento da sessão", content: "Informativo sintético de teste, sem orientação clínica.", filename: "" });
  const documentId = data.clinicalDocuments[0].id;
  expect(mutateClinical(data, camila, { type: "release", documentId }).ok).toBe(false);
  data = apply(data, { type: "review-document", documentId });
  expect(data.clinicalDocuments[0].releasedAt).toBeNull();
  data = apply(data, { type: "release", documentId }); expect(data.clinicalDocuments[0].releasedAt).toBeTruthy();
  data = apply(data, { type: "revoke", documentId }); expect(data.clinicalDocuments[0].releasedAt).toBeNull();
  expect(initialClinicData.encounters).toHaveLength(0);
});

test("domínio clínico: permissões, vínculos, modelos, cancelamento e dados corrompidos", () => {
  const data = apply(initialClinicData, { type: "start", appointmentId: "apt-002" });
  for (const role of ["reception", "finance", "patient"] as const) expect(mutateClinical(data, { role, professionalId: clinic.doctorId, exploring: true }, { type: "save", encounterId: data.encounters[0].id, fields: sampleFields(clinic.doctorId), expectedRevision: 1 }).ok).toBe(false);
  expect(mutateClinical(data, { role: "doctor", professionalId: "pro-rafael" }, { type: "start", appointmentId: "apt-009" }).ok).toBe(false);
  expect(mutateClinical(data, { role: "visitor", professionalId: "pro-rafael" }, { type: "save", encounterId: data.encounters[0].id, fields: sampleFields(clinic.doctorId), expectedRevision: 1 }).ok).toBe(false);
  expect(mutateClinical(data, camila, { type: "save", encounterId: data.encounters[0].id, fields: sampleFields("pro-rafael"), expectedRevision: 1 }).ok).toBe(false);
  const corrupted = structuredClone(data); corrupted.encounters[0].patientId = "pat-ana"; expect(isClinicData(corrupted)).toBe(false);
  const cancelled = structuredClone(data); cancelled.appointments.find((entry) => entry.id === "apt-002")!.status = "cancelled";
  expect(mutateClinical(cancelled, camila, { type: "finalize", encounterId: cancelled.encounters[0].id, fields: sampleFields(clinic.doctorId), expectedRevision: 1 }).ok).toBe(false);
  const future = apply(initialClinicData, { type: "start", appointmentId: "apt-003" });
  expect(mutateClinical(future, camila, { type: "finalize", encounterId: future.encounters[0].id, fields: sampleFields(clinic.doctorId), expectedRevision: 1 }).ok).toBe(false);
});

async function fillModel(page: Page, professionalId: string) { for (const field of clinicalModels[professionalId]) await page.locator("main:visible").getByLabel(field.label, { exact: false }).filter({ visible: true }).fill(`Registro sintético de interface: ${field.label}.`); }
async function start(page: Page, id: string) { await page.goto(`/workspace/medico/atendimentos/${id}`); await page.getByRole("button", { name: "Iniciar atendimento", exact: true }).click(); await expect(page.getByRole("button", { name: "Salvar rascunho", exact: true })).toBeVisible(); }
async function finalize(page: Page) { await page.getByRole("button", { name: "Revisar e finalizar", exact: true }).click(); await page.getByRole("button", { name: "Confirmar finalização", exact: true }).click(); await expect(page.getByRole("button", { name: "Adicionar retificação", exact: true })).toBeVisible(); }

test("agenda → atendimento → rascunho → retomada → finalização → ficha e retificação", async ({ page }) => {
  await page.goto("/workspace/medico/agenda");
  await page.locator('[data-appointment-id="apt-002"]').click();
  await page.getByRole("link", { name: "Abrir atendimento", exact: true }).click();
  await page.getByRole("button", { name: "Iniciar atendimento", exact: true }).click();
  await page.getByRole("button", { name: "Revisar e finalizar", exact: true }).click();
  await expect(page.locator("main:visible").getByLabel("Motivo da consulta", { exact: false }).filter({ visible: true })).toBeFocused();
  await fillModel(page, clinic.doctorId);
  await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  await page.getByRole("link", { name: "Todos os atendimentos", exact: true }).click();
  const row = page.locator("li").filter({ hasText: "APT-002" }); await row.getByRole("link", { name: "Retomar atendimento", exact: true }).click();
  await expect(page.locator("main:visible").getByLabel("História clínica", { exact: false }).filter({ visible: true })).toHaveValue(/Registro sintético/);
  await page.reload();
  await page.getByRole("button", { name: "Revisar e finalizar", exact: true }).click();
  const review = page.getByRole("dialog", { name: "Revisar e finalizar atendimento", exact: true });
  await page.getByRole("button", { name: "Continuar editando", exact: true }).focus(); await page.keyboard.press("Tab"); await expect(review.getByRole("button", { name: "Fechar painel", exact: true })).toBeFocused();
  await page.keyboard.press("Escape"); await expect(page.getByRole("button", { name: "Revisar e finalizar", exact: true })).toBeFocused();
  await finalize(page);
  await expect(page.getByRole("button", { name: "Salvar rascunho", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Adicionar retificação", exact: true }).click();
  await page.getByLabel("Motivo da retificação", { exact: true }).fill("Correção sintética de transcrição");
  await page.getByLabel("Texto da retificação", { exact: true }).fill("Retificação de interface sem conteúdo clínico real.");
  await page.getByRole("button", { name: "Salvar retificação", exact: true }).click();
  await expect(page.locator("summary").filter({ hasText: "Retificação" })).toHaveCount(1);
  await page.getByRole("link", { name: "Abrir ficha do paciente", exact: true }).click();
  await page.getByRole("tab", { name: "Registros clínicos", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Finalizado");
  await page.goto("/workspace/recepcao/agenda"); await expect(page.locator('[data-appointment-id="apt-002"]')).toContainText("Realizada");
});

for (const professionalId of ["pro-beatriz", "pro-rafael", "pro-marina"]) {
  test(`modelo por profissão: ${professionalId}, vínculo individual e persistência`, async ({ page }) => {
    const appointment = initialClinicData.appointments.find((entry) => entry.professionalId === professionalId && entry.date < clinic.referenceDate)!;
    await page.goto("/demo"); await page.getByRole("button", { name: /Médico/ }).click();
    await page.getByRole("link", { name: "Atendimentos", exact: true }).click();
    await page.getByLabel("Profissional em demonstração", { exact: false }).selectOption(professionalId);
    const row = page.locator("li").filter({ hasText: appointment.id.toUpperCase() }); await row.getByRole("link", { name: "Abrir atendimento", exact: true }).click();
    await page.getByRole("button", { name: "Iniciar atendimento", exact: true }).click();
    await expect(page.locator("main:visible textarea:visible")).toHaveCount(clinicalModels[professionalId].length);
    if (professionalId !== "pro-camila") await expect(page.getByLabel("Exame físico", { exact: false })).toHaveCount(0);
    await fillModel(page, professionalId); await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
    await page.reload(); await finalize(page);
    await page.goto(`/workspace/medico/agenda?data=${appointment.date}`);
    await expect(page.locator('[data-appointment-id="apt-003"]')).toHaveCount(0);
    await page.locator(`[data-appointment-id="${appointment.id}"]`).click();
    await page.getByRole("link", { name: "Abrir registro de atendimento", exact: true }).click();
    await expect(page.getByRole("button", { name: "Adicionar retificação", exact: true })).toBeVisible();
    await page.goto("/workspace/medico/atendimentos"); await page.getByLabel("Profissional em demonstração", { exact: false }).selectOption(clinic.doctorId);
    await page.goto(`/workspace/medico/atendimentos/${appointment.id}`); await expect(page.getByRole("heading", { name: "Acesso clínico indisponível", exact: true })).toBeVisible();
  });
}

test("documentos: preparar, revisar, liberar, visualizar no portal e retirar sem expor notas", async ({ page }) => {
  await start(page, anaAppointment.id); await fillModel(page, clinic.doctorId); await finalize(page);
  await page.getByRole("button", { name: "Preparar documento", exact: true }).click();
  const composer = page.getByRole("dialog", { name: "Preparar documento", exact: true });
  await composer.getByLabel("Título", { exact: true }).fill("Organização do acompanhamento");
  await composer.getByLabel("Conteúdo sintético", { exact: false }).fill("Informativo sintético de interface; sem orientação para uso clínico.");
  await composer.getByRole("checkbox").check();
  await composer.getByRole("button", { name: "Salvar documento em preparação", exact: true }).click();
  await page.getByRole("button", { name: "Visualizar documento", exact: true }).click();
  const preview = page.getByRole("dialog", { name: "Organização do acompanhamento", exact: true });
  await expect(preview).toContainText("SEM VALIDADE CLÍNICA");
  await expect(preview.getByRole("button", { name: "Disponibilizar ao paciente", exact: true })).toHaveCount(0);
  await preview.getByRole("button", { name: "Concluir revisão do documento", exact: true }).click();
  await preview.getByRole("button", { name: "Disponibilizar ao paciente", exact: true }).click(); await page.keyboard.press("Escape");
  await page.goto("/demo"); await page.getByRole("button", { name: /Paciente/ }).click(); await page.getByRole("link", { name: "Documentos", exact: true }).click();
  await expect(page.locator("main:visible")).toContainText("Organização do acompanhamento"); await expect(page.locator("main:visible")).not.toContainText("Registro sintético de interface:");
  await page.getByRole("link", { name: "Visualizar documento", exact: true }).click(); await expect(page.locator("#portal-main")).toContainText("SEM VALIDADE CLÍNICA");
  await page.goto(`/workspace/medico/atendimentos/${anaAppointment.id}`); await expect(page.getByRole("heading", { name: "Acesso clínico indisponível", exact: true })).toBeVisible();
  await page.goto("/demo"); await page.getByRole("button", { name: /Médico/ }).click(); await page.goto(`/workspace/medico/atendimentos/${anaAppointment.id}`);
  await page.getByRole("button", { name: "Visualizar documento", exact: true }).click(); await page.getByRole("button", { name: "Retirar do portal", exact: true }).click(); await page.keyboard.press("Escape");
  await page.goto("/portal/paciente/documentos"); await expect(page.getByRole("button", { name: "Visualizar documento", exact: true })).toHaveCount(0);
});

test("perfis recepção/financeiro e médico proprietário não recebem acesso clínico irrestrito", async ({ page }) => {
  for (const profile of [{ role: "secretaria", password: "secretaria123" }, { role: "financeiro", password: "financeiro123" }, { role: "medico", password: "medico123" }]) {
    await page.goto("/login"); await page.getByLabel("E-mail", { exact: true }).fill(`${profile.role}@crmfluxora.com`); await page.getByLabel("Senha", { exact: true }).fill(profile.password); await page.getByRole("button", { name: "Entrar na demonstração", exact: true }).click();
    await expect(page).not.toHaveURL(/\/login$/);
    if (profile.role === "medico") { await page.goto("/workspace/medico/atendimentos"); await expect(page.getByLabel("Profissional em demonstração", { exact: false })).toHaveCount(0); await page.goto("/workspace/medico/atendimentos/apt-009"); }
    else await page.goto("/workspace/medico/atendimentos/apt-002");
    await expect(page.getByRole("heading", { name: "Acesso clínico indisponível", exact: true })).toBeVisible();
  }
});

test("rascunho clínico isolado, migração v2 e restauração da demonstração", async ({ page, browser }) => {
  await page.addInitScript((data) => { if (!sessionStorage.getItem("fluxora-clinic-v1")) sessionStorage.setItem("fluxora-clinic-v1", JSON.stringify({ version: 2, nextId: data.nextId, patients: data.patients, patientChanges: data.patientChanges, contactRequests: data.contactRequests, appointments: data.appointments, activities: data.activities })); }, initialClinicData);
  await start(page, "apt-002"); await fillModel(page, clinic.doctorId); await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem("fluxora-clinic-v1")!).version)).toBe(7);
  const isolated = await browser.newContext(); const other = await isolated.newPage(); await other.goto("http://127.0.0.1:3100/workspace/medico/atendimentos/apt-002"); await expect(other.getByRole("button", { name: "Iniciar atendimento", exact: true })).toBeVisible(); await isolated.close();
  await page.getByRole("button", { name: "Reiniciar demonstração", exact: true }).click(); await expect(page).toHaveURL(/\/demo$/); await page.goto("/workspace/medico/atendimentos/apt-002"); await expect(page.getByRole("button", { name: "Iniciar atendimento", exact: true })).toBeVisible();
});

test("anexo de texto sintético, categorias documentais e prescrição sem validade", async ({ page }) => {
  await start(page, anaAppointment.id); await fillModel(page, clinic.doctorId); await finalize(page);
  await page.getByRole("button", { name: "Preparar documento", exact: true }).click();
  let composer = page.getByRole("dialog", { name: "Preparar documento", exact: true });
  await composer.getByRole("combobox", { name: "Categoria", exact: true }).selectOption("attachment");
  await composer.getByLabel("Título", { exact: true }).fill("Anexo sintético de teste");
  await composer.locator('input[type="file"]').setInputFiles({ name: "anexo-sintetico.txt", mimeType: "text/plain", buffer: Buffer.from("Texto sintético para validar o anexo local, sem dados reais.") });
  await expect(composer.getByLabel("Conteúdo sintético", { exact: false })).toHaveValue(/Texto sintético/);
  await composer.getByRole("checkbox").check(); await composer.getByRole("button", { name: "Salvar documento em preparação", exact: true }).click();
  await expect(page.locator("main:visible")).toContainText("Anexo sintético de teste");
  await page.getByRole("button", { name: "Preparar documento", exact: true }).click(); composer = page.getByRole("dialog", { name: "Preparar documento", exact: true });
  await composer.getByRole("combobox", { name: "Categoria", exact: true }).selectOption("prescription");
  await expect(composer).toContainText("Não gera medicamentos, doses, condutas ou assinatura");
  await composer.getByLabel("Título", { exact: true }).fill("Estrutura de documento");
  await composer.getByLabel("Conteúdo sintético", { exact: false }).fill("Modelo de interface sem medicamento, dose, orientação ou uso profissional.");
  await composer.getByRole("checkbox").check(); await composer.getByRole("button", { name: "Salvar documento em preparação", exact: true }).click();
  await page.locator("li").filter({ hasText: "Estrutura de documento" }).getByRole("button", { name: "Visualizar documento", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("SEM VALIDADE CLÍNICA");
  expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem("fluxora-clinic-v1")!).clinicalDocuments.every((entry: { releasedAt: string | null }) => entry.releasedAt === null))).toBe(true);
});

test("falha ao salvar rascunho clínico preserva entradas e não informa sucesso", async ({ page }) => {
  const data = apply(initialClinicData, { type: "start", appointmentId: "apt-002" });
  await page.addInitScript((data) => {
    sessionStorage.setItem("fluxora-clinic-v1", JSON.stringify(data));
    const original = Storage.prototype.setItem; Storage.prototype.setItem = function (key, value) { if (key === "fluxora-clinic-v1") throw new DOMException("Quota", "QuotaExceededError"); return original.call(this, key, value); };
  }, data);
  await page.goto("/workspace/medico/atendimentos/apt-002"); await fillModel(page, clinic.doctorId);
  await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Não foi possível salvar" }).last()).toBeVisible();
  await expect(page.locator("main:visible").getByLabel("História clínica", { exact: false }).filter({ visible: true })).toHaveValue(/Registro sintético/);
  await expect(page.getByRole("button", { name: "Salvar rascunho", exact: true })).toBeDisabled();
  expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem("fluxora-clinic-v1")!).encounters[0].revisions.length)).toBe(1);
});

for (const width of [1440, 768, 390, 375]) for (const theme of ["light", "dark"]) {
  test(`atendimento responsivo ${width} ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 }); await page.addInitScript((theme) => localStorage.setItem("theme", theme), theme);
    await start(page, "apt-002"); await fillModel(page, clinic.doctorId); await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({ path: `test-results/clinical-${width}-${theme}.png`, animations: "disabled" });
    await page.getByRole("button", { name: "Revisar e finalizar", exact: true }).click(); expect(await page.getByRole("dialog").evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true); await page.keyboard.press("Escape");
    await page.goto("/portal/paciente/documentos"); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}


