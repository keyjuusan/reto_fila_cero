# FC-06 · Monitor ciudadano y resiliencia ante desconexión

- **Estado:** activas
- **Dependencias:** FC-03, FC-04, FC-05
- **Cubre:** requisitos 2 y 5 (vista ciudadano y recuperación)

## Objetivo

Mostrar el turno del ciudadano en tiempo real y permitir recuperarlo al reabrir el enlace o buscar por cédula, incluso si perdió internet.

## Criterios de aceptación

- [x] **DADO** `/mi-turno?cedula=V-12345678`, **CUANDO** hay turno, **ENTONCES** se muestran: código, turno en atención, personas delante, ETA, estado (`En espera`, `Próximo`, `En atención`, `Atendido`, `Ausente`) y taquilla si aplica.
- [x] **DADO** un turno con `posicion <= 3`, **CUANDO** se renderiza, **ENTONCES** el estado mostrado es `Próximo` con estilo destacado.
- [x] **DADO** que se cierra la pestaña y se vuelve a abrir `/mi-turno` sin parámetros, **CUANDO** hay datos en `localStorage`, **ENTONCES** se recupera automáticamente la cédula.
- [x] **DADO** que no hay `localStorage`, **CUANDO** se escribe la cédula y se busca, **ENTONCES** se recupera el turno desde `GET /api/turnos?cedula=...`.
- [x] **DADO** que SSE está caído, **CUANDO** se usan datos de polling, **ENTONCES** se ve el badge "Sin conexión — actualizando cada 5 s".
- [x] **DADO** un turno `atendido`, **CUANDO** se consulta, **ENTONCES** se ve un panel de cierre con hora de atención.

## Implementación

- `app/mi-turno/page.tsx`: servidor con título estático y `<Suspense>` para `MonitorMiTurno`; `metadata` propia.
- `app/mi-turno/monitor-mi-turno.tsx`: cliente con `useSearchParams()`, `use(browser())`, `useQueueSnapshot()` y `GET /api/turnos?cedula`.
- `components/TicketCard.tsx`: código grande, barra de progreso posición/ETA, chips de estado, taquilla y panel de cierre.
- `components/ConnectionBadge.tsx`: "En vivo" / "Reconectando…" / "Sin conexión — actualizando cada 5 s".
- `lib/local-session.ts`: `guardarTurno({code, cedula})`, `leerTurno()`, `limpiarTurno()` con la clave `filaCero` compartida con FC-05.
- `lib/use-queue.ts`: al haber polling de respaldo con respuesta correcta, el error pasa a "Sin conexión — actualizando cada 5 s"; al volver SSE, vuelve a "En vivo".
- `app/solicitar/page.tsx`: reutiliza `guardarTurno()` de `lib/local-session.ts` en vez de duplicar el acceso a `localStorage`.

## Notas técnicas

- `useSearchParams()` requiere `<Suspense>`: la página es estática y el monitor se hidrata dentro del límite. `use(browser())` mantiene la lectura de `localStorage` fuera del render del servidor y evita desajustes de hidratación.
- La cédula introducida se normaliza con `validarCedula()` antes de consultar; la URL y `localStorage` prevalecen sobre el formulario en ese orden.
- El turno del snapshot SSE sustituye al de la consulta inicial solo si coincide código y cédula; cuando desaparece de `turnosActivos`, se pide el detalle final para mostrar el cierre. Nunca se renderizan datos personales de otros ciudadanos.
- El badge distingue tres momentos: `Reconectando…` mientras EventSource falla y aún no responde el polling; `Sin conexión — actualizando cada 5 s` cuando el polling sí responde; `En vivo` al reabrir SSE.
- React 19.3 prohíbe `setState` síncrono dentro de efectos: la consulta es una función pura (`consultarTurno`) y su resultado se aplica en un callback `.then()`, no en el cuerpo del efecto.
- No se añadieron dependencias; la validación sigue siendo TypeScript plano.

## Prueba manual

1. Pedir turno, cerrar pestaña, reabrir `/mi-turno`: aparece `A-014` sin escribir nada y con el aviso de recuperación local.
2. Borrar `localStorage`, buscar por cédula: reaparece y se vuelve a guardar `{"code":"A-014","cedula":"V-12345678"}`.
3. Simular caída de SSE: el badge muestra "Sin conexión — actualizando cada 5 s" y el turno sigue visible con datos de polling.
4. Marcar el turno como atendido: aparece "Tu atención terminó" con "Atendido a las HH:MM en Taquilla 1".

## Done

- [x] Recuperación por `localStorage` y por cédula.
- [x] Estados y ETA visibles.
- [x] Indicador de conexión funcionando.

## Verificación

- `bunx tsc --noEmit`, `bun run lint` y `bun run build`: sin errores; `/mi-turno` queda prerenderizado (`○`) con el límite `Suspense`.
- Prueba end-to-end en Chromium Headless (CDP) sobre servidor de producción aislado: consulta por URL con código/estado/posición/ETA/taquilla y badge "En vivo"; recuperación sin parámetros desde `localStorage`; búsqueda manual tras borrar `localStorage` (normalizando ` v - 12345678 `); badge de polling sin SSE; panel de cierre con hora y taquilla.
- `data/store.json` restaurado a su seed (2 servicios, 2 taquillas, sin turnos) tras la prueba.
