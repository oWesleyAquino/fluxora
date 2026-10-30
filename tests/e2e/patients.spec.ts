import { test as base, expect, type Page } from "@playwright/test";
import { initialClinicData, patients } from "../../src/lib/clinic/fixtures";
import { emptyPatient, patientSchema, savePatient, ageAt } from "../../src/lib/clinic/patients";
import { isClinicData, saveAppointment } from "../../src/lib/clinic/operations";

const test = base.extend<{ runtime: void }>({ runtime: [async ({ page }, use) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  await use(); expect(errors).toEqual([]);
}, { auto: true }] });
const input = { ...emptyPatient, name: "Renata Silveira", birthDate: "1991-04-12", phone: "(00) 00000-0301", email: "renata.silveira@pacientes.example" };

async function reception(page: Page) {
  await page.goto("/login");
  await page.locator("main:visible").getByLabel("E-mail", { exact: true }).filter({ visible: true }).fill("secretaria@crmfluxora.com");
  await page.locator("main:visible").getByLabel("Senha", { exact: true }).filter({ visible: true }).fill("secretaria123");
  await page.getByRole("button", { name: "Entrar na demonstração", exact: true }).click();
  await expect(page).toHaveURL(/\/workspace\/recepcao$/);
  await page.locator("aside").getByRole("link", { name: "Pacientes", exact: true }).click();
}
async function fillFirstStep(page: Page, values = input) {
  await page.locator("main:visible").getByLabel("Nome completo", { exact: false }).filter({ visible: true }).fill(values.name);
  await page.locator("main:visible").getByLabel("Data de nascimento", { exact: false }).filter({ visible: true }).fill(values.birthDate);
  await page.locator("main:visible").getByLabel("Telefone *", { exact: true }).filter({ visible: true }).fill(values.phone);
  await page.locator("main:visible").getByLabel("E-mail", { exact: true }).filter({ visible: true }).fill(values.email);
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
}
test("domínio: validação, responsáveis, duplicidade e integridade dos vínculos", () => {
  expect(patientSchema.safeParse(input).success).toBe(true);
  expect(patientSchema.safeParse({ ...input, email: "inválido" }).success).toBe(false);
  expect(patientSchema.safeParse({ ...input, phone: "11987654321" }).success).toBe(false);
  expect(patientSchema.safeParse({ ...input, birthDate: "2030-01-01" }).success).toBe(false);
  expect(patientSchema.safeParse({ ...input, birthDate: "2015-01-01" }).success).toBe(false);
  expect(patientSchema.safeParse({ ...input, birthDate: "2015-01-01", guardianName: "Sônia Silveira", guardianPhone: "(00) 00000-0302" }).success).toBe(true);
  expect(ageAt(patients[0].birthDate)).toBe(38);
  expect(savePatient(initialClinicData, { ...input, email: patients[0].email }, "reception").ok).toBe(false);
  expect(savePatient(initialClinicData, input, "finance").ok).toBe(false);
  const created = savePatient(initialClinicData, input, "reception");
  expect(created.ok).toBe(true);
  if (!created.ok) return;
  expect(isClinicData(created.data)).toBe(true);
  const appointment = saveAppointment(created.data, { patientId: "pat-1000", professionalId: "pro-camila", serviceId: "svc-retorno", roomId: "room-01", date: "2026-10-29", time: "16:15", duration: 45, status: "confirmed" });
  expect(appointment.ok).toBe(true);
  if (!appointment.ok) return;
  const edited = savePatient(appointment.data, { ...input, name: "Renata Silveira Costa" }, "doctor", "pat-1000");
  expect(edited.ok).toBe(true);
  if (!edited.ok) return;
  expect(isClinicData(edited.data)).toBe(true);
  expect(edited.data.appointments.find((entry) => entry.patientId === "pat-1000")).toBeDefined();
  expect(initialClinicData.patients).toHaveLength(12);
});

test("secretária cadastra, agenda pela ficha, edita e encontra o mesmo ID na Agenda", async ({ page }) => {
  await reception(page);
  await page.getByRole("link", { name: "Cadastrar paciente", exact: true }).click();
  await fillFirstStep(page);
  await page.locator("main:visible").getByLabel("Observações administrativas", { exact: true }).filter({ visible: true }).fill("Prefere confirmação por e-mail.");
  await expect(page.getByText("Alterações não salvas", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Salvar paciente", exact: true }).click();
  await expect(page).toHaveURL(/\/pacientes\/pat-\d+$/);
  const id = new URL(page.url()).pathname.split("/").at(-1)!;
  await expect(page.getByRole("heading", { name: input.name, exact: true })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Paciente cadastrado");
  await page.getByRole("button", { name: "Agendar consulta", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Novo agendamento", exact: true });
  await expect(dialog.getByLabel("Paciente", { exact: true }).filter({ visible: true })).toHaveValue(id);
  await dialog.getByLabel("Horário", { exact: true }).filter({ visible: true }).fill("16:15");
  await dialog.getByRole("button", { name: "Salvar agendamento", exact: true }).click();
  await page.getByRole("link", { name: "Editar cadastro", exact: true }).click();
  await expect(page).toHaveURL(/\/editar$/);
  await expect(page.getByRole("heading", { name: "Editar cadastro", exact: true })).toBeVisible();
  await page.locator("main:visible").getByLabel("Nome completo", { exact: false }).filter({ visible: true }).fill("Renata Silveira Costa");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Salvar paciente", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Renata Silveira Costa", exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Dados cadastrais", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Nome");
  await page.goto("/workspace/recepcao/agenda");
  await expect(page.getByRole("button", { name: /16:15.*Renata Silveira Costa/ })).toBeVisible();
  await page.goto("/demo");
  await page.getByRole("button", { name: /Médico/ }).click();
  await expect(page.getByRole("button", { name: /16:15.*Renata Silveira Costa/ })).toBeVisible();
  await page.goto("/demo");
  await page.getByRole("button", { name: /Recepção/ }).click();
  await page.goto("/workspace/recepcao/pacientes");
  await page.locator("main:visible").getByLabel("Buscar paciente", { exact: true }).filter({ visible: true }).fill(id);
  await expect(page.getByRole("link", { name: "Ver ficha de Renata Silveira Costa", exact: true })).toBeVisible();
  await page.reload();
  await page.locator("main:visible").getByLabel("Buscar paciente", { exact: true }).filter({ visible: true }).fill("0301");
  await expect(page.getByRole("link", { name: "Ver ficha de Renata Silveira Costa", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Reiniciar demonstração", exact: true }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await page.goto(`/workspace/recepcao/pacientes/${id}`);
  await expect(page.getByRole("heading", { name: "Ficha indisponível", exact: true })).toBeVisible();
});

test("campos obrigatórios, duplicidade, menor de idade e etapas preservadas", async ({ page }) => {
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/workspace/recepcao/pacientes/novo");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.locator(".field-error").first()).toBeVisible();
  await fillFirstStep(page, { ...input, birthDate: "2015-04-12" });
  await page.getByRole("button", { name: "Salvar paciente", exact: true }).click();
  await expect(page.getByText("Informe o nome completo do responsável legal para menores de 18 anos.", { exact: true })).toBeVisible();
  await page.locator("main:visible").getByLabel("Responsável legal", { exact: false }).filter({ visible: true }).fill("Sônia Silveira");
  await page.locator("main:visible").getByLabel("Telefone do responsável", { exact: false }).filter({ visible: true }).fill("(00) 00000-0302");
  await page.getByRole("button", { name: "Voltar à identificação", exact: true }).click();
  await expect(page.locator("main:visible").getByLabel("Nome completo", { exact: false }).filter({ visible: true })).toHaveValue(input.name);
  await page.locator("main:visible").getByLabel("E-mail", { exact: true }).filter({ visible: true }).fill("ana.martins@pacientes.example");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.locator("main:visible").getByLabel("Responsável legal", { exact: false }).filter({ visible: true })).toHaveValue("Sônia Silveira");
  await page.getByRole("button", { name: "Salvar paciente", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Possível duplicidade" })).toBeVisible();
  await expect(page).toHaveURL(/\/novo$/);
});

test("rascunho persiste no recarregamento e alerta ao sair", async ({ page }) => {
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/workspace/recepcao/pacientes/novo");
  await fillFirstStep(page);
  await page.locator("main:visible").getByLabel("Endereço", { exact: true }).filter({ visible: true }).fill("Alameda Aurora, 200 · cenário");
  await page.reload();
  await expect(page.getByText("Rascunho restaurado desta aba.", { exact: true })).toBeVisible();
  await expect(page.locator("main:visible").getByLabel("Endereço", { exact: true }).filter({ visible: true })).toHaveValue("Alameda Aurora, 200 · cenário");
  await page.getByRole("button", { name: "Voltar à identificação", exact: true }).click();
  await expect(page.locator("main:visible").getByLabel("Nome completo", { exact: false }).filter({ visible: true })).toHaveValue(input.name);
});

test("tabela: busca por contato, filtros, ordenação, paginação e vazio", async ({ page }) => {
  await reception(page);
  await expect(page.locator("tbody tr")).toHaveCount(6);
  await page.getByRole("button", { name: "Próxima", exact: true }).click();
  await expect(page.getByText("7–12 de 12 pacientes", { exact: true })).toBeVisible();
  await page.locator("main:visible").getByLabel("Ordenar por", { exact: true }).filter({ visible: true }).selectOption("created-desc");
  await expect(page.locator("tbody tr").first()).toContainText("Bruno Carvalho");
  await page.locator("main:visible").getByLabel("Buscar paciente", { exact: true }).filter({ visible: true }).fill("ana.martins@pacientes.example");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.locator("main:visible").getByLabel("Consultas futuras", { exact: true }).filter({ visible: true }).selectOption("no");
  await expect(page.getByRole("heading", { name: "Nenhum paciente encontrado", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Limpar filtros", exact: true }).click();
  await expect(page.locator("tbody tr")).toHaveCount(6);
});

test("financeiro vê projeção mínima e a recepção não ganha acesso clínico", async ({ page }) => {
  await page.goto("/workspace/financeiro/pacientes/pat-ana");
  await expect(page.getByRole("link", { name: "Editar cadastro", exact: true })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Consultas", exact: true })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Documentos", exact: true })).toHaveCount(0);
  await page.getByRole("tab", { name: "Dados cadastrais", exact: true }).click();
  await expect(page.getByRole("tabpanel")).not.toContainText(/Nascimento|Responsável|Emergência|Observações|38 anos/);
  await page.getByRole("tab", { name: "Financeiro", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("R$");
  await page.goto("/workspace/recepcao/pacientes/pat-ana");
  await expect(page.getByRole("tab", { name: "Registros clínicos", exact: true })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Financeiro", exact: true })).toHaveCount(0);
  await page.goto("/workspace/medico/pacientes/pat-ana");
  await page.getByRole("tab", { name: "Registros clínicos", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Registros clínicos autorizados", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Editar cadastro", exact: true })).toBeVisible();
});

test("portal solicita contato e recepção aplica sem expor outros pacientes", async ({ page }) => {
  await page.goto("/portal/paciente/cadastro?patientId=pat-carlos");
  await expect(page.getByRole("heading", { name: "Ana Martins", exact: true })).toBeVisible();
  await expect(page.locator("main")).not.toContainText("Carlos Oliveira");
  await page.getByRole("tab", { name: "Dados cadastrais", exact: true }).click();
  await page.locator("main:visible").getByLabel("Novo telefone", { exact: true }).filter({ visible: true }).fill("(00) 00000-0401");
  await page.getByRole("button", { name: "Solicitar alteração", exact: true }).click();
  await expect(page.getByText("Solicitação pendente de análise pela recepção.", { exact: true })).toBeVisible();
  await page.goto("/workspace/recepcao/pacientes/pat-ana");
  await page.getByRole("tab", { name: "Dados cadastrais", exact: true }).click();
  await page.getByRole("button", { name: "Aplicar contatos solicitados", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("(00) 00000-0401");
  await page.goto("/portal/paciente");
  await expect(page.locator("main")).toContainText("(00) 00000-0401");
});

test("abas por teclado, documentos administrativos e calendário vinculado", async ({ page }) => {
  await page.goto("/workspace/recepcao/pacientes/pat-ana");
  await page.getByRole("tab", { name: "Resumo", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Consultas", exact: true })).toBeFocused();
  await page.getByRole("link", { name: "Abrir este dia na agenda", exact: true }).first().click();
  await expect(page).toHaveURL(/data=2026-10-26/);
  await expect(page.locator("main:visible").getByLabel("Data da agenda", { exact: true }).filter({ visible: true })).toHaveValue("2026-10-26");
  await page.goto("/workspace/recepcao/pacientes/pat-ana");
  await page.getByRole("tab", { name: "Documentos", exact: true }).click();
  await page.getByRole("button", { name: "Visualizar resumo cadastral", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Pré-visualização administrativa", exact: true });
  await expect(dialog).toContainText("Não constitui documento de identificação ou documento médico");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Visualizar resumo cadastral", exact: true })).toBeFocused();
});

test("migração de sessão v1 mantém alterações de agenda existentes", async ({ page }) => {
  const legacy = { version: 1, nextId: 1000, appointments: initialClinicData.appointments.map((entry) => entry.id === "apt-003" ? { ...entry, time: "16:15" } : entry), activities: initialClinicData.activities };
  await page.addInitScript((data) => sessionStorage.setItem("fluxora-clinic-v1", JSON.stringify(data)), legacy);
  await page.goto("/workspace/recepcao/agenda");
  await expect(page.locator('[data-appointment-id="apt-003"]')).toContainText("Ana Martins");
  await expect(page.getByRole("button", { name: /16:15.*Ana Martins/ })).toBeVisible();
  await expect(page.locator("main .storage-error")).toHaveCount(0);
});

test("edição de Ana atualiza o portal sem alterar sua conta ou vínculos", async ({ page }) => {
  await page.goto("/workspace/recepcao/pacientes/pat-ana/editar");
  await page.locator("main:visible").getByLabel("Nome completo", { exact: false }).filter({ visible: true }).fill("Ana Martins Souza");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Salvar paciente", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Ana Martins Souza", exact: true })).toBeVisible();
  await page.goto("/portal/paciente");
  await expect(page.locator(".portal-user-name")).toHaveText("Ana Martins Souza");
  await expect(page.locator('[data-appointment-id="apt-003"]')).toContainText("Consulta de retorno");
  await page.goto("/workspace/recepcao/agenda");
  await expect(page.locator('[data-appointment-id="apt-003"]')).toContainText("Ana Martins Souza");
});

test("falha ao salvar cadastro mantém entradas e não cria paciente", async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "fluxora-clinic-v1") throw new DOMException("Quota", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await page.goto("/workspace/recepcao/pacientes/novo");
  await fillFirstStep(page);
  await page.getByRole("button", { name: "Salvar paciente", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Não foi possível salvar" }).last()).toBeVisible();
  await expect(page).toHaveURL(/\/novo$/);
  await expect(page.getByRole("button", { name: "Salvar paciente", exact: true })).toBeDisabled();
  expect(await page.evaluate(() => sessionStorage.getItem("fluxora-clinic-v1"))).toBeNull();
});

for (const width of [1440, 1024, 768, 390, 320]) {
  test(`pacientes: listagem, ficha e formulário em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    if (width === 390) await page.emulateMedia({ colorScheme: "dark" });
    for (const path of ["/workspace/recepcao/pacientes", "/workspace/recepcao/pacientes/pat-ana", "/workspace/recepcao/pacientes/novo", "/workspace/financeiro/pacientes", "/portal/paciente/cadastro"]) {
      await page.goto(path);
      await expect(page.locator("main h1")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (path.endsWith("/novo")) await page.screenshot({ path: `test-results/patients-form-${width}.png`, fullPage: true, animations: "disabled" });
    }
    await page.goto("/workspace/recepcao/pacientes");
    await page.screenshot({ path: `test-results/patients-list-${width}.png`, fullPage: true, animations: "disabled" });
    await page.goto("/workspace/recepcao/pacientes/pat-ana");
    await page.screenshot({ path: `test-results/patients-profile-${width}.png`, fullPage: true, animations: "disabled" });
  });
}


