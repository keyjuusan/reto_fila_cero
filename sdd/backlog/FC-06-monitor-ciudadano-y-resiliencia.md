# FC-06 · Monitor ciudadano y resiliencia ante desconexión

- **Estado:** backlog
- **Dependencias:** FC-03, FC-04, FC-05
- **Cubre:** requisitos 2 y 5 (vista ciudadano y recuperación)

## Objetivo

Mostrar el turno del ciudadano en tiempo real y permitir recuperarlo al reabrir el enlace o buscar por cédula, incluso si perdió internet.

## Criterios de aceptación

- [ ] **DADO** `/mi-turno?cedula=V-12345678`, **CUANDO** hay turno, **ENTONCES** se muestran: código, turno en atención, personas delante, ETA, estado (`En espera`, `Próximo`, `En atención`, `Atendido`, `Ausente`) y taquilla si aplica.
- [ ] **DADO** un turno con `posicion <= 3`, **CUANDO** se renderiza, **ENTONCES** el estado mostrado es `Próximo` con estilo destacado.
- [ ] **DADO** que se cierra la pestaña y se vuelve a abrir `/mi-turno` sin parámetros, **CUANDO** hay datos en `localStorage`, **ENTONCES** se recupera automáticamente la cédula.
- [ ] **DADO** que no hay `localStorage`, **CUANDO** se escribe la cédula y se busca, **ENTONCES** se recupera el turno desde `GET /api/turnos?cedula=...`.
- [ ] **DADO** que SSE está caído, **CUANDO** se usan datos de polling, **ENTONCES** se ve el badge "Sin conexión — actualizando cada 5 s".
- [ ] **DADO** un turno `atendido`, **CUANDO** se consulta, **ENTONCES** se ve un panel de cierre con hora de atención.

## Implementación

- `app/mi-turno/page.tsx`: lee `useSearchParams()`, usa `useQueueSnapshot()` (FC-04) y `GET /api/turnos?cedula`.
- `components/TicketCard.tsx`: código en tipografía grande, barra de progreso posición/ETA, chips de estado y taquilla.
- `components/ConnectionBadge.tsx`: "En vivo" / "Reconectando…" según `connected`.
- `lib/local-session.ts`: `guardarTurno({code, cedula})`, `leerTurno()`, `limpiarTurno()`.

## Notas técnicas

- `useSearchParams()` requiere `<Suspense>` en la página o en el layout (regla de prerenderizado de Next 16).
- La cédula introducida se normaliza antes de consultar.
- No guardar en `localStorage` datos de otros ciudadanos.

## Prueba manual

1. Pedir turno, cerrar pestaña, reabrir `/mi-turno`: debe aparecer sin escribir nada.
2. Borrar `localStorage`, buscar por cédula: debe reaparecer.
3. Detener el servidor un momento y ver el badge de reconexión.

## Done

- [ ] Recuperación por `localStorage` y por cédula.
- [ ] Estados y ETA visibles.
- [ ] Indicador de conexión funcionando.
