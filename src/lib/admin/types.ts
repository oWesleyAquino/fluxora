import type { DemoRole } from "../demo-auth";
export type TimePeriod = {
    days: number[];
    start: string;
    end: string;
};
export type NamedRecord = {
    id: string;
    name: string;
    active: boolean;
    revision: number;
};
export type Unit = NamedRecord & {
    address: string;
    phone: string;
    hours: TimePeriod[];
};
export type Staff = NamedRecord & {
    email: string;
    functionName: string;
    sectorId: string | null;
    unitIds: string[];
    profession: string | null;
    specialtyId: string | null;
    initials: string;
    defaultDuration: number;
    hours: TimePeriod[];
    agendaVisible: boolean;
};
export type AdminRoom = NamedRecord & {
    unitId: string;
    description: string;
    capacity: number;
    resources: string[];
    professionalIds: string[];
};
export type AdminService = NamedRecord & {
    category: string;
    description: string;
    duration: number;
    amountCents: number;
    professionalIds: string[];
    unitIds: string[];
    modality: "onsite" | "remote";
    online: boolean;
    hours: TimePeriod[];
};
export type ScheduleBlock = {
    id: string;
    target: "organization" | "unit" | "professional" | "room" | "service";
    targetId: string;
    date: string;
    endDate: string;
    start: string;
    end: string;
    reason: string;
    active: boolean;
    revision: number;
};
export type Organization = {
    id: string;
    name: string;
    displayName: string;
    phone: string;
    email: string;
    address: string;
    timezone: "America/Sao_Paulo";
    logo: "aurora" | "initials";
    accent: "violet" | "neutral";
    legalId: null;
    hours: TimePeriod[];
    revision: number;
};
export type Capability = "agenda.view" | "agenda.edit" | "patients.view" | "patients.create" | "patients.edit" | "clinical.view" | "clinical.edit" | "clinical.export" | "finance.view" | "finance.manage" | "finance.export" | "projects.view" | "projects.edit" | "projects.manage" | "portal.view" | "portal.edit" | "admin.manage";
export type ProfileId = DemoRole | "professional";
export type IndividualPreferences = {
    displayName: string;
    navigation: "expanded" | "compact";
    home: string;
    notifications: boolean;
    calendarFormat: "day-month" | "weekday";
    agendaView: "day" | "week";
};
export type DemoUser = {
    id: string;
    label: string;
    role: Exclude<DemoRole, "visitor">;
    personId: string;
    unitIds: string[];
    active: boolean;
    fixed: boolean;
    revision: number;
};
export type AdminEvent = {
    id: string;
    authorId: string;
    at: string;
    action: string;
    resource: string;
    resourceId: string;
    summary: string;
};
export type AdminData = {
    organization: Organization;
    units: Unit[];
    rooms: AdminRoom[];
    staff: Staff[];
    sectors: NamedRecord[];
    specialties: NamedRecord[];
    services: AdminService[];
    blocks: ScheduleBlock[];
    users: DemoUser[];
    overrides: Partial<Record<ProfileId, Partial<Record<Capability, boolean>>>>;
    preferences: Record<string, IndividualPreferences>;
    events: AdminEvent[];
};
export type AdminActor = {
    role: DemoRole;
    professionalId: string;
};
export type AdminEntity = "units" | "rooms" | "staff" | "sectors" | "specialties" | "services" | "blocks" | "users";
export type AdminCommand = {
    type: "organization";
    input: Organization;
} | {
    type: "record";
    entity: AdminEntity;
    input: unknown;
    id?: string;
    revision?: number;
} | {
    type: "permissions";
    profile: ProfileId;
    values: Partial<Record<Capability, boolean>>;
} | {
    type: "reset-permissions";
    profile: ProfileId;
} | {
    type: "preferences";
    input: IndividualPreferences;
} | {
    type: "redistribute";
    fromId: string;
    toId: string;
};
