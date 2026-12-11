# SITE.md — Bookmark Health Master (BHM-PRO) Site Constitution

- **Production Origin**: `https://bhm.geoscore.help/`
- **Site Directory**: `d:\谷歌反重力空间\基本日常\landing-page\`
- **Product**: Bookmark Health Master (`BHM-PRO`) `v2.2.0` — Chrome Manifest V3 SidePanel Extension
- **Chrome Web Store ID**: `nomieaphhhhhikklfhmhhjcdgicaikgn`
- **Repository**: `https://github.com/qq136692547-cmyk/bookmark-health-master` (MIT open-core)
- **Publisher & Support**: `L.D. Studio` (`bhm@geoscore.help`)

---

## 1. Production Origin, Discovery & Infrastructure Endpoints

| Artifact | Path | Role & Contract |
| :--- | :--- | :--- |
| **Robots** | `landing-page/robots.txt` | Allows `/` and major AI crawlers (`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Google-Extended`, `ClaudeBot`, `Applebot-Extended`, `Amazonbot`, `cohere-ai`); disallows `/api/` and `/private-keys/`; points to `sitemap.xml` and `llms.txt`. |
| **Sitemap** | `landing-page/sitemap.xml` | Lists all 12 canonical URLs with `xhtml:link` alternates (`en`, `zh`, `x-default`) and `<lastmod>2026-12-02</lastmod>` synchronized with JSON-LD `dateModified` (`2026-12-02T18:45:00Z`). |
| **LLMs Summary** | `landing-page/llms.txt` | Concise markdown brief covering v2.2.0 architecture, pricing, comparison matrix, AI discovery JSON links, and all 12 routes. |
| **LLMs Full** | `landing-page/llms-full.txt` | Extended technical specification and architecture breakdown for LLM ingestion. |
| **AI Summary JSON** | `landing-page/ai/summary.json` | Machine-readable JSON summary (`version: "2.2.0"`, architecture, pricing, support contact). |
| **AI FAQ JSON** | `landing-page/ai/faq.json` | Structured JSON FAQ knowledge base (6 canonical Q&As). |
| **Headers & CSP** | `landing-page/_headers` | Strict security headers (`X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, HSTS, strict CSP with `font-src 'self' data: ...` — no external Google Fonts), plus immutable 1-year caching for `/assets/*`. |
| **Redirects** | `landing-page/_redirects` | Loop-free Cloudflare Pages 301 canonical redirects (`/index.html -> /`, `/home -> /`, `/guides -> /blog`, `/pricing -> /#pricing`, `/faq -> /#faq`); Cloudflare Pages Pretty URLs handle `/*.html -> /*` natively. |

---

## 2. 12-Page Canonical Route Inventory

| # | Canonical Route | Source File | Purpose & Required Sections |
| :--- | :--- | :--- | :--- |
| 1 | `/` | `index.html` | **Core Landing**: 5/7 Hero + `#heroSimulationBox` live telemetry sandbox (`1,248` simulated bookmarks, `#runHeroDemoBtn`, `#simPlaybookTabs`), 5-tab Feature Showcase (`#tab-doh`, `#tab-titans`, `#tab-ugc`, `#tab-undo`, `#tab-sidepanel`), Engineering Comparison Matrix, Security Architecture, 3-Tier Pricing + Single Wash footnote + `#license-lookup`, `#health-badge-generator`, FAQ Accordion, Compliance Footer. |
| 2 | `/blog` | `blog.html` | **Engineering Hub**: Overview pillars, 7 featured technical guide cards, visible `FAQPage` Q&As (2 items matching JSON-LD), official technical references (`RFC 8484`, `WebCrypto`, `MV3`). |
| 3 | `/privacy` | `privacy.html` | **Privacy Policy**: Single semantic `<h1>` with bilingual inner spans (`data-legal-mode` switcher: `简体中文` / `English` / `中英对照`). |
| 4 | `/terms` | `terms.html` | **Terms of Service**: Single semantic `<h1>` with bilingual inner spans (`data-legal-mode` switcher). |
| 5 | `/refund` | `refund.html` | **Refund Policy**: Single semantic `<h1>` with bilingual inner spans (`data-legal-mode` switcher) detailing 14-day 100% money-back guarantee. |
| 6 | `/clean-dead-chrome-bookmarks` | `clean-dead-chrome-bookmarks.html` | **SEO/GEO Guide 1**: Step-by-step 404 cleanup with dual-stage HEAD + Range-GET + Cloudflare `1.1.1.1` DoH verification and atomic rollback. |
| 7 | `/organize-developer-bookmarks` | `organize-developer-bookmarks.html` | **SEO/GEO Guide 2**: Deterministic local clustering across 16 Cloud & Dev Ecosystems, `loose_only` default scope, Protected Folder Whitelists, and Custom Domain Rules. |
| 8 | `/local-first-bookmark-manager` | `local-first-bookmark-manager.html` | **SEO/GEO Guide 3**: Zero-telemetry MV3 sandbox architecture, privacy threat model, and offline Ed25519 lifetime licensing. |
| 9 | `/export-backup-chrome-bookmarks` | `export-backup-chrome-bookmarks.html` | **SEO/GEO Guide 4**: Netscape HTML full exports, `chrome.storage.local` Sibling-Anchor MoveJournal, and 1-click lossless recovery. |
| 10 | `/raindrop-alternative-local-first` | `raindrop-alternative-local-first.html` | **SEO/GEO Guide 5**: Local-first comparison vs Raindrop.io (`$28/yr` cloud SaaS vs `$14.90` Lifetime Pro) + **3 visible `FAQPage` Q&As** matching JSON-LD. |
| 11 | `/fix-cloudflare-403-bookmark-checkers` | `fix-cloudflare-403-bookmark-checkers.html` | **SEO/GEO Guide 6**: Engineering breakdown of Cloudflare/Akamai 403/429 false positives and BHM-PRO's `Range: bytes=0-100` + `credentials: 'omit'` + RFC 8484 DoH pipeline + **3 visible `FAQPage` Q&As** matching JSON-LD. |
| 12 | `/chrome-bookmarks-for-developers` | `chrome-bookmarks-for-developers.html` | **SEO/GEO Guide 7**: Team blueprint for 16 Cloud & Dev Ecosystems, Auth-Gated Cloud Docs isolation (Notion, Figma, Google Docs, Lark/Feishu), and `$39` 5-Seat Team Pack + **3 visible `FAQPage` Q&As** matching JSON-LD. |
| 13 | `/best-chrome-bookmark-managers-2027` | `best-chrome-bookmark-managers-2027.html` | **BOFU Commercial Roundup**: 2027 side-by-side comparison of BHM-PRO, Raindrop.io, Pinboard, SuperSorter, and Chrome Built-In + **3 visible `FAQPage` Q&As** matching JSON-LD. |
| — | `404` (`noindex`) | `404.html` | **Non-Indexable Error Route**: Returns genuine HTTP `404` for unknown paths (eliminating soft-404 home fallback). |

### Meta Description & Heading Rules

- Every one of the 12 HTML pages MUST have a `<meta name="description" content="...">` strictly between **140 and 160 characters**.
- Every one of the 12 HTML pages MUST contain **exactly 1 `<h1>`** element in DOM (legal pages use `<span class="lang-en">` and `<span class="lang-zh">` inside one `<h1>`).
- Every page MUST declare `<link rel="alternate" hreflang="en" ...>`, `<link rel="alternate" hreflang="zh" ...>`, and `<link rel="alternate" hreflang="x-default" ...>`.

---

## 3. Shared Shell & Navigation Contract

All 12 HTML pages share the same structural shell:

1. **Scroll Progress**: `<div class="scroll-progress" aria-hidden="true"></div>` directly inside `<body>`.
2. **Sticky 64px `.navbar`**:
   - Brand lockup (`assets/icon-128.png` + `Bookmark Health Master` + `v2.2.0 · MV3` badge).
   - `.nav-links` (Features, Comparison, Pricing, Blog, FAQ; mobile drawer toggles `.nav-links.active` via `<button type="button" class="mobile-menu-btn" aria-label="Toggle Navigation" aria-expanded="false">`).
   - `.lang-switch-wrapper` (`data-lang="zh"` / `data-lang="en"` `.lang-chip` controls) on desktop + `.mobile-lang-item` inside `.nav-links` on `<=768px`.
   - GitHub MIT link + `Add to Chrome` primary CTA (`https://chromewebstore.google.com/detail/nomieaphhhhhikklfhmhhjcdgicaikgn`) wired to GA4 `click_cws_install`.
3. **Shared Scripts**:
   - All 12 pages load `i18n.js` and `app.js` with `defer`, unifying `setupMobileMenu()`, `setupFAQ()`, `setupLegalViewSwitcher()`, `setupGA4Tracking()`, spotlight pointer tracking, and bilingual `BHM_I18N_DICT` parity.
   - `i18n.js` `applyLanguage()` guards home metadata updates with `isHome` (`''`, `'/'`, `'/index.html'`, `endsWith('/index.html')`) and handles `isBlog`, `isPrivacy`, `isTerms`, `isRefund` separately so SEO guide `<title>` and `<meta name="description">` are never overwritten.
4. **Compliance Footer (`.footer`)**:
   - Links to `mailto:bhm@geoscore.help`, Chrome Web Store (`nomieaphhhhhikklfhmhhjcdgicaikgn`), GitHub MIT repository, Blog (`/blog`), Terms (`/terms`), Privacy (`/privacy`), and Refund (`/refund`), plus L.D. Studio copyright notice.

---

## 4. Analytics Isolation & Payment Architecture

### GA4 Host Isolation (All 12 Pages)

Every HTML page includes the exact `cookie_domain: 'none'` isolated GA4 snippet in `<head>`:

```html
<script async src="https://www.googletagmanager.com/gtag/js?id=G-E242MNXMRD"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('set', 'cookie_domain', 'none');
  gtag('js', new Date());
  gtag('config', 'G-E242MNXMRD', { cookie_domain: 'none' });
</script>
```

### Payment & License Lookup Architecture

- **Primary Gateway**: `PRIMARY_PAYMENT = 'gumroad'`
  - Gumroad script loads non-blocking on `index.html`: `<script src="https://gumroad.com/js/gumroad.js" defer></script>`
  - Checkout links:
    - Pro Lifetime (`$14.90` / `¥99`): `https://dengli.gumroad.com/l/bhm-pro-lifetime`
    - 5-Seat Team Pack (`$39` / `¥269`): `https://dengli.gumroad.com/l/bhm-pro-team`
    - 30-Day Single Wash (`$4.90` / `¥35`): `https://dengli.gumroad.com/l/bhm-pro-30day`
- **Lazy Paddle Loading**: `cdn.paddle.com/paddle/v2/paddle.js` is **omitted** from `index.html` `<head>`. `app.js` preserves `if (PRIMARY_PAYMENT === 'paddle') { initPaddle(); }`, and `initPaddle()` injects the Paddle script dynamically only if `PRIMARY_PAYMENT === 'paddle'`. Under `gumroad`, zero requests fire to `cdn.paddle.com` or ProfitWell.
- **License Lookup**: `#license-lookup` / `#license-lookup-form` queries `https://bhm-pro-license-worker.geo-score.workers.dev/license` with `escapeHtml` / `safe*` sanitization and `MAX_LOOKUP_RETRIES` guardrails.

---

## 5. Preserved DOM Hooks & JSON-LD Contracts

- **Hero Sandbox**: `#heroSimulationBox`, `#runHeroDemoBtn`, `#simScannedVal`, `#simDeadVal`, `#simEcoVal`, `#simShieldVal`, `#simTag2`..`#simTag5`, `#simCtaBox`, `#simPlaybookTabs`, `.sim-playbook-tab[data-sim-tab]`, `#sim-tab-dead`, `#sim-tab-eco`, `#sim-tab-docs`, `#simCwsInstallBtn`, `#simBuyLtdBtn`, `#simBuyTeamBtn`.
- **Feature Showcase Tabs**: `data-tab="tab-doh"`, `tab-titans`, `tab-ugc`, `tab-undo`, `tab-sidepanel` paired with `#tab-doh`, `#tab-titans`, `#tab-ugc`, `#tab-undo`, `#tab-sidepanel`.
- **Badge Generator**: `#health-badge-generator`, `#badgeScoreRange`, `#badgeScoreInput`, `#badgeDeadRange`, `#badgeDeadInput`, `#badgePreviewStage`, `#badgePreviewImg`, `#badgeFallbackSvg`, `#badgeMarkdownCode`, `#badgeHtmlCode`, `#copyBadgeMdBtn`, `#copyBadgeHtmlBtn`.
- **License Lookup**: `#license-lookup`, `#license-lookup-form`, `#lookup-order-id`, `#lookup-email`, `#lookup-result`.
- **JSON-LD Parity**: `index.html` maintains 5 JSON-LD blocks, `blog.html` maintains 6 JSON-LD blocks, `Organization` is `"BHM-PRO Core Architecture Team"`, and `dateModified` remains `2026-12-02T18:45:00Z` in sync with `sitemap.xml` `<lastmod>2026-12-02</lastmod>`.
- **i18n Lockstep**: `BHM_I18N_DICT.en` and `BHM_I18N_DICT.zh` maintain 100% key parity, and every static EN `[data-i18n]` / `[data-i18n-html]` in HTML matches `BHM_I18N_DICT.en` 100% without nested tags of the same tag name.

---

## 6. Factual Product Baseline & Prohibitions

### Factual Baseline (Single Source of Truth)

- **Version & Runtime**: `v2.2.0`, Chrome Manifest V3 SidePanel extension (`nomieaphhhhhikklfhmhhjcdgicaikgn`), MIT open-core.
- **Diagnostics**: Dual-stage HTTP `HEAD` + `Range: bytes=0-100` `GET` (`credentials: 'omit'`), Cloudflare `1.1.1.1` RFC 8484 DNS-over-HTTPS (`NXDOMAIN` verification), RFC 1918 private subnet & `/logout` shielding.
- **Organization & Rollback**: 16 Cloud & Dev Ecosystems clustering, `loose_only` safe default, Protected Folder Whitelists, Personal Custom Domain Rules, Auth-Gated Cloud Docs & Workspaces isolation (Notion, Figma, Google Docs/Sheets/Slides, Lark/Feishu), exact URL-preserving deduplication, Netscape HTML export + `chrome.storage.local` Sibling-Anchor MoveJournal.
- **Licensing & Pricing**:
  - **Free Diagnostic**: `$0` (unlimited scan & DoH audit, quarantine up to `10` items + `50` bonus via Health Report).
  - **30-Day Single Wash Pass**: `$4.90` / `¥35` (`500` dead link/duplicate quarantines + atomic undo).
  - **Pro Lifetime**: `$14.90` / `¥99` early bird (`$29` regular, `3 personal browsers`, offline Ed25519 via W3C Web Crypto API).
  - **Team / Power Pack**: `$39` / `¥269` (`5` independent offline Ed25519 keys, instant Gumroad VAT invoice).
  - **Guarantee**: 14-day 100% money-back guarantee via Gumroad; support at `bhm@geoscore.help` (`L.D. Studio`).

### Prohibited Claims, Versions & Paths

- **Banned Copy / Terms / Versions**: `8.8.8.8`, `bytes=0-0`, `1-byte`, `Docker`, `Vercel`, `Supabase`, `20 items`, `all personal Chrome browser profiles`, `IndexedDB`, `cryptographic delta`, `Rated 5.0`, `$9.90`, `$24.90`, `2.1.0`, `glassmorphic`, `磨砂玻璃`.
- **Forbidden Paths & Operations**: Never modify `geoscore.help`, `private-keys/`, `*.zip`, `landing-page/.wrangler/`, `SSPAI_DRAFT_BHM_PRO.md`, `GEMINI.md`, or `tests/audit_blog_ad_spy.py`; zero writes to `C:\`; never run `git push` or `wrangler pages deploy` without explicit user `"上线"` confirmation.
