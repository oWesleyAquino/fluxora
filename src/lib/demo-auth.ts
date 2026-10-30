export const demoRoles = [
  "visitor",
  "doctor",
  "reception",
  "finance",
  "patient",
] as const;

export type DemoRole = (typeof demoRoles)[number];

export type DemoAccount = {
  email: string;
  password: string;
  name: string;
  role: DemoRole;
  destination: string;
  title: string;
  initials: string;
};

export const demoAccounts: Record<DemoRole, DemoAccount> = {
  visitor: {
    email: "visitante@crmfluxora.com",
    password: "visita123",
    name: "Visitante",
    role: "visitor",
    destination: "/demo",
    title: "Visitante",
    initials: "VI",
  },
  doctor: {
    email: "medico@crmfluxora.com",
    password: "medico123",
    name: "Dra. Camila Nunes",
    role: "doctor",
    destination: "/workspace/medico",
    title: "Médico",
    initials: "CN",
  },
  reception: {
    email: "secretaria@crmfluxora.com",
    password: "secretaria123",
    name: "Marina Costa",
    role: "reception",
    destination: "/workspace/recepcao",
    title: "Recepção",
    initials: "MC",
  },
  finance: {
    email: "financeiro@crmfluxora.com",
    password: "financeiro123",
    name: "Rafael Martins",
    role: "finance",
    destination: "/workspace/financeiro",
    title: "Financeiro",
    initials: "RM",
  },
  patient: {
    email: "paciente@crmfluxora.com",
    password: "paciente123",
    name: "Ana Martins",
    role: "patient",
    destination: "/portal/paciente",
    title: "Paciente",
    initials: "AM",
  },
};

export function isDemoRole(value: string): value is DemoRole {
  return demoRoles.some((role) => role === value);
}

export function findDemoAccount(
  email: string,
  password: string,
): DemoAccount | undefined {
  return Object.values(demoAccounts).find(
    (account) => account.email === email && account.password === password,
  );
}

export function getWorkspaceRoles(): DemoAccount[] {
  return [demoAccounts.doctor, demoAccounts.reception, demoAccounts.finance];
}
