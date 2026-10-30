import { professionals, rooms, services, clinic } from "../clinic/fixtures";
import { demoAccounts } from "../demo-auth";
import type { AdminData, TimePeriod } from "./types";
export const defaultHours = (): TimePeriod[] => [{ days: [1, 2, 3, 4, 5], start: "08:00", end: "12:00" }, { days: [1, 2, 3, 4, 5], start: "13:00", end: "18:00" }];
export function createAdminSeed(): AdminData {
    return {
        organization: { id: "org-aurora", name: "Clínica Aurora", displayName: "Clínica Aurora", phone: "(00) 00000-0200", email: "recepcao@clinica-aurora.example", address: "Alameda das Acácias, 120 · endereço cenográfico", timezone: "America/Sao_Paulo", logo: "aurora", accent: "violet", legalId: null, hours: defaultHours(), revision: 1 },
        units: [{ id: "unit-aurora", name: "Unidade Aurora", address: "Alameda das Acácias, 120 · endereço cenográfico", phone: "(00) 00000-0200", hours: defaultHours(), active: true, revision: 1 }],
        rooms: rooms.map(r => ({ ...r, unitId: "unit-aurora", capacity: 2, resources: ["Mobiliário de atendimento"], active: true, revision: 1 })),
        staff: [...professionals.map(p => ({ id: p.id, name: p.name, email: `${p.id}@equipe.example`, functionName: p.id === clinic.doctorId ? "Médica proprietária" : "Profissional assistencial", sectorId: "Equipe assistencial", unitIds: ["unit-aurora"], profession: p.specialty, specialtyId: `specialty-${p.id}`, initials: p.initials, defaultDuration: services.find(s => s.professionalId === p.id)?.duration ?? 45, hours: defaultHours(), agendaVisible: true, active: true, revision: 1 })), ...(["reception", "finance"] as const).map(role => ({ id: `account-${role}`, name: demoAccounts[role].name, email: `${role}@equipe.example`, functionName: role === "reception" ? "Recepcionista" : "Analista financeiro", sectorId: role === "reception" ? "Recepção" : "Financeiro", unitIds: ["unit-aurora"], profession: null, specialtyId: null, initials: demoAccounts[role].initials, defaultDuration: 45, hours: defaultHours(), agendaVisible: false, active: true, revision: 1 }))],
        sectors: ["Recepção", "Administração", "Financeiro", "Operações", "Equipe assistencial", "Gestão"].map(name => ({ id: name, name, active: true, revision: 1 })),
        specialties: professionals.map(p => ({ id: `specialty-${p.id}`, name: p.specialty, active: true, revision: 1 })),
        services: services.map(s => ({ id: s.id, name: s.name, category: professionals.find(p => p.id === s.professionalId)!.specialty, description: "Serviço do cenário sintético, sem comprovação de habilitação profissional.", duration: s.duration, amountCents: s.amountCents, professionalIds: [s.professionalId], unitIds: ["unit-aurora"], modality: "onsite", online: true, hours: [], active: true, revision: 1 })),
        blocks: [], users: (["doctor", "reception", "finance", "patient"] as const).map(role => ({ id: `user-${role}`, label: demoAccounts[role].title, role, personId: role === "doctor" ? clinic.doctorId : role === "patient" ? clinic.portalPatientId : `account-${role}`, unitIds: ["unit-aurora"], active: true, fixed: true, revision: 1 })), overrides: {}, preferences: {}, events: []
    };
}
