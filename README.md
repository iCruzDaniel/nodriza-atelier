<p align="center">
  <img src="src/app/icon.svg" alt="Nodriza Atelier" width="72" />
</p>

<h1 align="center">Nodriza Atelier</h1>

<p align="center">
  <strong>Panel privado para talleres de confección: clientes, medidas, pedidos, entregas y finanzas en un solo lugar.</strong><br/>
  <em>Web con app Android offline para consultar y editar el taller sin conexión.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/estado-funcional-2f855a?style=flat-square" alt="Estado" />
  <img src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/LibSQL-Turso-4e9a9a?style=flat-square" alt="LibSQL / Turso" />
  <img src="https://img.shields.io/badge/licencia-todos_los_derechos_reservados-6b7280?style=flat-square" alt="Licencia" />
</p>

**Demo:** no hay demo pública · **Código:** [GitHub](https://github.com/iCruzDaniel/nodriza-atelier) · **Stack:** Next.js 15 · React 19 · TypeScript · LibSQL/Turso · Capacitor

---

## El problema

Un taller pequeño coordina clientes, medidas, encargos, fechas de entrega y abonos entre libretas, hojas de cálculo y WhatsApp. Cuando un pedido cambia de estado o se cobra un abono, la información se duplica y el saldo deja de cuadrar. El panel reúne esas cuatro piezas y las mantiene enlazadas.

## Qué hace

- Registra clientes con ficha anatómica de medidas, notas de patronaje y contacto directo.
- Sigue cada pedido por sus estados de confección y calcula precio, abonos y saldo pendiente.
- Convierte cada abono en un ingreso y cruza ingresos con egresos en la financiera.
- Muestra las fechas de entrega en un calendario con avisos configurables.
- Abre el panel en Android y permite consultar y editar sin conexión; sincroniza al volver.
- Protege el acceso con una cuenta `admin`, sesión firmada de 12 horas y CSRF en las escrituras.

## Captura

<p align="center">
  <img src="docs/captura-panel.png" alt="Panel de clientes y medidas de Nodriza Atelier" width="100%" />
</p>

<details>
  <summary>Ver las vistas de pedidos, calendario y finanzas</summary>
  <br />
  <table>
    <tr>
      <td><img src="docs/captura-pedidos.png" alt="Vista de pedidos con estados, entregas y saldos" width="100%" /></td>
      <td><img src="docs/captura-calendario.png" alt="Calendario mensual con fechas de entrega" width="100%" /></td>
    </tr>
    <tr>
      <td colspan="2"><img src="docs/captura-financiera.png" alt="Resumen financiero con ingresos, egresos y movimientos" width="100%" /></td>
    </tr>
  </table>
</details>

## Stack

| Capa | Tecnología | Por qué |
|------|------------|---------|
| Aplicación | Next.js 15 (App Router) + React 19 | UI y API en un solo despliegue; el middleware protege vistas y endpoints. |
| Lenguaje | TypeScript 5 | Los mismos contratos tipan clientes, pedidos, abonos y respuestas de la API. |
| Interfaz | Tailwind CSS 3 + Lucide | Paleta cálida de atelier y componentes ligeros sin una librería de UI pesada. |
| Datos | LibSQL / Turso | Un solo cliente para archivo local, contenedor Docker y Turso Cloud. |
| Móvil | Capacitor 8 + SQLCipher | Reutiliza las pantallas web y guarda caché y cola de cambios cifradas en Android. |
| Despliegue | Docker Compose | Levanta la app y la base de datos con un comando y un volumen persistente. |

## Arquitectura

```mermaid
flowchart LR
  W[Panel web<br/>Next.js] --> M[Middleware<br/>sesión + CSRF]
  A[App Android<br/>Capacitor] -->|HTTPS| M
  M --> API[API Routes]
  API --> DB[(LibSQL / Turso)]
  API --> F[Financiera<br/>abonos → ingresos]
  API --> C[Calendario<br/>entregas]
  A --> L[(SQLite cifrado<br/>caché + cola)]
  L -. sincroniza .-> API
```

La app Android no habla con la base de datos: usa las mismas APIs autenticadas que la web. Así mantiene una caché cifrada y una cola de cambios, pero Turso sigue siendo la única fuente de verdad.

## Cómo ejecutarlo

```bash
cp .env.example .env
# completa AUTH_SECRET y ADMIN_PASSWORD_HASH (guía: docs/SETUP.md)
docker compose up --build -d
```

Abre `http://localhost:3000` e inicia sesión como `admin` con la contraseña que definiste. Guía completa: [docs/SETUP.md](docs/SETUP.md) · Detalle técnico: [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Decisiones técnicas

- **Monolito antes que microservicios:** UI y API comparten middleware y tipos; el costo es que escalan juntas. Para un taller, el despliegue simple pesa más.
- **Una URL de LibSQL, tres entornos:** `file:` en desarrollo, `http://turso:8080` en Docker y `libsql://` en la nube; el costo es que las migraciones viven en `initDb()` y no en un runner externo.
- **Offline con cola y detección de conflicto:** el móvil guarda respuestas y mutaciones en SQLite cifrado; al sincronizar compara la versión base y pausa el cambio si el servidor ya cambió. Evita perder trabajo en el taller, a costa de resolver conflictos a mano.
- **El abono es el evento financiero:** cada abono crea un movimiento de ingreso y recalcula el saldo; no hay dos fuentes para el mismo cobro. El costo es que corregir un pago obliga a ajustar pedido y movimiento.
- **Sesión sin base de usuarios:** una cuenta `admin` con hash scrypt, cookie firmada y CSRF. Alcanza para un equipo pequeño, pero no para roles ni multiusuario.

## Estado

- **Funciona hoy:** clientes con medidas, pedidos con abonos, calendario con avisos, financiera, autenticación, Docker y app Android con sincronización offline.
- **Siguiente:** pruebas automatizadas, roles/multiusuario y compilación release firmada del APK.
- **No incluye:** demo pública, iOS, pasarela de pagos ni registro de usuarios.

## Contacto

[Repositorio](https://github.com/iCruzDaniel/nodriza-atelier) · [Issues](https://github.com/iCruzDaniel/nodriza-atelier/issues) · [Perfil de GitHub](https://github.com/iCruzDaniel)

Licencia: todos los derechos reservados.
