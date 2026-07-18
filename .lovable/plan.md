## Objetivo

Sacar "Informe" de la barra superior de la landing y reemplazarlo por un botón "Recursos" que abra una nueva página pública `/recursos`. Esa página lista recursos útiles (líneas de ayuda, guías, y publicaciones como el Informe 2026) desde donde se accede al informe.

## Cambios

### 1. Nueva página `src/pages/Resources.tsx` (ruta `/recursos`)

Página pública, mismo layout editorial que `Report2026.tsx` (header + main centrado + footer sobrio). Estructura:

- **Header** — reutiliza el header de la landing (logo · Volver).
- **Intro** — una línea: "Un lugar tranquilo para encontrar ayuda, lecturas y herramientas."
- **Sección "Líneas de ayuda"** — tarjetas con las líneas uruguayas que ya viven en `CrisisInfoOverlay.tsx` (Línea Vida 0800 0767, Salud Mental ASSE 0800 1920, Emergencias 911/105). Reutilizamos los mismos datos para mantener una sola fuente.
- **Sección "Publicaciones"** — tarjetas de lectura. Primera y única por ahora:
  - *Informe Cor ad Cor 2026 · Día Nacional de Prevención del Suicidio en Uruguay* → link a `/informe-2026`.
- **Sección "Herramientas dentro de Cor ad Cor"** — links suaves a `/dashboard/breathe`, `/dashboard/journal`, `/aura` (accesibles solo con sesión; si no hay sesión, empujan a `/login`).
- **Footer** — el mismo footer discreto del resto.

La página `/informe-2026` sigue existiendo y accesible; solo cambia cómo se llega a ella desde la landing.

### 2. Barra superior de la landing (`src/pages/Index.tsx`)

- Desktop nav: reemplazar el link `Informe` por `Recursos` (mismo estilo). Orden final: **Why · About · Recursos · Thanks · Listen · Login**.
- Menú móvil (`DropdownMenu`): reemplazar el item "Informe 2026" por "Recursos" apuntando a `/recursos`.
- El banner sutil bajo el hero que hoy linkea a `/informe-2026` pasa a linkear a `/recursos` con copy adaptado ("Recursos y publicaciones · líneas de ayuda, guías, Informe 2026"). Alternativa: eliminarlo del hero, ya que ahora vive en la barra. Prefiero **eliminarlo** para no duplicar entrada y mantener la landing limpia — confirmar en implementación.

### 3. Footer de la landing

En el `<nav>` del footer, reemplazar el link "Informe" por "Recursos" (`/recursos`). El resto (About, Why, Thanks, Privacy, Terms) queda igual.

### 4. Rutas (`src/App.tsx`)

- Añadir `<Route path="/recursos" element={<Resources />} />` (lazy import).
- Mantener `/informe-2026` y `/informe` como están (accesibles desde `/recursos`).

## Fuera de alcance

- No se cambian estilos globales ni tokens.
- No se modifica el contenido del Informe 2026.
- No se toca `CrisisInfoOverlay` (solo se reutilizan sus datos, replicados en la nueva página; si preferís que los extraiga a `src/data/help-lines.ts` para compartir, decilo).

## Detalles técnicos

Archivos afectados:
- `src/pages/Resources.tsx` — nuevo.
- `src/App.tsx` — nueva ruta lazy.
- `src/pages/Index.tsx` — nav desktop, dropdown móvil, footer, banner del hero.

Sin cambios de base de datos, sin edge functions, sin dependencias nuevas.
