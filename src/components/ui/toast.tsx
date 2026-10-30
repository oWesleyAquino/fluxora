"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Button } from "./button";

const ToastContext = createContext<(message: string) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState("");
  const notify = useCallback((value: string) => setMessage(value), []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 8000);
    return () => clearTimeout(timer);
  }, [message]);
  return <ToastContext.Provider value={notify}>{children}{message && <div className="toast-region" role="status" aria-live="polite" aria-atomic="true"><div className="toast"><span>{message}</span><Button size="icon" variant="ghost" aria-label="Fechar notificação" onClick={() => setMessage("")}>×</Button></div></div>}</ToastContext.Provider>;
}
export const useToast = () => useContext(ToastContext);
