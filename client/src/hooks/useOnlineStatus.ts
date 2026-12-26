import { useCallback, useEffect, useState } from 'react';
import { getPendingTransactionsCount } from '../services/offlineQueue';

export function useOnlineStatus() {
  const [serverReachable, setServerReachable] = useState(true);
  const [pendingQueueCount, setPendingQueueCount] = useState(0);
  const [lastCheckedAt, setLastCheckedAt] = useState<Date | null>(null);

  const checkServer = useCallback(async () => {
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 3500);
      const res = await fetch('/api/health', {
        cache: 'no-store',
        signal: controller.signal,
      });
      window.clearTimeout(timeout);
      if (res.ok) {
        const data = (await res.json()) as { status?: string; database?: string };
        setServerReachable(data.status === 'ok' && data.database === 'connected');
      } else {
        setServerReachable(false);
      }
    } catch {
      setServerReachable(false);
    }

    const pending = await getPendingTransactionsCount();
    setPendingQueueCount(pending);
    setLastCheckedAt(new Date());
  }, []);

  useEffect(() => {
    checkServer();
    const interval = window.setInterval(checkServer, 20000);
    const onOnline = () => checkServer();
    const onOffline = () => setServerReachable(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [checkServer]);

  return {
    serverReachable,
    pendingQueueCount,
    lastCheckedAt,
    checkServer,
  };
}
