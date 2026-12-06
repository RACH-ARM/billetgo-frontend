// Racine du backend (sans /api/v1) — utilisée pour /health, qui n'est pas
// sous le préfixe API. VITE_BACKEND_URL est déjà utilisé ailleurs (OAuth
// Google) pour la même raison ; on retombe sur VITE_API_URL en dérivant le
// préfixe si elle n'est pas définie.
const getBackendRoot = (): string | null => {
  const explicit = import.meta.env.VITE_BACKEND_URL as string | undefined;
  if (explicit) return explicit.replace(/\/$/, '');
  const apiUrl = (import.meta.env.VITE_API_URL as string | undefined) || '';
  const root = apiUrl.replace(/\/api\/v1\/?$/, '');
  // Pas d'URL absolue configurée (ex: proxy relatif en dev local) — on ne
  // peut pas vérifier la santé du backend depuis une URL relative sans risquer
  // de retomber sur le serveur frontend lui-même (faux positif).
  return /^https?:\/\//.test(root) ? root : null;
};

/** true si le backend répond, false s'il est injoignable (coupé, suspendu, etc.) */
export const checkBackendHealth = async (timeoutMs = 8000): Promise<boolean> => {
  const root = getBackendRoot();
  if (!root) return true;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${root}/health`, { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
};

/** Codes renvoyés par un proxy (Render, etc.) quand le service en amont est indisponible. */
export const isGatewayDownStatus = (status: number | undefined): boolean =>
  status === 502 || status === 503 || status === 504;
