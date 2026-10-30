"use client";
import { useState } from "react";
import type { TimePeriod } from "@/lib/admin/types";
import { Button } from "@/components/ui/button";
import styles from "./admin.module.css";
export function AdminField({ label, children }: {
    label: string;
    children: React.ReactNode;
}) { return <label className={styles.field}><span>{label}</span>{children}</label>; }
export function HoursEditor({ value, onChange, label = "Horários" }: {
    value: TimePeriod[];
    onChange: (value: TimePeriod[]) => void;
    label?: string;
}) { const names = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"]; return <fieldset className={styles.group}><legend>{label}</legend><p className={styles.muted}>Intervalos separados permitem pausa para almoço. Sem intervalos, não há disponibilidade. Dias sem seleção de intervalo permanecem fechados.</p>{value.map((p, i) => <div className={styles.hour} key={i}><fieldset className={styles.days}><legend>Dias do intervalo {i + 1}</legend>{names.map((name, day) => <label key={day}><input type="checkbox" checked={p.days.includes(day)} onChange={e => onChange(value.map((x, j) => j === i ? { ...p, days: e.target.checked ? [...p.days, day].sort() : p.days.filter(d => d !== day) } : x))}/>{name}</label>)}</fieldset><div className={styles.fields}><AdminField label={`Início do intervalo ${i + 1}`}><input type="time" required value={p.start} onChange={e => onChange(value.map((x, j) => j === i ? { ...p, start: e.target.value } : x))}/></AdminField><AdminField label={`Fim do intervalo ${i + 1}`}><input type="time" required value={p.end} onChange={e => onChange(value.map((x, j) => j === i ? { ...p, end: e.target.value } : x))}/></AdminField></div><Button type="button" variant="ghost" onClick={() => { if (window.confirm("Remover este intervalo? A alteração só será aplicada ao salvar."))
    onChange(value.filter((_, j) => i !== j)); }}>Remover intervalo {i + 1}</Button></div>)}<Button type="button" variant="outline" disabled={value.length >= 28} onClick={() => onChange([...value, { days: [1, 2, 3, 4, 5], start: "08:00", end: "12:00" }])}>Adicionar intervalo</Button></fieldset>; }
export function Selection({ label, options, value, onChange }: {
    label: string;
    options: {
        id: string;
        name: string;
        active?: boolean;
    }[];
    value: string[];
    onChange: (value: string[]) => void;
}) { return <fieldset className={styles.group}><legend>{label}</legend>{options.map(p => <label className={styles.checkbox} key={p.id}><input type="checkbox" checked={value.includes(p.id)} onChange={e => onChange(e.target.checked ? [...value, p.id] : value.filter(id => id !== p.id))}/>{p.name}{p.active === false ? " · inativo" : ""}</label>)}{!options.length && <p className={styles.muted}>Nenhum cadastro disponível.</p>}</fieldset>; }
export function AdminError({ error }: {
    error: string | null;
}) { return error ? <p role="alert" className={styles.error}>{error}</p> : null; }
export function useDraft<T>(initial: T) { const [value, setValue] = useState(initial); return { value, setValue, dirty: JSON.stringify(value) !== JSON.stringify(initial) }; }
