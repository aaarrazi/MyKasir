import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export default function Toast({ toast }) {
  if (!toast) return null;

  const styles =
    toast.type === 'error'
      ? 'bg-rose-600 text-white'
      : toast.type === 'info'
      ? 'bg-[#181725] text-white'
      : 'bg-[#53B175] text-white';

  const Icon =
    toast.type === 'error'
      ? AlertCircle
      : toast.type === 'info'
      ? Info
      : CheckCircle2;

  return (
    <div className="no-print fixed top-4 left-1/2 z-[60] animate-toast-in safe-top pointer-events-none w-[calc(100%-2rem)] max-w-sm">
      <div
        className={`${styles} rounded-full px-4 py-3 shadow-xl flex items-center gap-2.5 text-sm font-bold`}
      >
        <Icon className="w-5 h-5 shrink-0" />
        <span className="leading-snug">{toast.message}</span>
      </div>
    </div>
  );
}
