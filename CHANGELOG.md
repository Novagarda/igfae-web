# Changelog

All notable changes to this project (plugin + theme) are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

The canonical version is in [`VERSION`](VERSION) at the repo root; plugin and theme WordPress headers stay in sync (see `tools/bump-version.sh`).

Only **released** versions appear below. When you cut prod, add a new `## [x.y.z] - YYYY-MM-DD` block at the top of the version list (no `[Unreleased]` section).

## [1.3.9] - 2026-12-16

### Fixed

- **Personnel directory search** *(plugin + theme)* — The shared `#igfae-search-form` AJAX helper added for agenda (`buildEventsFormData` in `igfae.js`) injected `igfae-type2=all` because it only looked for `[name="igfae-type2"]`, while the personnel page uses research-programme checkboxes `igfae-type2[]` with `ALL`. On PHP 8, `api_igfae_filter_personal` then called `implode()` on that string and the AJAX request failed with 500. Harden the personal filter endpoint (array vs scalar, `ALL`/`all`) and skip the events default when the form has `igfae-type2[]` checkboxes (`api.php`, `igfae.js`). Rebuild `assets/js/bundle.js` after deploy.

## [1.3.8] - 2026-12-16

### Added

- **Agenda calendar view** *(plugin + theme)* — Calendar layout on the agenda page with month navigation, day chips, and a detail panel; extended content-viewer event APIs and models; safer AJAX filtering for programme, type, and date constraints (`page-agenda.twig`, `events.js`, `_events.scss`).

### Changed

- **Agenda calendar UI** *(theme)* — Chip title/time alignment, right-edge text clipping, and blue-dark active chips when the desktop hover panel is open; mobile event card stays open while scrolling within the panel.
- **Footer logos on mobile** *(theme)* — Anniversary logo full width on small screens; adjusted mobile padding for the circles and large footer logo blocks (`footer.twig`, `_footer.scss`).

### Fixed

- **Agenda calendar after Swup navigation** *(theme)* — Preload calendar events on Swup `content:replace` (alongside the server-rendered list) via `igfaePrepararAxenda()`; ignore late AJAX responses if the calendar panel was replaced; avoid re-running the initial view switch when events are already loaded (`events.js`, `loader.js`).

## [1.3.7] - 2026-12-11

### Added

- **Publication abstracts** *(plugin + theme)* — IGFAE article `Abstract` is loaded in the article model and shown (escaped) below the journal name in the publications list item and in the detail overlay; list styling in `_utils.scss`.

### Changed

- **IGFAE DB blocks on profiles and taxonomy singles** *(theme)* — Remove project and publication blocks from person profiles (`template-persoa.php`). On research area and programme singles, drop project sections but keep publications; hide the projects nav anchor in `anclas.twig` where it no longer applies.
- **Experiment single pages** *(theme)* — Hide the projects section and nav anchor on experiment singles; publications remain visible (IGFAE database display request).

## [1.3.6] - 2026-12-04

### Added

- **Animated hero background (flexible pages)** *(theme)* — Page-level ACF `hero_bg` (*Configuracion páxina* / *Fondo cabecera*; option `blobs`) adds an eleven-blob header on default `page.twig` heroes. Soft ambient drift and GSAP crossfade between Progress Pride and trans flag palettes; honours `prefers-reduced-motion`. Reusable selector for future hero backgrounds. See `themes/igfae_nvgrd_prod/docs/fondo-cabecera.md`.

## [1.3.5] - 2026-11-18

### Fixed

- **Staff profile URLs** *(theme + plugin)* — Revert the 1.3.4 move of profiles to `/persoal/{slug}/{id}/`. That release 301’d working `/persoa/{slug}/{id}/` URLs onto a new rewrite that was not active in production, so every profile 404’d. Profiles stay on the existing `/persoa/` rewrite; missing personnel still 404; bare `/persoa/` still redirects to the staff listing.

## [1.3.4] - 2026-11-18

### Changed

- **Staff profile URLs** *(theme + plugin)* — Canonical profiles live at `/persoal/{slug}/{id}/` (under the staff listing page). Legacy `/persoa/{slug}/{id}/` (all WPML languages) returns a single 301 to the canonical URL when the person exists, or HTTP 404 via `igfae_render_404()` when not. Bare `/persoa/` indexes redirect to the staff listing (`pagina_de_personal`). Internal links from the personnel table and search use `igfae_personnel_profile_url()`. The legacy profile wrapper page is excluded from the Yoast sitemap (virtual profile URLs are not sitemap entries).
- **404 page layout** *(theme)* — Video overlay gradient; mobile/desktop flex spacing for status, copy, and credit; large 404 status on small screens; CTA hover limited to hover-capable devices; credit block inside the article (`404.twig`).

## [1.3.3] - 2026-11-13

### Added

- **404 page redesign** *(theme)* — New layout with optional background video, editable copy and CTA via **Opciones generales → Páxina 404** (ACF tab on group *Opcións*). `igfae_render_404()` (`lib/not-found.php`) centralises HTTP 404, `404.twig`, and `body.page-404` for WordPress 404 and missing staff profile URLs. Flex wrapper; footer visible.

## [1.3.2] - 2026-11-09

### Changed

- **María de Maeztu header logo** *(theme)* — `mm-igfae-1.svg` in `.header-excelencia` (`LogotipoM_Maeztu_IGFAE_act 2026` v5, `#1F32FF`).

### Fixed

- **Footer logos row** *(theme)* — `max-height: 5rem` on `.footer .logos` (Opciones) for mixed-width logos.

## [1.3.1] - 2026-10-27

### Changed

- **Pre deploy** — GitHub Actions also installs `tools/pre-pull-from-prod.sh` to `~/igfae-sync/` on pre (outside the web root; does not overwrite `pre-pull.env` or run the pull). Prod deploy unchanged.
- **Laptop prod→pre fallback** — Renamed `sync-prod-to-pre.sh` to `sync-prod-to-pre-from-local.sh`.
- **Laptop prod→local pull** — Renamed `pull-from-prod.sh` to `local-pull-from-prod.sh`.

### Fixed

- **Staff profile URLs (persoa)** *(theme)* — Missing IGFAE Viewer personnel IDs (former members, stale links) no longer fatal the profile template; respond with the theme 404. Bare `/persoa/` (and language variants) redirect to the staff listing page (`pagina_de_personal`) instead of hitting the profile template with an empty id.
- **Flexible page header with intro** *(theme)* — Long titles no longer overlap the intro on `medioalto` headers. Opt-in `cabecera-page` class (flexible pages and index templates with introduction) uses a dedicated grid layout on desktop: centered title, intro in flow at the bottom, `min-height` instead of fixed height. Title-to-intro spacing uses `--spacing-s-b` when an intro is present.
- **Pre DB import usermeta** — After remapping table prefix `wp_` → live prefix, copy `wp_capabilities` / `wp_user_roles` (and related keys) so WP-CLI and admin still see roles.

## [1.3.0] - 2026-10-27

### Added

- **Monorepo `igfae-web`** — Single repository for `igfae-content-viewer` and `igfae_nvgrd_prod`, with unified README and changelog.
- **`tools/` content-sync scripts** — Versioned prod→local (`pull-from-prod.sh`) and prod→pre (`pre-pull-from-prod.sh`, `sync-prod-to-pre.sh`) runbooks, plus `install-pre-sync.sh` to install the pre script outside the web root (`~/igfae-sync/`). Example env files (`usc.env.example`, `pre-pull.env.example`); real `tools/*.env` and SQL dumps stay gitignored.
- **Journal in publications list and modal** *(plugin + theme)* — Show `JournalRef` below the article title in list views and at the bottom of the article detail modal. Theme: generic `.list01-meta` styles.
- **Cookie consent enforcement** *(theme)* — `cookie-consent-head.twig` sets Google Consent Mode defaults (deny until choice). `cookie-consent-enforcement.twig` listens for `gdprCookiesEnabled`, syncs WP Consent API / `gtag`, purges non-essential cookies by category, activates `script[type="text/plain"][data-cookie-consent]`, and toggles `html` classes for analytics/marketing.
- **Cookie banner: reject + locales** *(theme)* — Extended inline `gdpr-cookie-notice` (bar + modal templates) with “reject non-essential” actions; Catalan (`ca`) copy; privacy policy link from `cookie_statement_url` (ACF or WP privacy page).
- **ACF Local JSON: Opcións** *(theme)* — Version `group_663b2069c02fe` (including `cookies_check`, `privacy_page`) for sync across environments.
- **Release tooling** — Root `VERSION` file and `tools/bump-version.sh` to keep plugin/theme headers aligned.

### Changed

- **README** — Environment checklist (local / pre / prod for code vs content), content-sync how-to pointing at `tools/`, prod release checklist, and trimmed prod deploy secrets detail (values live in GitHub, not git).
- **Cookie banner UI** *(theme)* — Reworked `_cookies.scss` for IGFAE layout and corporate blue; bar/modal z-index and responsive stacking.
- **Cookie notice loading** *(theme)* — Banner runs from `partials/cookie-notice.twig` only; removed unused `src/js/modules/cookies.js` and its import from `main.js` (old stub domain and dead init).
- **Timber context** *(theme)* — `igfae_privacy_policy_url()`; register `mytheme_timber_context` on both `timber_context` and `timber/context` for Timber 1.x / 2.x.

### Fixed

- **Publications fatal on empty or invalid dates** *(plugin)* — Guard `DateTime` creation and formatting in `publications-list-item.php` and `publications-list.php` so a missing or invalid `Date` no longer fatals the publications shortcode.
- **Event detail URLs returned HTTP 404** *(plugin)* — Virtual `/{type}/{id}` routes are not WP pages; core 404 broke Swup preloads. `pre_handle_404` + `status_header(200)` for valid event routes; shared `igfae_request_is_event_route()` helper.
