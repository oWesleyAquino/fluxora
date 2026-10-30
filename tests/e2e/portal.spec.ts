import { test as base, expect, type Page } from "@playwright/test";
import { initialClinicData, clinic } from "../../src/lib/clinic/fixtures";
import { isClinicData, saveAppointment } from "../../src/lib/clinic/operations";
import { mutatePortal } from "../../src/lib/portal/operations";
import { withPortalNotifications } from "../../src/lib/portal/notifications";
import { mutateClinical, clinicalModels } from "../../src/lib/clinic/clinical";
import type { ClinicData, MutationResult } from "../../src/lib/clinic/types";
const test = base.extend<{
    runtime: void;
}>({ runtime: [async ({ page }, use) => { const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); await use(); expect(errors).toEqual([]); }, { auto: true }] });
function changed(before: ClinicData, result: MutationResult) { expect(result.ok, result.ok ? '' : result.error).toBe(true); if (!result.ok)
    throw Error(result.error); const data = withPortalNotifications(before, result.data); expect(isClinicData(data)).toBe(true); return data; }
async function patient(page: Page) { await page.goto('/login'); await page.getByLabel('E-mail', { exact: true }).fill('paciente@crmfluxora.com'); await page.getByLabel('Senha', { exact: true }).fill('paciente123'); await page.getByRole('button', { name: 'Entrar na demonstração', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Olá, Ana', exact: true })).toBeVisible(); }
async function booking(page: Page) { await page.goto('/portal/paciente/agendar'); await page.getByLabel('Especialidade', { exact: true }).selectOption('Medicina'); await page.getByLabel('Tipo de atendimento', { exact: true }).selectOption('svc-retorno'); await page.getByRole('button', { name: 'Continuar', exact: true }).click(); await page.getByRole('button', { name: 'Continuar', exact: true }).click(); await page.getByLabel('Data da consulta', { exact: true }).fill('2026-11-03'); await page.getByRole('button', { name: '08:00', exact: true }).click(); await page.getByRole('button', { name: 'Continuar', exact: true }).click(); await page.getByRole('button', { name: 'Enviar solicitação', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Solicitação recebida', exact: true })).toBeVisible(); await page.getByRole('link', { name: 'Acompanhar consulta', exact: true }).click(); await expect(page).toHaveURL(/consultas\/apt-/); }
test('portal domínio: solicita, confirma, atende e libera documento sem duplicar registros', () => {
    let data = initialClinicData;
    const input = { serviceId: 'svc-retorno', professionalId: 'pro-camila', date: '2026-10-29', time: '09:00' };
    expect(mutatePortal(data, 'patient', { type: 'book', input: { ...input, time: '09:30' } }).ok).toBe(false);
    // Free the current synthetic interval through the same administrative operation.
    for (const entry of data.appointments.filter(entry => entry.date === clinic.referenceDate && entry.status !== "completed" && entry.time < "09:45" && (entry.professionalId === clinic.doctorId || entry.patientId === clinic.portalPatientId))) {
        data = changed(data, saveAppointment(data, { ...entry, status: "cancelled" }, entry.id));
    }
    const id = `apt-${data.nextId}`;
    data = changed(data, mutatePortal(data, 'patient', { type: 'book', input }));
    const appointment = data.appointments.find(entry => entry.id === id)!;
    expect(appointment.status).toBe('requested');
    expect(mutateClinical(data, { role: 'doctor', professionalId: clinic.doctorId }, { type: 'start', appointmentId: id }).ok).toBe(false);
    data = changed(data, saveAppointment(data, { ...appointment, status: 'confirmed' }, id));
    expect(data.portal.notifications[0].title).toBe('Consulta confirmada');
    const actor = { role: 'doctor' as const, professionalId: clinic.doctorId };
    data = changed(data, mutateClinical(data, actor, { type: 'start', appointmentId: id }));
    const encounterId = data.encounters[0].id;
    const fields = Object.fromEntries(clinicalModels[clinic.doctorId].map(f => [f.key, `Texto sintético de demonstração: ${f.label}.`]));
    data = changed(data, mutateClinical(data, actor, { type: 'finalize', encounterId, fields, expectedRevision: 1 }));
    data = changed(data, mutateClinical(data, actor, { type: 'document', encounterId, category: 'guidance', title: 'Informativo fictício', content: 'Texto sintético sem orientação clínica ou validade profissional.', filename: '' }));
    const doc = data.clinicalDocuments[0].id;
    data = changed(data, mutateClinical(data, actor, { type: 'review-document', documentId: doc }));
    data = changed(data, mutateClinical(data, actor, { type: 'release', documentId: doc }));
    expect(data.portal.notifications[0].title).toBe('Documento disponibilizado');
    expect(data.appointments.filter(a => a.id === id)).toHaveLength(1);
});
test('portal: login, agendamento, reagendamento, cancelamento e persistência', async ({ page }) => { await patient(page); await expect(page.locator('[data-appointment-id="apt-003"]')).toBeVisible(); await booking(page); await expect(page.getByText('Solicitada', { exact: true })).toBeVisible(); await page.getByRole('button', { name: 'Solicitar reagendamento', exact: true }).click(); await page.getByLabel('Data da consulta', { exact: true }).fill('2026-11-04'); await page.getByRole('button', { name: '08:00', exact: true }).click(); await page.getByRole('button', { name: 'Continuar', exact: true }).click(); await page.getByRole('button', { name: 'Confirmar solicitação de reagendamento', exact: true }).click(); await page.getByRole('button', { name: 'Voltar aos detalhes', exact: true }).click(); await expect(page.getByText(/4 de novembro de 2026/).first()).toBeVisible(); await page.getByRole('button', { name: 'Cancelar consulta', exact: true }).click(); await page.getByRole('button', { name: 'Confirmar cancelamento', exact: true }).click(); await expect(page.getByText('Cancelada', { exact: true })).toBeVisible(); await page.reload(); await expect(page.getByText('Cancelada', { exact: true })).toBeVisible(); await page.goto('/portal/paciente/notificacoes'); await expect(page.getByText('Consulta cancelada', { exact: true })).toBeVisible(); await page.getByRole('button', { name: 'Marcar todas como lidas' }).click(); await page.getByLabel('Somente não lidas').check(); await expect(page.getByText('Nenhuma notificação neste filtro.')).toBeVisible(); });
test('portal: solicitação aparece na recepção e confirmação volta ao paciente', async ({ page }) => { await patient(page); await booking(page); const id = page.url().split('/').at(-1)!; await page.goto('/demo'); await page.getByRole('button', { name: /Recepção/ }).click(); await page.goto('/workspace/recepcao/agenda?data=2026-11-03'); const row = page.locator(`[data-appointment-id="${id}"]`); await row.click(); await page.getByRole('button', { name: 'Confirmar solicitação', exact: true }).click(); await page.goto('/demo'); await page.getByRole('button', { name: /Paciente/ }).click(); await page.goto(`/portal/paciente/consultas/${id}`); await expect(page.getByText('Confirmada', { exact: true })).toBeVisible(); });
test('portal: upload, prévia e download com identificação fictícia', async ({ page }) => { await patient(page); await page.goto('/portal/paciente/documentos'); await page.getByLabel('Título do documento').fill('Anexo sintético de teste'); await page.getByLabel('Consulta relacionada').selectOption('apt-003'); await page.getByLabel('Arquivo sintético', { exact: true }).setInputFiles({ name: 'exemplo.txt', mimeType: 'text/plain', buffer: Buffer.from('Conteúdo inteiramente sintético para teste de interface.') }); await page.getByLabel(/Confirmo que o arquivo/).check(); await page.getByRole('button', { name: 'Enviar documento demonstrativo' }).click(); await page.getByRole('link', { name: 'Visualizar documento', exact: true }).click(); await expect(page.getByText(/DOCUMENTO FICTÍCIO/)).toBeVisible(); const download = page.waitForEvent('download'); await page.getByRole('button', { name: 'Baixar documento demonstrativo' }).click(); const file = await download; const stream = await file.createReadStream(); const chunks: Buffer[] = []; for await (const chunk of stream)
    chunks.push(Buffer.from(chunk)); expect(Buffer.concat(chunks).toString('utf8')).toContain('SEM VALIDADE CLÍNICA'); await page.goto('/portal/paciente/documentos/doc-outro-paciente'); await expect(page.getByRole('heading', { name: 'Documento indisponível' })).toBeVisible(); await page.goto('/portal/paciente/consultas/apt-002'); await expect(page.getByRole('heading', { name: 'Consulta indisponível' })).toBeVisible(); });
test('portal: preferências, teclado, mobile e tema', async ({ page }) => { await patient(page); await page.goto('/portal/paciente/cadastro'); await page.getByLabel('Ocultar valores nos resumos do portal').check(); await page.getByRole('button', { name: 'Salvar preferências' }).click(); await page.goto('/portal/paciente'); await expect(page.getByText('Valores ocultos no resumo')).toBeVisible(); await page.setViewportSize({ width: 390, height: 844 }); await expect(page.getByRole('navigation', { name: 'Navegação inferior' })).toBeVisible(); await page.getByRole('navigation', { name: 'Navegação inferior' }).getByRole('link', { name: 'Consultas', exact: true }).focus(); await page.keyboard.press('Enter'); await expect(page.getByRole('heading', { name: 'Minhas consultas' })).toBeVisible(); for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
} await page.screenshot({ path: 'test-results/portal-desktop.png', fullPage: true }); });
test('portal: política, conflito, identidade e schema', () => { const a = initialClinicData.appointments.find(a => a.id === 'apt-003')!; expect(mutatePortal(initialClinicData, 'patient', { type: 'cancel', id: a.id }).ok).toBe(false); expect(mutatePortal(initialClinicData, 'reception', { type: 'book', input: { serviceId: 'svc-retorno', professionalId: 'pro-camila', date: '2026-11-03', time: '08:00' } }).ok).toBe(false); expect(mutatePortal(initialClinicData, 'patient', { type: 'cancel', id: 'apt-002' }).ok).toBe(false); expect(isClinicData({ ...initialClinicData, portal: { ...initialClinicData.portal, uploads: [{ id: 'upload-999', patientId: 'pat-carlos' }] } })).toBe(false); });

test('portal: falha de armazenamento preserva revisão e não confirma solicitação', async ({page}) => {
 await patient(page); await page.goto('/portal/paciente/agendar');
 await page.getByLabel('Especialidade',{exact:true}).selectOption('Medicina');
 await page.getByLabel('Tipo de atendimento',{exact:true}).selectOption('svc-retorno');
 await page.getByRole('button',{name:'Continuar',exact:true}).click(); await page.getByRole('button',{name:'Continuar',exact:true}).click();
 await page.getByLabel('Data da consulta').fill('2026-11-03'); await page.getByRole('button',{name:'08:00',exact:true}).click(); await page.getByRole('button',{name:'Continuar',exact:true}).click();
 await page.evaluate(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='fluxora-clinic-v1')throw new DOMException('Quota','QuotaExceededError');original.call(this,key,value);};});
 await page.getByRole('button',{name:'Enviar solicitação',exact:true}).click();
 await expect(page.getByRole('alert').first()).toContainText('Não foi possível salvar');
 await expect(page.getByRole('heading',{name:'Solicitação recebida',exact:true})).toHaveCount(0);
 await expect(page.getByText('3 de novembro de 2026 às 08:00')).toBeVisible();
});
test('portal: pagamento em análise, atualização financeira e notificação de confirmação', async ({page})=>{
 await patient(page);await page.goto('/portal/paciente/financeiro/cobrancas/charge-apt-003');
 await page.getByRole('button',{name:'Simular pagamento',exact:true}).click(); await page.getByRole('button',{name:'Informar para conferência',exact:true}).click();
 await expect(page.getByText(/Pagamento informado aguardando conferência/)).toBeVisible();
 await page.goto('/demo');await page.getByRole('button',{name:/Financeiro/}).click();await page.goto('/workspace/financeiro/financeiro/conciliacao');
 await expect(page.locator('main')).toContainText('Ana Martins');
});
test('portal: filtros de histórico, tema escuro e páginas mobile sem overflow', async ({page})=>{
 await patient(page);await page.goto('/portal/paciente/consultas');await page.getByLabel('Situação',{exact:false}).selectOption('past');await expect(page.getByText('Realizada',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Ativar tema escuro',exact:true}).click();await expect(page.locator('html')).toHaveClass(/dark/);
 await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:320,height:800});
 for(const path of ['','/agendar','/consultas/apt-003','/documentos','/notificacoes','/cadastro']){await page.goto(`/portal/paciente${path}`);await expect(page.locator('h1')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
 await page.goto('/portal/paciente');await page.screenshot({path:'test-results/portal-mobile-dark.png',fullPage:true});
});
