import { LoadingState, Skeleton } from "@/components/ui/feedback";

export default function Loading() {
  return <div className="ds-route-loading"><LoadingState label="Carregando experiência demonstrativa…" /><Skeleton /><Skeleton /></div>;
}
