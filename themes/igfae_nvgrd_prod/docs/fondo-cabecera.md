# Fondo animado na cabeceira (`hero_bg`)

Fondo de blobs para páxinas con plantilla por defecto (`page.twig`) e contido flexible. Deseño de referencia en Figma (Blob A / bandeira trans).

## Activación no CMS

1. Grupo ACF **Configuracion páxina** (`acf-json/group_6b11ab6734071.json`), ubicación: **Páxinas**.
2. Campo **`hero_bg`** (label: *Fondo cabeceira*), tipo select:
   - *(vacío)* — Sen fondo especial
   - `blobs` — Blobs (Pride / trans)
3. Tras cambiar o JSON no repo, sincronizar en **ACF → Grupos de campos**.
4. Engadir novos fondos: nova opción no select + rama en `views/page.twig` + partial/CSS/JS propios.

Instrucións do campo (admin): *Tipo de fondo do bloque do título. Exemplo: fondo animado (Progress Pride / trans).*

## Front-end

| Pieza | Ruta |
|-------|------|
| Integración plantilla | `views/page.twig` — `hero_bg`, clase `medioalto--{valor}`, include se `blobs` |
| Markup 11 blobs | `views/partials/blobs-hero.twig` |
| Estilos (estado A en CSS, móbil) | `src/scss/layouts/_blobs.scss` → import en `styles.scss` |
| Animación GSAP | `src/js/modules/blobs.js` |
| Swup (init / destroy) | `src/js/main.js` |
| Cabeceira global | `views/partials/brandtop.twig`, bloque `hero_header` en `base.twig` |

O JS só arrinca se existen **11** `.igfae-blob` dentro de `.medioalto--blobs`.

### Markup e z-index

- Contedor: `.medioalto.medioalto--blobs` (`position: relative`, `overflow: hidden`).
- Capa de blobs: `.igfae-blobs` → `.igfae-blobs-canvas` → 11× `.igfae-blob`.
- Título, intro e anclas: `z-index: 1` por riba do fondo.

### CSS

- Estado **reposo = Progress Pride (A)** definido en `nth-child` con variables `--w`, `--h`, `--x`, `--y`, `--r`, `--b`, `--c`, `--o`.
- **Deriva ambiental** (independente da bandeira): `--dx`, `--dy`, `--ds`, `--dr` no `transform` (non se animan `--x`/`--y`/`--r` do cambio A↔C).
- **Móbil** (`max-width: 575.98px`): máscara máis aberta, canvas escalado; blur ~72 % do desktop.

### JavaScript (`blobs.js`)

Dous sistemas en paralelo (só con `prefers-reduced-motion: no-preference`):

1. **Ciclo de bandeiras** A ↔ C (`STATE_C`), custom properties `--w` `--h` `--x` `--y` `--r` `--c` `--o` (sen `--b`). Bucle con timelines encadeados (`onComplete`), pausas `HOLD` e fundido `FADE` con stagger. Slots 8, 10 e 11 en C: só `opacity: 0`.
2. **Deriva**: tween infinito por blob con `repeatRefresh` (sen `yoyo`); blobs 1, 2 e 9: `--dx` só ≥ 0; en móbil, recorrido ao 50 %.

Constantes no topo do ficheiro:

```js
const HOLD = 3      // pausa en cada bandeira (s)
const FADE = 1.75   // duración do fundido A↔C (s)
```

Deriva: duración aleatoria 3,5–6 s, delay 0–1 s.

`gsap.matchMedia().revert()` en `destroy()` para Swup.

### Figma

- Blob A (estado inicial): nodo `6388-47181`
- Bandeira trans (estado C): nodo `6388-47477`
- Marco hero: ~1084×512 (cabecera + título)

## Estender o selector

Exemplo en `page.twig`:

```twig
{% if hero_bg == 'blobs' %}
  {% include 'partials/blobs-hero.twig' %}
{% elseif hero_bg == 'outro' %}
  {% include 'partials/hero-outro.twig' %}
{% endif %}
```

Clase do contedor: `medioalto--{{ hero_bg }}` para estilos específicos.