"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Native modal semantics keep background content inert and contain keyboard focus. */
export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  side = "right",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  children: ReactNode;
  side?: "left" | "right";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const startedOutside = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!open) {
      dialog.close();
      return;
    }
    const trigger = document.activeElement;
    const returnContext = trigger instanceof HTMLElement ? trigger.closest<HTMLElement>("main") : null;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-initial-focus]")?.focus({ preventScroll: true });
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
      else if (returnContext?.isConnected) returnContext.focus({ preventScroll: true });
    };
  }, [open]);

  function isOutside(event: React.PointerEvent | React.MouseEvent) {
    const bounds = ref.current?.getBoundingClientRect();
    return bounds && (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom);
  }

  return (
    <dialog
      ref={ref}
      className={`drawer drawer-${side}`}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
        );
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault(); last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault(); first?.focus();
        }
      }}
      onPointerDown={(event) => { startedOutside.current = Boolean(isOutside(event)); }}
      onClick={(event) => {
        if (startedOutside.current && isOutside(event)) onClose();
        startedOutside.current = false;
      }}
    >
      <header className="drawer-header">
        <div>
          <h2 id={titleId}>{title}</h2>
          <p id={descriptionId}>{description}</p>
        </div>
        <Button aria-label="Fechar painel" variant="ghost" size="icon" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </Button>
      </header>
      <div className="drawer-content">{children}</div>
    </dialog>
  );
}
