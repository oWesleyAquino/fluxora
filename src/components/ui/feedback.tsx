import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "info" | "success" | "error";
const icons = { info: Info, success: CircleCheck, error: CircleAlert };

export function Feedback({ tone = "info", title, children, className }: {
  tone?: Tone; title: string; children?: ReactNode; className?: string;
}) {
  const Icon = icons[tone];
  return <div role={tone === "error" ? "alert" : "status"} className={cn("ds-feedback", `ds-feedback-${tone}`, className)}>
    <Icon size={18} aria-hidden="true" /><div><strong>{title}</strong>{children && <p>{children}</p>}</div>
  </div>;
}

export function LoadingState({ label = "Carregando conteúdo" }: { label?: string }) {
  return <div className="ds-loading" role="status"><LoaderCircle size={20} aria-hidden="true" />{label}</div>;
}

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("ds-skeleton", className)} />;
}
