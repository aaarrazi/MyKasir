import BottomSheet from './BottomSheet';
import { hapticTap } from '../lib/haptics';

/**
 * Pengganti window.confirm() agar terasa 100% seperti aplikasi mobile native.
 */
export default function ConfirmSheet({ config, onCancel }) {
  if (!config) return null;

  const {
    title = 'Konfirmasi',
    message = 'Apakah Anda yakin?',
    confirmLabel = 'Ya, Lanjutkan',
    cancelLabel = 'Batal',
    danger = false,
    onConfirm,
  } = config;

  function handleConfirm() {
    hapticTap();
    onConfirm?.();
    onCancel();
  }

  return (
    <BottomSheet open={Boolean(config)} onClose={onCancel} title={title}>
      <p className="text-[15px] font-medium text-[#7C7C7C] leading-relaxed mb-6">{message}</p>
      <div className="grid grid-cols-2 gap-3 pb-2">
        <button
          type="button"
          onClick={() => {
            hapticTap();
            onCancel();
          }}
          className="h-[54px] rounded-[17px] bg-[#F2F3F2] hover:bg-[#E2E2E2] text-[#181725] font-bold text-base transition"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          className={`h-[54px] rounded-[17px] text-white font-bold text-base shadow transition ${
            danger
              ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/25'
              : 'bg-[#53B175] hover:bg-[#489E67] shadow-[#53B175]/30'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </BottomSheet>
  );
}
