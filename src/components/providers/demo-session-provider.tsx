"use client";

import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
  useCallback,
  useState,
  type ReactNode,
} from "react";
import { demoAccounts, isDemoRole, type DemoRole } from "@/lib/demo-auth";
import { resetClinicData } from "@/lib/clinic/storage";
import { clinic, professionals } from "@/lib/clinic/fixtures";

const SESSION_KEY = "fluxora-demo-role";
const SESSION_CHANGE_EVENT = "fluxora-demo-session-change";
const PROFESSIONAL_KEY = "fluxora-clinical-professional";
const ENDED_KEY = "fluxora-demo-ended";
function endedSnapshot() { try { return sessionStorage.getItem(ENDED_KEY) === "true"; } catch { return false; } }
const EXPLORER_KEY = "fluxora-demo-explorer";
function explorerSnapshot() { try { return sessionStorage.getItem(EXPLORER_KEY) === "true"; } catch { return false; } }
function professionalSnapshot() {
  try { const id = window.sessionStorage.getItem(PROFESSIONAL_KEY); return professionals.some((entry) => entry.id === id) ? id! : clinic.doctorId; }
  catch { return clinic.doctorId; }
}
const STORAGE_ERROR =
  "O navegador bloqueou o armazenamento desta sessão. Habilite o armazenamento do site para continuar a demonstração.";

function getSessionSnapshot() {
  try {
    const savedRole = window.sessionStorage.getItem(SESSION_KEY);
    return savedRole && isDemoRole(savedRole) ? savedRole : "visitor";
  } catch {
    return "storage-error";
  }
}

function subscribeToSession(callback: () => void) {
  window.addEventListener(SESSION_CHANGE_EVENT, callback);
  return () => window.removeEventListener(SESSION_CHANGE_EVENT, callback);
}

type DemoSessionContextValue = {
  ended: boolean;
  signOut: () => boolean;
  role: DemoRole;
  profile: (typeof demoAccounts)[DemoRole];
  storageError: string | null;
  selectProfile: (role: DemoRole, exploring?: boolean) => boolean;
  resetDemo: () => boolean;
  resetVersion: number;
  clinicalProfessionalId: string;
  exploring: boolean;
  selectClinicalProfessional: (id: string) => boolean;
};

const DemoSessionContext = createContext<DemoSessionContextValue | null>(null);

export function DemoSessionProvider({ children }: { children: ReactNode }) {
  const [resetVersion, setResetVersion] = useState(0);
  const savedSession = useSyncExternalStore(
    subscribeToSession,
    getSessionSnapshot,
    () => "visitor",
  );
  const savedProfessional = useSyncExternalStore(subscribeToSession, professionalSnapshot, () => clinic.doctorId);
  const ended = useSyncExternalStore(subscribeToSession, endedSnapshot, () => false);
  const savedExplorer = useSyncExternalStore(subscribeToSession, explorerSnapshot, () => false);
  const storageError = savedSession === "storage-error" ? STORAGE_ERROR : null;
  const role: DemoRole = isDemoRole(savedSession) ? savedSession : "visitor";
  const exploring = role === "visitor" || savedExplorer;
  const clinicalProfessionalId = exploring && ["doctor", "visitor"].includes(role) ? savedProfessional : clinic.doctorId;
  const selectClinicalProfessional = useCallback((id: string) => {
    if (!exploring || !["doctor", "visitor"].includes(role) || !professionals.some((entry) => entry.id === id)) return false;
    try { window.sessionStorage.setItem(PROFESSIONAL_KEY, id); }
    catch { return false; }
    window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
    return true;
  }, [role, exploring]);

  const selectProfile = useCallback((nextRole: DemoRole, exploring = false) => {
    try {
      window.sessionStorage.removeItem(ENDED_KEY);
      window.sessionStorage.setItem(SESSION_KEY, nextRole);
      window.sessionStorage.setItem(EXPLORER_KEY, String(exploring || nextRole === "visitor"));
    } catch {
      window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
      return false;
    }
    window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
    return true;
  }, []);

  const signOut = useCallback(() => {
    try {
      window.sessionStorage.setItem(ENDED_KEY, "true");
      window.sessionStorage.removeItem(SESSION_KEY);
      window.sessionStorage.removeItem(EXPLORER_KEY);
      window.sessionStorage.removeItem(PROFESSIONAL_KEY);
    } catch { return false; }
    window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
    return true;
  }, []);

  const resetDemo = useCallback(() => {
    if (!resetClinicData()) return false;
    if (!selectProfile("visitor")) return false;
    // Reset demo interactions without remounting Next's navigation tree.
    setResetVersion((version) => version + 1);
    return true;
  }, [selectProfile]);

  const value = useMemo(
    () => ({
      role, ended, signOut,
      profile: demoAccounts[role],
      storageError,
      selectProfile,
      resetDemo,
      resetVersion,
      clinicalProfessionalId,
      exploring,
      selectClinicalProfessional,
    }),
    [role, ended, signOut, storageError, selectProfile, resetDemo, resetVersion, clinicalProfessionalId, selectClinicalProfessional, exploring],
  );

  return (
    <DemoSessionContext.Provider value={value}>
      {children}
    </DemoSessionContext.Provider>
  );
}

export function useDemoSession() {
  const context = useContext(DemoSessionContext);
  if (!context) {
    throw new Error(
      "useDemoSession precisa ser usado dentro de DemoSessionProvider.",
    );
  }
  return context;
}
