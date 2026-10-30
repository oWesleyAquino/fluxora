import type { ClinicData } from "../clinic/types";
import { clinic } from "../clinic/fixtures";
import { shortDate } from "../clinic/selectors";
import type { PortalNotification } from "./types";

export const portalBase = "/portal/paciente";
export function notificationHref(entry: PortalNotification) {
  return entry.target === "appointment" ? `${portalBase}/consultas/${entry.targetId}` : entry.target === "document" ? `${portalBase}/documentos/${entry.targetId}` : entry.target === "charge" ? `${portalBase}/financeiro/cobrancas/${entry.targetId}` : entry.target === "payments" ? `${portalBase}/financeiro/recebimentos` : entry.target === "profile" ? `${portalBase}/cadastro` : `${portalBase}/notificacoes`;
}
/** Produces patient-facing events from the SAME committed changes, never from raw notes. */
export function withPortalNotifications(before: ClinicData, after: ClinicData): ClinicData {
  const at = new Date().toISOString(), notices: PortalNotification[] = [];
  function add(kind: PortalNotification["kind"], title: string, message: string, target: PortalNotification["target"], targetId: string) {
    if (kind === "appointment" && !after.portal.preferences.appointmentUpdates || ["charge", "payment"].includes(kind) && !after.portal.preferences.financialUpdates) return;
    notices.push({ id: `notice-${after.nextId}-${kind}-${targetId}`, patientId: clinic.portalPatientId, kind, title, message, target, targetId, at, readAt: null });
  }
  for (const entry of after.appointments.filter((item) => item.patientId === clinic.portalPatientId)) {
    const previous = before.appointments.find((item) => item.id === entry.id);
    const changed = previous && (previous.date !== entry.date || previous.time !== entry.time);
    if (!previous || changed || previous.status !== entry.status) {
      const title = entry.status === "requested" ? changed ? "Reagendamento solicitado" : "Solicitação de consulta recebida" : entry.status === "confirmed" ? "Consulta confirmada" : entry.status === "cancelled" ? "Consulta cancelada" : entry.status === "completed" ? "Consulta realizada" : "Agendamento atualizado";
      add("appointment", title, `${shortDate(entry.date)} às ${entry.time}. Consulte os detalhes e a situação atual.`, "appointment", entry.id);
    }
  }
  for (const entry of after.clinicalDocuments.filter((item) => item.patientId === clinic.portalPatientId)) {
    const previous = before.clinicalDocuments.find((item) => item.id === entry.id);
    if (entry.releasedAt && entry.releasedAt !== previous?.releasedAt) add("document", "Documento disponibilizado", "Um documento foi disponibilizado pelo profissional responsável. Consulte a central de documentos.", "document", entry.id);
    if (!entry.releasedAt && previous?.releasedAt) add("administrative", "Disponibilidade de documento alterada", "O profissional retirou a disponibilização de um documento. Consulte a clínica se precisar de ajuda.", "document", entry.id);
  }
  for (const entry of after.finance.charges.filter((item) => item.patientId === clinic.portalPatientId)) {
    const previous = before.finance.charges.find((item) => item.id === entry.id);
    if (entry.emission === "issued" && previous?.emission !== "issued") add("charge", "Cobrança emitida", "Uma cobrança está disponível para consulta de valores e vencimentos.", "charge", entry.id);
    if (entry.emission === "cancelled" && previous?.emission !== "cancelled") add("charge", "Cobrança cancelada", "A situação de uma cobrança foi atualizada pela clínica.", "charge", entry.id);
  }
  for (const entry of after.finance.transactions) {
    const charge = after.finance.charges.find((item) => item.id === entry.chargeId);
    if (charge?.patientId !== clinic.portalPatientId) continue;
    const previous = before.finance.transactions.find((item) => item.id === entry.id);
    if (["confirmed", "reconciled"].includes(entry.status) && (!previous || !["confirmed", "reconciled"].includes(previous.status))) add("payment", "Pagamento confirmado na simulação", "O registro financeiro e seu recibo fictício foram atualizados. Nenhum pagamento real foi processado.", "charge", charge.id);
  }
  for (const request of after.contactRequests) if (request.patientId === clinic.portalPatientId && request.status === "applied" && before.contactRequests.find((entry) => entry.id === request.id)?.status !== "applied") add("administrative", "Contatos atualizados pela recepção", "Sua solicitação foi aplicada ao cadastro. Confira os contatos no perfil.", "profile", clinic.portalPatientId);
  const existing = new Set(after.portal.notifications.map((entry) => entry.id));
  return notices.length ? { ...after, portal: { ...after.portal, notifications: [...notices.filter((entry) => !existing.has(entry.id)), ...after.portal.notifications].slice(0, 2000) } } : after;
}
