"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, Info, X } from "lucide-react";

type ToastTone = "success" | "neutral";
type ToastItem = { id: string; message: string; tone: ToastTone };
type ToastContextValue = { showToast: (message: string, tone?: ToastTone) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<string, number>());

  const dismissToast = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) window.clearTimeout(timer);
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((message: string, tone: ToastTone = "success") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setToasts((current) => [...current.slice(-3), { id, message, tone }]);
    timers.current.set(id, window.setTimeout(() => dismissToast(id), 3_400));
  }, [dismissToast]);

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current.clear();
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);
  return <ToastContext.Provider value={value}>
    {children}
    <div className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite" aria-relevant="additions text">
      {toasts.map((toast) => <div key={toast.id} role="status" className="pointer-events-auto flex animate-toast-in items-center gap-2.5 rounded-xl bg-toast px-4 py-2.5 text-sm text-toast-fg shadow-lg">
        {toast.tone === "success" ? <Check size={15} className="shrink-0 text-success" /> : <Info size={15} className="shrink-0 text-muted" />}
        <span className="min-w-0 flex-1">{toast.message}</span>
        <button type="button" onClick={() => dismissToast(toast.id)} aria-label="Dismiss notification" className="rounded-md p-1 text-toast-fg/60 transition hover:bg-hover hover:text-toast-fg"><X size={13} /></button>
      </div>)}
    </div>
  </ToastContext.Provider>;
}

export function useToast() {
  const value = useContext(ToastContext);
  if (!value) throw new Error("useToast must be used inside ToastProvider.");
  return value;
}
