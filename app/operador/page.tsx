"use client";

/** Ruta del panel del operador (FC-10): estado en vivo y taquilla elegida. */

import { useState } from "react";

import OperatorPanel from "@/components/OperatorPanel";
import { useQueueSnapshot } from "@/lib/use-queue";

export default function OperadorPage() {
  const { snapshot, connected, error } = useQueueSnapshot();
  const [taquillaId, setTaquillaId] = useState("");

  return (
    <div className="min-h-screen bg-slate-50 px-5 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-5xl">
        {snapshot ? (
          <OperatorPanel
            snapshot={snapshot}
            connected={connected}
            connectionError={error}
            taquillaId={taquillaId}
            onSeleccionarTaquilla={setTaquillaId}
          />
        ) : (
          <div>
            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Panel del operador</h1>
            <p role="status" aria-live="polite" className="mt-4 text-lg font-semibold text-slate-700">
              Cargando las taquillas…
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
