import { Download } from 'lucide-react';
import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Modal } from './Modal';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-2 rounded-lg border border-[#D4DCD5] bg-white px-3 py-1.5 text-xs font-medium text-[#18221B] transition-colors hover:border-[#15803D] hover:text-[#15803D] whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Pasang Aplikasi
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-[#D4DCD5] bg-white px-3 py-1.5 text-xs font-medium text-[#18221B] transition-colors hover:border-[#15803D] hover:text-[#15803D] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Pasang di Perangkat
        </button>

        <Modal
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Pasang KDMP Tukum Mart"
          description="Tambahkan aplikasi ini ke layar utama perangkat Anda."
        >
          <ol className="space-y-2 text-sm text-[#3A443D] list-decimal list-inside">
            <li>Ketuk tombol Bagikan (Share) pada bilah browser Safari.</li>
            <li>Gulir ke bawah lalu pilih Tambahkan ke Layar Utama.</li>
            <li>Konfirmasi dengan menekan tombol Tambah.</li>
          </ol>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="rounded-lg bg-[#15803D] px-4 py-2 text-sm font-medium text-white hover:bg-[#166534] cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </Modal>
      </>
    );
  }

  return null;
};
