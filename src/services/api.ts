import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

// Backend de dev exposé via ngrok (plan gratuit) : sans ce header, ngrok
// intercepte les requêtes navigateur et renvoie une page d'avertissement
// HTML à la place du JSON de l'API. Exporté pour les appels fetch() bruts
// (hors de cette instance axios) qui ciblent aussi le backend.
export const NGROK_SKIP_HEADER: Record<string, string> = API_URL.includes('ngrok')
  ? { 'ngrok-skip-browser-warning': 'true' }
  : {};

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    ...NGROK_SKIP_HEADER,
  },
});

// Intercepteur request — ajouter le token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Promise partagée pour éviter les refreshs concurrents (plusieurs 401 simultanés)
let refreshPromise: Promise<{ accessToken: string; refreshToken: string }> | null = null;

const doRefresh = (token: string) => {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(
        `${api.defaults.baseURL}/auth/refresh`,
        { refreshToken: token },
        { headers: { 'Content-Type': 'application/json' } }
      )
      .then(({ data }) => data.data as { accessToken: string; refreshToken: string })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

// Détection "backend injoignable" (Render suspendu pour impayé, redéploiement, etc.)
// — déclenche la page de maintenance plutôt que de laisser chaque écran afficher
// silencieusement des listes vides comme si de rien n'était. On revérifie via un
// second appel direct à /health avant de basculer, pour ne pas réagir à un simple
// raté ponctuel d'une requête alors que le backend répond normalement par ailleurs.
let healthCheckInFlight = false;
const maybeSignalBackendDown = (error: { response?: { status?: number } }) => {
  const noResponse = !error.response;
  const gatewayDown = !!error.response && [502, 503, 504].includes(error.response.status ?? 0);
  if (!noResponse && !gatewayDown) return;
  // Le navigateur signale lui-même l'appareil comme hors ligne — c'est le réseau
  // de l'utilisateur qui est coupé, pas notre backend. Ne pas afficher "site en
  // maintenance" dans ce cas : ce serait un faux diagnostic, pas notre panne.
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  if (healthCheckInFlight) return;
  healthCheckInFlight = true;
  import('../utils/backendHealth').then(async ({ checkBackendHealth }) => {
    const ok = await checkBackendHealth(8000);
    healthCheckInFlight = false;
    if (!ok) {
      import('../stores/backendStatusStore').then(({ useBackendStatusStore }) => {
        useBackendStatusStore.getState().markDown();
      });
    }
  });
};

// Intercepteur response — gérer le refresh token
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    maybeSignalBackendDown(error);

    // Tente un refresh si 401, pas déjà en retry, et pas une route qui ne doit pas déclencher de refresh
    // (refresh lui-même, login, register — mais PAS /auth/me qui est une route protégée)
    const noRefreshRoutes = ['/auth/refresh', '/auth/login', '/auth/register', '/auth/forgot-password', '/auth/reset-password', '/auth/verify-email', '/auth/scanner-access'];
    const isNoRefreshRoute = noRefreshRoutes.some((r) => original.url?.includes(r));
    if (status === 401 && !original._retry && !isNoRefreshRoute) {
      original._retry = true;
      const token = localStorage.getItem('refreshToken');
      if (token) {
        try {
          const { accessToken: newAccess, refreshToken: newRefresh } = await doRefresh(token);
          localStorage.setItem('accessToken', newAccess);
          localStorage.setItem('refreshToken', newRefresh);
          window.dispatchEvent(new CustomEvent('token-refreshed'));
          // Sync le store Zustand (import dynamique pour éviter la dépendance circulaire)
          import('../stores/authStore').then(({ useAuthStore }) => {
            useAuthStore.getState().setTokens(newAccess, newRefresh);
          });
          original.headers.Authorization = `Bearer ${newAccess}`;
          return api(original);
        } catch (refreshError) {
          // Ne pas déconnecter si le refresh a échoué à cause du réseau
          const isNetworkError = !(refreshError as { response?: unknown }).response;
          if (isNetworkError) return Promise.reject(refreshError);
          // Refresh échoué côté serveur (token révoqué, expiré) — purger et rediriger sans reload
          Promise.all([
            import('../stores/authStore').then(({ useAuthStore }) => useAuthStore.getState().forceLogout()),
            import('../router').then(({ router }) => router.navigate('/login', { replace: true })),
          ]).catch(() => {});
          return Promise.reject(error);
        }
      } else {
        // Pas de refresh token — session invalide
        Promise.all([
          import('../stores/authStore').then(({ useAuthStore }) => useAuthStore.getState().forceLogout()),
          import('../router').then(({ router }) => router.navigate('/login', { replace: true })),
        ]).catch(() => {});
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
