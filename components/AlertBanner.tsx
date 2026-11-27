"use client";

/** Aviso destacado con la notificación más reciente aún no descartada (FC-07). */

import { useState } from "react";

import type { Notificacion } from "@/lib/types";

interface AlertBannerProps {
  notificaciones: Notificacion[];
}

export default function AlertBanner({ notificaciones }: AlertBannerProps) {
  const [descartadas, setDescartadas] = useState<string[]>([]);

  const aviso = notificaciones
    .filter((item) => !descartadas.includes(item.id))
    .reduce<Notificacion | undefined>((reciente, item) => {
      if (!reciente || item.createdAt >= reciente.createdAt) return item;
      return reciente;
    }, undefined);

  if (!aviso) return null;

  return (
    <section
      role="alert"
      aria-live="assertive"
      aria-label="Aviso de proximidad"
      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-amber-800 bg-amber-100 p-5 text-amber-950 shadow-sm sm:p-6"
    >
      <div>
        <p className="text-sm font-black tracking-wide uppercase">Estás cerca de tu turno</p>
        <p className="mt-1 text-xl font-black sm:text-2xl">{aviso.mensaje}</p>
      </div>
      <button
        type="button"
        onClick={() => setDescartadas((actuales) => [...actuales, aviso.id])}
        className="min-h-11 rounded-lg border-2 border-amber-900 bg-white px-5 py-2 font-bold text-amber-950 hover:bg-amber-50 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-amber-900"
      >
        Entendido
      </button>
    </section>
  );
}
