import { allowed } from "../admin/permissions";
import { z } from "zod";
import type { DemoRole } from "@/lib/demo-auth";
import { clinic, professionals } from "./fixtures";
import type { ClinicData, ClinicalDocument, ClinicalEncounter, MutationResult } from "./types";

export const clinicalModels: Record<string, readonly { key: string; label: string }[]> = {
  "pro-camila": [
    { key: "reason", label: "Motivo da consulta" }, { key: "history", label: "História clínica" },
    { key: "exam", label: "Exame físico" }, { key: "assessment", label: "Avaliação e hipóteses diagnósticas" },
    { key: "plan", label: "Conduta e orientações" }, { key: "followup", label: "Acompanhamento" },
  ],
  "pro-beatriz": [
    { key: "context", label: "Contexto do atendimento" }, { key: "session", label: "Registro técnico da sessão" },
    { key: "observations", label: "Observações profissionais" }, { key: "interventions", label: "Intervenções realizadas" },
    { key: "followup", label: "Planejamento do acompanhamento" },
  ],
  "pro-rafael": [
    { key: "complaint", label: "Queixa funcional" }, { key: "evaluation", label: "Avaliação funcional" },
    { key: "goals", label: "Objetivos terapêuticos" }, { key: "interventions", label: "Intervenções realizadas" },
    { key: "response", label: "Resposta ao atendimento" }, { key: "continuity", label: "Plano de continuidade" },
  ],
  "pro-marina": [
    { key: "reason", label: "Motivo do atendimento" }, { key: "evaluation", label: "Avaliação nutricional" },
    { key: "foodHistory", label: "Histórico alimentar" }, { key: "goals", label: "Objetivos de acompanhamento" },
    { key: "plan", label: "Orientações e plano" }, { key: "return", label: "Retorno" },
  ],
};
export const documentCategories = { guidance: "Orientações de acompanhamento", request: "Solicitação demonstrativa", attachment: "Documento anexado", prescription: "Prescrição demonstrativa", exam: "Exames", result: "Resultados", declaration: "Declarações" } as const;
export type ClinicalActor = { role: DemoRole; professionalId: string; exploring?: boolean };
export type ClinicalCommand =
  | { type: "start"; appointmentId: string }
  | { type: "save" | "finalize"; encounterId: string; fields: Record<string, string>; expectedRevision: number }
  | { type: "amend"; encounterId: string; reason: string; note: string; expectedRevision: number }
  | { type: "document"; encounterId: string; category: ClinicalDocument["category"]; title: string; content: string; filename: string }
  | { type: "review-document" | "release" | "revoke"; documentId: string };

export function authorizedProfessional(actor: ClinicalActor) {
  return (actor.role === "visitor" || actor.role === "doctor" && (actor.professionalId === clinic.doctorId || actor.exploring === true)) && professionals.some((entry) => entry.id === actor.professionalId);
}
export function canReadEncounter(actor: ClinicalActor, encounter: ClinicalEncounter) { return authorizedProfessional(actor) && encounter.professionalId === actor.professionalId; }
export function emptyClinicalFields(professionalId: string) { return Object.fromEntries((clinicalModels[professionalId] ?? []).map((field) => [field.key, ""])); }
function validFields(professionalId: string, fields: Record<string, string>, complete = false) {
  const model = clinicalModels[professionalId];
  return model && Object.keys(fields).length === model.length && model.every(({ key }) => typeof fields[key] === "string" && fields[key].length <= 5000 && (!complete || fields[key].trim().length >= 3));
}
const reject = (error: string): MutationResult => ({ ok: false, error });

/** Demonstration rules only. All source data and permissions live in the browser. */
export function mutateClinical(data: ClinicData, actor: ClinicalActor, command: ClinicalCommand): MutationResult {
 if(!allowed(data.admin,actor,"clinical.edit"))return reject("Ação clínica desabilitada nas permissões demonstrativas; o vínculo assistencial continua obrigatório.");
  if (!authorizedProfessional(actor)) return reject("Acesso clínico indisponível neste perfil.");
  if (data.encounters.length >= 2000 || data.clinicalDocuments.length >= 5000 || data.nextId >= 999990) return reject("Limite da demonstração atingido. Restaure os dados iniciais.");
  const at = new Date().toISOString();
  const next = { ...data, nextId: data.nextId + 1 };
  if (command.type === "start") {
    const appointment = data.appointments.find((entry) => entry.id === command.appointmentId && entry.professionalId === actor.professionalId);
    if (!appointment || ["requested", "cancelled", "no-show"].includes(appointment.status)) return reject("Agendamento indisponível para atendimento neste vínculo profissional. Solicitações precisam de confirmação da recepção.");
    if (appointment.date > clinic.referenceDate) return reject("Selecione um atendimento até a data de referência do cenário.");
    if (data.encounters.some((entry) => entry.appointmentId === appointment.id)) return reject("Este agendamento já possui atendimento. Abra o registro existente.");
    const fields = emptyClinicalFields(actor.professionalId);
    const record: ClinicalEncounter = { id: `enc-${data.nextId}`, appointmentId: appointment.id, patientId: appointment.patientId, professionalId: appointment.professionalId, status: "draft", fields, createdAt: at, updatedAt: at, finalizedAt: null, revisions: [{ id: `rev-${data.nextId}`, at, action: "draft", fields, reason: "", note: "" }] };
    return { ok: true, data: { ...next, encounters: [...data.encounters, record] } };
  }
  if (["review-document", "release", "revoke"].includes(command.type)) {
    const cmd = command as Extract<ClinicalCommand, { documentId: string }>;
    const document = data.clinicalDocuments.find((entry) => entry.id === cmd.documentId && entry.professionalId === actor.professionalId);
    const record = data.encounters.find((entry) => entry.id === document?.encounterId);
    if (!document || !record || !canReadEncounter(actor, record) || record.status !== "finalized") return reject("Documento indisponível neste vínculo profissional.");
    if (document.events.length >= 500) return reject("Limite de alterações atingido para este documento.");
    if (cmd.type === "review-document" && document.readyAt || cmd.type === "release" && (!document.readyAt || document.releasedAt) || cmd.type === "revoke" && !document.releasedAt) return reject("A situação do documento mudou. Atualize a seleção.");
    const action = cmd.type === "review-document" ? "reviewed" : cmd.type === "release" ? "released" : "revoked";
    return { ok: true, data: { ...next, clinicalDocuments: data.clinicalDocuments.map((entry) => entry.id !== document.id ? entry : { ...entry, readyAt: cmd.type === "review-document" ? at : entry.readyAt, releasedAt: cmd.type === "release" ? at : cmd.type === "revoke" ? null : entry.releasedAt, events: [...entry.events, { action, at }] }) } };
  }
  if (!("encounterId" in command)) return reject("Operação indisponível.");
  const record = data.encounters.find((entry) => entry.id === command.encounterId);
  if (!record || !canReadEncounter(actor, record)) return reject("Registro indisponível neste vínculo profissional.");
  if (command.type === "document") {
    if (record.status !== "finalized") return reject("Finalize o atendimento antes de preparar documentos.");
    if (!(command.category in documentCategories) || command.category === "prescription" && actor.professionalId !== clinic.doctorId) return reject("Categoria indisponível para esta profissão.");
    if (command.category === "attachment" && !command.filename.toLowerCase().endsWith(".txt")) return reject("Anexe um arquivo de texto sintético antes de salvar esta categoria.");
    if (command.title.trim().length < 3 || command.title.length > 120 || command.content.trim().length < 10 || command.content.length > 10000 || command.filename.length > 120) return reject("Informe título e conteúdo sintético dentro dos limites indicados.");
    const document: ClinicalDocument = { id: `doc-${data.nextId}`, encounterId: record.id, patientId: record.patientId, professionalId: record.professionalId, category: command.category, title: command.title.trim(), content: command.content.trim(), filename: command.filename, createdAt: at, readyAt: null, releasedAt: null, events: [{ action: "created", at }] };
    return { ok: true, data: { ...next, clinicalDocuments: [...data.clinicalDocuments, document] } };
  }
  if (record.revisions.length !== command.expectedRevision) return reject("O registro mudou em outra tela. Reabra o atendimento antes de salvar.");
  if (record.revisions.length >= 500) return reject("Limite de revisões atingido para este atendimento.");
  if (command.type === "amend") {
    if (record.status !== "finalized") return reject("Retificações são permitidas apenas após a finalização.");
    if (command.reason.trim().length < 5 || command.note.trim().length < 5 || command.reason.length > 500 || command.note.length > 5000) return reject("Informe motivo e texto da retificação (mínimo de 5 caracteres).");
    return { ok: true, data: { ...next, encounters: data.encounters.map((entry) => entry.id !== record.id ? entry : { ...entry, updatedAt: at, revisions: [...entry.revisions, { id: `rev-${data.nextId}`, at, action: "amended", fields: { ...entry.fields }, reason: command.reason.trim(), note: command.note.trim() }] }) } };
  }
  if (record.status !== "draft") return reject("Registros finalizados não podem ser editados. Utilize uma retificação.");
  if (!validFields(record.professionalId, command.fields, command.type === "finalize")) return reject("Preencha todos os campos com ao menos 3 caracteres para finalizar. Limite: 5.000 caracteres por campo.");
  const appointment = data.appointments.find((entry) => entry.id === record.appointmentId)!;
  if (["requested", "cancelled", "no-show"].includes(appointment.status)) return reject("O agendamento não está liberado para atendimento. O rascunho foi preservado para consulta.");
  if (command.type === "finalize" && `${appointment.date}T${appointment.time}` > `${clinic.referenceDate}T${clinic.referenceTime}`) return reject("Não é possível finalizar um horário futuro em relação ao cenário (29/10/2026, 09:00).");
  const finalized = command.type === "finalize";
  if (finalized && data.activities.length >= 5000) return reject("Limite de atividades atingido. Restaure os dados iniciais antes de finalizar.");
  const fields = Object.fromEntries(Object.entries(command.fields).map(([key, value]) => [key, value.trim()]));
  return { ok: true, data: { ...next,
    encounters: data.encounters.map((entry) => entry.id !== record.id ? entry : { ...entry, fields, status: finalized ? "finalized" : "draft", updatedAt: at, finalizedAt: finalized ? at : null, revisions: [...entry.revisions, { id: `rev-${data.nextId}`, at, action: finalized ? "finalized" : "draft", fields: { ...fields }, reason: "", note: "" }] }),
    appointments: finalized ? data.appointments.map((entry) => entry.id === appointment.id ? { ...entry, status: "completed" } : entry) : data.appointments,
    activities: finalized ? [{ id: `activity-${data.nextId}`, appointmentId: appointment.id, message: `${data.admin.staff.find((entry) => entry.id === actor.professionalId)!.name} concluiu o atendimento.`, at }, ...data.activities] : data.activities,
  } };
}

const timestamp = z.iso.datetime({ offset: true });
const fieldsSchema = z.record(z.string().max(50), z.string().max(5000));
const revisionSchema = z.object({ id: z.string(), at: timestamp, action: z.enum(["draft", "finalized", "amended"]), fields: fieldsSchema, reason: z.string().max(500), note: z.string().max(5000) });
const encounterSchema = z.object({ id: z.string().regex(/^enc-\d+$/), appointmentId: z.string(), patientId: z.string(), professionalId: z.string(), status: z.enum(["draft", "finalized"]), fields: fieldsSchema, createdAt: timestamp, updatedAt: timestamp, finalizedAt: timestamp.nullable(), revisions: z.array(revisionSchema).min(1).max(500) });
const documentSchema = z.object({ id: z.string().regex(/^doc-\d+$/), encounterId: z.string(), patientId: z.string(), professionalId: z.string(), category: z.enum(["guidance", "request", "attachment", "prescription", "exam", "result", "declaration"]), title: z.string().min(3).max(120), content: z.string().min(10).max(10000), filename: z.string().max(120), createdAt: timestamp, readyAt: timestamp.nullable(), releasedAt: timestamp.nullable(), events: z.array(z.object({ action: z.enum(["created", "reviewed", "released", "revoked"]), at: timestamp })).min(1).max(500) });
export function validClinicalData(data: ClinicData) {
  if (!Array.isArray(data.encounters) || !Array.isArray(data.clinicalDocuments) || data.encounters.length > 2000 || data.clinicalDocuments.length > 5000) return false;
  if (new Set(data.encounters.map((entry) => entry?.id)).size !== data.encounters.length || new Set(data.encounters.map((entry) => entry?.appointmentId)).size !== data.encounters.length || new Set(data.clinicalDocuments.map((entry) => entry?.id)).size !== data.clinicalDocuments.length) return false;
  const revisionIds = new Set<string>();
  return data.encounters.every((entry) => {
    if (!encounterSchema.safeParse(entry).success || Number(entry.id.slice(4)) >= data.nextId || !validFields(entry.professionalId, entry.fields, entry.status === "finalized")) return false;
    const appointment = data.appointments.find((item) => item.id === entry.appointmentId);
    const finalized = entry.revisions.findIndex((revision) => revision.action === "finalized");
    const last = entry.revisions.at(-1)!;
    return appointment?.patientId === entry.patientId && appointment.professionalId === entry.professionalId &&
      (entry.status !== "finalized" || appointment.status === "completed") && Boolean(entry.finalizedAt) === (entry.status === "finalized") &&
      (entry.status === "draft" ? finalized === -1 : finalized >= 1 && entry.finalizedAt === entry.revisions[finalized].at) &&
      entry.createdAt === entry.revisions[0].at && entry.updatedAt === last.at && clinicalModels[entry.professionalId].every(({ key }) => entry.fields[key] === last.fields[key]) &&
      entry.revisions.every((revision, index) => {
        if (!/^rev-\d+$/.test(revision.id) || Number(revision.id.slice(4)) >= data.nextId || revisionIds.has(revision.id) || !validFields(entry.professionalId, revision.fields, revision.action === "finalized")) return false;
        revisionIds.add(revision.id);
        if (revision.action === "amended") return finalized >= 1 && index > finalized && revision.reason.trim().length >= 5 && revision.note.trim().length >= 5 && clinicalModels[entry.professionalId].every(({ key }) => revision.fields[key] === entry.revisions[finalized].fields[key]);
        return (index === 0 ? revision.action === "draft" : finalized === -1 || index <= finalized) && revision.reason === "" && revision.note === "";
      });
  }) && data.clinicalDocuments.every((entry) => {
    if (!documentSchema.safeParse(entry).success || Number(entry.id.slice(4)) >= data.nextId || entry.releasedAt && !entry.readyAt || entry.category === "prescription" && entry.professionalId !== clinic.doctorId || entry.category === "attachment" && !entry.filename.toLowerCase().endsWith(".txt")) return false;
    const record = data.encounters.find((item) => item.id === entry.encounterId);
    const reviewed = entry.events.filter((event) => event.action === "reviewed");
    const last = entry.events.at(-1)!;
    return record?.status === "finalized" && record.patientId === entry.patientId && record.professionalId === entry.professionalId &&
      entry.events[0].action === "created" && entry.events[0].at === entry.createdAt && reviewed.length === (entry.readyAt ? 1 : 0) &&
      (!entry.readyAt || reviewed[0].at === entry.readyAt) && (entry.releasedAt ? last.action === "released" && last.at === entry.releasedAt : last.action !== "released");
  });
}
