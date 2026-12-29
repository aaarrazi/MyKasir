import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * Native-feel Bottom Sheet di HP (naik dari bawah dengan drag handle)
 * dan modal rapi di tengah pada layar Tablet/Desktop.
 * Dirender via React Portal langsung ke document.body agar TIDAK PERNAH
 * tertimpa oleh Header/BottomNav atau terjebak stacking context parent.
 */
export default function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  footer,
  children,
  maxHeightClass = 'max-h-[85dvh]',
}) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose?.();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="no-print fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#181725]/55 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`animate-sheet-up bg-white w-full sm:max-w-lg rounded-t-[24px] sm:rounded-[24px] shadow-2xl border-t sm:border border-[#E2E2E2] flex flex-col overflow-hidden ${maxHeightClass}`}
      >
        {/* Drag Handle (khusus HP) */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#D9D9D9]" />
        </div>

        {/* Header */}
        {(title || onClose) && (
          <div className="flex items-start justify-between gap-3 px-4 sm:px-5 pt-2 pb-3 border-b border-[#E2E2E2] shrink-0">
            <div className="min-w-0">
              {title && (
                <h3 className="text-[17px] sm:text-[18px] font-extrabold text-[#181725] leading-snug truncate">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-xs font-medium text-[#7C7C7C] mt-0.5 truncate">{subtitle}</p>
              )}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="w-9 h-9 flex items-center justify-center rounded-full bg-[#F2F3F2] hover:bg-[#E2E2E2] active:scale-95 text-[#181725] transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Single Scrollable Body */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-5 pt-3.5 ${
            footer ? 'pb-3.5' : 'sheet-safe-bottom'
          }`}
        >
          {children}
        </div>

        {/* Sticky Footer (opsional) */}
        {footer && (
          <div className="shrink-0 px-4 sm:px-5 pt-3 sheet-safe-bottom border-t border-[#E2E2E2] bg-white">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
