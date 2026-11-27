import Link from "next/link";
import type { Route } from "next";

/** Portada de Fila Cero (FC-05): cuatro accesos grandes, sin imágenes de scaffold. */

const accesos = [
  {
    titulo: "Solicitar turno",
    descripcion: "Elige un servicio y obtén tu código en tres pasos.",
    href: "/solicitar",
    detalle: "Empezar →",
  },
  {
    titulo: "Consultar mi turno",
    descripcion: "Consulta tu posición y tiempo estimado con tu cédula.",
    href: "/mi-turno",
    detalle: "Ver mi turno →",
  },
  {
    titulo: "Panel operador",
    descripcion: "Atiende y llama a los ciudadanos desde la taquilla.",
    href: "/operador",
    detalle: "Entrar →",
  },
  {
    titulo: "Pantalla pública",
    descripcion: "Muestra los turnos llamados y las taquillas activas.",
    href: "/pantalla",
    detalle: "Ver pantalla →",
  },
];

function comoRuta(valor: string): Route {
  return valor as Route;
}

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-cyan-300">
          Atención ciudadana
        </p>
        <h1 className="mt-3 max-w-3xl text-4xl font-black leading-tight tracking-tight sm:text-6xl">
          Tu turno, sin hacer fila.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300 sm:text-xl">
          Fila Cero te permite pedir un turno, seguirlo desde el móvil y saber cuándo te
          toca. Elige qué quieres hacer:
        </p>

        <nav aria-label="Accesos principales" className="mt-10 grid gap-4 sm:grid-cols-2">
          {accesos.map(({ titulo, descripcion, href, detalle }) => (
            <Link
              key={titulo}
              href={comoRuta(href)}
              prefetch={href === "/solicitar" ? undefined : false}
              className="flex min-h-44 flex-col justify-between rounded-2xl border-2 border-slate-600 bg-slate-900 p-6 transition-colors hover:border-cyan-300 hover:bg-slate-800 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
            >
              <span className="text-2xl font-bold text-white">{titulo}</span>
              <span className="mt-3 text-base leading-7 text-slate-200">
                {descripcion}
              </span>
              <span className="mt-5 text-base font-bold text-cyan-300">{detalle}</span>
            </Link>
          ))}
        </nav>

        <p className="mt-10 text-sm text-slate-400">
          Disponible las 24 horas. Necesitas tu cédula de identidad para solicitar o
          consultar un turno.
        </p>
      </div>
    </div>
  );
}
