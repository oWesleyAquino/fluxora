"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DataTable, CellStack, SecondaryText } from "@/components/ui/data-table";
import styles from "./patient-list.module.css";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import { canManagePatients, canViewPatient, normalizeName, patientBase, patientPath, type PatientRole } from "@/lib/clinic/patients";
import { occupiesSlot, timestampDate, shortDate } from "@/lib/clinic/selectors";

export function PatientList({ role }: { role: PatientRole }) {
  const { resetVersion } = useDemoSession();
  return <List key={resetVersion} role={role} />;
}
function List({ role }: { role: PatientRole }) {
const { clinic } = useClinicCatalog();

  const { data, ready, storageError } = useClinicData();
  const { clinicalProfessionalId } = useDemoSession();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [future, setFuture] = useState("");
  const [sort, setSort] = useState("name-asc");
  const [page, setPage] = useState(0);
  const futureIds = new Set(data.appointments.filter((entry) => occupiesSlot(entry) && !["completed", "no-show"].includes(entry.status) && `${entry.date}T${entry.time}` >= `${clinic.referenceDate}T${clinic.referenceTime}` && (role !== "doctor" || entry.professionalId === clinicalProfessionalId)).map((entry) => entry.patientId));
  const visible = data.patients.filter((entry) => canViewPatient(data, role, entry.id) && (!status || entry.status === status) && (!future || futureIds.has(entry.id) === (future === "yes")) && normalizeName(`${entry.name} ${entry.id} ${entry.phone} ${entry.phone.replace(/\D/g, "")} ${entry.email}`).includes(normalizeName(search)))
    .sort((a, b) => sort.startsWith("name") ? a.name.localeCompare(b.name, "pt-BR") * (sort === "name-asc" ? 1 : -1) : a.createdAt.localeCompare(b.createdAt) * (sort === "created-asc" ? 1 : -1));
  const pages = Math.max(1, Math.ceil(visible.length / 6));
  const currentPage = Math.min(page, pages - 1);
  const entries = visible.slice(currentPage * 6, currentPage * 6 + 6);
  function filter(action: () => void) { action(); setPage(0); }
  const activeFilters = Boolean(search || status || future || sort !== "name-asc");
  function clear() { setSearch(""); setStatus(""); setFuture(""); setSort("name-asc"); setPage(0); }
  return <div className={styles.list}>
    <div className={`page-heading ${styles.heading}`}><div><h1>Pacientes</h1><p>{role === "finance" ? "Identificação e contatos necessários à cobrança." : "Cadastros e informações administrativas da Clínica Aurora."}</p></div>{canManagePatients(role) && <Button asChild><Link href={`${patientBase(role)}/novo`}>Cadastrar paciente</Link></Button>}</div>
    <Card data-patient-filters="" className={styles.filters}>
      <label>Buscar paciente<input type="search" value={search} placeholder="Nome, ID, telefone ou e-mail" onChange={(event) => filter(() => setSearch(event.target.value))} /></label>
      <label>Situação cadastral<select aria-label="Situação cadastral" value={status} onChange={(event) => filter(() => setStatus(event.target.value))}><option value="">Todas</option><option value="active">Ativo</option><option value="inactive">Inativo</option></select></label>
      {role !== "finance" && <label>Consultas futuras<select aria-label="Consultas futuras" value={future} onChange={(event) => filter(() => setFuture(event.target.value))}><option value="">Todos</option><option value="yes">Com consulta futura</option><option value="no">Sem consulta futura</option></select></label>}
      <label>Ordenar por<select aria-label="Ordenar por" value={sort} onChange={(event) => filter(() => setSort(event.target.value))}><option value="name-asc">Nome: A–Z</option><option value="name-desc">Nome: Z–A</option><option value="created-desc">Cadastro: mais recente</option><option value="created-asc">Cadastro: mais antigo</option></select></label>
      {activeFilters && <Button className={styles.clear} variant="outline" onClick={clear}>Limpar filtros</Button>}
    </Card>
    {!ready ? <p role="status">Carregando pacientes…</p> : <Card className={styles.surface}>
      <p className={styles.scrollHint}>Role a tabela para os lados para consultar todas as colunas.</p>
      <DataTable className="patient-table" label="Tabela de pacientes; rolagem horizontal disponível em telas menores"><caption className="sr-only">Pacientes da Clínica Aurora</caption><thead><tr><th scope="col">Paciente</th><th scope="col">Contato</th>{role !== "finance" && <><th scope="col">Cadastro</th><th scope="col">Agenda</th></>}<th scope="col">Situação</th><th scope="col">Ações</th></tr></thead><tbody>
        {entries.map((entry) => <tr key={entry.id} onClick={(event) => { if (!(event.target instanceof Element && event.target.closest("a"))) router.push(patientPath(role, entry.id)); }}>
          <td data-label="Paciente"><CellStack><Link className={styles.name} href={patientPath(role, entry.id)} aria-label={`Ver ficha de ${entry.name}`}><strong>{entry.name}</strong></Link><SecondaryText nowrap>{entry.id.toUpperCase()}</SecondaryText></CellStack></td>
          <td data-label="Contato"><CellStack><span>{entry.email || "E-mail não informado"}</span><SecondaryText nowrap>{entry.phone}</SecondaryText></CellStack></td>
          {role !== "finance" && <td data-label="Cadastro"><time dateTime={entry.createdAt} style={{ whiteSpace: "nowrap" }}>{timestampDate(entry.createdAt)}</time></td>}
          {role !== "finance" && <td data-label="Agenda">{futureIds.has(entry.id) ? (() => { const next = data.appointments.filter((item) => item.patientId === entry.id && occupiesSlot(item) && !["completed", "no-show"].includes(item.status) && `${item.date}T${item.time}` >= `${clinic.referenceDate}T${clinic.referenceTime}` && (role !== "doctor" || item.professionalId === clinicalProfessionalId)).sort((a,b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))[0]; return <CellStack><span>{shortDate(next.date)}</span><SecondaryText nowrap>{next.time}</SecondaryText></CellStack>; })() : "Sem consulta futura"}</td>}
          <td data-label="Situação"><Badge tone={entry.status === "active" ? "success" : "neutral"}>{entry.status === "active" ? "Ativo" : "Inativo"}</Badge></td>
          <td data-label="Ações"><Link className={styles.action} href={patientPath(role, entry.id)} aria-label={`Abrir ficha de ${entry.name}`}>Abrir ficha</Link></td>
        </tr>)}
      </tbody></DataTable>
      {entries.length === 0 && <div className="empty-state"><div><h2>Nenhum paciente encontrado</h2><p>Revise a busca e os filtros administrativos.</p><Button variant="outline" onClick={clear}>Redefinir busca</Button></div></div>}
      <div className={styles.pager}><span aria-live="polite">{visible.length ? currentPage * 6 + 1 : 0}–{Math.min((currentPage + 1) * 6, visible.length)} de {visible.length} pacientes</span><nav aria-label="Paginação de pacientes"><Button variant="outline" size="sm" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Anterior</Button><Button variant="outline" size="sm" disabled={currentPage === pages - 1} onClick={() => setPage(currentPage + 1)}>Próxima</Button></nav></div>
    </Card>}
    {storageError && <p className="form-help">A sessão está em modo de consulta. Use o aviso acima para recuperar o armazenamento.</p>}
  </div>;
}


