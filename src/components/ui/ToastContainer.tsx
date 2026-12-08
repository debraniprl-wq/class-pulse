import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useAppData } from '../../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useAppData();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 md:bottom-5 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';
        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-white border border-[#E8E4EF] shadow-lg shadow-slate-900/5 animate-fade-slide-up"
          >
            {isSuccess && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
            {isError && <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
            {!isSuccess && !isError && <Info className="w-4 h-4 text-violet-600 shrink-0" />}
            <p className="text-sm font-medium text-slate-700 flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
