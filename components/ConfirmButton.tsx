"use client";

/** Botón con confirmación inline para acciones irreversibles (FC-10). */

import { useId, useState } from "react";

interface ConfirmButtonProps {
  label: string;
  pregunta: string;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
  disabled?: boolean;
  busy?: boolean;
}

export default function ConfirmButton({
  label,
  pregunta,
  confirmLabel,
  onConfirm,
  disabled = false,
  busy = false,
}: ConfirmButtonProps) {
  const [confirmando, setConfirmando] = useState(false);
  const idPregunta = useId();

  if (!confirmando || disabled) {
    return (
      <button
        type="button"
        onClick={() => setConfirmando(true)}
        disabled={disabled || busy}
        className="min-h-16 rounded-xl border-2 border-red-800 bg-red-700 px-4 py-3 text-lg font-black text-white transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:border-slate-400 disabled:bg-slate-300 disabled:text-slate-600 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-red-900"
      >
        {label}
      </button>
    );
  }

  return (
    <div
      role="alertdialog"
      aria-labelledby={idPregunta}
      className="rounded-xl border-2 border-red-800 bg-red-50 p-3"
    >
      <p id={idPregunta} className="text-base font-bold text-red-950">
        {pregunta}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          autoFocus
          disabled={busy}
          onClick={() => {
            setConfirmando(false);
            void onConfirm();
          }}
          className="min-h-11 flex-1 rounded-lg bg-red-700 px-4 py-2 text-base font-black text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-red-900"
        >
          {confirmLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirmando(false)}
          className="min-h-11 flex-1 rounded-lg border-2 border-slate-500 bg-white px-4 py-2 text-base font-bold text-slate-900 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-slate-800"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
