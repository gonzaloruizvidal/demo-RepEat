# Rep-Eat — Progressive Web App

Rep-Eat es una app de entrenamiento y nutrición para quienes entrenan bajo el
**método 2-set** (calistenia / hipertrofia). Tono técnico y *data-driven*: registras
reps y lastre al momento durante la sesión, y la app te sugiere automáticamente cuándo
subir o bajar carga según el rango de reps objetivo. Incluye registro rápido de
calorías/macros, generador de dietas con lista de la compra, y reportes de evolución.

Esta es una **PWA completa y funcional** construida a partir del design comp de Rep-Eat
y de su design system, sin dependencias de framework ni paso de build.

![Home](screenshots/home.png)

## Características

- **11 pantallas** completas y navegables:
  - Onboarding (5 pasos: disciplina, objetivo, preferencias, módulo de nutrición, nivel y frecuencia)
  - Inicio (entreno del día, stats, rutina)
  - Sesión de entrenamiento (registro de series, stepper de lastre/reps, temporizador de descanso, sugerencias de progresión)
  - Nutrición (score, calorías, macros, registro rápido de alimentos)
  - Dieta generada + lista de la compra
  - Reportes (progresión por ejercicio con sparklines, peso corporal, adherencia, cruce entreno-nutrición)
  - Biblioteca de ejercicios (con filtros por disciplina y grupo)
  - Detalle de ejercicio (ejecución paso a paso, músculos, tips)
  - Editor de rutina (reordenar, ajustar lastre y rango de reps, añadir/eliminar)
  - Perfil
  - Planes y precios (paywall Free/Pro/Elite, mensual/anual)
- **Lógica real de entrenamiento**: registrar una serie avanza al siguiente set/ejercicio,
  arranca el descanso, y muestra el aviso de "sube +2.5 kg" cuando superas el rango.
- **Nutrición reactiva**: al añadir/quitar alimentos se recalculan calorías, macros y score.
- **Cuentas de usuario y backend en Supabase**: registro/login por email, con los datos
  (perfil, rutina, series registradas, nutrición) guardados en PostgreSQL y protegidos por
  Row Level Security — cada usuario solo ve lo suyo.
- **Instalable** en el inicio (Android / iOS / escritorio) con manifest e iconos.
- **Offline-first**: un service worker precachea el *app shell* y sirve la app sin red;
  `localStorage` mantiene una copia local que sobrevive al recargar y funciona sin conexión.
- **Sin dependencias externas en runtime**: los iconos de Lucide (34, ~5 KB) y el cliente
  `@supabase/supabase-js` van incrustados localmente; las fuentes de Google se cachean tras
  la primera carga.

## Backend (Supabase)

La app se conecta al proyecto Supabase **demo-RepEat**. La configuración vive en
`js/config.js` (`SUPABASE_URL` + clave *anon* publicable, segura para el cliente porque el
acceso real lo controla RLS en la base de datos).

**Autenticación**: email + contraseña **y** login social con **Google** y **Apple**
(Supabase Auth). Al registrarse, un trigger crea automáticamente la fila de `profiles`. Si
el proyecto tiene activada la confirmación de email, la app muestra "revisa tu correo" y
permite iniciar sesión tras confirmar.

### Login con Google / Apple — configuración en Supabase

Los botones ya están en la app (`signInWithOAuth` con flujo PKCE y redirección de vuelta a
la propia app). Para que funcionen hay que **habilitar cada proveedor en el panel de
Supabase** — esto no se puede hacer desde el código:

1. **URLs de redirección**: Supabase → *Authentication* → *URL Configuration* → añade en
   *Redirect URLs* la URL donde sirves la app (p. ej. `http://localhost:8000` para pruebas y
   tu dominio de producción).
2. **Google**: crea un *OAuth 2.0 Client ID* (tipo *Web application*) en
   [Google Cloud Console](https://console.cloud.google.com/apis/credentials) (gratis). En
   *Authorized redirect URIs* pon `https://lxkcskvwvmblsgfaacqb.supabase.co/auth/v1/callback`.
   Copia *Client ID* y *Client Secret* en Supabase → *Authentication* → *Providers* → *Google*
   y actívalo.
3. **Apple**: requiere estar en el *Apple Developer Program* (99 $/año). Crea un *Service ID*
   y una *Sign in with Apple key*, y pega los datos en Supabase → *Providers* → *Apple*. Usa
   el mismo callback `.../auth/v1/callback`.

Hasta que un proveedor esté configurado, su botón devolverá un error de "proveedor no
habilitado" (Supabase). El login por email funciona sin ninguna configuración extra.

**Qué se sincroniza** (todo *best-effort*: si falla la red, la UI sigue con la copia local):

| Acción en la app | Tabla en Supabase |
|---|---|
| Completar onboarding / editar perfil / plan | `profiles` (+ `body_measurements` con el peso) |
| Editar la rutina (lastre, rango, orden, añadir/quitar) | `routines` + `routine_exercises` |
| Registrar una serie durante la sesión | `workout_sessions` + `workout_sets` |
| Añadir / quitar un alimento | `nutrition_entries` |

Al iniciar sesión por primera vez se crea una rutina por defecto ("Empuje · Día 2") a partir
del catálogo global de ejercicios, y se cargan el perfil, la rutina, la nutrición del día y
los presets de alimentos.

**Para desactivar la confirmación de email** (recomendado para la demo): en el panel de
Supabase → *Authentication* → *Providers* → *Email* → desactiva "Confirm email". Así el
registro inicia sesión al instante.

> Nota: la sincronización con el backend no pudo ejercitarse desde el entorno de build
> (la política de red bloquea `supabase.co`). El esquema, las políticas RLS y los datos
> semilla sí se verificaron contra el proyecto; la inicialización del cliente, el renderizado
> de las pantallas de auth y la degradación sin conexión se verificaron en navegador.

## Cómo ejecutar

Al ser una PWA, necesita servirse por HTTP (el service worker no funciona con `file://`):

```bash
# desde la raíz del proyecto
python3 -m http.server 8000
# luego abre http://localhost:8000
```

O con cualquier servidor estático (`npx serve`, `php -S`, etc.).

Para instalarla: abre la app en el navegador y usa "Instalar" / "Añadir a la pantalla de inicio".

## Estructura

```
index.html               App shell + registro de service worker e "install prompt"
manifest.webmanifest     Manifest PWA (nombre, iconos, shortcuts, standalone)
service-worker.js        Cache offline del app shell + fuentes (stale-while-revalidate)
css/
  tokens.css             Design tokens (colores, tipografía, espaciado, radios, sombras)
  app.css                Estilos de app y de los componentes del design system
js/
  icons.js               Iconos Lucide incrustados (solo los usados)
  ui.js                  Helpers de render + componentes (Button, Card, Stepper, ProgressRing…)
  config.js              Configuración de Supabase (URL + clave anon publicable)
  sync.js                Capa de auth + sincronización con Supabase (mapea estado <-> tablas)
  store.js               Estado, lógica de negocio y persistencia (+ hooks de sync)
  app.js                 Pantallas, bucle de render, pantalla de login/registro y arranque
  vendor/
    supabase.js          Cliente @supabase/supabase-js incrustado (offline)
icons/                   Iconos de la app (192/512, maskable, apple-touch, favicon)
screenshots/             Capturas de las pantallas
```

## Design system

Los tokens y componentes se portaron fielmente del **Rep-Eat Design System**:

- **Paleta**: modo oscuro (`--bg-app #0a0b0a`), acento lima eléctrico (`--accent-primary #c6ff3d`)
  para CTAs y progresión positiva, cian (`--accent-secondary #00e5ff`) para nutrición/macros.
- **Tipografía**: Space Grotesk (titulares), JetBrains Mono (todo dato numérico — reps, kg, kcal),
  Inter (cuerpo/UI).
- **Momento de logro**: las tarjetas y el toast "se encienden" con `--glow-accent` cuando superas tu marca.

## Notas técnicas

- Arquitectura sin framework: un `store` con `setState`/`subscribe` y un `render()` que
  reconstruye la pantalla en cada cambio de estado. La interacción se cablea mediante
  delegación de eventos y un registro de *handlers* por render (para conservar los *closures*).
- Los iconos de Lucide (ISC) están vendorizados localmente para funcionar sin conexión.

## Créditos

Iconografía: [Lucide](https://lucide.dev) (ISC License). Fuentes vía Google Fonts.
