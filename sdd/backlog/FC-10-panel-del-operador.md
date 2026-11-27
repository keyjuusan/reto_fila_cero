# FC-10 · Panel del operador de taquilla

- **Estado:** backlog
- **Dependencias:** FC-04, FC-09
- **Cubre:** requisito 4 (interfaz de gestión)

## Objetivo

Permitir al funcionario elegir su taquilla, llamar al siguiente turno del servicio asignado y gestionar el turno en atención con un solo clic.

## Criterios de aceptación

- [ ] **DADO** `/operador`, **CUANDO** carga, **ENTONCES** muestra las taquillas disponibles (T1→A, T2→B) y permite seleccionar una.
- [ ] **DADO** una taquilla seleccionada, **CUANDO** se pulsa "Llamar siguiente", **ENTONCES** se llama al primer turno `en_espera` de su servicio (por `createdAt`) y se muestra en atención.
- [ ] **DADO** que no hay turnos en espera, **CUANDO** se pulsa "Llamar siguiente", **ENTONCES** se muestra "No hay turnos pendientes" (botón deshabilitado).
- [ ] **DADO** un turno en atención, **CUANDO** se pulsa "Re-llamar", "Atendido" o "Ausente", **ENTONCES** se ejecuta la acción y la vista se actualiza vía SSE.
- [ ] **DADO** "Ausente", **CUANDO** se pulsa, **ENTONCES** pide confirmación antes de ejecutar.
- [ ] **DADO** un error 409/400, **CUANDO** se recibe, **ENTONCES** se muestra en un toast dentro del panel.

## Implementación

- `app/operador/page.tsx` (`'use client'`): usa `useQueueSnapshot()` y estado local `taquillaId`.
- `components/OperatorPanel.tsx`: selector de taquilla, tarjeta del turno actual (código, ciudadano, cédula enmascarada), 4 botones grandes.
- `components/ConfirmButton.tsx` para "Ausente".
- Llamadas a los endpoints de FC-09 con `fetch` y actualización optimista mínima (el SSE confirma).

## Notas técnicas

- El turno "siguiente" se elige en cliente desde `snapshot.turnos.filter(...)` ordenados por `createdAt`.
- Botones con `disabled` mientras la petición está en curso para evitar doble llamado.
- La cédula se muestra parcialmente (`V-12***78`).

## Prueba manual

1. Crear 3 turnos en A y 1 en B.
2. En T1, llamar siguiente → A-014 en atención; en T2 → B-003.
3. Probar re-llamar, atendido y ausente con confirmación.

## Done

- [ ] Flujo completo de 4 acciones desde la UI.
- [ ] Sin dobles llamados por clics rápidos.
- [ ] Actualización por SSE visible.
