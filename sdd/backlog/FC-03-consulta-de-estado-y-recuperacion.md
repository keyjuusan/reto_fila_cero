# FC-03 · Consulta de estado y recuperación por cédula/código

- **Estado:** backlog
- **Dependencias:** FC-01, FC-02
- **Cubre:** requisitos 2 y 5 (monitor y reconexión)

## Objetivo

Proveer los endpoints de lectura que alimentan el monitor ciudadano, el panel y la pantalla pública, permitiendo recuperar un turno tras perder conexión.

## Criterios de aceptación

- [ ] **DADO** un servicio `A`, **CUANDO** se pide `GET /api/state?servicioId=A`, **ENTONCES** se recibe snapshot con servicios, taquillas, turno en curso por taquilla, activos del servicio, últimos 6 llamados y `serverTime`.
- [ ] **DADO** `GET /api/turnos?cedula=V-12345678`, **CUANDO** existe un turno activo, **ENTONCES** se devuelve con posición, ETA, `estadoVisual` y notificaciones.
- [ ] **DADO** el mismo endpoint con un turno ya atendido, **CUANDO** se consulta, **ENTONCES** se devuelve el último turno con su estado final (para que el ciudadano vea el cierre).
- [ ] **DADO** una cédula sin turnos, **CUANDO** se consulta, **ENTONCES** responde `404` con `{ error: "No hay turnos para esa cédula" }`.
- [ ] **DADO** `GET /api/turnos/A-014`, **CUANDO** existe, **ENTONCES** responde el detalle completo.

## Implementación

- `app/api/state/route.ts`: `GET`, `dynamic = 'force-dynamic'`, filtro opcional `servicioId`.
- `app/api/turnos/route.ts`: añadir `GET` con `cedula` (obligatoria) y `servicioId` opcional.
- `app/api/turnos/[code]/route.ts`: `GET` con `{ params }: { params: Promise<{ code: string }> }` (Next 16: `params` es Promise).
- `lib/queue.ts`: funciones de proyección `snapshotPara(servicioId?)`, `turnoPorCedula(cedula)`, `turnoPorCode(code)`.

## Notas técnicas

- No cachear: `export const dynamic = 'force-dynamic'` en los tres handlers.
- El snapshot debe ser serializable (sin fechas como objetos `Date`, usar ISO strings).
- No devolver datos de otros ciudadanos en las consultas por cédula.

## Prueba manual

```bash
curl -s 'localhost:3000/api/state?servicioId=A' | jq
curl -s 'localhost:3000/api/turnos?cedula=V-12345678' | jq
curl -s 'localhost:3000/api/turnos/A-014' | jq
```

## Done

- [ ] Los 3 endpoints responden y son dinámicos.
- [ ] La recuperación por cédula funciona tras reiniciar el navegador.
- [ ] Sin fugas de PII entre ciudadanos.
