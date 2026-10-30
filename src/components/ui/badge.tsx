import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type BadgeProps = ComponentProps<"span"> & {
  tone?: "neutral" | "primary" | "success" | "warning" | "info" | "danger";
};

export function Badge({
  className,
  tone = "neutral",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "badge",
        tone === "primary" && "badge-primary",
        tone === "success" && "badge-success",
        tone === "warning" && "badge-warning",
        tone === "info" && "badge-info",
        tone === "danger" && "badge-danger",
        className,
      )}
      {...props}
    />
  );
}
