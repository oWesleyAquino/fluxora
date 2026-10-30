import type { PortalData } from "./types";
export function createPortalSeed(): PortalData {
  return { preferences: { channel: "email", appointmentUpdates: true, financialUpdates: true, hideAmounts: false }, uploads: [], notifications: [
    { id: "notice-welcome", patientId: "pat-ana", kind: "administrative", title: "Bem-vinda à Clínica Aurora", message: "Confira seus horários, documentos disponibilizados e solicitações de contato pelo portal.", target: "profile", targetId: "pat-ana", at: "2026-10-29T11:00:00Z", readAt: null },
  ] };
}
