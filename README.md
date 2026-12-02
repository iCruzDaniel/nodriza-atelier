# Nodriza Atelier — Panel de Administración para Confección y Moda ✂️🪡

Panel de administración monolítico simplificado desarrollado con **Next.js**, pensado especialmente para **pequeñas marcas, talleres de confección, costureras, sastres y emprendedores del diseño de modas**.

Permite llevar el control completo de clientes (con sus fichas anatómicas de medidas de costura) y la gestión financiera y de producción de cada uno de sus pedidos o encargos.

---

## 🏛️ Arquitectura del Proyecto

- **Monolito Next.js (App Router)**: Frontend moderno y APIs REST unificadas en un solo proyecto ligero y sin dependencias externas pesadas.
- **Base de Datos Turso (LibSQL)**: Compatible tanto con el servidor Turso en contenedor Docker (`ghcr.io/tursodatabase/libsql-server:latest`) como con archivos locales SQLite embebidos.
- **Tailwind CSS & Lucide Icons**: Diseño limpio, elegante y adaptado a la estética de un atelier o taller de costura.
- **Docker & Docker Compose**: Despliegue en 1 comando orquestando el monolito y el servicio de base de datos Turso con volumen persistente.

---

## 📐 Módulos Principales

### 1. 👥 Clientes (`/clientes`)
- **Workspace en Tarjetas (Cards)**:
  - Cada cliente se presenta en una tarjeta visual con sus iniciales, nombre, teléfono y badges de pedidos activos en taller.
  - Vista rápida de las tres medidas clave (Busto, Cintura, Cadera).
  - Enlace rápido a WhatsApp o llamada.
- **Modal de Detalle del Cliente**:
  - Información completa: Nombre, teléfono, correo, dirección y notas de preferencias.
  - **Ficha Anatómica de Medidas (cm)**: Busto/Pecho, Cintura, Cadera, Ancho de Hombros, Largo de Talle, Largo de Manga, Largo de Falda/Vestido/Pantalón, Cuello, Tiro y notas de postura/patronaje.
  - Edición en tiempo real y guardado de medidas.
  - Historial de pedidos/trabajos asociados a ese cliente específico.
  - Botón para registrar un nuevo pedido directamente para este cliente.
  - Opción de eliminar cliente.
- **Modal "Nuevo Cliente"**: Formulario ágil para dar de alta un cliente y registrar sus primeras medidas.

---

### 2. ✂️ Pedidos (`/pedidos`)
- **Lista de pedidos y trabajos de confección**:
  - Cada pedido representa un trabajo que el sastre o costurera realiza.
  - Enlazado a un cliente (con nombre y teléfono).
  - **Información básica**: Título del trabajo, fecha de entrega acordada, estado de confección, precio total, abonos y saldo.
  - **Descripción detallada**: Especificación de telas aportadas, forros, cierres, pruebas y detalles de costura.
  - **Barra de estado de pago**: Porcentaje pagado y saldo pendiente visualmente claro.
  - **Estados de Producción**:
    - `Pendiente` (A la espera de tela o patronaje)
    - `En Confección` (Corte y costura en proceso)
    - `Prueba de Vestuario` (Cita de prueba con el cliente)
    - `Terminado` (Prenda lista para recoger)
    - `Entregado` (Trabajo finalizado)
    - `Cancelado`
- **Abonos parciales**: Registra cada pago con importe y fecha; el saldo se recalcula y el abono entra automáticamente como ingreso.
- **Filtros rápidos**: Por estado de pedido y buscador en tiempo real por cliente, prenda o detalle de confección.
- **Modal de Detalle y Edición de Pedido**: Cambio rápido de estado, precio y descripción; los cobros se registran como abonos para conservar su historial.

### 3. 📅 Calendario (`/calendario`)
- Calendario mensual basado en FullCalendar con las fechas de entrega de los pedidos.
- Al seleccionar una entrega se abre el detalle del pedido.
- Avisos dentro del panel para entregas próximas o vencidas; se pueden activar/desactivar y configurar con 0, 1, 2, 3, 7 o 14 días de anticipación.

### 4. 💰 Financiera (`/financiera`)
- **Ingresos automáticos**: Los anticipos iniciales y abonos de pedidos se registran como movimientos de ingreso.
- **Egresos manuales**: Registra mantenimiento, trabajos externos, compra de telas, nómina u otros gastos.
- **Resumen**: Total de ingresos, egresos, balance neto y saldo pendiente por cobrar.
- **Historial**: Consulta los 200 movimientos más recientes con fecha, concepto, categoría e importe.
- Al iniciar, los anticipos existentes se migran una sola vez a movimientos históricos para conservar los cobros ya registrados.

---

## 🐳 Despliegue con Docker y Turso Database

El proyecto incluye `docker-compose.yml` preconfigurado con la imagen oficial de base de datos **Turso / LibSQL Server** (`ghcr.io/tursodatabase/libsql-server:latest`) y el monolito de **Next.js**.

### Iniciar los contenedores:
```bash
docker compose up --build -d
```

### Ver el panel:
Abre tu navegador en:
```
http://localhost:3000
```

### Detener los contenedores:
```bash
docker compose down
```

> **Persistencia de Datos**: Los datos de Turso se guardan en el volumen de Docker `turso_data`, por lo que tus clientes y pedidos se conservan al reiniciar o actualizar contenedores.

---

## 💻 Ejecución en Desarrollo Local (con pnpm)

Si prefieres ejecutarlo localmente sin Docker:

1. **Instalar dependencias**:
   ```bash
   pnpm install
   ```

2. **Iniciar servidor de desarrollo**:
   ```bash
   pnpm dev
   ```

3. **Abrir navegador**:
   ```
   http://localhost:3000
   ```
   *(La base de datos se creará automáticamente en `./data/atelier.db` con datos iniciales de ejemplo listos para usar)*.

### Aplicación Android con Capacitor

La app Android empaqueta las pantallas del panel para que puedan abrirse sin conexión. Tras iniciar sesión una primera vez, conserva respuestas en SQLite cifrado y encola altas, ediciones y eliminaciones pendientes. Al recuperar internet, sincroniza contra las APIs autenticadas de Next.js, que siguen siendo el único acceso a Turso. Si el mismo cliente o pedido cambió en el servidor, la app pausa ese cambio y permite elegir qué versión conservar.

1. Despliega el servidor Next.js con HTTPS y configura `MOBILE_APP_ORIGINS=https://localhost` en el servidor (es el origen local predeterminado de Capacitor para Android). No pongas credenciales de Turso en la app.
2. Antes de compilar, define `VITE_API_URL` con el origen público de ese servidor, por ejemplo `https://atelier.example.com`. Esta URL se incluye en el APK; no es un secreto.
3. Genera el cliente y añade Android una sola vez:
   ```bash
   pnpm mobile:build
   pnpm exec cap add android
   ```
4. Copia los cambios y abre el proyecto en Android Studio:
   ```bash
   pnpm mobile:sync
   pnpm exec cap open android
   ```
5. Compila/ejecuta desde Android Studio con JDK 21. La primera autenticación y la sincronización requieren conexión; después la interfaz y los datos ya descargados quedan disponibles offline.

#### Compilar el APK en GitHub Actions

También puedes compilar sin instalar Android Studio ni el SDK de Android en tu equipo:

1. En GitHub, abre **Settings → Secrets and variables → Actions → Variables** y crea `VITE_API_URL` con el origen HTTPS público del servidor, por ejemplo `https://atelier.example.com`. Esta URL se incluye en el APK y no es un secreto.
2. Abre **Actions → Compilar APK Android → Run workflow**.
3. Al terminar el workflow, descarga el artefacto `nodriza-apk`. Contiene `app-debug.apk`, una compilación de prueba que se puede instalar en Android.

El workflow usa un runner de GitHub con Android SDK y genera un APK debug; para publicar en una tienda se debe configurar una compilación release firmada.

La base local usa SQLCipher y su clave se guarda mediante el almacenamiento seguro de Android. El token de sesión también se guarda en el almacenamiento seguro del dispositivo. Los identificadores generados en el móvil se conservan al sincronizar para evitar duplicar altas o cobros si se pierde la respuesta de red. SQLCipher puede implicar requisitos de clasificación/exportación criptográfica al distribuir la app; revísalos antes de publicar el APK.

### Configurar acceso de administración

El panel requiere una cuenta privada `admin`; no hay registro público. Antes de iniciar la aplicación, configura los secretos en `.env` (no compartas ni subas ese archivo al repositorio):

1. Si `.env` aún no existe, copia `.env.example` a `.env`. Si ya existe, conserva su contenido y añade allí solo las variables de autenticación.
2. Genera una clave de sesión y guárdala como `AUTH_SECRET`:
   ```bash
   openssl rand -base64 32
   ```
3. Genera el hash de la contraseña del administrador. El comando solicita la contraseña sin mostrarla en pantalla y solo imprime el hash:
   ```bash
   node scripts/generate-admin-password-hash.mjs
   ```
   Usa una contraseña única de al menos 12 caracteres y copia la línea completa que imprime en `.env`, conservando las comillas simples alrededor del hash. Son necesarias para que Docker Compose no interprete los caracteres `$` como variables.
4. Para confirmar que la contraseña que recuerdas coincide con el hash guardado, ejecuta:
   ```bash
   node --env-file=.env scripts/verify-admin-password.mjs
   ```
   La contraseña se escribe sin mostrarse y el comando no imprime ni modifica los secretos.
5. Inicia o reinicia la aplicación para que cargue las variables.

En Docker Compose define `AUTH_SECRET` y `ADMIN_PASSWORD_HASH` en el entorno o en `.env`; Compose no arrancará la aplicación si falta cualquiera. En producción, publica el panel únicamente detrás de HTTPS. La sesión dura 12 horas y se cierra desde el menú lateral.

---

## 🗄️ Estructura del Código

```
nodriza-panel/
├── Dockerfile                   # Construcción multi-stage standalone
├── docker-compose.yml           # Monolito Next.js + Turso Database
├── capacitor.config.ts          # Configuración Android/Capacitor
├── vite.mobile.config.mts       # Cliente estático empaquetado para Android
├── android/                     # Proyecto nativo Gradle de Capacitor
├── package.json
├── pnpm-lock.yaml
├── tailwind.config.ts           # Paleta de colores cálida atelier
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/            # Inicio y cierre de sesión
│   │   │   ├── clientes/        # CRUD Clientes (GET, POST, PUT, DELETE)
│   │   │   ├── pedidos/         # CRUD Pedidos (GET, POST, PUT, DELETE)
│   │   │   ├── financiera/      # Resumen económico y movimientos
│   │   │   └── calendario/      # Preferencias de avisos de entrega
│   │   ├── (workspace)/         # Vistas privadas del panel
│   │   │   ├── clientes/page.tsx
│   │   │   ├── pedidos/page.tsx
│   │   │   ├── financiera/page.tsx
│   │   │   ├── calendario/page.tsx
│   │   │   └── layout.tsx       # Navegación y proveedores del panel
│   │   ├── login/page.tsx       # Inicio de sesión
│   │   ├── layout.tsx           # Layout raíz
│   │   └── page.tsx             # Redirección a /clientes
│   ├── components/
│   │   ├── Sidebar.tsx          # Navegación de Clientes, Pedidos, Calendario y Financiera
│   │   ├── auth/                # Controles de acceso
│   │   ├── clientes/
│   │   │   ├── ClientCard.tsx   # Tarjeta de cliente con medidas clave
│   │   │   ├── ClientModal.tsx  # Modal con medidas anatómicas y pedidos
│   │   │   └── NewClientModal.tsx # Modal creación de cliente
│   │   └── financiera/
│   │       ├── FinancialKPIs.tsx # Tarjetas de métricas económicas
│   │       ├── NewOrderModal.tsx # Modal creación de pedido
│   │       └── OrderDetailModal.tsx # Modal detalle y cambio de estado
│   ├── lib/
│   │   ├── auth.ts              # Verificación de credenciales y sesiones
│   │   ├── db.ts                # Conexión Turso LibSQL, migraciones y seed
│   │   ├── types.ts             # Tipos TypeScript
│   │   └── utils.ts             # Formateo de moneda, fecha y badges
│   ├── middleware.ts            # Protección de vistas y APIs
│   └── mobile/                  # SQLite cifrado, caché offline y sincronización
├── scripts/
│   └── generate-admin-password-hash.mjs # Alta segura del hash de admin
```
