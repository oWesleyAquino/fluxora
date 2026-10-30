import { Activity } from "lucide-react";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand">
      <span className="brand-mark" aria-hidden="true">
        <Activity size={18} strokeWidth={2.2} />
      </span>
      {!compact && <span>fluxora</span>}
    </span>
  );
}
