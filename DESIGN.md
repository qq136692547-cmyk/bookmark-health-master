# DESIGN.md — Bookmark Health Master (BHM-PRO) Design Constitution

- **Direction**: Direction 1 — **Carbon Telemetry**
- **Reference Prototype**: `design-demos/direction-1-carbon-telemetry.html`
- **Target Production Surface**: `landing-page/` (`https://bhm.geoscore.help/`)
- **Product Baseline**: Bookmark Health Master (`BHM-PRO`) `v2.2.0` (Chrome MV3 SidePanel Extension)

---

## 1. Design Philosophy

**Carbon Telemetry** models the product website as an **engineer-grade dark diagnostic instrument panel**, rather than a decorative SaaS landing page.

1. **Flat Stepped Charcoal Surfaces**: Visual hierarchy comes from four deliberate luminance steps (`#080A0D` recessed, `#0B0D10` base, `#111419` panel, `#161B22` elevated) separated by crisp `1px` hairlines — never drop-shadow clouds or frosted glass blur.
2. **Telemetry Clarity Over Decoration**: High-contrast signal colors (`#10B981` Signal Emerald primary accent, `#EF4444` Dead, `#F59E0B` Warning/NXDOMAIN, `#38BDF8` Ecosystem/Info) are reserved for actionable CTAs and real diagnostic state chips.
3. **Tabular Precision**: Numeric telemetry counters, prices, and score badges use `JetBrains Mono` with `font-variant-numeric: tabular-nums` so live sandbox runs and interactive calculators never cause horizontal layout jitter.
4. **Zero-Friction Bilingual & Accessibility Discipline**: Full dark-scheme semantics (`color-scheme: dark`), explicit `:focus-visible` outlines (`2px solid var(--accent); outline-offset: 2px`), WCAG AA/AAA text contrast, and complete `prefers-reduced-motion` support.

---

## 2. Surface, Border & Selection Tokens (`:root`)

```css
:root {
  /* Surface Hierarchy */
  --bg-base: #0B0D10;       /* Primary page canvas */
  --bg-panel: #111419;      /* Cards, sandbox frame, showcase panels, sticky mobile nav */
  --bg-elevated: #161B22;   /* Metric cells, playbook drawer, elevated secondary buttons */
  --bg-recessed: #080A0D;   /* Instrument topbar, sim rows, table thead, code inputs */

  /* Structural Hairlines */
  --border-hairline: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.16);

  /* Typography Ink */
  --text-primary: #F3F5F8;
  --text-secondary: #9DA7B3;
  --text-muted: #6E7785;

  /* Brand Accent — Signal Emerald */
  --accent: #10B981;
  --accent-hover: #059669;
  --accent-ink: #04130D;
  --accent-tint: rgba(16, 185, 129, 0.12);
  --accent-border: rgba(16, 185, 129, 0.42);

  /* Semantic Diagnostic Chips */
  --sem-dead: #EF4444;
  --sem-dead-bg: rgba(239, 68, 68, 0.12);
  --sem-warn: #F59E0B;
  --sem-warn-bg: rgba(245, 158, 11, 0.12);
  --sem-info: #38BDF8;
  --sem-info-bg: rgba(56, 189, 248, 0.12);

  /* Typography Stacks */
  --font-display: 'Plus Jakarta Sans', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif;
  --font-body: 'IBM Plex Sans', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  /* Radius Scale */
  --r-chip: 2px;
  --r-ctrl: 4px;
  --r-panel: 8px;

  /* Motion Timing */
  --ease-ui: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-snappy: cubic-bezier(0.22, 1, 0.36, 1);
}

html {
  color-scheme: dark;
  scroll-behavior: smooth;
  scrollbar-color: #2A313C #0B0D10;
}

body {
  background-color: var(--bg-base);
  color: var(--text-primary);
  font-family: var(--font-body);
  font-size: 15px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

::selection {
  background: rgba(16, 185, 129, 0.28);
  color: #FFFFFF;
}
```

### Diagnostic Chip Palette

| State | Text Color | Background | Border |
| :--- | :--- | :--- | :--- |
| **Shielded / Ready / Success** | `#6EE7B7` | `var(--accent-tint)` (`rgba(16, 185, 129, 0.12)`) | `var(--accent-border)` (`rgba(16, 185, 129, 0.42)`) |
| **Dead / Error (`404` / `410`)** | `#FCA5A5` | `var(--sem-dead-bg)` (`rgba(239, 68, 68, 0.12)`) | `rgba(239, 68, 68, 0.35)` |
| **Warning / `NXDOMAIN`** | `#FCD34D` | `var(--sem-warn-bg)` (`rgba(245, 158, 11, 0.12)`) | `rgba(245, 158, 11, 0.35)` |
| **Ecosystem / Info** | `#7DD3FC` | `var(--sem-info-bg)` (`rgba(56, 189, 248, 0.12)`) | `rgba(56, 189, 248, 0.35)` |
| **Idle / Baseline** | `var(--text-muted)` (`#6E7785`) | `rgba(255, 255, 255, 0.04)` | `var(--border-hairline)` |

### CTA Contrast Rules

- **Primary CTA (`.btn-cws`, `.btn-primary`)**: Solid `var(--accent)` (`#10B981`) fill with high-contrast dark ink `var(--accent-ink)` (`#04130D`), hover `var(--accent-hover)` (`#059669`) with high-contrast `#FFFFFF` or `#04130D` ink.
- **Secondary CTA (`.btn-secondary`)**: `var(--bg-panel)` (`#111419`) surface, `var(--text-primary)` (`#F3F5F8`) ink, `1px solid var(--border-strong)`, hover `var(--bg-elevated)` (`#161B22`).
- **Focus Ring**: `outline: 2px solid var(--accent); outline-offset: 2px;` on `:focus-visible` for all buttons, links, inputs, and tab triggers.

---

## 3. Typography & Self-Hosted `@font-face` Architecture

### Font Stacks & Weights

| Role | Family Stack | Loaded Weights |
| :--- | :--- | :--- |
| **Display / Headings** | `'Plus Jakarta Sans', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif` | `600`, `700`, `800` |
| **Body / UI Copy** | `'IBM Plex Sans', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif` | `400`, `500`, `600` |
| **Telemetry / Code** | `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` | `400`, `500`, `600` |

### Tabular Numerals

Enforce `font-variant-numeric: tabular-nums;` across:
- `.tabular`
- `.sim-val` (sandbox telemetry counters)
- `.metric-val`
- `.plan-price` (pricing tables)
- `.badge-num-input` (health badge generator controls)

### Self-Hosted `.woff2` Architecture (Zero External Font Requests)

All 9 Latin `.woff2` files live under `landing-page/assets/fonts/` and are declared via `@font-face` in `landing-page/styles.css` (`font-display: swap; font-style: normal;`).

- `assets/fonts/plus-jakarta-sans-600.woff2` (`Plus Jakarta Sans`, 600)
- `assets/fonts/plus-jakarta-sans-700.woff2` (`Plus Jakarta Sans`, 700)
- `assets/fonts/plus-jakarta-sans-800.woff2` (`Plus Jakarta Sans`, 800)
- `assets/fonts/ibm-plex-sans-400.woff2` (`IBM Plex Sans`, 400)
- `assets/fonts/ibm-plex-sans-500.woff2` (`IBM Plex Sans`, 500)
- `assets/fonts/ibm-plex-sans-600.woff2` (`IBM Plex Sans`, 600)
- `assets/fonts/jetbrains-mono-400.woff2` (`JetBrains Mono`, 400)
- `assets/fonts/jetbrains-mono-500.woff2` (`JetBrains Mono`, 500)
- `assets/fonts/jetbrains-mono-600.woff2` (`JetBrains Mono`, 600)

**Architectural Rationale**:
1. Preserves strict CSP in `landing-page/_headers` (`font-src 'self' data: ...`) without opening `fonts.googleapis.com` or `fonts.gstatic.com`.
2. Zero visitor IP/User-Agent leakage to external font CDNs, matching BHM-PRO's privacy posture.
3. Leverages `/assets/*` immutable caching (`Cache-Control: public, max-age=31536000, immutable`) and guarantees deterministic offline/CN loading.
4. `Noto Sans SC` is not bundled as a multi-megabyte binary; CJK renders cleanly via local `'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei'` OS fallbacks.
5. Zero `<link href="https://fonts.googleapis.com/...">` or `fonts.gstatic.com` preconnects in any HTML file.

---

## 4. Radius Scale, Layout & Container Geometry

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--r-chip` | `2px` | Diagnostic chips, version tags, playbook list items |
| `--r-ctrl` | `4px` | Buttons, inputs, simulation rows, brand icon frame, language chips |
| `--r-panel` | `8px` | Pricing cards, sandbox container, showcase panels, comparison tables, legal/guide containers |

- **Primary Container (`.container`)**: `max-width: 1200px; margin: 0 auto; padding: 0 24px;` (`padding: 0 16px` at `<=768px`).
- **Narrow Reading Articles (`.legal-content`, `.guide-article`)**: `max-width: 920px` / `900px` for comfortable long-form line length.
- **Hero Split**: `5fr / 7fr` asymmetric grid on desktop (`>960px`), collapsing cleanly to `minmax(0, 1fr)` on tablet/mobile.
- **Navbar**: Sticky `64px` topbar with `1px solid var(--border-hairline)` bottom border and solid `var(--bg-base)` background.

---

## 5. Precision Micro-Motion Layer

1. **Cross-Document MPA View Transitions**:
   ```css
   @media (prefers-reduced-motion: no-preference) {
     @view-transition {
       navigation: auto;
     }
   }
   ```
2. **2px Fixed Top Scroll Progress Bar**:
   - Markup immediately inside `<body>` on all 12 HTML pages: `<div class="scroll-progress" aria-hidden="true"></div>`
   - Driven via CSS scroll timeline (`animation: progressGrow linear both; animation-timeline: scroll(root block);`) inside `@media (prefers-reduced-motion: no-preference)` and `@supports (animation-timeline: scroll())`.
3. **SEO-Safe Scroll Reveal (`.reveal-section`)**:
   - Starts at `opacity: 0.35; transform: translateY(14px);` and animates to `opacity: 1; transform: translateY(0);` inside `@media (prefers-reduced-motion: no-preference)` and `@supports ((animation-timeline: view()) and (animation-range: entry))`.
   - **Never** uses `opacity: 0` anywhere in `.reveal-section` or `@keyframes sectionReveal`, and **never** places `entry 0%` inside `@keyframes`.
   - Above-the-fold `.hero` omits `.reveal-section` so LCP renders immediately at full opacity.
4. **2D GPU Sliding Tab Indicator (`.tab-indicator`)**:
   - Used in `#simPlaybookTabs` and `.features-tabs-nav` (`position: relative;`).
   - Styled with `border-top: 0; border-bottom: 0; border-left: 0; border-right: 0;`, `height: 2px; width: 1px; background: var(--accent); transform-origin: left center; transition: transform 0.2s var(--ease-ui);`.
   - Positioned in `app.js` via `translate(x, y) scaleX(w)` on click, `resize`, `bhm-lang-changed`, and `#simCtaBox` reveal.
5. **Tactile Button Press**:
   - `:active { transform: scale(0.97); }` on `.btn`, `.btn-demo-run:not(:disabled)`, `.lang-chip`, and `.legal-view-btn`.
6. **`grid-template-rows` FAQ Accordion**:
   - `.faq-answer { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.24s var(--ease-ui); }`
   - `.faq-item.open .faq-answer { grid-template-rows: 1fr; }`
   - `.faq-answer-inner { overflow: hidden; }`
   - Zero `max-height` transitions in CSS or `style.maxHeight` in JS.
7. **Pointer Spotlight & Card Lift (`@media (hover: hover) and (pointer: fine)` only)**:
   - `.spotlight-panel::before` radial highlight (`420px circle at var(--mx, 50%) var(--my, 50%), rgba(16, 185, 129, 0.08), transparent 65%`) and `translateY(-2px)` lift on `.pricing-card.spotlight-panel:hover` and `.blog-card.spotlight-panel:hover`.
   - `app.js` binds `pointermove` to `.spotlight-panel` only when `window.matchMedia('(hover: hover) and (pointer: fine)').matches` succeeds.
8. **`prefers-reduced-motion: reduce` Override**:
   - Forces `scroll-behavior: auto`, hides `.scroll-progress`, sets `.reveal-section` to `opacity: 1 !important; transform: none !important; animation: none !important;`, and collapses all `animation-duration`, `animation-iteration-count`, and `transition-duration` to `0.01ms !important` / `1 !important`.

---

## 6. Anti-Slop Bans (Enforced Across All 12 HTML Pages, CSS & Client JS)

1. **ZERO UI Emojis**: No pictographs/emojis in HTML, CSS, or client JS. All functional icons use crisp `1.5px–2px` monochrome inline SVGs (`aria-hidden="true"`). Legal language switchers use text labels (`简体中文`, `English`, `中英对照`).
2. **ZERO `.ambient-glow` Blobs**: No radial gradient aura overlays in markup or CSS.
3. **ZERO Gradient Text**: No `background-clip: text` or `-webkit-text-fill-color: transparent` on headings or display spans.
4. **ZERO Decorative `backdrop-filter`**: No `backdrop-filter` or `-webkit-backdrop-filter` in `styles.css` or `app.js`; modal overlays use flat `rgba(8, 10, 13, 0.88)` CSS classes.
5. **ZERO Section Eyebrows / Kickers**: No `.section-tag` pill kickers above section titles.
6. **ZERO `infinite` CSS Animations**: No `@keyframes ... infinite`; status LEDs (`.status-led` / `.live-dot`) are static solid `#10B981`.
7. **ZERO `transition: all`**: Every CSS transition specifies explicit properties only.
8. **ZERO `max-height` Transitions**: Replaced entirely by `grid-template-rows: 0fr -> 1fr`.
9. **ZERO Inline `style="..."` Attributes**: No static or escaped `style="..."` in HTML or JS-generated markup; state changes use CSS classes (`.is-copied`, `.is-visible`, `.hidden`, `.open`, `.active`, `.bhm-modal-card`, etc.). Runtime CSS variable updates (`--mx`, `--my`) on `pointermove` and `.tab-indicator` transform positioning are the only permitted JS style property assignments.
