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
- **Instalable** en el inicio (Android / iOS / escritorio) con manifest e iconos.
- **Offline-first**: un service worker precachea el *app shell* y sirve la app sin red.
- **Estado persistente** en `localStorage` — tu sesión y ajustes sobreviven al recargar.
- **Sin dependencias externas en runtime**: los iconos de Lucide van incrustados localmente
  (34 iconos, ~5 KB) y las fuentes de Google se cachean tras la primera carga.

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
  store.js               Estado, lógica de negocio y persistencia
  app.js                 Renderizado de pantallas y bucle de render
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
