"use client";

/** Aviso destacado con la notificación más reciente aún no descartada (FC-07 y FC-08). */

import { useState } from "react";

import type { Notificacion, TipoNotificacion } from "@/lib/types";

interface AlertBannerProps {
  notificaciones: Notificacion[];
}

interface Presentacion {
  etiqueta: string;
  ariaLabel: string;
  clases: string;
  boton: string;
}

const PRESENTACION: Record<TipoNotificacion, Presentacion> = {
  proximo: {
    etiqueta: "Estás cerca de tu turno",
    ariaLabel: "Aviso de proximidad",
    clases: "border-amber-800 bg-amber-100 text-amber-950",
    boton: "border-amber-900 bg-white text-amber-950 hover:bg-amber-50 focus-visible:outline-amber-900",
  },
  tu_turno: {
    etiqueta: "Tu turno",
    ariaLabel: "Aviso de turno y taquilla",
    clases: "border-blue-800 bg-blue-100 text-blue-950 ring-4 ring-blue-300",
    boton: "border-blue-900 bg-white text-blue-950 hover:bg-blue-50 focus-visible:outline-blue-900",
  },
  rellamada: {
    etiqueta: "Te están llamando",
    ariaLabel: "Aviso de re-llamada",
    clases: "border-indigo-800 bg-indigo-100 text-indigo-950 ring-4 ring-indigo-300",
    boton: "border-indigo-900 bg-white text-indigo-950 hover:bg-indigo-50 focus-visible:outline-indigo-900",
  },
};

export default function AlertBanner({ notificaciones }: AlertBannerProps) {
  const [descartadas, setDescartadas] = useState<string[]>([]);

  const aviso = notificaciones
    .filter((item) => !descartadas.includes(item.id))
    .reduce<Notificacion | undefined>((reciente, item) => {
      if (!reciente || item.createdAt >= reciente.createdAt) return item;
      return reciente;
    }, undefined);

  if (!aviso) return null;

  const presentacion = PRESENTACION[aviso.tipo];

  return (
    <section
      role="alert"
      aria-live="assertive"
      aria-label={presentacion.ariaLabel}
      className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 p-5 shadow-sm sm:p-6 ${presentacion.clases}`}
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-black tracking-wide uppercase">{presentacion.etiqueta}</p>
        <p className="mt-1 text-xl font-black sm:text-2xl">{aviso.mensaje}</p>
        {aviso.tipo === "tu_turno" && aviso.taquillaId ? (
          <p className="mt-3 text-5xl font-black tabular-nums tracking-tight sm:text-6xl">
            Taquilla {aviso.taquillaId}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => setDescartadas((actuales) => [...actuales, aviso.id])}
        className={`min-h-11 rounded-lg border-2 px-5 py-2 font-bold focus-visible:outline-4 focus-visible:outline-offset-2 ${presentacion.boton}`}
      >
        Entendido
      </button>
    </section>
  );
}
