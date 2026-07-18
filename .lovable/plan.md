
# Informe: Día Nacional de Prevención del Suicidio (Uruguay)

Contexto: los tres PDFs cubren el mismo tema desde ángulos distintos. Voy a **fusionar** lo mejor de los tres en una sola página dentro de la app — no como archivo descargable, sino como una sección navegable e integrada al diseño de Cor ad Cor. Además, los recursos de ayuda (líneas telefónicas, señales de alerta, qué hacer) se propagan a los lugares del producto donde ya viven los "crisis resources".

## Qué toma de cada informe

- **`cor_ad_cor_dia_prevencion_suicidio_uruguay.pdf`** → esqueleto principal. Es el más limpio, mejor escrito y ya está pensado para Cor ad Cor. Aporta: marco legal (Ley 18.097), cifras 2025 (668 muertes, tasa 19,16), brecha de género, grupos etarios, factores de riesgo/protección, señales de alerta, rol del apoyo entre pares, qué hacer en crisis, líneas de ayuda.
- **`Uruguay_Suicide_Prevention_Day_Report.pdf`** → contexto sociológico y contraste epidemiológico. Aporta: la paradoja (bajan suicidios consumados, suben intentos → 6.140 IAE en 2025), la fractura territorial (interior aislado), la dimensión cultural (secularización, tabú de la melancolía), y el lema *Cor ad cor loquitur*.
- **`Prevención_del_suicidio_en_Uruguay_-_Informe_analítico.pdf`** → capa práctica. Aporta: los tres niveles de prevención (universal / selectiva / indicada), el protocolo post-IAE (48h / 7d / 30d), guiones sugeridos para voluntarios, directrices para medios (OMS), y una tabla ampliada de recursos (Contás Conmigo, ONGs, redes locales).

Lo que **descarto**: el diagrama Mermaid mal renderizado del PDF 3, el cronograma Gantt corrompido, las citas académicas tipo `【2†L136-L144】` (se limpian), y el contenido de "Intervención clínica" del PDF 1 que se acerca a consejo clínico (fuera del alcance de peer support).

## Cambios en la app

### 1. Nueva página `/informe-2026` (ruta pública)

Un artículo largo, tipografía editorial (usa `font-display` italic para títulos, `font-body` para cuerpo — igual que `Index.tsx` y `About.tsx`). Estructura:

```text
Hero
  Etiqueta:  "17 de julio · Día Nacional de Prevención del Suicidio"
  Título:    "Un panorama para entender, y para actuar."
  Subtítulo: contexto Ley 18.097, informe MSP 2026
  Banner rojizo/urgente con Línea Vida 0800 0767 / *0767 arriba del fold

Sección 1 — Qué se conmemora hoy
Sección 2 — Uruguay en el panorama regional (triplica promedio mundial)
Sección 3 — Las cifras oficiales 2025 (tabla + prosa)
              668 muertes · tasa 19,16 · más baja desde 2015
              La paradoja: bajan consumados, suben intentos (6.140 IAE)
Sección 4 — Diferencias por sexo y edad
              79%/21% en consumados; 72% mujeres en IAE
              Franjas: 80+ y 30-34 en mortalidad; 15-19 en intentos
Sección 5 — Factores de riesgo y factores protectores  (dos columnas)
Sección 6 — Señales de alerta   (con la nota: preguntar NO aumenta el riesgo)
Sección 7 — Qué hacer si vos, o alguien que conocés, está en riesgo
Sección 8 — El rol del apoyo entre pares  (Cor ad cor loquitur, límites del rol)
Sección 9 — Líneas de ayuda (bloque destacado, sticky en scroll móvil)
Fuentes    (MSP, OPS/OMS, Ley 18.097, UdelaR, prensa)
Disclaimer final
```

Componentes: se reutilizan `Header`/`Footer` del `Index.tsx` para consistencia. La tabla usa clases Tailwind actuales (`echo-paper`, `border-border/70`, `rounded-[var(--radius)]`).

### 2. Entrada visible en la landing

Agrego, entre `HeroSection` y `DualRoleSection` en `src/pages/Index.tsx`, una tira estrecha estilo "editorial banner" (no un popup):

```
● 17 de julio · Informe Cor ad Cor sobre el Día Nacional de Prevención del Suicidio en Uruguay →
```

Un solo enlace, discreto, coherente con el tono monástico. Sin urgencia visual agresiva.

### 3. Enlaces al informe en Footer

Agrego `Informe 2026` al `<nav>` del footer de la landing, junto a About / Why / Privacy / Terms.

### 4. Recursos de crisis: propagación al producto

El i18n ya tiene `chat.crisisResources` y `chat.crisisNotice` pero están vacíos de datos reales. Actualizo el componente `src/components/echo/chat/CrisisInfoOverlay.tsx` para que, cuando el idioma sea `es` o la ubicación implícita sea Uruguay, muestre:

- Línea Vida — 0800 0767 / *0767 (celular) — 24/7
- Línea de Apoyo Emocional MSP — 0800 1920
- Emergencias — 911 / 105

Los strings van a `src/locales/es.json` y `src/locales/en.json` (con fallback en inglés a "call your local crisis line"). Sin cambios de lógica de detección de crisis, solo el contenido del overlay.

### 5. i18n

Todo el copy del informe se agrega solo a `src/locales/es.json` bajo la clave `report2026.*`. Como la audiencia principal del informe es uruguaya, la página se renderiza en español independientemente del idioma UI seleccionado — con una notita en la parte superior en inglés diciendo "This report is presented in Spanish (Uruguay context)". Alternativa si preferís: traducirlo también a inglés — decime y lo hago.

### 6. Ruta y navegación

- Agregar `<Route path="/informe-2026" element={<Report2026 />} />` en `src/App.tsx`.
- Nuevo archivo `src/pages/Report2026.tsx`.
- Enlace en `Header` del landing bajo un item nuevo "Informe" (solo visible hasta fines de julio, o permanente — recomiendo permanente para SEO uruguayo).

## Archivos que se crean o modifican

Nuevos:
- `src/pages/Report2026.tsx`

Modificados:
- `src/App.tsx` (nueva ruta)
- `src/pages/Index.tsx` (banner + link en nav/footer)
- `src/components/echo/chat/CrisisInfoOverlay.tsx` (recursos Uruguay)
- `src/locales/es.json` y `src/locales/en.json` (keys `report2026.*`, `crisis.uruguay.*`)

## Fuera de alcance (a menos que lo pidas)

- No agrego PDF descargable — el pedido es explícitamente "no como archivo".
- No creo un sistema de "campañas / posts" reutilizable — es una página one-off por ahora.
- No modifico la lógica de `crisis-detector.ts`.
- No agrego imágenes de los PDFs; el diseño es tipográfico, coherente con el resto del sitio.

## Preguntas rápidas antes de construir

1. **Idioma del informe**: solo español (recomendado, audiencia UY), o también versión en inglés?
2. **Permanencia**: dejo el link visible siempre, o solo hasta el 31 de julio de 2026?
3. **Banner en landing**: sí quiero un banner sutil arriba, o preferís que solo aparezca en el footer/nav?
