import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import MonitorMiTurno from "./monitor-mi-turno";

export const metadata: Metadata = {
  title: "Mi turno · Fila Cero",
  description:
    "Consulta tu código, posición y tiempo estimado, y recupera tu turno aunque hayas perdido la conexión.",
};

/** El hook useSearchParams vive en el cliente; el límite Suspense permite prerenderizar la página. */
export default function MiTurnoPage() {
  return (
    <div className="min-h-screen bg-slate-50 px-5 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-3xl">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center font-semibold text-slate-800 underline-offset-4 hover:underline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          ← Volver al inicio
        </Link>

        <h1 className="mt-5 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
          Mi turno
        </h1>
        <p className="mt-2 text-lg text-slate-700">
          Sigue tu turno en tiempo real. Si cerraste la página, lo recuperamos desde este
          dispositivo o con tu cédula.
        </p>

        <div className="mt-7">
          <Suspense
            fallback={
              <p role="status" aria-live="polite" className="font-semibold text-slate-800">
                Cargando tu turno…
              </p>
            }
          >
            <MonitorMiTurno />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
