import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Fila Cero · Solicita tu turno",
  description:
    "Fila Cero: solicita, consulta y sigue tu turno de atención ciudadana desde el móvil.",
};

const enlaces = [
  { href: "/", texto: "Inicio" },
  { href: "/solicitar", texto: "Solicitar turno" },
  { href: "/mi-turno", texto: "Consultar mi turno" },
  { href: "/operador", texto: "Panel operador" },
  { href: "/pantalla", texto: "Pantalla pública" },
];

/** Las rutas aún no implementadas se declaran aquí como enlaces futuros. */
function comoRuta(valor: string): Route {
  return valor as Route;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:font-bold focus:text-slate-900"
        >
          Saltar al contenido principal
        </a>
        <header className="bg-slate-900 text-white">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 sm:px-8">
            <Link
              href="/"
              className="min-h-11 inline-flex items-center text-lg font-black tracking-tight text-white focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
            >
              Fila Cero
            </Link>
            <nav aria-label="Navegación principal">
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm sm:text-base">
                {enlaces.map(({ href, texto }) => (
                  <li key={href}>
                    <Link
                      href={comoRuta(href)}
                      prefetch={href === "/" || href === "/solicitar" ? undefined : false}
                      className="inline-flex min-h-11 items-center rounded px-1 font-semibold text-slate-100 underline-offset-4 hover:underline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                    >
                      {texto}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </header>
        <main id="contenido" className="flex-1">
          {children}
        </main>
      </body>
    </html>
  );
}
