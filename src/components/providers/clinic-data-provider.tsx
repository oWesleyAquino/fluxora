"use client";
import { createAdminSeed } from "@/lib/admin/seed";
import { mutateAdmin } from "@/lib/admin/operations";
import { appointmentUnit } from "@/lib/admin/scheduling";
import { authorizedUnitIds, allowed } from "@/lib/admin/permissions";
import type { AdminCommand } from "@/lib/admin/types";
import { createProjectSeed } from "@/lib/projects/seed";
import { mutateProjects } from "@/lib/projects/operations";
import type { ProjectCommand } from "@/lib/projects/types";


import { createContext, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { clinic, initialClinicData, patients } from "@/lib/clinic/fixtures";
import { isClinicData, saveAppointment } from "@/lib/clinic/operations";
import { CLINIC_CHANGE_EVENT, CLINIC_STORAGE_KEY } from "@/lib/clinic/storage";
import type { AppointmentInput, ClinicData, MutationResult, PatientInput } from "@/lib/clinic/types";
import { contactSchema, savePatient, type PatientRole } from "@/lib/clinic/patients";
import { useDemoSession } from "./demo-session-provider";
import { mutateClinical, type ClinicalCommand } from "@/lib/clinic/clinical";
import { mutateFinance } from "@/lib/finance/operations";
import { createFinanceSeed } from "@/lib/finance/seed";
import type { FinanceCommand } from "@/lib/finance/types";
import type { PortalCommand } from "@/lib/portal/types";
import { createPortalSeed } from "@/lib/portal/seed";
import { canOperatePortal, mutatePortal } from "@/lib/portal/operations";
import { withPortalNotifications } from "@/lib/portal/notifications";

function snapshot() {
  try { return window.sessionStorage.getItem(CLINIC_STORAGE_KEY) ?? "empty"; }
  catch { return "storage-error"; }
}
function subscribe(callback: () => void) {
  window.addEventListener(CLINIC_CHANGE_EVENT, callback);
  return () => window.removeEventListener(CLINIC_CHANGE_EVENT, callback);
}
function decode(raw: string): { data: ClinicData; error: string | null } {
  if (["empty", "server"].includes(raw)) return { data: initialClinicData, error: null };
  if (raw === "storage-error") return { data: initialClinicData, error: "O armazenamento da aba está bloqueado. As alterações estão indisponíveis." };
  try {
    let value: unknown = JSON.parse(raw);
    // Keep existing appointment IDs and session edits when upgrading the old demo schema.
    if (value && typeof value === "object" && "version" in value && value.version === 1) value = { ...value, version: 2, patients, patientChanges: [], contactRequests: [] };
    if (value && typeof value === "object" && "version" in value && value.version === 2) value = { ...value, version: 3, encounters: [], clinicalDocuments: [] };
    if (value && typeof value === "object" && "version" in value && value.version === 3 && "appointments" in value && Array.isArray(value.appointments)) value = { ...value, version: 4, finance: createFinanceSeed(value.appointments) };
    if (value && typeof value === "object" && "version" in value && value.version === 4) value = { ...value, version: 5, portal: createPortalSeed() };
    if (value && typeof value === "object" && "version" in value && value.version === 5) value = { ...value, version: 6, work: createProjectSeed() };
    if (value && typeof value === "object" && "version" in value && value.version === 6) value = { ...value, version: 7, admin: createAdminSeed() };
    if (isClinicData(value)) return { data: value, error: null };
  } catch { /* Invalid demo storage is recoverable with the explicit reset action. */ }
  return { data: initialClinicData, error: "Os dados desta sessão são incompatíveis. Exibindo a base inicial; reinicie a demonstração para continuar." };
}

type ClinicContextValue = {
  data: ClinicData;
  ready: boolean;
  storageError: string | null;
  save: (input: AppointmentInput, id?: string) => { ok: boolean; error?: string };
  savePatient: (input: PatientInput, actor: PatientRole, id?: string) => { ok: boolean; error?: string; patientId?: string };
  requestContacts: (input: { phone: string; email: string; address: string }) => { ok: boolean; error?: string };
  applyRequest: (requestId: string, actor: PatientRole) => { ok: boolean; error?: string };
  clinical: (command: ClinicalCommand) => { ok: boolean; error?: string };
  financial: (command: FinanceCommand) => { ok: boolean; error?: string };
  administrative: (command: AdminCommand) => { ok: boolean; error?: string };
  projects: (command: ProjectCommand) => { ok: boolean; error?: string };
  portal: (command: PortalCommand) => { ok: boolean; error?: string; appointmentId?: string };
};
const ClinicContext = createContext<ClinicContextValue | null>(null);

export function ClinicDataProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "server");
  const parsed = useMemo(() => decode(raw), [raw]);
  const { resetVersion, role, clinicalProfessionalId, exploring, ended } = useDemoSession();
  const [writeError, setWriteError] = useState<{ version: number; message: string } | null>(null);
  const storageError = parsed.error ?? (writeError?.version === resetVersion ? writeError.message : null);

  function commit(result: MutationResult) {
    if (ended) return { ok: false, error: "Sessão demonstrativa encerrada. Entre novamente para salvar alterações." };
    if (!result.ok) return result;
    const before = decode(snapshot());
    const updated = before.error ? result.data : withPortalNotifications(before.data, result.data);
    try {
      window.sessionStorage.setItem(CLINIC_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      const message = "Não foi possível salvar nesta aba. Verifique o armazenamento do navegador ou reinicie a demonstração.";
      setWriteError({ version: resetVersion, message });
      return { ok: false, error: message };
    }
    setWriteError(null);
    window.dispatchEvent(new Event(CLINIC_CHANGE_EVENT));
    return { ok: true };
  }

  function administrative(command: AdminCommand) {
    const current = decode(snapshot());
    if (current.error) return { ok: false, error: current.error };
    return commit(mutateAdmin(current.data,{role,professionalId:clinicalProfessionalId},command));
  }
  function save(input: AppointmentInput, id?: string) {
    const current = decode(snapshot());
    if (current.error) return { ok: false, error: current.error };
    if (!allowed(current.data.admin,{role,professionalId:clinicalProfessionalId},"agenda.edit")) return {ok:false,error:"A permissão demonstrativa de editar a agenda está desabilitada neste perfil."};
    if(!authorizedUnitIds(current.data.admin,{role,professionalId:clinicalProfessionalId}).includes(appointmentUnit(current.data.admin,input)))return {ok:false,error:"Unidade fora do escopo autorizado desta conta demonstrativa."};
    return commit(saveAppointment(current.data, input, id));
  }
  function clinical(command: ClinicalCommand) {
    const current = decode(snapshot());
    if (current.error) return { ok: false, error: current.error };
    return commit(mutateClinical(current.data, { role, professionalId: clinicalProfessionalId, exploring }, command));
  }
  function financial(command: FinanceCommand) {
    const current = decode(snapshot());
    if (current.error) return { ok: false, error: current.error };
    return commit(mutateFinance(current.data, { role, professionalId: clinicalProfessionalId }, command));
  }
  function projects(command: ProjectCommand) {
    const current = decode(snapshot());
    if (current.error) return { ok: false, error: current.error };
    return commit(mutateProjects(current.data, { role, professionalId: clinicalProfessionalId, admin: current.data.admin }, command));
  }
  function portal(command: PortalCommand) {
    const current = decode(snapshot());
    if (current.error) return { ok: false, error: current.error };
    const result = commit(mutatePortal(current.data, role, command));
    return { ...result, appointmentId: result.ok ? command.type === "book" ? `apt-${current.data.nextId}` : command.type === "reschedule" || command.type === "cancel" ? command.id : undefined : undefined };
  }
  function persistPatient(input: PatientInput, actor: PatientRole, id?: string) {
    const current = decode(snapshot());
    if (current.error) return { ok: false, error: current.error };
    if (!allowed(current.data.admin,{role,professionalId:clinicalProfessionalId},id?"patients.edit":"patients.create")) return {ok:false,error:"Operação de cadastro desabilitada nas permissões demonstrativas."};
    const result = commit(savePatient(current.data, input, actor, id));
    return { ...result, patientId: result.ok ? id ?? `pat-${current.data.nextId}` : undefined };
  }
  function requestContacts(input: { phone: string; email: string; address: string }) {
    if (!canOperatePortal(role)) return { ok: false, error: "Escolha a experiência do paciente para solicitar alterações próprias." };
    const current = decode(snapshot());
    if (current.error) return { ok: false, error: current.error };
    if(!allowed(current.data.admin,{role,professionalId:clinicalProfessionalId},"portal.edit"))return {ok:false,error:"Ação desabilitada nas permissões demonstrativas."};
    const parsed = contactSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const patient = current.data.patients.find((entry) => entry.id === clinic.portalPatientId)!;
    if (patient.phone === parsed.data.phone && patient.email === parsed.data.email && patient.address === parsed.data.address) return { ok: false, error: "Altere ao menos um contato antes de solicitar a atualização." };
    if (current.data.contactRequests.length >= 5000) return { ok: false, error: "Limite de solicitações atingido. Reinicie a demonstração." };
    if (current.data.contactRequests.some((entry) => entry.patientId === clinic.portalPatientId && entry.status === "pending")) return { ok: false, error: "Já existe uma solicitação pendente de análise pela recepção." };
    return commit({ ok: true, data: { ...current.data, nextId: current.data.nextId + 1,
      contactRequests: [{ ...parsed.data, id: `request-${current.data.nextId}`, patientId: clinic.portalPatientId, at: new Date().toISOString(), status: "pending" }, ...current.data.contactRequests] } });
  }
  function applyRequest(requestId: string, actor: PatientRole) {
    const current = decode(snapshot());
    if (current.error) return { ok: false, error: current.error };
    if(!allowed(current.data.admin,{role,professionalId:clinicalProfessionalId},"patients.edit"))return {ok:false,error:"Ação desabilitada nas permissões demonstrativas."};
    const request = current.data.contactRequests.find((entry) => entry.id === requestId && entry.status === "pending");
    const patient = current.data.patients.find((entry) => entry.id === request?.patientId);
    if (!request || !patient) return { ok: false, error: "Solicitação não encontrada ou já aplicada." };
    const result = savePatient(current.data, { ...patient, phone: request.phone, email: request.email, address: request.address }, actor, patient.id);
    if (!result.ok) return result;
    return commit({ ok: true, data: { ...result.data, contactRequests: result.data.contactRequests.map((entry) => entry.id === requestId ? { ...entry, status: "applied" } : entry) } });
  }

  return <ClinicContext.Provider value={{ data: parsed.data, ready: raw !== "server", storageError, save, savePatient: persistPatient, requestContacts, applyRequest, clinical, financial, portal, projects, administrative }}>{children}</ClinicContext.Provider>;
}

export function useClinicData() {
  const value = useContext(ClinicContext);
  if (!value) throw new Error("useClinicData requer ClinicDataProvider.");
  return value;
}
