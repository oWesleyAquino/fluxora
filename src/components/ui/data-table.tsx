import { Children, isValidElement, type ComponentProps, type ReactNode } from "react";
import styles from "./data-table.module.css";
import { cn } from "@/lib/utils";

export function DataTable({ children, className, label, columns, ...props }: ComponentProps<"table"> & { label: string; columns?: readonly string[] }) {
  const content = Children.toArray(children);
  const isCaption = (child: ReactNode) => isValidElement(child) && child.type === "caption";
  return <div className={styles.viewport} role="region" aria-label={label} tabIndex={0}>
    <table role="table" className={cn(styles.table, columns && styles.customColumns, className)} {...props}>{content.filter(isCaption)}{columns && <colgroup>{columns.map((width, index) => <col key={index} style={{ width }} />)}</colgroup>}{content.filter((child) => !isCaption(child))}</table>
  </div>;
}
export function CellStack({ children }: { children: ReactNode }) { return <div className={styles.stack}>{children}</div>; }
export function SecondaryText({ children, nowrap = false }: { children: ReactNode; nowrap?: boolean }) { return <span className={cn(styles.secondary, nowrap && styles.nowrap)}>{children}</span>; }
