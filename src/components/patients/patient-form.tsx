"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { ageAt, canManagePatients, emptyPatient, patientBase, patientPath, patientSchema, type PatientRole } from "@/lib/clinic/patients";

import type { Patient, PatientInput } from "@/lib/clinic/types";

function readDraft(key: string, patient?: Patient): { values: PatientInput; step: number } | null {
  try {
    const draft = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (!draft || draft.base !== (patient?.updatedAt ?? "new") || ![0, 1].includes(draft.step)) return null;
    if (!(Object.keys(emptyPatient) as (keyof PatientInput)[]).every((field) => typeof draft.values?.[field] === "string" && draft.values[field].length <= 1000)) return null;
    return draft;
  } catch { return null; }
}

export function PatientFormScreen({ role, patientId }: { role: PatientRole; patientId?: string }) {
  const { data, ready } = useClinicData();
  const { resetVersion } = useDemoSession();
  if (!canManagePatients(role)) return <p>Cadastro indisponível nesta experiência.</p>;
  if (!ready) return <p role="status">Carregando cadastro…</p>;
  const patient = data.patients.find((entry) => entry.id === patientId);
  if (patientId && !patient) return <p>Paciente não encontrado. <Link href={patientBase(role)}>Voltar à listagem</Link></p>;
  return <PatientEditor key={`${patientId ?? "new"}:${patient?.updatedAt}:${resetVersion}`} role={role} patient={patient} />;
}

function PatientEditor({ role, patient }: { role: PatientRole; patient?: Patient }) {
const { clinic } = useClinicCatalog();

  const { savePatient, storageError } = useClinicData();
  const notify = useToast();
  const router = useRouter();
  const prefix = useId();
  const draftKey = `fluxora-patient-draft:${role}:${patient?.id ?? "new"}`;
  const [draft] = useState(() => readDraft(draftKey, patient));
  const base = Object.fromEntries(Object.keys(emptyPatient).map((key) => [key, patient?.[key as keyof PatientInput] ?? emptyPatient[key as keyof PatientInput]])) as PatientInput;
  const { register, handleSubmit, trigger, getValues, reset, subscribe, control, formState: { errors, isSubmitting } } = useForm<PatientInput>({ resolver: zodResolver(patientSchema), defaultValues: draft?.values ?? base, shouldUnregister: false });
  const values = useWatch({ control });
  const dirty = JSON.stringify(values) !== JSON.stringify(base);
  const [step, setStep] = useState(draft?.step ?? 0);
  const [error, setError] = useState("");
  const [draftError, setDraftError] = useState(false);
  const minor = Boolean(values.birthDate && ageAt(values.birthDate) < 18);

  useEffect(() => {
    return subscribe({ formState: { values: true }, callback: ({ values: value }) => {
      try { sessionStorage.setItem(draftKey, JSON.stringify({ values: value, step, base: patient?.updatedAt ?? "new" })); }
      catch { setDraftError(true); }
    } });
  }, [subscribe, draftKey, step, patient?.updatedAt]);
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    const navigate = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!target || event.defaultPrevented || target.getAttribute("href")?.startsWith("#")) return;
      if (!window.confirm("Há alterações não salvas. Sair e manter o rascunho nesta aba?")) { event.preventDefault(); event.stopPropagation(); }
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", navigate, true);
    return () => { window.removeEventListener("beforeunload", unload); document.removeEventListener("click", navigate, true); };
  }, [dirty]);

  function field(name: keyof PatientInput, label: string, type = "text", required = false, help?: string) {
    return <div className="patient-field"><label htmlFor={`${prefix}-${name}`}>{label}{required ? " *" : ""}</label>
      <input id={`${prefix}-${name}`} type={type} {...register(name)} aria-required={required} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `${prefix}-${name}-error` : help ? `${prefix}-${name}-help` : undefined}
        max={type === "date" ? clinic.referenceDate : undefined} min={type === "date" ? "1900-01-01" : undefined} />
      {help && <small id={`${prefix}-${name}-help`}>{help}</small>}
      {errors[name] && <span className="field-error" id={`${prefix}-${name}-error`}>{errors[name]?.message}</span>}
    </div>;
  }
  function changeStep(value: number) {
    setStep(value);
    try { sessionStorage.setItem(draftKey, JSON.stringify({ values: getValues(), step: value, base: patient?.updatedAt ?? "new" })); } catch { setDraftError(true); }
  }
  async function next() {
    if (!await trigger(["name", "birthDate", "phone", "email"], { shouldFocus: true })) return;
    changeStep(1);
  }
  return <>
    <div className="page-heading"><div><h1>{patient ? "Editar cadastro" : "Novo paciente"}</h1><p>{patient ? `${patient.name} · ${patient.id.toUpperCase()}` : "A identificação interna será gerada ao salvar."}</p></div><Link href={patientBase(role)}>Voltar à listagem</Link></div>
    <Card className="patient-editor">
      <div className="form-progress" aria-label="Etapas do cadastro"><span aria-current={step === 0 ? "step" : undefined}>1. Identificação e contato</span><span aria-current={step === 1 ? "step" : undefined}>2. Informações administrativas</span></div>
      <p className="form-help">Campos com * são obrigatórios. Use somente personagens e contatos sintéticos: DDD 00 e e-mail .example.</p>
      {draft && <p className="action-notice">Rascunho restaurado desta aba.</p>}
      <p className="unsaved-state" aria-live="polite">{dirty ? "Alterações não salvas" : "Sem alterações pendentes"}</p>
      {draftError && <p role="alert" className="storage-error">O rascunho não pôde ser preservado. Mantenha esta página aberta até salvar.</p>}
      <form noValidate onSubmit={(event) => {
        if (step === 0) { event.preventDefault(); void next(); return; }
        void handleSubmit((input) => {
        const result = savePatient(input, role, patient?.id);
        if (!result.ok || !result.patientId) { setError(result.error ?? "Não foi possível salvar."); return; }
        reset(patient ? input : emptyPatient); setStep(0);
        try { sessionStorage.removeItem(draftKey); } catch { /* The record is already saved; do not report a false write failure. */ }
        notify(patient ? "Cadastro atualizado." : role === "reception" ? "Paciente cadastrado. Você já pode agendar uma consulta." : "Paciente cadastrado. Disponível para agendamento pela recepção.");
        router.push(patientPath(role, result.patientId));
      }, (invalid) => { setError("Revise os campos indicados antes de salvar."); if (invalid.name || invalid.birthDate || invalid.phone || invalid.email) setStep(0); })(event); }}>
        <div hidden={step !== 0} className="patient-form-grid">
          {field("name", "Nome completo", "text", true)}{field("birthDate", "Data de nascimento", "date", true)}
          {field("phone", "Telefone", "tel", true, "Ex.: (00) 00000-0301")}{field("email", "E-mail", "email", false, "Ex.: nome@pacientes.example")}
        </div>
        <div hidden={step !== 1} className="patient-form-grid">
          {field("address", "Endereço", "text", false, "Endereço cenográfico, sem localização real.")}
          <div className="patient-field"><label htmlFor={`${prefix}-status`}>Situação do cadastro</label><select id={`${prefix}-status`} {...register("status")}><option value="active">Ativo</option><option value="inactive">Inativo</option></select></div>
          {field("emergencyName", "Contato de emergência")}{field("emergencyPhone", "Telefone de emergência", "tel")}
          {field("guardianName", "Responsável legal", "text", minor)}{field("guardianPhone", "Telefone do responsável", "tel", minor)}
          <div className="patient-field patient-field-wide"><label htmlFor={`${prefix}-notes`}>Observações administrativas</label><textarea id={`${prefix}-notes`} rows={3} {...register("administrativeNotes")} aria-invalid={Boolean(errors.administrativeNotes)} aria-describedby={`${prefix}-notes-help${errors.administrativeNotes ? ` ${prefix}-notes-error` : ""}`} /><small id={`${prefix}-notes-help`}>Somente preferências de contato e informações logísticas. Não inclua diagnósticos ou relatos clínicos.</small>{errors.administrativeNotes && <span id={`${prefix}-notes-error`} className="field-error">{errors.administrativeNotes.message}</span>}</div>
        </div>
        {error && <p role="alert" className="storage-error">{error}</p>}
        <div className="drawer-actions">{step === 0 ? <Button type="button" onClick={next}>Continuar</Button> : <><Button type="submit" disabled={Boolean(storageError) || isSubmitting}>{isSubmitting ? "Salvando…" : "Salvar paciente"}</Button><Button variant="outline" onClick={() => changeStep(0)}>Voltar à identificação</Button></>}
          <Button variant="ghost" onClick={() => { if (!dirty || window.confirm("Descartar este rascunho e voltar à listagem?")) { reset(base); try { sessionStorage.removeItem(draftKey); } catch {} router.push(patientBase(role)); } }}>Descartar e voltar</Button>
        </div>
      </form>
    </Card>
  </>;
}
