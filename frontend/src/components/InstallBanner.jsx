import { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';
import { hapticTap } from '../lib/haptics';

/**
 * Banner ramah untuk memasang MyKasir ke Layar Utama HP (PWA full-screen).
 */
export default function InstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    function handleBeforeInstall(e) {
      e.preventDefault();
      setDeferredPrompt(e);
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  if (!deferredPrompt || dismissed) return null;

  async function handleInstall() {
    hapticTap();
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }

  return (
    <div className="no-print mb-4 bg-[#181725] text-white rounded-[18px] px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
      <div className="min-w-0">
        <div className="text-sm font-extrabold leading-tight">Pasang MyKasir di Layar Utama</div>
        <div className="text-xs text-white/75 mt-0.5">
          Buka lebih cepat &amp; layar penuh seperti aplikasi asli
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={handleInstall}
          className="inline-flex items-center gap-1.5 bg-[#53B175] hover:bg-[#489E67] text-white font-bold text-xs px-3.5 py-2 rounded-full transition"
        >
          <Download className="w-3.5 h-3.5" />
          Pasang
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Tutup banner"
          className="p-1.5 text-white/60 hover:text-white rounded-full"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
