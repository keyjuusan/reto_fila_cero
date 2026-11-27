# Fila Cero · Guía de pruebas

Esta guía reúne **todas las formas de probar el sistema**: instalación y compilación, API por `curl`, recorridos por navegador, tiempo real, resiliencia, notificaciones y errores esperados.

> No hay un framework de tests instalado. Las pruebas son manuales o ejecutables desde la terminal. Los comandos usan `bun`, `curl` y `jq`; en Windows se pueden sustituir por PowerShell/Invoke-RestMethod.

## 0. Preparación

```bash
cd /ruta/a/fila-cero
bun install
bun dev
```

Base URL: `http://localhost:3000`.

```bash
BASE=http://localhost:3000
```

### Reinicio limpio de datos

El store vive en `globalThis` y se persiste en `data/store.json`. **Detén el servidor antes de borrar el archivo**, si no, la copia en memoria seguirá activa.

```bash
# 1. Ctrl+C en el proceso de bun dev
rm -f data/store.json
bun dev
```

Comprobación de semilla:

```bash
curl -s "$BASE/api/state" | jq '{servicios: (.servicios | length), taquillas: (.taquillas | length), turnos: (.turnos | length), correlativos}'
```

Esperado: `2` servicios, `2` taquillas, `0` turnos y `{"A":13,"B":2}`.

---

## 1. Instalación, compilación y entrega

| Prueba | Comando | Criterio |
|--------|---------|----------|
| Clon limpio | `rm -rf node_modules && bun install && bun dev` | Arranca sin variables ni pasos ocultos; se abre `http://localhost:3000`. |
| Lint | `bun run lint` | Sin errores de ESLint. |
| Tipos | `bunx tsc --noEmit` | Sin errores de TypeScript. |
| Build | `bun run build` | Compila; `/pantalla`, `/operador`, `/mi-turno` y `/solicitar` aparecen como estáticas (`○`) y `/api/*` como dinámicas (`ƒ`). |
| Producción | `bun run start` | La app responde igual que en desarrollo. |
| Historial | `git log --oneline --name-status` | Existen los pares `FC-11/FC-12: aprobar …` y `FC-11/FC-12: …` con movimientos `backlog → aprovadas → activas`. |
| Reglas Next | Leer `AGENTS.md` | El bloque `<!-- BEGIN:nextjs-agent-rules -->` sigue presente. |

---

## 2. Pruebas de la API REST (curl)

### 2.1 Estado general

```bash
curl -s -o /tmp/opencode/state.json -w 'HTTP %{http_code}\n' "$BASE/api/state"
jq '{servicios: [.servicios[].id], taquillas: [.taquillas[].id], turnos: (.turnos|length), ultimosLlamados: (.ultimosLlamados|length), serverTime}' /tmp/opencode/state.json
```

Esperado: `HTTP 200`, servicios `["A","B"]`, taquillas `["T1","T2"]`.

Filtro por servicio:

```bash
curl -s "$BASE/api/state?servicioId=A" | jq '{taquillas: [.taquillas[].id], turnos: [.turnos[].serviceId], todosLosServicios: [.servicios[].id]}'
```

Esperado: sólo `T1` y turnos `A`; `servicios` se devuelve completo para los selectores.

### 2.2 Alta de turnos

```bash
curl -s -o /tmp/opencode/a1.json -w 'HTTP %{http_code}\n' -X POST "$BASE/api/turnos" \
  -H 'Content-Type: application/json' \
  -d '{"cedula":"V-12345678","nombre":"Ana Pérez","servicioId":"A","canal":"web"}'
jq '{code, status, posicion, etaMinutos, estadoVisual, notificaciones: (.notificaciones|length)}' /tmp/opencode/a1.json
CODE_A1=$(jq -r .code /tmp/opencode/a1.json)
echo "Primer turno A: $CODE_A1"
```

Esperado: `HTTP 201`, `status: "en_espera"`, `posicion: 0`, `etaMinutos: 0` y `estadoVisual: "en_espera"` (o `proximo` si quedan ≤ `NOTIFY_AHEAD_N` turnos).

Crear más turnos para poblar la cola:

```bash
for Cedula in E-87654321 V-11111111; do
  curl -s -X POST "$BASE/api/turnos" -H 'Content-Type: application/json' \
    -d "{\"cedula\":\"$Cedula\",\"nombre\":\"Ciudadano $Cedula\",\"servicioId\":\"A\",\"canal\":\"web\"}" | jq -r .code
done
curl -s -X POST "$BASE/api/turnos" -H 'Content-Type: application/json' \
  -d '{"cedula":"V-22222222","nombre":"Servicio B","servicioId":"B","canal":"presencial"}' | jq '{code, serviceId}'
```

Con el umbral por defecto (`3`), los turnos en posición 1, 2 y 3 reciben la notificación `proximo` al crear el cuarto.

### 2.3 Consulta y recuperación

```bash
curl -s -o /tmp/opencode/consulta.json -w 'HTTP %{http_code}\n' "$BASE/api/turnos?cedula=v-12345678"
jq '{code, status, posicion, etaMinutos}' /tmp/opencode/consulta.json

curl -s -o /dev/null -w 'HTTP %{http_code}\n' "$BASE/api/turnos?cedula=V-99999999"
curl -s -o /dev/null -w 'HTTP %{http_code}\n' "$BASE/api/turnos?cedula=123"
curl -s -o /tmp/opencode/detalle.json -w 'HTTP %{http_code}\n' "$BASE/api/turnos/$CODE_A1"
curl -s -o /dev/null -w 'HTTP %{http_code}\n' "$BASE/api/turnos/ZZ-999"
```

Esperado: `200` con normalización de cédula; `404` sin turno y para código inexistente; `400` con cédula inválida.

### 2.4 Acciones del operador

`llamar` (ocupar T1, registrar `calledAt` y aviso `tu_turno`):

```bash
curl -s -o /tmp/opencode/llamar.json -w 'HTTP %{http_code}\n' -X POST \
  "$BASE/api/turnos/$CODE_A1/llamar" -H 'Content-Type: application/json' \
  -d '{"taquillaId":"T1"}'
jq '{estado: .turno.status, taquilla: .turno.counterId, calledAt: .turno.calledAt, tipos: [.turno.notificaciones[].tipo], taquillaT1: .snapshot.taquillas[0].estado}' /tmp/opencode/llamar.json
```

Esperado: `HTTP 200`, `en_atencion`, `counterId: "T1"`, `tu_turno` en notificaciones y T1 `ocupado`.

```bash
# Re-llamar: añade aviso sin cambiar el estado
curl -s -X POST "$BASE/api/turnos/$CODE_A1/relamar" | jq '{estado: .turno.status, ultimo: (.turno.notificaciones[-1] | {tipo, mensaje})}'

# Atender: cierra, guarda servedAt y libera T1
curl -s -X POST "$BASE/api/turnos/$CODE_A1/atender" | jq '{estado: .turno.status, servedAt: .turno.servedAt, taquillaT1: .snapshot.taquillas[0].estado}'

# Ausente desde un turno en espera
CODE_A2=$(curl -s "$BASE/api/turnos?cedula=E-87654321" | jq -r .code)
curl -s -X POST "$BASE/api/turnos/$CODE_A2/ausente" | jq '{estado: .turno.status, servedAt: .turno.servedAt}'

# Ausente desde atención (libera taquilla)
CODE_A3=$(curl -s "$BASE/api/turnos?cedula=V-11111111" | jq -r .code)
curl -s -X POST "$BASE/api/turnos/$CODE_A3/llamar" -H 'Content-Type: application/json' -d '{"taquillaId":"T1"}' | jq -r .turno.status
curl -s -X POST "$BASE/api/turnos/$CODE_A3/ausente" | jq '{estado: .turno.status, taquillaT1: .snapshot.taquillas[0].estado}'
```

Esperado: `atendido` y `ausente` con `servedAt`; T1 vuelve a `libre`; la re-llamada mantiene `en_atencion`.

Casos inválidos (resumen en la §6):

```bash
# Cuerpo sin taquilla → 400
curl -s -o /dev/null -w 'HTTP %{http_code}\n' -X POST "$BASE/api/turnos/$CODE_A2/llamar" -H 'Content-Type: application/json' -d '{}'
# Taquilla de otro servicio → 400
curl -s -o /dev/null -w 'HTTP %{http_code}\n' -X POST "$BASE/api/turnos/$CODE_A2/llamar" -H 'Content-Type: application/json' -d '{"taquillaId":"T2"}'
# Turno ya cerrado → 400
curl -s -o /dev/null -w 'HTTP %{http_code}\n' -X POST "$BASE/api/turnos/$CODE_A1/atender"
```

### 2.5 SSE (tiempo real)

Terminal 1:

```bash
curl -N "$BASE/api/stream" > /tmp/opencode/sse.txt
```

Terminal 2: crear un turno y llamarlo con los comandos anteriores. Después, en la terminal 1:

```bash
grep -c '^event: snapshot' /tmp/opencode/sse.txt
head -3 /tmp/opencode/sse.txt | cut -c1-120
```

Esperado: un evento `snapshot` por mutación, con JSON completo. Espera más de 20 s para ver `:keep-alive`.

Stream filtrado:

```bash
curl -N "$BASE/api/stream?servicioId=A" | head -c 300
```

### 2.6 Webhook opcional

```bash
cat > /tmp/opencode/webhook.ts <<'EOF'
Bun.serve({
  port: 8787,
  async fetch(req) {
    console.log(await req.text());
    return new Response("ok");
  },
});
EOF
bun /tmp/opencode/webhook.ts &
```

Reinicia la app con la variable y genera avisos:

```bash
NOTIFY_WEBHOOK_URL=http://127.0.0.1:8787/hook bun dev
# En otra terminal: crear 4 turnos del servicio A para disparar `proximo`.
```

Esperado en la consola del webhook: JSON con `code`, `tipo`, `mensaje`, `taquillaId` y `createdAt`. Con una URL inválida la mutación **no falla**: el aviso es fire-and-forget con timeout de 3 s.

---

## 3. Pruebas de interfaz (navegador)

| Ruta | Pasos | Resultado esperado |
|------|-------|--------------------|
| `/` | Abrir la portada | 4 accesos grandes: solicitar, consultar, operador y pantalla. En 375 px se apilan sin desbordamiento. |
| `/solicitar` | Paso 1 sin seleccionar → «Continuar」 | Error «Seleccione un servicio para continuar.». |
| `/solicitar` | Elegir A, introducir cédula `V-12345678`, nombre y canal → «Revisar solicitud» → «Solicitar turno» | Confirmación con los 4 datos, redirección a `/mi-turno?cedula=V-12345678` y `localStorage.filaCero` con código y cédula. |
| `/solicitar` | Repetir la misma cédula y servicio | Mensaje «Ya tienes un turno activo» con el código existente; no se crea otro turno (409). |
| `/solicitar` | Cédula `123`, nombre `A`, servicio inexistente, canal `fax` | Errores por campo con `role="alert"` y vuelta al paso correspondiente. |
| `/mi-turno?cedula=V-12345678` | Abrir con la URL directa | Código grande, posición, ETA, barra de avance, badge «En vivo» e historial de avisos. |
| `/mi-turno` | Abrir sin parámetros en el mismo navegador | Mensaje «Recuperamos tu turno guardado en este dispositivo.». |
| `/mi-turno` | Borrar `localStorage.filaCero` y buscar por cédula | Formulario «Buscar mi turno por cédula» y misma tarjeta; la URL se actualiza. |
| `/mi-turno` | Buscar `V-99999999` y luego `abc` | «No encontramos tu turno» con «Reintentar» y «Buscar con otra cédula»; error de formato para `abc`. |
| `/mi-turno` | Crear 4 turnos del mismo servicio | Banner ámbar «Estás cerca de tu turno» con «Faltan N turnos para su llamado». |
| `/mi-turno` | Llamar el turno desde `/operador` | Banner azul «Tu turno» con taquilla en grande y tarjeta «En atención». |
| `/mi-turno` | Pulsar «Re-llamar» en `/operador` | Banner índigo «Te están llamando». |
| `/mi-turno` | «Atendido» / «Ausente» | Resumen final «Tu atención terminó» / «No te presentaste»; ETA pasa a «—». |
| `/operador` | Seleccionar T1 y pulsar «Llamar siguiente» | Turno en atención con cédula enmascarada (`V-12***78`); T1 aparece ocupada. |
| `/operador` | Pulsar «Re-llamar», «Atendido» y «Ausente» | Cada acción ejecuta la POST y la tarjeta cambia sin recargar. |
| `/operador` | Pulsar «Ausente» | Confirmación inline «¿Marcar el turno … como ausente?» antes de ejecutar. |
| `/operador` | Doble clic rápido en una acción | Sólo una petición (guard `useRef`). |
| `/operador` | Intentar llamar con T2 un turno del servicio A | Toast rojo con el error 400/409. |
| `/pantalla` | Abrir en segunda ventana | Hasta 6 filas con Turno, Servicio, Taquilla y Estado; reloj local y badge «En vivo». |
| `/pantalla` | Pulsar «Pantalla completa» | La vista ocupa la pantalla; el botón pasa a «Salir de pantalla completa». |
| `/pantalla` | Cerrar un turno desde `/operador` | La fila pasa a verde «Atendido» o rojo «Ausente» sin recargar. |
| `/pantalla` | Buscar en el DOM nombres o cédulas | No aparecen: sólo código, servicio, taquilla y estado. |
| Cualquier vista | Teclado: Tab y Enter | Enlaces y botones con foco visible; formularios con etiquetas asociadas. |

---

## 4. Tiempo real y resiliencia

### 4.1 Actualización en vivo

1. Abrir tres ventanas: `/operador`, `/mi-turno?cedula=…` y `/pantalla`.
2. Llamar, re-llamar y cerrar turnos desde `/operador`.
3. Verificar que las otras dos ventanas cambian **sin recargar** (SSE).

### 4.2 Caída de SSE y polling

1. En DevTools → Network → bloquear la URL `/api/stream` (o detener temporalmente el stream).
2. El badge pasa de «En vivo» a «Reconectando…» y, tras el primer polling correcto, a «Sin conexión — actualizando cada 5 s».
3. Crear/llamar un turno: la vista se actualiza en ≤ 5 s vía `GET /api/state`.
4. La pantalla **nunca queda en blanco**: cabecera, reloj, taquillas y mensaje de estado siguen visibles.
5. Quitar el bloqueo: el badge vuelve a «En vivo» en el siguiente intento de reconexión.

### 4.3 Reinicio del servidor

1. Con clientes abiertos, detener y arrancar `bun dev`.
2. Comprobar que los turnos siguen en `data/store.json` y que los clientes reconectan al SSE.

### 4.4 Webhook caído

Configurar `NOTIFY_WEBHOOK_URL` con un puerto sin escuchar y crear turnos: la API sigue respondiendo `201` y los avisos siguen apareciendo en la web.

---

## 5. Recorrido end-to-end recomendado

Con la semilla recién reseteada:

```bash
BASE=http://localhost:3000

# 1. Cuatro turnos en A y uno en B
for Cedula in V-12345678 E-87654321 V-11111111 V-33333333; do
  curl -s -X POST "$BASE/api/turnos" -H 'Content-Type: application/json' \
    -d "{\"cedula\":\"$Cedula\",\"nombre\":\"Prueba $Cedula\",\"servicioId\":\"A\",\"canal\":\"web\"}" | jq -r .code
done
curl -s -X POST "$BASE/api/turnos" -H 'Content-Type: application/json' \
  -d '{"cedula":"V-22222222","nombre":"Prueba B","servicioId":"B","canal":"web"}' | jq -r .code

# 2. Notificaciones de proximidad en el cuarto turno de A
curl -s "$BASE/api/turnos?cedula=V-33333333" | jq '[.notificaciones[] | select(.tipo=="proximo") | .mensaje]'

# 3. Llamar en T1 y T2
C1=$(curl -s "$BASE/api/turnos?cedula=V-12345678" | jq -r .code)
C2=$(curl -s "$BASE/api/turnos?cedula=V-22222222" | jq -r .code)
curl -s -X POST "$BASE/api/turnos/$C1/llamar" -H 'Content-Type: application/json' -d '{"taquillaId":"T1"}' | jq -r .turno.status
curl -s -X POST "$BASE/api/turnos/$C2/llamar" -H 'Content-Type: application/json' -d '{"taquillaId":"T2"}' | jq -r .turno.status

# 4. Re-llamada, cierre y estado final
curl -s -X POST "$BASE/api/turnos/$C1/relamar" | jq -r '.turno.notificaciones[-1].tipo'
curl -s -X POST "$BASE/api/turnos/$C1/atender" | jq -r .turno.status
curl -s -X POST "$BASE/api/turnos/$C2/ausente" | jq -r .turno.status

# 5. Comprobar la proyección pública
curl -s "$BASE/api/state" | jq '[.ultimosLlamados[] | {code, serviceId, counterId, status}]'
```

Esperado: dos turnos en atención simultánea, aviso `rellamada`, cierres `atendido`/`ausente`, ambas taquillas libres y `ultimosLlamados` sin `cedula` ni `nombre`.

---

## 6. Matriz de errores

| Situación | Endpoint / acción | HTTP | Mensaje o efecto |
|-----------|-------------------|------|------------------|
| JSON malformed | `POST /api/turnos` | 400 | «El cuerpo de la solicitud debe ser un JSON válido.» |
| Cédula con formato incorrecto | `POST /api/turnos`, `GET /api/turnos` | 400 | «La cédula debe tener el formato V-12345678 o E-12345678 (6 a 9 dígitos).» |
| Nombre de 1 carácter | `POST /api/turnos` | 400 | «El nombre debe tener entre 2 y 80 caracteres.» |
| Servicio `C` | `POST /api/turnos` | 400 | «El servicio indicado no existe o no está activo.» |
| Canal `fax` | `POST /api/turnos` | 400 | «El canal debe ser web, telegram o presencial.» |
| Turno activo duplicado | `POST /api/turnos` | 409 | «Ya existe un turno activo …» + `turnoExistente`. |
| Cédula sin turnos | `GET /api/turnos` | 404 | «No hay turnos para esa cédula». |
| Código inexistente | `GET /api/turnos/{code}` | 404 | «No se encontró el turno indicado.» |
| `llamar` sin `taquillaId` | `POST …/llamar` | 400 | «Indica la taquilla que atenderá el turno.» |
| Taquilla inexistente | `POST …/llamar` | 400 | «La taquilla X no existe.» |
| Taquilla de otro servicio | `POST …/llamar` | 400 | «La taquilla T2 no atiende el servicio A.» |
| Taquilla ocupada | `POST …/llamar` | 409 | «La taquilla ya está atendiendo un turno». |
| Llamar un turno en atención | `POST …/llamar` | 400 | «No se puede llamar: el turno … está en atención.» |
| Re-llamar turno en espera | `POST …/relamar` | 400 | «No se puede re-llamar: el turno … está en espera.» |
| Atender turno en espera | `POST …/atender` | 400 | «No se puede atender: el turno … está en espera.» |
| Ausente turno ya cerrado | `POST …/ausente` | 400 | «No se puede marcar como ausente: el turno … está atendido.» |

---

## 7. Checklist de aceptación por unidad

- [ ] **FC-01**: semilla de 2 servicios y 2 taquillas; `data/store.json` se regenera al borrarlo con el servidor parado.
- [ ] **FC-02**: códigos correlativos `A-014`, `B-003`; posición y ETA coherentes; anti-duplicados 409.
- [ ] **FC-03**: recuperación por cédula (normaliza espacios/minúsculas) y por código; `ultimosLlamados` sin PII.
- [ ] **FC-04**: evento `snapshot` por mutación; heartbeat de 20 s; polling de 5 s y badge de reconexión.
- [ ] **FC-05**: alta en 3 pasos y guardado en `localStorage.filaCero`.
- [ ] **FC-06**: monitor por URL, dispositivo o cédula; cierre visible; sin pantalla en blanco.
- [ ] **FC-07**: aviso `proximo` al entrar en el umbral `NOTIFY_AHEAD_N`, sin duplicados.
- [ ] **FC-08**: `tu_turno` con taquilla y `rellamada` sin cambiar `calledAt`.
- [ ] **FC-09**: 4 acciones con validación de estado/servicio/taquilla y liberación de taquilla.
- [ ] **FC-10**: selector T1/T2, 4 botones, confirmación de ausente, toast de error y anti-doble-clic.
- [ ] **FC-11**: 6 llamados en `/pantalla`, colores de cierre, reloj, pantalla completa y sin nombres/cédulas.
- [ ] **FC-12**: README, diagramas Mermaid, endpoints documentados, build/lint verdes e historial Git por FC.

---

## 8. Limitaciones que afectan a las pruebas

- Sin autenticación: la API es accesible sin credenciales; no probar en un entorno público.
- Un solo proceso: no probar con dos instancias apuntando al mismo `data/store.json`.
- `telegram` es sólo un valor del campo `canal`, no una integración real.
- El reloj de `/pantalla` depende de la hora del navegador.
- `chromium --headless --dump-dom` puede quedarse esperando por el SSE; para verificación headless usa DevTools/CDP o un navegador normal.
