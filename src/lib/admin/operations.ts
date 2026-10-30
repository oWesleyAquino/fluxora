import { isClinicData } from "../clinic/operations";
import type { ClinicData, MutationResult } from "../clinic/types";
import type { AdminActor, AdminCommand, AdminEntity, AdminData, Capability } from "./types";
import { isAdmin, actorPerson, defaultAllowed, defaultPreferences, allowed } from "./permissions";
import { entitySchemas, organizationSchema, preferenceSchema, blockTargetExists } from "./validation";
import { affectedAppointments } from "./scheduling";
export function mutateAdmin(data: ClinicData, actor: AdminActor, command: AdminCommand): MutationResult {
    const fail = (error: string): MutationResult => ({ ok: false, error });
    if (command.type !== "preferences" && !isAdmin(actor))
        return fail("Somente a médica proprietária administra os cadastros e permissões desta demonstração.");
    if (data.nextId >= 999990 || data.admin.events.length >= 10000)
        return fail("Limite da demonstração atingido. Restaure a sessão.");
    const admin: AdminData = structuredClone(data.admin), at = new Date().toISOString();
    let resource = "organization", resourceId = "org-aurora", summary = "";
    let action: string = command.type;
    const finish = (extra: Partial<ClinicData> = {}): MutationResult => { const output = { ...data, ...extra, nextId: data.nextId + 1, admin: { ...admin, events: [{ id: `admin-event-${data.nextId}`, authorId: actorPerson(actor), at, action, resource, resourceId, summary: summary.slice(0, 500) }, ...admin.events] } }; return isClinicData(output) ? { ok: true, data: output } : fail("Vínculos administrativos inválidos. Revise unidades, responsáveis e cadastros antes de salvar."); };
    if (command.type === "preferences") {
        if (actor.role === "visitor")
            return fail("Escolha um perfil em /demo antes de salvar preferências individuais.");
        const parsed = preferenceSchema.safeParse(command.input);
        if (!parsed.success)
            return fail(parsed.error.issues[0].message);
        const own = defaultPreferences(actor.role).home, choices = [own, ...(actor.role === "patient" ? ["/portal/paciente/consultas", "/portal/paciente/documentos"] : [`${own}/agenda`, `${own}/projetos/minhas-tarefas`, `${own}/financeiro`])];
        const home = parsed.data.home;
        if (!choices.includes(home) || home.endsWith("/agenda") && !allowed(admin, actor, "agenda.view") || home.includes("/projetos/") && !allowed(admin, actor, "projects.view") || home.endsWith("/financeiro") && !allowed(admin, actor, "finance.view"))
            return fail("A página inicial precisa pertencer ao perfil e aos módulos autorizados.");
        resource = "preferences";
        resourceId = actorPerson(actor);
        admin.preferences[resourceId] = parsed.data;
        summary = "Preferências individuais atualizadas na sessão.";
        return finish();
    }
    if (command.type === "organization") {
        const parsed = organizationSchema.safeParse(command.input);
        if (!parsed.success)
            return fail(parsed.error.issues[0].message);
        if (parsed.data.revision !== admin.organization.revision)
            return fail("A configuração foi alterada. Reabra a edição.");
        admin.organization = { ...parsed.data, revision: admin.organization.revision + 1 };
        summary = "Dados da organização e funcionamento geral atualizados. Registros anteriores preservados.";
        const conflicts = affectedAppointments(admin, data.appointments);
        if (conflicts.length)
            summary += ` ${conflicts.length} agendamento(s) exigem revisão administrativa.`;
        return finish();
    }
    if (command.type === "permissions" || command.type === "reset-permissions") {
        if (!["doctor", "professional", "reception", "finance", "patient", "visitor"].includes(command.profile))
            return fail("Perfil inválido.");
        resource = "permissions";
        resourceId = command.profile;
        if (command.type === "reset-permissions") {
            delete admin.overrides[command.profile];
            summary = `Permissões padrão restauradas para ${command.profile}.`;
            return finish();
        }
        if (Object.entries(command.values).some(([cap, value]) => cap === "admin.manage" || typeof value !== "boolean" || value && !defaultAllowed(command.profile, cap as Capability)))
            return fail("As proteções básicas e os limites de escopo não podem ser ampliados. A gestão administrativa não pode ser concedida a outro perfil.");
        admin.overrides[command.profile] = command.values;
        summary = `Permissões demonstrativas atualizadas para ${command.profile}: ${Object.entries(command.values).filter(([, v]) => !v).map(([k]) => k).join(", ") || "padrão do perfil"}.`;
        return finish();
    }
    if (command.type === "redistribute") {
        const source = admin.staff.find(s => s.id === command.fromId), target = admin.staff.find(s => s.id === command.toId && s.active);
        if (!source || !target || source.id === target.id)
            return fail("Selecione colaboradores diferentes e um destino ativo.");
        const work = structuredClone(data.work);
        const ids = new Set(work.tasks.filter(t => !t.archived && t.stage !== "done" && (t.assigneeId === source.id || t.participants.includes(source.id))).map(t => t.projectId));
        for (const p of work.projects.filter(p => ids.has(p.id) || p.managerId === source.id)) {
            if (!p.participants.includes(target.id))
                p.participants.push(target.id);
            if (p.managerId === source.id)
                p.managerId = target.id;
            p.revision++;
            p.updatedAt = at;
        }
        for (const t of work.tasks.filter(t => !t.archived && t.stage !== "done")) {
            let changed = false;
            if (t.assigneeId === source.id) {
                t.assigneeId = target.id;
                changed = true;
            }
            if (t.participants.includes(source.id)) {
                t.participants = [...new Set(t.participants.map(p => p === source.id ? target.id : p))];
                changed = true;
            }
            for (const sub of t.subtasks)
                if (!sub.done && sub.assigneeId === source.id) {
                    sub.assigneeId = target.id;
                    changed = true;
                }
            if (changed) {
                t.revision++;
                t.updatedAt = at;
            }
        }
        for (const r of work.routines)
            if (r.assigneeId === source.id) {
                r.assigneeId = target.id;
                r.revision++;
                const p = work.projects.find(p => p.id === r.projectId)!;
                if (!p.participants.includes(target.id))
                    p.participants.push(target.id);
            }
        resource = "staff";
        resourceId = source.id;
        summary = `Responsabilidades pendentes redistribuídas de ${source.name} para ${target.name}; autoria anterior preservada.`;
        return finish({ work });
    }
    const parsed = entitySchemas[command.entity].safeParse(command.input);
    if (!parsed.success)
        return fail(parsed.error.issues[0].message);
    const records = admin[command.entity];
    const previous = records.find(r => r.id === command.id);
    if (command.id && !previous)
        return fail("Registro não encontrado.");
    if (previous && previous.revision !== command.revision)
        return fail("Registro atualizado desde a abertura. Feche e abra novamente para revisar a versão atual.");
    if (!previous && records.length >= (command.entity === "blocks" ? 1000 : 500))
        return fail("Limite de registros atingido.");
    const prefix: Record<AdminEntity, string> = { units: "unit", rooms: "room", staff: "staff", sectors: "sector", specialties: "specialty", services: "service", blocks: "block", users: "user" };
    const value = { ...parsed.data, id: previous?.id ?? `${command.entity === "staff" && "profession" in parsed.data && parsed.data.profession ? "pro" : prefix[command.entity]}-${data.nextId}`, revision: (previous?.revision ?? 0) + 1 };
    action = previous ? "updated" : "created";
    resource = command.entity;
    resourceId = value.id;
    if ("name" in value && records.some(r => r.id !== previous?.id && "name" in r && r.name.toLocaleLowerCase("pt-BR") === value.name.toLocaleLowerCase("pt-BR")))
        return fail("Já existe um registro com este nome neste cadastro.");
    if (command.entity === "staff") {
        const s = value as AdminData["staff"][number];
        if (admin.staff.some(p => p.id !== s.id && p.email === s.email))
            return fail("Já existe colaborador com este e-mail demonstrativo.");
        if (s.id === "pro-camila" && (!s.active || !s.profession))
            return fail("O vínculo da administradora é preservado para permitir restaurar a demonstração.");
        const old = previous as AdminData["staff"][number] | undefined;
        if (old?.profession && s.profession !== old.profession && data.appointments.some(a => a.professionalId === old.id))
            return fail("Profissão com agendamentos históricos preservada. Cadastre outro vínculo para uma nova profissão; registros clínicos não são convertidos.");
        if (old?.profession && !s.profession)
            return fail("Um vínculo profissional existente não pode ser removido; desative o cadastro quando apropriado.");
        if (!s.active && (data.work.tasks.some(t => !t.archived && t.stage !== "done" && (t.assigneeId === s.id || t.participants.includes(s.id) || t.subtasks.some(sub => !sub.done && sub.assigneeId === s.id))) || data.work.projects.some(p => !["archived", "completed"].includes(p.status) && p.managerId === s.id) || data.work.routines.some(r => r.active && r.assigneeId === s.id)))
            return fail("Há tarefas, projetos ou rotinas sob responsabilidade deste colaborador. Redistribua as pendências antes de desativar. Histórico e autoria serão preservados.");
    }
    if (command.entity === "rooms" && previous && (previous as AdminData["rooms"][number]).unitId !== (value as AdminData["rooms"][number]).unitId && data.appointments.some(p => p.roomId === previous.id))
        return fail("A sala tem agendamentos históricos. Preserve sua unidade; cadastre outra sala para o novo vínculo.");
    if(previous){
        const fieldNames:Record<string,string>={name:"nome",email:"e-mail demonstrativo",functionName:"função",sectorId:"setor",unitIds:"unidades",unitId:"unidade",profession:"profissão",specialtyId:"especialidade",hours:"horários",duration:"duração",amountCents:"valor de referência",active:"situação",professionalIds:"profissionais",resources:"recursos",reason:"motivo",start:"início",end:"fim",date:"data inicial",endDate:"data final",modality:"modalidade",online:"agendamento online",agendaVisible:"visibilidade da agenda",description:"descrição",label:"identificação"};
        const old=previous as unknown as Record<string,unknown>;
        const changes=Object.entries(parsed.data).filter(([key,val])=>JSON.stringify(old[key])!==JSON.stringify(val)).map(([key])=>fieldNames[key]??key);
        if(changes.length)summary+=` Campos alterados: ${changes.join(", ")}.`;
        if("active"in value&&!value.active&&"active"in previous&&previous.active)action="deactivated";
    }
    if(command.entity==="blocks"&&"active"in value&&value.active)action="blocked";
    if (command.entity === "services" && previous) {
        const old = previous as AdminData["services"][number], s = value as AdminData["services"][number];
        if (data.appointments.some(p => p.serviceId === s.id) && s.modality !== old.modality)
            return fail("Serviço com agendamentos preserva sua modalidade histórica. Cadastre outro serviço para mudar a modalidade.");
        if (data.appointments.some(p => p.serviceId === s.id && !s.professionalIds.includes(p.professionalId)) || data.finance.charges.some(c => c.serviceId === s.id && !s.professionalIds.includes(c.professionalId)))
            return fail("Preserve os profissionais com histórico vinculado; desative o serviço ou adicione novos vínculos sem removê-los.");
    }
    if (command.entity === "blocks") {
        const b = value as AdminData["blocks"][number];
        if (!blockTargetExists(admin, b.target, b.targetId))
            return fail("Selecione um recurso existente para o bloqueio.");
        if (admin.blocks.some(x => x.id !== b.id && x.active && b.active && x.target === b.target && x.targetId === b.targetId && x.date <= b.endDate && x.endDate >= b.date && x.start < b.end && x.end > b.start))
            return fail("Já existe um bloqueio sobreposto para esse recurso.");
    }
    if (command.entity === "users") {
        const u = value as AdminData["users"][number];
        if (previous && (previous as AdminData["users"][number]).fixed) {
            const old = previous as AdminData["users"][number];
            if (u.personId !== old.personId || u.role !== old.role || !u.fixed || !u.active)
                return fail("Identidade, perfil e acesso das contas públicas são preservados; edite apenas identificação e unidades autorizadas.");
        }
        else if (u.fixed)
            return fail("Novos usuários são simulações sem credenciais de login.");
        if (admin.users.some(x => x.id !== u.id && x.personId === u.personId))
            return fail("Esta pessoa já possui um usuário vinculado no cenário.");
    }
    // Assign through the discriminated collection after schema validation; never delete records.
    const next = previous ? records.map(r => r.id === value.id ? value : r) : [...records, value];
    Object.assign(admin, { [command.entity]: next });
    const conflicts = affectedAppointments(admin, data.appointments);
    summary = `${previous ? "Atualização" : "Cadastro"} de ${{units:"unidade",rooms:"sala",staff:"colaborador",sectors:"setor",specialties:"especialidade",services:"serviço",blocks:"bloqueio",users:"usuário"}[command.entity]}: ${"name" in value ? value.name : value.id}. ${conflicts.length ? `${conflicts.length} agendamento(s) exigem revisão; nenhum foi removido.` : "Histórico preservado."}`;
    if(previous){
        const fieldNames:Record<string,string>={name:"nome",email:"e-mail demonstrativo",functionName:"função",sectorId:"setor",unitIds:"unidades",unitId:"unidade",profession:"profissão",specialtyId:"especialidade",hours:"horários",duration:"duração",amountCents:"valor de referência",active:"situação",professionalIds:"profissionais",resources:"recursos",reason:"motivo",start:"início",end:"fim",date:"data inicial",endDate:"data final",modality:"modalidade",online:"agendamento online",agendaVisible:"visibilidade da agenda",description:"descrição",label:"identificação"};
        const old=previous as unknown as Record<string,unknown>;
        const changes=Object.entries(parsed.data).filter(([key,val])=>JSON.stringify(old[key])!==JSON.stringify(val)).map(([key])=>fieldNames[key]??key);
        if(changes.length)summary+=` Campos alterados: ${changes.join(", ")}.`;
        if("active"in value&&!value.active&&"active"in previous&&previous.active)action="deactivated";
    }
    if(command.entity==="blocks"&&"active"in value&&value.active)action="blocked";
    if (command.entity === "services" && previous)
        summary += " Preços e durações alterados valem para novas operações; valores históricos não foram recalculados.";
    if (command.entity === "staff" && "profession" in value && value.profession && !data.finance.payoutRules.some(r => r.professionalId === value.id))
        return finish({ finance: { ...data.finance, payoutRules: [...data.finance.payoutRules, { professionalId: value.id, mode: "percentage", value: 4000 }] } });
    return finish();
}
