"use client";
import { useState } from "react";
import Link from "next/link";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { useUnsavedChanges } from "@/components/finance/shared";
import { defaultHours } from "@/lib/admin/seed";
import type { AdminEntity, TimePeriod } from "@/lib/admin/types";
import { AdminError, AdminField, HoursEditor, Selection } from "./shared";
import styles from "./admin.module.css";
const labels: Record<AdminEntity, string> = { units: "unidade", rooms: "sala", staff: "colaborador", sectors: "setor", specialties: "especialidade", services: "serviço", blocks: "bloqueio", users: "usuário demonstrativo" };
function defaults(entity: AdminEntity, unit: string, pro: boolean): Record<string, unknown> { const base = { name: "", active: true }; switch (entity) {
    case "units": return { ...base, address: "", phone: "(00) 00000-0000", hours: defaultHours() };
    case "rooms": return { ...base, unitId: unit, description: "", capacity: 1, resources: [], professionalIds: [] };
    case "staff": return { ...base, email: "", functionName: pro ? "Profissional assistencial" : "Colaborador administrativo", sectorId: null, unitIds: [unit], profession: pro ? "Medicina" : null, specialtyId: null, initials: "CA", defaultDuration: 45, hours: defaultHours(), agendaVisible: pro };
    case "services": return { ...base, category: "Atendimento", description: "", duration: 45, amountCents: 0, professionalIds: [], unitIds: [unit], modality: "onsite", online: true, hours: [] };
    case "blocks": return { target: "professional", targetId: "pro-camila", date: "2026-10-29", endDate: "2026-10-29", start: "08:00", end: "18:00", reason: "", active: true };
    case "users": return { label: "", role: "reception", personId: "", unitIds: [unit], active: true, fixed: false };
    default: return base;
} }
export function CatalogList({ entity, professional = false, title }: {
    entity: AdminEntity;
    professional?: boolean;
    title: string;
}) {
    const { data, storageError, administrative } = useClinicData();
    const { admin } = useClinicCatalog();
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("");
    const [unitScope, setUnitScope] = useState("");
    const [sectorScope, setSectorScope] = useState("");
    const [editing, setEditing] = useState<string | null>(null);
    const [dirty, setDirty] = useState(false);
    const [error, setError] = useState("");
    const [to, setTo] = useState("");
    const toast = useToast();
    const records = admin[entity].filter(r => entity !== "staff" || !professional || "profession" in r && r.profession !== null).filter(r => (!query || JSON.stringify(r).toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR"))) && (!filter || String(r.active) === filter) && (!unitScope || "unitIds" in r && r.unitIds.includes(unitScope) || "unitId" in r && r.unitId === unitScope) && (!sectorScope || "sectorId" in r && (sectorScope === "none" ? r.sectorId === null : r.sectorId === sectorScope)));
    const current = admin[entity].find(r => r.id === editing);
    const pending = (id: string) => data.work.tasks.filter(t => !t.archived && t.stage !== "done" && (t.assigneeId === id || t.participants.includes(id) || t.subtasks.some(s => !s.done && s.assigneeId === id))).length;
    function close() { if (!dirty || window.confirm("Descartar as alterações administrativas ainda não salvas?")) {
        setEditing(null);
        setDirty(false);
    } }
    return <div className={styles.stack}><Card className={styles.panel}><div className={styles.heading}><h2>{title}</h2><Button onClick={() => setEditing("new")} disabled={Boolean(storageError)}>Cadastrar {professional && entity === "staff" ? "profissional" : labels[entity]}</Button></div><div className={styles.fields}><AdminField label={`Buscar em ${title.toLowerCase()}`}><input value={query} onChange={e => setQuery(e.target.value)}/></AdminField>{["staff", "rooms", "services", "users"].includes(entity) && <AdminField label="Filtrar unidade do cadastro"><select aria-label="Filtrar unidade do cadastro" value={unitScope} onChange={e => setUnitScope(e.target.value)}><option value="">Todas</option>{admin.units.map(u => <option value={u.id} key={u.id}>{u.name}</option>)}</select></AdminField>}{entity === "staff" && <AdminField label="Filtrar setor do cadastro"><select aria-label="Filtrar setor do cadastro" value={sectorScope} onChange={e => setSectorScope(e.target.value)}><option value="">Todos</option><option value="none">Sem setor</option>{admin.sectors.map(s => <option value={s.id} key={s.id}>{s.name}</option>)}</select></AdminField>}<AdminField label="Situação do cadastro"><select aria-label="Situação do cadastro" value={filter} onChange={e => setFilter(e.target.value)}><option value="">Todas</option><option value="true">Ativos</option><option value="false">Inativos</option></select></AdminField></div><p role="status" className={styles.muted}>{records.length} registro(s) nesta busca.</p><AdminError error={error}/></Card><div className={styles.grid}>{records.map(record => <Card className={styles.panel} key={record.id} data-admin-record={record.id}><div className={styles.heading}><h3>{"name" in record ? record.name : "label" in record ? record.label : "reason" in record ? record.reason : "Registro"}</h3><Badge tone={record.active ? "success" : "neutral"}>{record.active ? "Ativo" : "Inativo"}</Badge></div><p className={styles.muted}>{record.id}</p>{"email" in record && <><p>{record.email}</p><p>{record.functionName} · {admin.sectors.find(s => s.id === record.sectorId)?.name ?? "Sem setor definido"}</p><p className={styles.muted}>Unidades: {record.unitIds.map(id => admin.units.find(u => u.id === id)?.name).join(", ") || "Nenhuma unidade"}</p><p>{pending(record.id)} tarefa(s) pendente(s) · {data.work.projects.filter(p => p.managerId === record.id || p.participants.includes(record.id)).length} projeto(s) relacionado(s)</p><Link className={styles.link} href={`/workspace/medico/projetos/tarefas?responsavel=${record.id}`}>Consultar tarefas atribuídas</Link><details><summary>Redistribuir responsabilidades</summary><p className={styles.muted}>Transfere tarefas pendentes, rotinas e gestão de projetos; autoria anterior permanece.</p><AdminField label={`Novo responsável para ${record.name}`}><select aria-label={`Novo responsável para ${record.name}`} value={to} onChange={e => setTo(e.target.value)}><option value="">Selecione destino ativo</option>{admin.staff.filter(s => s.active && s.id !== record.id).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></AdminField><Button variant="outline" disabled={!to || Boolean(storageError)} onClick={() => { if (!window.confirm(`Redistribuir responsabilidades pendentes de ${record.name}?`))
        return; const result = administrative({ type: "redistribute", fromId: record.id, toId: to }); if (result.ok) {
        setError("");
        toast("Responsabilidades redistribuídas; histórico preservado.");
    }
    else
        setError(result.error ?? "Não foi possível redistribuir."); }}>Redistribuir pendências</Button></details></>}{"modality" in record && <><p>{record.category} · {record.modality === "remote" ? "Remoto" : "Presencial"}</p><p>{record.duration} minutos · {(record.amountCents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</p><p className={styles.muted}>{record.professionalIds.length} profissional(is) vinculado(s) · {record.unitIds.length} unidade(s)</p>{!record.professionalIds.length && <p className={styles.note}>Serviço sem profissional associado; não poderá ser agendado.</p>}</>}{"capacity" in record && <><p>{admin.units.find(u => u.id === record.unitId)?.name} · capacidade {record.capacity}</p><p className={styles.muted}>{record.description} · {record.resources.join(", ") || "Sem recursos adicionais"}</p></>}{"address" in record && <><p>{record.address || "Endereço não informado"}</p><p className={styles.muted}>{record.phone} · {admin.rooms.filter(r => r.unitId === record.id).length} sala(s) · {admin.staff.filter(s => s.unitIds.includes(record.id) && s.profession !== null).length} profissional(is) · {admin.services.filter(s => s.unitIds.includes(record.id)).length} serviço(s)</p></>}{"target" in record && <><p>{record.date} até {record.endDate} · {record.start}–{record.end}</p><p className={styles.muted}>{record.target} · {record.targetId}</p></>}{"personId" in record && <p className={styles.note}>{record.fixed ? "Conta pública preservada; vínculo fixo." : "Vínculo simulado, sem credencial ou acesso de login."} · {record.personId}</p>}<div className={styles.actions}><Button variant="outline" onClick={() => setEditing(record.id)}>Editar {labels[entity]}</Button></div></Card>)}</div>{!records.length && <Card className={styles.panel}><h2>Nenhum registro encontrado</h2><p>Ajuste a busca ou cadastre um novo registro sintético.</p></Card>}<Drawer open={Boolean(editing)} onClose={close} title={`${editing === "new" ? "Cadastrar" : "Editar"} ${professional && entity === "staff" ? "profissional" : labels[entity]}`} description="Cadastro exclusivamente sintético. Alterações preservam os registros históricos vinculados.">{editing && <RecordForm key={editing} entity={entity} initial={current ? { ...current } : defaults(entity, admin.units[0]?.id ?? "", professional)} id={current?.id} revision={current?.revision} onDirty={setDirty} onSaved={() => { setDirty(false); setEditing(null); }}/>}</Drawer></div>;
}
function RecordForm({ entity, initial, id, revision, onDirty, onSaved }: {
    entity: AdminEntity;
    initial: Record<string, unknown>;
    id?: string;
    revision?: number;
    onDirty: (dirty: boolean) => void;
    onSaved: () => void;
}) {
    const { admin, professionals } = useClinicCatalog();
    const { data, administrative, storageError } = useClinicData();
    const [input, setInput] = useState(initial);
    const [error, setError] = useState("");
    const dirty = JSON.stringify(input) !== JSON.stringify(initial);
    useUnsavedChanges(dirty);
    const toast = useToast();
    const str = (key: string) => String(input[key] ?? "");
    const arr = (key: string) => (input[key] ?? []) as string[];
    function set(key: string, value: unknown) { const next = { ...input, [key]: value }; setInput(next); onDirty(JSON.stringify(next) !== JSON.stringify(initial)); }
    const text = (key: string, label: string, required = true, type = "text") => <AdminField key={key} label={label}><input type={type} value={str(key)} required={required} maxLength={key === "description" ? 2000 : 240} onChange={e => set(key, e.target.value)}/></AdminField>;
    const select = (key: string, label: string, options: {
        id: string;
        name: string;
    }[], empty = false) => <AdminField key={key} label={label}><select aria-label={label} value={str(key)} disabled={entity === "users" && Boolean(initial.fixed) && (key === "role" || key === "personId")} required={!empty} onChange={e => { if (key === "target") {
        const target = e.target.value;
        const targetId = target === "organization" ? admin.organization.id : target === "unit" ? admin.units[0]?.id : target === "room" ? admin.rooms[0]?.id : target === "service" ? admin.services[0]?.id : professionals[0]?.id;
        const next = { ...input, target, targetId: targetId ?? "" };
        setInput(next);
        onDirty(JSON.stringify(next) !== JSON.stringify(initial));
    }
    else
        set(key, e.target.value || null); }}>{empty && <option value="">Não definido</option>}{options.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></AdminField>;
    const units = <Selection label="Unidades vinculadas" options={admin.units} value={arr("unitIds")} onChange={v => set("unitIds", v)}/>;
    const pros = <Selection label="Profissionais vinculados" options={professionals} value={arr("professionalIds")} onChange={v => set("professionalIds", v)}/>;
    const hours = (key = "hours", label = "Horários de funcionamento") => <HoursEditor value={(input[key] ?? []) as TimePeriod[]} onChange={v => set(key, v)} label={label}/>;
    return <form className={styles.stack} onSubmit={e => { e.preventDefault(); if (input.active === false && initial.active !== false && !window.confirm("Desativar este registro? Os vínculos e históricos serão preservados; agendamentos existentes podem exigir revisão."))
        return; const result = administrative({ type: "record", entity, input, id, revision }); if (!result.ok) {
        setError(result.error ?? "Não foi possível salvar.");
        return;
    } toast("Cadastro salvo na sessão compartilhada. Históricos preservados."); onSaved(); }}>
 {entity !== "blocks" && entity !== "users" && text("name", "Nome do cadastro")}
 {entity === "units" && <>{text("address", "Endereço cenográfico", false)}{text("phone", "Telefone administrativo")}{hours()}</>}
 {entity === "rooms" && <>{select("unitId", "Unidade da sala", admin.units)}{text("description", "Finalidade da sala", false)}<AdminField label="Capacidade"><input type="number" required min={1} max={100} value={str("capacity")} onChange={e => set("capacity", Number(e.target.value))}/></AdminField><AdminField label="Recursos associados (separados por vírgula)"><input value={String(input.resourcesText ?? arr("resources").join(", "))} onChange={e => { const next = { ...input, resourcesText: e.target.value, resources: e.target.value.split(",").map(s => s.trim()).filter(Boolean) }; setInput(next); onDirty(JSON.stringify(next) !== JSON.stringify(initial)); }}/></AdminField>{pros}</>}
 {entity === "staff" && <>{text("email", "E-mail demonstrativo", true, "email")}{text("functionName", "Função organizacional")}{select("sectorId", "Setor do colaborador", admin.sectors, true)}{units}<p className={styles.note}>A pessoa e seus vínculos são independentes das contas de acesso. Este cadastro não cria senha nem login. Não inclua registros profissionais ou informações reais.</p><label className={styles.checkbox}><input type="checkbox" checked={input.profession !== null} onChange={e => { const next = { ...input, profession: e.target.checked ? "Medicina" : null, agendaVisible: e.target.checked }; setInput(next); onDirty(JSON.stringify(next) !== JSON.stringify(initial)); }}/>Profissional assistencial no cenário</label>{input.profession !== null && <>{text("profession", "Profissão demonstrativa")}{select("specialtyId", "Especialidade", admin.specialties, true)}{text("initials", "Iniciais visuais")}<AdminField label="Duração padrão (minutos)"><input type="number" min={15} max={120} step={5} value={str("defaultDuration")} required onChange={e => set("defaultDuration", Number(e.target.value))}/></AdminField><label className={styles.checkbox}><input type="checkbox" checked={Boolean(input.agendaVisible)} onChange={e => set("agendaVisible", e.target.checked)}/>Disponibilizar na agenda</label><p className={styles.muted}>Registro profissional: não configurado. Cadastro de profissão não comprova habilitação. Novos profissionais podem receber agendamentos; modelos clínicos permanecem nos quatro vínculos originais.</p></>}{hours("hours", "Escala do colaborador")}</>}
 {entity === "services" && <>{text("category", "Categoria do serviço")}{text("description", "Descrição administrativa", false)}<div className={styles.fields}><AdminField label="Duração do serviço (minutos)"><input type="number" min={15} max={120} step={5} required value={str("duration")} onChange={e => set("duration", Number(e.target.value))}/></AdminField><AdminField label="Valor de referência (R$)"><input type="number" min={0} max={100000} step="0.01" required value={Number(input.amountCents) / 100} onChange={e => set("amountCents", Math.round(Number(e.target.value) * 100))}/></AdminField></div>{select("modality", "Modalidade", [{ id: "onsite", name: "Presencial" }, { id: "remote", name: "Remota · sem sala física" }])}{pros}{units}<label className={styles.checkbox}><input type="checkbox" checked={Boolean(input.online)} onChange={e => set("online", e.target.checked)}/>Permitir solicitação online pelo Portal</label><details><summary>Disponibilidade específica do serviço</summary><p className={styles.muted}>Sem intervalos específicos, usa as escalas do profissional, unidade e organização.</p>{hours()}</details>{id && <p className={styles.note}>Duração e valor novos não recalculam consultas ou cobranças históricas. Serviços com histórico preservam modalidade e vínculos profissionais.</p>}</>}
 {entity === "blocks" && <>{select("target", "Tipo de bloqueio", [{ id: "organization", name: "Organização / feriado" }, { id: "unit", name: "Unidade" }, { id: "professional", name: "Profissional / ausência" }, { id: "room", name: "Sala / recurso" }, { id: "service", name: "Serviço" }])}{select("targetId", "Recurso bloqueado", input.target === "organization" ? [{ id: admin.organization.id, name: admin.organization.displayName }] : input.target === "unit" ? admin.units : input.target === "room" ? admin.rooms : input.target === "service" ? admin.services : professionals)}<div className={styles.fields}>{text("date", "Data inicial", true, "date")}{text("endDate", "Data final", true, "date")}{text("start", "Início do bloqueio", true, "time")}{text("end", "Fim do bloqueio", true, "time")}</div>{text("reason", "Motivo administrativo")}<p className={styles.note}>O bloqueio retira horários das novas ofertas. Consultas existentes não serão removidas; conflitos aparecem na gestão para tratamento pela recepção.</p></>}
 {entity === "users" && <>{text("label", "Identificação do usuário")}{select("role", "Perfil demonstrativo", [{ id: "doctor", name: "Profissional" }, { id: "reception", name: "Recepção" }, { id: "finance", name: "Financeiro" }, { id: "patient", name: "Paciente" }])}{select("personId", "Pessoa vinculada", input.role === "patient" ? data.patients : admin.staff)}{units}<p className={styles.note}>Vínculo de simulação sem e-mail/senha ou credencial de produção. As cinco contas públicas não são modificadas. Este registro não habilita novas sessões ou permissões de gestão.</p></>}
 <label className={styles.checkbox}><input type="checkbox" checked={Boolean(input.active)} disabled={entity === "users" && Boolean(initial.fixed)} onChange={e => set("active", e.target.checked)}/>Registro ativo</label>{dirty && <p className={styles.note} role="status">Alterações ainda não salvas.</p>}<AdminError error={error}/><Button type="submit" disabled={Boolean(storageError) || Boolean(id && !dirty)}>Salvar cadastro</Button></form>;
}
