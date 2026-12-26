import { toast } from 'react-toastify';

export type Pref = 'pref_showToasts' | 'pref_autoRefresh';
const DEFAULTS: Record<Pref, boolean> = { pref_showToasts: true, pref_autoRefresh: false };

export function getPref(key: Pref): boolean {
  const stored = localStorage.getItem(key);
  return stored === null ? DEFAULTS[key] : stored === 'true';
}

export const setPref = (key: Pref, value: boolean) => localStorage.setItem(key, String(value));

/** Confirmations respect the user's preference. Errors always show. */
export const notify = {
  success: (message: string) => { if (getPref('pref_showToasts')) toast.success(message); },
  error: (message: string) => { toast.error(message); },
};
