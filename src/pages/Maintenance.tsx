import { useEffect, useRef } from 'react';
import { Wrench } from 'lucide-react';
import { checkBackendHealth, checkManualMaintenanceFlag } from '../utils/backendHealth';
import { useBackendStatusStore } from '../stores/backendStatusStore';

const POLL_INTERVAL_MS = 15_000;

export default function Maintenance() {
  const markUp = useBackendStatusStore((s) => s.markUp);
  const setManualOverride = useBackendStatusStore((s) => s.setManualOverride);
  const pollingRef = useRef(false);

  useEffect(() => {
    const interval = setInterval(async () => {
      if (pollingRef.current) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      pollingRef.current = true;
      // Les deux doivent être au vert : un backend qui répond ne suffit pas à
      // sortir de maintenance si l'interrupteur manuel est encore activé.
      const [backendOk, manualOn] = await Promise.all([checkBackendHealth(6000), checkManualMaintenanceFlag(6000)]);
      pollingRef.current = false;
      if (backendOk && !manualOn) {
        markUp();
        setManualOverride(false);
        // Rechargement complet plutôt qu'un simple changement d'état — garantit
        // que toutes les requêtes en attente/en cache repartent propres, sans
        // avoir à invalider manuellement chaque query un par un.
        window.location.reload();
      }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [markUp, setManualOverride]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="glass-card p-10 max-w-md w-full text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-violet-neon/10 border border-violet-neon/30 flex items-center justify-center mx-auto">
          <Wrench className="w-8 h-8 text-violet-neon" />
        </div>
        <div>
          <h1 className="font-bebas text-4xl tracking-wider text-gradient mb-2">SITE EN MAINTENANCE</h1>
          <p className="text-white/50 text-sm leading-relaxed">
            BilletGab est temporairement indisponible. On s'en occupe — cette page se
            remettra à jour automatiquement dès que le service sera rétabli, sans que
            tu aies besoin de recharger toi-même.
          </p>
        </div>
      </div>
    </div>
  );
}
