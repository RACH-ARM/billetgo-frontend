import { create } from 'zustand';

interface BackendStatusState {
  isDown: boolean;
  markDown: () => void;
  markUp: () => void;
}

// Store minimal — pas de persist : un rechargement de page suffit à repartir
// propre, pas besoin de mémoriser cet état entre sessions.
export const useBackendStatusStore = create<BackendStatusState>((set) => ({
  isDown: false,
  markDown: () => set({ isDown: true }),
  markUp: () => set({ isDown: false }),
}));
