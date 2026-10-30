export const CLINIC_STORAGE_KEY = "fluxora-clinic-v1";
export const CLINIC_CHANGE_EVENT = "fluxora-clinic-change";

export function resetClinicData() {
  try {
    window.sessionStorage.removeItem(CLINIC_STORAGE_KEY);
    window.sessionStorage.removeItem("fluxora-clinical-professional");
    const drafts = Object.keys(window.sessionStorage).filter((key) => key.startsWith("fluxora-patient-draft:"));
    drafts.forEach((key) => window.sessionStorage.removeItem(key));
    window.dispatchEvent(new Event(CLINIC_CHANGE_EVENT));
    return true;
  } catch {
    window.dispatchEvent(new Event(CLINIC_CHANGE_EVENT));
    return false;
  }
}
