# FC-02 · Crear turno: código único, posición, ETA y anti-duplicados

- **Estado:** backlog
- **Dependencias:** FC-01
- **Cubre:** requisito 1 (solicitud y generación de turno)

## Objetivo

Exponer el alta de turnos con validación mínima, correlativo por servicio, tiempo estimado dinámico y bloqueo de turnos activos repetidos.

## Criterios de aceptación

- [ ] **DADO** `{ cedula: "V-12345678", nombre: "Ana", servicioId: "A", canal: "web" }`, **CUANDO** se hace `POST /api/turnos`, **ENTONCES** responde `201` con `code: "A-014"`, `posicion`, `etaMinutos` y `estadoVisual`.
- [ ] **DADO** un turno activo de la misma cédula en el mismo servicio, **CUANDO** se intenta crear otro, **ENTONCES** responde `409` con el `turnoExistente` (sin crear un segundo turno).
- [ ] **DADO** la misma cédula en otro servicio distinto, **CUANDO** se crea el turno, **ENTONCES** se permite.
- [ ] **DADO** un turno `atendido`, `ausente` o `cancelado`, **CUANDO** se solicita de nuevo el mismo servicio, **ENTONCES** se permite.
- [ ] **DADO** una cédula vacía, un servicio inexistente o un canal inválido, **CUANDO** se envía, **ENTONCES** responde `400` con mensaje en español.

## Implementación

- `lib/validation.ts`: normalización de cédula (`V-|E-` + 6-9 dígitos, mayúsculas, sin espacios), `nombre` 2-80 chars, `canal ∈ {web, telegram, presencial}`, servicio activo.
- `lib/queue.ts`:
  - `nextCode(serviceId, state)`: `${prefix}-${String(correlativo).padStart(3, '0')}` e incrementa el correlativo.
  - `posicionDe(code, state)`: cuenta turnos `en_espera` del mismo servicio con `createdAt` menor.
  - `etaMinutos(serviceId, state)`: `posición × avgMinutes`, ajustado con el promedio real de los últimos 5 atendidos.
  - `estadoVisual(ticket, state)`: `proximo` si está en espera y `posicion <= Number(process.env.NOTIFY_AHEAD_N ?? 3)`; si no, `status`.
- `app/api/turnos/route.ts`: `POST` con `export const dynamic = 'force-dynamic'`; parsea `request.json()`, valida, usa `mutate()`, responde `Response.json(..., { status: 201 })`.

## Notas técnicas

- La validación es manual en TypeScript (sin zod) para no añadir dependencias.
- Toda mutación pasa por `mutate()` para que el SSE (FC-04) reciba el snapshot.
- La cédula se guarda normalizada; la UI puede mostrarla tal cual se escribió.

## Prueba manual

```bash
curl -X POST localhost:3000/api/turnos -H 'content-type: application/json' \
  -d '{"cedula":"V-12345678","nombre":"Ana","servicioId":"A","canal":"web"}'
curl -X POST localhost:3000/api/turnos -H 'content-type: application/json' \
  -d '{"cedula":"V-12345678","nombre":"Ana","servicioId":"A","canal":"web"}' # 409
```

## Done

- [ ] Códigos A-014, A-015… sin colisiones.
- [ ] Duplicados activos rechazados con 409.
- [ ] ETA y posición devueltos en la respuesta.
