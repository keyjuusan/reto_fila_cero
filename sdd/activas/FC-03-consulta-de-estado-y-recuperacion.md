# FC-03 · Consulta de estado y recuperación por cédula/código

- **Estado:** activas
- **Dependencias:** FC-01, FC-02
- **Cubre:** requisitos 2 y 5 (monitor y reconexión)

## Objetivo

Proveer los endpoints de lectura que alimentan el monitor ciudadano, el panel y la pantalla pública, permitiendo recuperar un turno tras perder conexión.

## Criterios de aceptación

- [x] **DADO** un servicio `A`, **CUANDO** se pide `GET /api/state?servicioId=A`, **ENTONCES** se recibe snapshot con servicios, taquillas, turno en curso por taquilla, activos del servicio, últimos 6 llamados y `serverTime`.
- [x] **DADO** `GET /api/turnos?cedula=V-12345678`, **CUANDO** existe un turno activo, **ENTONCES** se devuelve con posición, ETA, `estadoVisual` y notificaciones.
- [x] **DADO** el mismo endpoint con un turno ya atendido, **CUANDO** se consulta, **ENTONCES** se devuelve el último turno con su estado final (para que el ciudadano vea el cierre).
- [x] **DADO** una cédula sin turnos, **CUANDO** se consulta, **ENTONCES** responde `404` con `{ error: "No hay turnos para esa cédula" }`.
- [x] **DADO** `GET /api/turnos/A-014`, **CUANDO** existe, **ENTONCES** responde el detalle completo.

## Implementación

- `app/api/state/route.ts`: `GET`, dinámico vía `await connection()`, filtro opcional `servicioId`.
- `app/api/turnos/route.ts`: `GET` con `cedula` (obligatoria) y `servicioId` opcional, junto al `POST` de FC-02.
- `app/api/turnos/[code]/route.ts`: `GET` con `{ params }: { params: Promise<{ code: string }> }` (Next 16: `params` es Promise).
- `lib/queue.ts`: proyecciones `snapshotPara(servicioId?)`, `turnoPorCedula(cedula, servicioId?)` y `turnoPorCode(code)`.
- `lib/validation.ts`: `validarCedula()` compartida por el alta y la recuperación.

## Notas técnicas

- No cachear: `await connection()` en los tres handlers y `Cache-Control: no-store`. Next 16 con `cacheComponents: true` rechaza `export const dynamic = 'force-dynamic'`.
- El snapshot debe ser serializable (sin fechas como objetos `Date`, usar ISO strings); `serverTime` viene de `getSnapshot()`.
- `ultimosLlamados` deriva de `calledAt` descendente y se limita a 6; es una proyección sin cédula ni nombre para la pantalla pública.
- `turnosActivos` y `enCursoPorTaquilla` reutilizan `detalleTurno()`; `turnos` se mantiene para que el panel del operador (FC-10) calcule el siguiente turno.
- En la recuperación por cédula se prefiere el turno en atención, luego el más reciente en espera; si no hay activos se devuelve el último cerrado. Solo se consultan turnos de esa cédula (y del `servicioId` si se indicó), sin datos de otros ciudadanos.
- `servicioId` filtra taquillas y turnos; `servicios` se devuelve completo para el selector de la UI.

## Prueba manual

```bash
curl -s 'localhost:3000/api/state?servicioId=A' | jq
curl -s 'localhost:3000/api/turnos?cedula=V-12345678' | jq
curl -s 'localhost:3000/api/turnos/A-014' | jq
```

## Done

- [x] Los 3 endpoints responden y son dinámicos (verificados con `next dev`).
- [x] La recuperación por cédula funciona tras reiniciar el navegador (sin estado en cliente).
- [x] Sin fugas de PII entre ciudadanos: las consultas por cédula solo devuelven turnos de esa cédula; `ultimosLlamados` no incluye cédula ni nombre.
