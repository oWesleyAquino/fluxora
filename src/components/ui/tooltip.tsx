"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export function Tooltip({ content, children, enabled = true, placement = "top" }: {
  content: string;
  children: (descriptionId: string | undefined) => ReactNode;
  enabled?: boolean;
  placement?: "top" | "right";
}) {
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const visible = enabled && open;

  const reposition = useCallback(() => {
    const rect = ref.current?.getBoundingClientRect();
    if (rect) {
      // A tooltip near the top edge belongs below its trigger, never over it.
      const top = placement === "right" ? rect.top :
        rect.top >= 60 ? rect.top - 44 : rect.bottom + 8;
      setPosition({
        left: Math.max(8, Math.min(placement === "right" ? rect.right + 8 : rect.left + rect.width / 2 - 90, window.innerWidth - 188)),
        top: Math.max(8, Math.min(top, window.innerHeight - 80)),
      });
    }
  }, [placement]);

  function show() {
    if (!enabled) return;
    if (hideTimer.current) clearTimeout(hideTimer.current);
    reposition(); setOpen(true);
  }

  function hideSoon() {
    if (ref.current?.contains(document.activeElement)) return;
    hideTimer.current = setTimeout(() => setOpen(false), 150);
  }

  useEffect(() => () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const move = () => { if (ref.current?.contains(document.activeElement)) reposition(); else setOpen(false); };
    window.addEventListener("scroll", move, true);
    window.addEventListener("resize", move);
    return () => {
      window.removeEventListener("scroll", move, true);
      window.removeEventListener("resize", move);
    };
  }, [visible, reposition]);

  return (
    <span
      ref={ref}
      className={`tooltip-anchor tooltip-${placement}`}
      onMouseEnter={show}
      onMouseLeave={hideSoon}
      onFocus={show}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && visible) {
          setOpen(false);
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      {children(visible ? id : undefined)}
      {visible && createPortal(
        <span id={id} role="tooltip" className="tooltip-bubble" style={position}
          onMouseEnter={() => { if (hideTimer.current) clearTimeout(hideTimer.current); }}
          onMouseLeave={hideSoon}>{content}</span>,
        document.body,
      )}
    </span>
  );
}
