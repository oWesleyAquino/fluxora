import type { ComponentProps } from "react";
import { Check, Clock, Circle, AlertTriangle, RotateCcw, XCircle, ArrowRight } from "lucide-react";
import { Badge, type BadgeProps } from "./badge";
import { clinic } from "@/lib/clinic/fixtures";
import { addDays, shortDate, statusLabels } from "@/lib/clinic/selectors";
import type { AppointmentStatus } from "@/lib/clinic/types";
import { priorities, stages, projectStatuses, type Stage, type Priority } from "@/lib/projects/types";
export type StatusTone = NonNullable<BadgeProps["tone"]>;
export const stageTones: Record<Stage, StatusTone> = { backlog: "neutral", todo: "neutral", doing: "info", review: "primary", done: "success" };
export const appointmentTones: Record<AppointmentStatus, StatusTone> = { requested: "neutral", scheduled: "primary", confirmed: "success", arrived: "warning", completed: "success", cancelled: "neutral", "no-show": "danger" };
export const projectTones: Record<keyof typeof projectStatuses, StatusTone> = { planned: "neutral", active: "info", paused: "neutral", completed: "success", archived: "neutral" };
export function StatusBadge({ children, tone = "neutral", icon, ...props }: BadgeProps & { icon?: "refund" | "cancel" }) {
  const Icon = icon === "refund" ? RotateCcw : icon === "cancel" ? XCircle : tone === "success" ? Check : tone === "danger" || tone === "warning" ? AlertTriangle : tone === "info" ? Clock : tone === "primary" ? ArrowRight : Circle;
  return <Badge tone={tone} {...props}><Icon size={13} aria-hidden="true" />{children}</Badge>;
}
export function StatusSelect({ tone, className = "", ...props }: ComponentProps<"select"> & { tone: StatusTone }) {
  return <select {...props} className={`status-select status-${tone} ${className}`} />;
}
export function PriorityBadge({ priority }: { priority: Priority }) {
  return <StatusBadge tone={priority === "urgent" ? "danger" : priority === "high" ? "warning" : "neutral"}>{priorities[priority]}</StatusBadge>;
}
export function TaskStatusBadge({ stage }: { stage: Stage }) { return <StatusBadge tone={stageTones[stage]}>{stages[stage]}</StatusBadge>; }
export function appointmentStatusText(status: AppointmentStatus, inProgress = false) {
  return inProgress ? "Em atendimento · rascunho" : statusLabels[status];
}
export function AppointmentStatusBadge({ status, inProgress = false }: { status: AppointmentStatus; inProgress?: boolean }) {
  return <StatusBadge tone={inProgress ? "info" : appointmentTones[status]}>{appointmentStatusText(status, inProgress)}</StatusBadge>;
}
export function deadlineTone(date: string, closed = false): StatusTone {
  return closed ? "neutral" : date < clinic.referenceDate ? "danger" : date <= addDays(clinic.referenceDate, 7) ? "warning" : "neutral";
}
export function DeadlineIndicator({ date, closed = false }: { date: string; closed?: boolean }) {
  const tone = deadlineTone(date, closed);
  return <span className="deadline-indicator"><StatusBadge tone={tone}>{tone === "danger" ? "Atrasada" : tone === "warning" ? date === clinic.referenceDate ? "Hoje" : "Próximo do prazo" : "Prazo"}</StatusBadge><time dateTime={date}>{shortDate(date)}</time></span>;
}
