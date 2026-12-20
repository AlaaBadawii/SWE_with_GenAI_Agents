"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { ToastMessage } from "@/types/expense";

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const styles =
          toast.type === "success"
            ? "border-emerald-200 bg-white text-slate-800"
            : toast.type === "error"
            ? "border-rose-200 bg-white text-slate-800"
            : "border-slate-200 bg-white text-slate-800";

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lg transition-all ${styles}`}
          >
            {toast.type === "success" && (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
            )}
            {toast.type === "error" && (
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-500" />
            )}
            {toast.type === "info" && (
              <Info className="h-5 w-5 shrink-0 text-indigo-500" />
            )}
            <p className="flex-1 text-sm font-medium text-slate-700">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
