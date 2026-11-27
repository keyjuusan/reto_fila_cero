# FC-09 · API de acciones del operador

- **Estado:** backlog
- **Dependencias:** FC-01, FC-07, FC-08
- **Cubre:** requisito 4 (gestión de taquilla)

## Objetivo

Exponer las cuatro mutaciones del operador con validación de estado, taquilla y emisión de notificaciones.

## Criterios de aceptación

- [ ] **DADO** `POST /api/turnos/A-014/llamar` con `{ "taquillaId": "T1" }`, **CUANDO** el turno está en espera y T1 atiende el servicio A, **ENTONCES** pasa a `en_atencion`, se asigna la taquilla y se dispara `tu_turno`.
- [ ] **DADO** una taquilla con otro turno en atención, **CUANDO** se llama otro, **ENTONCES** responde `409` con "La taquilla ya está atendiendo un turno".
- [ ] **DADO** un turno en espera, **CUANDO** se llama con una taquilla de otro servicio, **ENTONCES** responde `400`.
- [ ] **DADO** `POST /api/turnos/A-014/relamar`, **CUANDO** está en atención, **ENTONCES** se registra `rellamada` y se devuelve el turno sin cambio de estado.
- [ ] **DADO** `POST /api/turnos/A-014/atender`, **CUANDO** está en atención, **ENTONCES** pasa a `atendido`, guarda `servedAt`, libera la taquilla y recalcula posiciones/ETA.
- [ ] **DADO** `POST /api/turnos/A-014/ausente`, **CUANDO** está en espera o en atención, **ENTONCES** pasa a `ausente`, libera taquilla si aplica y recalcula la cola.
- [ ] **DADO** una transición inválida (p. ej. atender un turno en espera), **CUANDO** se envía, **ENTONCES** responde `400` explicando el estado actual.

## Implementación

- `app/api/turnos/[code]/llamar/route.ts`, `relamar/route.ts`, `atender/route.ts`, `ausente/route.ts`.
- `lib/transitions.ts`: `llamar(code, taquillaId)`, `rellamar(code)`, `atender(code)`, `marcarAusente(code)`, todas dentro de `mutate()`.
- Respuesta estándar: `{ turno, snapshot }` con `dynamic = 'force-dynamic'` en los 4 handlers.
- `params: Promise<{ code: string }>` (Next 16).

## Notas técnicas

- El "siguiente turno" se calcula en el cliente (FC-10) o con `GET /api/state`; la API siempre recibe un `code` explícito.
- Toda mutación recalcula ETA de los turnos pendientes y emite snapshot por SSE.
- No hace falta autenticación para el MVP; se documenta como limitación.

## Prueba manual

```bash
curl -X POST localhost:3000/api/turnos/A-014/llamar \
  -H 'content-type: application/json' -d '{"taquillaId":"T1"}'
curl -X POST localhost:3000/api/turnos/A-014/relamar
curl -X POST localhost:3000/api/turnos/A-014/atender
```

## Done

- [ ] 4 endpoints con validación de estado y taquilla.
- [ ] Notificaciones disparadas en llamar/re-llamar.
- [ ] Taquilla liberada al atender/ausente.
