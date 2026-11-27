"use client";

/** Selector de servicios del paso 1 (FC-05). */

import type { Service } from "@/lib/types";

interface ServicePickerProps {
  servicios: Service[];
  seleccionado: string | null;
  alSeleccionar: (id: string) => void;
  error?: string | null;
}

export default function ServicePicker({
  servicios,
  seleccionado,
  alSeleccionar,
  error,
}: ServicePickerProps) {
  const servicioElegido = servicios.find((servicio) => servicio.id === seleccionado);

  return (
    <fieldset className="rounded-2xl border-2 border-slate-300 bg-white p-5 sm:p-7">
      <legend className="px-2 text-xl font-bold text-slate-900 sm:text-2xl">
        Paso 1 · Elige el servicio
      </legend>

      {error ? (
        <p
          id="error-servicio"
          role="alert"
          aria-live="assertive"
          className="mb-4 rounded-lg border-2 border-red-600 bg-red-50 p-3 font-semibold text-red-800"
        >
          {error}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {servicios.map((servicio) => {
          const activo = seleccionado === servicio.id;
          return (
            <button
              key={servicio.id}
              type="button"
              onClick={() => alSeleccionar(servicio.id)}
              aria-pressed={activo}
              aria-describedby={`detalle-${servicio.id}`}
              className={`flex min-h-24 flex-col items-start justify-center gap-1 rounded-xl border-2 px-4 py-3 text-left transition-colors focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                activo
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-400 bg-white text-slate-900 hover:border-slate-900 hover:bg-slate-100"
              }`}
            >
              <span className="text-lg font-bold">{servicio.nombre}</span>
              <span
                id={`detalle-${servicio.id}`}
                className={`text-sm ${activo ? "text-slate-100" : "text-slate-700"}`}
              >
                Prefijo {servicio.prefix} · Duración estimada: {servicio.avgMinutes} min
              </span>
            </button>
          );
        })}
      </div>

      {servicioElegido ? (
        <p
          role="status"
          aria-live="polite"
          className="mt-5 rounded-lg border-l-4 border-slate-900 bg-slate-100 p-4 text-base font-semibold text-slate-900"
        >
          Servicio seleccionado: <strong>{servicioElegido.nombre}</strong>. Prefijo{" "}
          <strong>{servicioElegido.prefix}</strong>. Duración estimada:{" "}
          <strong>{servicioElegido.avgMinutes} minutos</strong>.
        </p>
      ) : null}
    </fieldset>
  );
}
