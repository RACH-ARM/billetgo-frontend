import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './router';
import { captureTrafficSource } from './utils/trafficSource';
import { useBackendStatusStore } from './stores/backendStatusStore';
import { checkManualMaintenanceFlag } from './utils/backendHealth';
import Maintenance from './pages/Maintenance';

const MANUAL_FLAG_POLL_MS = 60_000;

export default function App() {
  useEffect(() => { captureTrafficSource(); }, []);

  const setManualOverride = useBackendStatusStore((s) => s.setManualOverride);
  useEffect(() => {
    // Sondé en continu, même si le backend va bien — c'est précisément ce qui
    // permet de forcer "maintenance" sans dépendre de Render du tout.
    let cancelled = false;
    const poll = async () => {
      const on = await checkManualMaintenanceFlag();
      if (!cancelled) setManualOverride(on);
    };
    poll();
    const interval = setInterval(poll, MANUAL_FLAG_POLL_MS);
    return () => { cancelled = true; clearInterval(interval); };
  }, [setManualOverride]);

  const isBackendDown = useBackendStatusStore((s) => s.isDown);
  const isManualOverride = useBackendStatusStore((s) => s.isManualOverride);
  if (isBackendDown || isManualOverride) return <Maintenance />;
  return <RouterProvider router={router} />;
}
