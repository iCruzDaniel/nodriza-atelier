# Arquitectura y módulos

Nodriza Atelier es un monolito Next.js con App Router. La interfaz y las APIs viven en el mismo despliegue; el middleware centraliza la sesión, el CSRF y la protección de rutas. La base de datos es LibSQL/Turso y la app Android es una capa Capacitor que consume esas mismas APIs.

## Módulos

### Clientes

- Tarjetas con iniciales, teléfono, pedidos activos y las tres medidas principales.
- Ficha completa con datos de contacto, notas de preferencias y medidas anatómicas en centímetros.
- Historial de pedidos por cliente y alta de un pedido desde la propia ficha.
- Búsqueda por nombre, teléfono o correo.

### Pedidos

- Pedido vinculado a un cliente con título, descripción de confección, precio total, anticipo y saldo.
- Estados: `pendiente`, `en_confeccion`, `prueba`, `terminado`, `entregado` y `cancelado`.
- Abonos parciales con fecha; cada abono actualiza el saldo y crea un ingreso financiero.
- Filtros por estado y búsqueda por cliente, prenda o detalle.

### Calendario

- Vista mensual de fechas de entrega con FullCalendar.
- Al seleccionar una entrega se abre el pedido correspondiente.
- Avisos configurables con 0, 1, 2, 3, 7 o 14 días de anticipación.

### Financiera

- Ingresos automáticos por anticipos y abonos.
- Egresos manuales con categorías: mantenimiento, trabajo externo, telas, nómina u otro.
- Resumen de facturado, cobrado, pendiente, ingresos, egresos y balance.
- Historial de los 200 movimientos más recientes.

## Modelo de datos

| Tabla | Contenido | Claves |
|-------|-----------|--------|
| `clientes` | Datos de contacto, notas y medidas en JSON | `id` |
| `pedidos` | Trabajo, estado, precio, anticipo, saldo y fechas | `id`, `cliente_id` |
| `movimientos_financieros` | Ingresos y egresos; los abonos guardan `pedido_id` | `id`, `pedido_id` |
| `configuracion_app` | Preferencias del panel, como los avisos de entrega | `clave` |

`initDb()` crea las tablas, los índices y la configuración inicial. Si no hay clientes, carga datos de ejemplo y migra una sola vez los anticipos existentes a `movimientos_financieros` para que la financiera conserve el historial.

## Rutas de la API

| Ruta | Métodos | Uso |
|------|---------|-----|
| `/api/auth/login` | `POST` | Inicio de sesión web. |
| `/api/auth/logout` | `POST` | Cierre de sesión web. |
| `/api/auth/mobile` | `POST` | Inicio de sesión de la app Android. |
| `/api/auth/mobile/logout` | `POST` | Cierre de sesión de la app Android. |
| `/api/clientes` | `GET`, `POST` | Listado y alta de clientes. |
| `/api/clientes/[id]` | `GET`, `PUT`, `DELETE` | Ficha, edición y baja. |
| `/api/pedidos` | `GET`, `POST` | Listado y alta de pedidos. |
| `/api/pedidos/[id]` | `GET`, `PUT`, `DELETE` | Detalle, edición y baja. |
| `/api/pedidos/[id]/abonos` | `GET`, `POST` | Historial y registro de abonos. |
| `/api/financiera` | `GET` | Resumen económico. |
| `/api/financiera/movimientos` | `GET`, `POST` | Historial y alta de egresos. |
| `/api/calendario/config` | `GET`, `PUT` | Preferencias de avisos. |

## Flujo offline de Android

1. La app inicia sesión contra `/api/auth/mobile` y guarda el token en el almacenamiento seguro.
2. Las respuestas `GET` se guardan en una caché SQLite cifrada con SQLCipher.
3. Si no hay red, las mutaciones se encolan con el cuerpo original y la versión base del recurso.
4. Al volver la conexión, la cola se envía a las APIs autenticadas.
5. Si el servidor responde con una versión distinta, la mutación queda en conflicto y la persona elige qué versión conservar.

Turso sigue siendo la única fuente de verdad. La base local de Android no recibe credenciales de Turso.

## Seguridad

- Una sola cuenta `admin`; no hay registro público.
- Contraseña con scrypt y sal aleatoria.
- Sesión en cookie `HttpOnly` firmada con HMAC, con 12 horas de vigencia.
- En producción las cookies usan el prefijo `__Host-` y `Secure`.
- Las escrituras de la API exigen mismo origen y token CSRF.
- La app Android usa un token Bearer y un origen autorizado mediante `MOBILE_APP_ORIGINS`.
- No hay roles ni permisos por usuario; el panel está pensado para personal autorizado del taller.

## Estructura del código

```text
src/
├── app/
│   ├── api/                 # Auth, clientes, pedidos, financiera y calendario
│   ├── (workspace)/         # Vistas privadas: clientes, pedidos, calendario, financiera
│   ├── login/               # Inicio de sesión
│   └── layout.tsx           # Layout raíz
├── components/              # Sidebar, tarjetas, modales y KPIs
├── context/                 # Sidebar y avisos de entrega
├── lib/                     # auth, db, CSRF, tipos y utilidades
├── mobile/                  # SQLite cifrado, caché, cola y sincronización
└── middleware.ts            # Protección de vistas y APIs

android/                     # Proyecto nativo Capacitor
scripts/                     # Generación y verificación del hash de admin
docs/                        # Instalación, arquitectura y captura del panel
```

## Decisiones de estructura

- **Una sola base de código:** la app web, las APIs y la app Android comparten tipos y contratos.
- **Migraciones en el arranque:** `initDb()` mantiene el esquema alineado sin un runner externo; el costo es que una migración compleja debe convivir con el arranque.
- **Abono como movimiento:** el pedido y la financiera no guardan el mismo cobro por separado; el movimiento financiero es el registro del abono.
- **Conflicto explícito en móvil:** la sincronización no sobrescribe cambios del servidor; prefiere detenerse y pedir una decisión.
