import { useState } from 'react';
import { Delete } from 'lucide-react';
import BackBar from '../components/BackBar';
import { evaluateExpression } from '../lib/format';

export default function CalcPage({ onBack }) {
  const [display, setDisplay] = useState('');

  function handleInput(val) {
    setDisplay((prev) => (prev === 'Error' ? val : prev + val));
  }

  function handleClear() {
    setDisplay('');
  }

  function handleBackspace() {
    setDisplay((prev) => (prev === 'Error' ? '' : prev.slice(0, -1)));
  }

  function handleResult() {
    if (!display) return;
    try {
      const res = evaluateExpression(display);
      setDisplay(String(res));
    } catch {
      setDisplay('Error');
    }
  }

  return (
    <div className="pb-24">
      <BackBar title="Kalkulator Angka Besar" onBack={onBack} />

      <div className="max-w-sm mx-auto bg-white rounded-[24px] border border-[#E2E2E2] shadow-[0_8px_24px_rgba(24,23,37,0.04)] p-5">
        <div className="bg-[#F2F3F2] rounded-[18px] p-4 text-right text-4xl font-extrabold text-[#181725] min-h-[76px] flex items-center justify-end overflow-x-auto mb-4">
          {display || '0'}
        </div>

        <div className="grid grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={handleClear}
            className="col-span-2 py-4 rounded-[16px] bg-rose-500 hover:bg-rose-600 text-white text-xl font-extrabold active:scale-95 transition"
          >
            C (Hapus)
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Hapus satu digit"
            className="py-4 rounded-[16px] bg-[#F2F3F2] hover:bg-[#E2E2E2] text-[#181725] flex items-center justify-center active:scale-95 transition"
          >
            <Delete className="w-6 h-6" />
          </button>
          <button
            type="button"
            onClick={() => handleInput('/')}
            className="py-4 rounded-[16px] bg-[#F8A44C]/20 hover:bg-[#F8A44C]/35 text-[#B46414] text-2xl font-extrabold active:scale-95 transition"
          >
            ÷
          </button>

          {['7', '8', '9'].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleInput(n)}
              className="py-4 rounded-[16px] bg-[#FCFCFC] hover:bg-[#F2F3F2] border border-[#E2E2E2] text-2xl font-extrabold text-[#181725] active:scale-95 transition"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleInput('*')}
            className="py-4 rounded-[16px] bg-[#F8A44C]/20 hover:bg-[#F8A44C]/35 text-[#B46414] text-2xl font-extrabold active:scale-95 transition"
          >
            ×
          </button>

          {['4', '5', '6'].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleInput(n)}
              className="py-4 rounded-[16px] bg-[#FCFCFC] hover:bg-[#F2F3F2] border border-[#E2E2E2] text-2xl font-extrabold text-[#181725] active:scale-95 transition"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleInput('-')}
            className="py-4 rounded-[16px] bg-[#F8A44C]/20 hover:bg-[#F8A44C]/35 text-[#B46414] text-2xl font-extrabold active:scale-95 transition"
          >
            −
          </button>

          {['1', '2', '3'].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleInput(n)}
              className="py-4 rounded-[16px] bg-[#FCFCFC] hover:bg-[#F2F3F2] border border-[#E2E2E2] text-2xl font-extrabold text-[#181725] active:scale-95 transition"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleInput('+')}
            className="py-4 rounded-[16px] bg-[#F8A44C]/20 hover:bg-[#F8A44C]/35 text-[#B46414] text-2xl font-extrabold active:scale-95 transition"
          >
            +
          </button>

          <button
            type="button"
            onClick={() => handleInput('0')}
            className="col-span-2 py-4 rounded-[16px] bg-[#FCFCFC] hover:bg-[#F2F3F2] border border-[#E2E2E2] text-2xl font-extrabold text-[#181725] active:scale-95 transition"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => handleInput('00')}
            className="py-4 rounded-[16px] bg-[#FCFCFC] hover:bg-[#F2F3F2] border border-[#E2E2E2] text-2xl font-extrabold text-[#181725] active:scale-95 transition"
          >
            00
          </button>
          <button
            type="button"
            onClick={handleResult}
            className="py-4 rounded-[16px] bg-[#53B175] hover:bg-[#489E67] text-white text-2xl font-extrabold shadow-[0_6px_14px_rgba(83,177,117,0.3)] active:scale-95 transition"
          >
            =
          </button>
        </div>
      </div>
    </div>
  );
}
