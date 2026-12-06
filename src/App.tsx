import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './router';
import { captureTrafficSource } from './utils/trafficSource';
import { useBackendStatusStore } from './stores/backendStatusStore';
import Maintenance from './pages/Maintenance';

export default function App() {
  useEffect(() => { captureTrafficSource(); }, []);
  const isBackendDown = useBackendStatusStore((s) => s.isDown);
  if (isBackendDown) return <Maintenance />;
  return <RouterProvider router={router} />;
}
