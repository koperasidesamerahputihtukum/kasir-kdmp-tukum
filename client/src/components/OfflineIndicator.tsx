import { RefreshCw, WifiOff } from 'lucide-react';
import React from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const { serverReachable, pendingQueueCount, checkServer } = useOnlineStatus();

  if (serverReachable && pendingQueueCount === 0) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-40 flex items-center gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900 shadow-sm"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
      <span>
        {!serverReachable
          ? 'OFFLINE — Server lokal terputus. Perubahan belum tersimpan ke SQLite.'
          : `${pendingQueueCount} transaksi menunggu sinkronisasi ke SQLite.`}
      </span>
      <button
        type="button"
        onClick={checkServer}
        className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <RefreshCw className="h-3 w-3" aria-hidden="true" />
        Cek Ulang
      </button>
    </div>
  );
};
