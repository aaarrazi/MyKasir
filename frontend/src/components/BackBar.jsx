import { ChevronLeft } from 'lucide-react';
import { hapticTap } from '../lib/haptics';

export default function BackBar({ label = 'Kembali', title, rightSlot, onBack }) {
  return (
    <div className="no-print flex items-center justify-between gap-2 mb-3">
      <div className="flex items-center gap-2 min-w-0">
        {onBack && (
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onBack();
            }}
            aria-label={label}
            className="inline-flex items-center justify-center gap-1 min-w-[40px] min-h-[40px] sm:px-3.5 bg-white hover:bg-[#F2F3F2] active:scale-95 text-[#181725] border border-[#E2E2E2] font-bold text-sm rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.03)] transition shrink-0"
          >
            <ChevronLeft className="w-5 h-5 text-[#181725]" strokeWidth={2.4} />
            <span className="hidden sm:inline">{label}</span>
          </button>
        )}
        {title && (
          <h2 className="text-[17px] sm:text-xl font-extrabold text-[#181725] tracking-tight truncate">
            {title}
          </h2>
        )}
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}
