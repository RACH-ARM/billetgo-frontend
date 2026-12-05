import { create } from 'zustand';

interface BackendStatusState {
  // Détection automatique (axios) — backend injoignable (réseau, 502/503/504)
  isDown: boolean;
  // Interrupteur manuel (maintenance-flag.json sur GitHub) — indépendant de
  // Render/Vercel, activable même si le backoffice est inaccessible.
  isManualOverride: boolean;
  markDown: () => void;
  markUp: () => void;
  setManualOverride: (v: boolean) => void;
}

// Store minimal — pas de persist : un rechargement de page suffit à repartir
// propre, pas besoin de mémoriser cet état entre sessions.
export const useBackendStatusStore = create<BackendStatusState>((set) => ({
  isDown: false,
  isManualOverride: false,
  markDown: () => set({ isDown: true }),
  markUp: () => set({ isDown: false }),
  setManualOverride: (v) => set({ isManualOverride: v }),
}));
