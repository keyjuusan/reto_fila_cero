"use client";

/** Ruta de la pantalla pública (FC-11): snapshot completo, sin filtro de servicio. */

import PublicBoard from "@/components/PublicBoard";
import { useQueueSnapshot } from "@/lib/use-queue";

export default function PantallaPage() {
  const { snapshot, connected, error } = useQueueSnapshot();

  return (
    <div className="flex min-h-[calc(100vh-4.75rem)]">
      <PublicBoard snapshot={snapshot} connected={connected} connectionError={error} />
    </div>
  );
}
