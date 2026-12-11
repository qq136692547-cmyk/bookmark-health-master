const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const LANDING_DIR = path.join(ROOT, 'landing-page');

const HTML_FILES = [
  'index.html',
  'blog.html',
  'privacy.html',
  'terms.html',
  'refund.html',
  'clean-dead-chrome-bookmarks.html',
  'organize-developer-bookmarks.html',
  'local-first-bookmark-manager.html',
  'export-backup-chrome-bookmarks.html',
  'raindrop-alternative-local-first.html',
  'fix-cloudflare-403-bookmark-checkers.html',
  'chrome-bookmarks-for-developers.html',
  'best-chrome-bookmark-managers-2027.html'
];

const GUIDE_FILES = [
  'clean-dead-chrome-bookmarks.html',
  'organize-developer-bookmarks.html',
  'local-first-bookmark-manager.html',
  'export-backup-chrome-bookmarks.html',
  'raindrop-alternative-local-first.html',
  'fix-cloudflare-403-bookmark-checkers.html',
  'chrome-bookmarks-for-developers.html',
  'best-chrome-bookmark-managers-2027.html'
];

const FAQ_PAGES = [
  'blog.html',
  'chrome-bookmarks-for-developers.html',
  'fix-cloudflare-403-bookmark-checkers.html',
  'raindrop-alternative-local-first.html',
  'best-chrome-bookmark-managers-2027.html'
];

const LEGAL_FILES = ['privacy.html', 'terms.html', 'refund.html'];

const REQUIRED_FONTS = [
  'plus-jakarta-sans-600.woff2',
  'plus-jakarta-sans-700.woff2',
  'plus-jakarta-sans-800.woff2',
  'ibm-plex-sans-400.woff2',
  'ibm-plex-sans-500.woff2',
  'ibm-plex-sans-600.woff2',
  'jetbrains-mono-400.woff2',
  'jetbrains-mono-500.woff2',
  'jetbrains-mono-600.woff2'
];

function readText(filePath) {
  assert(fs.existsSync(filePath), `Missing file: ${path.relative(ROOT, filePath)}`);
  return fs.readFileSync(filePath, 'utf8');
}

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function extractBalancedBlocks(source, startRegex) {
  const blocks = [];
  const regex = new RegExp(startRegex.source, startRegex.flags.includes('g') ? startRegex.flags : startRegex.flags + 'g');
  let match;
  while ((match = regex.exec(source)) !== null) {
    const openBraceIdx = source.indexOf('{', match.index);
    if (openBraceIdx === -1) continue;
    let depth = 0;
    let endIdx = -1;
    for (let i = openBraceIdx; i < source.length; i++) {
      const ch = source[i];
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }
    if (endIdx !== -1) {
      blocks.push({
        header: source.slice(match.index, openBraceIdx).trim(),
        body: source.slice(openBraceIdx + 1, endIdx),
        start: match.index,
        end: endIdx + 1
      });
      regex.lastIndex = endIdx + 1;
    }
  }
  return blocks;
}

function decodeBasicEntities(str) {
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&nbsp;/g, ' ');
}

function normalizeVisibleText(html) {
  return decodeBasicEntities(
    String(html)
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<\/?(?:p|div|h[1-6]|li|br|section|article|header|footer|button|summary|details|ul|ol|tr|td|th|dt|dd)\b[^>]*>/gi, ' ')
      .replace(/<[^>]+>/g, '')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function collectFaqPages(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    for (const item of node) collectFaqPages(item, out);
    return out;
  }
  const t = node['@type'];
  if (t === 'FAQPage' || (Array.isArray(t) && t.includes('FAQPage'))) {
    out.push(node);
  }
  for (const val of Object.values(node)) {
    if (val && typeof val === 'object') collectFaqPages(val, out);
  }
  return out;
}

function hasStrictGa4HostIsolation(htmlBody) {
  const withoutHtmlComments = String(htmlBody).replace(/<!--[\s\S]*?-->/g, '');
  const scriptBlocks = [];
  for (const m of withoutHtmlComments.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1] || '';
    if (/type\s*=\s*["']application\/ld\+json["']/i.test(attrs)) continue;
    scriptBlocks.push(m[2]);
  }
  const scriptsText = scriptBlocks.join('\n');

  const gaSetIdx = scriptsText.search(/gtag\(\s*['"]set['"]\s*,\s*['"]cookie_domain['"]\s*,\s*['"]none['"]\s*\)/);
  const gaJsIdx = scriptsText.search(/gtag\(\s*['"]js['"]\s*,\s*new Date\(\)\s*\)/);
  if (gaSetIdx === -1 || gaJsIdx === -1 || gaSetIdx >= gaJsIdx) {
    return false;
  }

  const configCalls = [...scriptsText.matchAll(/gtag\(\s*['"]config['"]\s*,\s*['"]G-E242MNXMRD['"]([\s\S]*?)\)/g)];
  if (configCalls.length === 0) {
    return false;
  }
  const scopedOptRegex = /^\s*,\s*\{\s*(?:['"]cookie_domain['"]|cookie_domain)\s*:\s*['"]none['"]\s*\}\s*$/;
  if (!configCalls.every(m => scopedOptRegex.test(m[1]))) {
    return false;
  }

  const cookieDomainProps = [...scriptsText.matchAll(/(?:['"]cookie_domain['"]|cookie_domain)\s*[,:]\s*['"]([^'"]+)['"]/g)];
  if (cookieDomainProps.length === 0 || !cookieDomainProps.every(m => m[1] === 'none')) {
    return false;
  }

  return true;
}

function getMetaDescription(html) {
  const metaTags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of metaTags) {
    if (/\bname\s*=\s*(?:"description"|'description')/i.test(tag)) {
      const m = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      if (m) return m[1] !== undefined ? m[1] : m[2];
    }
  }
  return null;
}

console.log('================================================================');
console.log('   BHM-PRO REDESIGN CONTRACT & COMPLIANCE TEST SUITE (M5)');
console.log('================================================================');

const discoveredHtml = fs.readdirSync(LANDING_DIR).filter(f => f.endsWith('.html') && f !== '404.html').sort();
assert.deepStrictEqual(
  discoveredHtml,
  [...HTML_FILES].sort(),
  `Expected exact ${HTML_FILES.length} indexable HTML pages in landing-page/, found: ${discoveredHtml.join(', ')}`
);
const error404Html = readText(path.join(LANDING_DIR, '404.html'));
assert(/noindex/i.test(error404Html), '404.html must include noindex robots meta tag');

const htmlContents = {};
for (const file of HTML_FILES) {
  htmlContents[file] = readText(path.join(LANDING_DIR, file));
}
const stylesCss = readText(path.join(LANDING_DIR, 'styles.css'));
const cleanCss = stripCssComments(stylesCss);
const appJs = readText(path.join(LANDING_DIR, 'app.js'));
const i18nJs = readText(path.join(LANDING_DIR, 'i18n.js'));

let passed = 0;
let failed = 0;

function runCheck(num, title, fn) {
  try {
    fn();
    console.log(`  ✓ [CHECK ${String(num).padStart(2, '0')}] ${title}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ [CHECK ${String(num).padStart(2, '0')}] ${title}`);
    console.error(`      ${err.message}`);
    failed++;
  }
}

// 1. DESIGN.md and SITE.md exist at repo root with Direction 1 tokens and all 12 routes
runCheck(1, 'DESIGN.md and SITE.md exist with Direction 1 tokens and all 12 routes', () => {
  const designMd = readText(path.join(ROOT, 'DESIGN.md'));
  const siteMd = readText(path.join(ROOT, 'SITE.md'));

  const requiredTokens = ['#0b0d10', '#111419', '#161b22', '#080a0d', '#10b981'];
  const designLower = designMd.toLowerCase();
  for (const tok of requiredTokens) {
    assert(designLower.includes(tok), `DESIGN.md missing Direction 1 token ${tok}`);
  }
  assert(
    /carbon telemetry/i.test(designMd) && /direction\s*1/i.test(designMd),
    'DESIGN.md must document Direction 1 (Carbon Telemetry)'
  );

  assert(siteMd.includes('https://bhm.geoscore.help/'), 'SITE.md missing production origin https://bhm.geoscore.help/');
  const requiredRoutes = [
    { label: 'index.html or /', test: s => /\bindex\.html\b/.test(s) && /(?:^|\s|`|\/)\/(?:\s|`|\))/.test(s) },
    { label: '/blog', test: s => /\/blog\b|blog\.html/.test(s) },
    { label: '/privacy', test: s => /\/privacy\b|privacy\.html/.test(s) },
    { label: '/terms', test: s => /\/terms\b|terms\.html/.test(s) },
    { label: '/refund', test: s => /\/refund\b|refund\.html/.test(s) },
    ...GUIDE_FILES.map(f => {
      const slug = f.replace(/\.html$/, '');
      return { label: `/${slug}`, test: s => new RegExp(`/${slug}\\b|${slug}\\.html`).test(s) };
    })
  ];
  for (const r of requiredRoutes) {
    assert(r.test(siteMd), `SITE.md missing route documentation for ${r.label}`);
  }
});

// 2. Self-hosted .woff2 fonts, zero Google Fonts, valid _redirects, strict _headers CSP
runCheck(2, '9 self-hosted .woff2 fonts (wOF2, >5KB, @font-face), zero Google Fonts, valid _redirects, strict _headers', () => {
  const fontsDir = path.join(LANDING_DIR, 'assets', 'fonts');
  assert(fs.existsSync(fontsDir), 'Missing directory landing-page/assets/fonts/');

  const fontFaceBlocks = extractBalancedBlocks(cleanCss, /@font-face\s*\{/g);
  assert(fontFaceBlocks.length >= 9, `Expected >= 9 @font-face blocks in styles.css, found ${fontFaceBlocks.length}`);
  const fontFaceBody = fontFaceBlocks.map(b => b.body).join('\n');

  for (const fontName of REQUIRED_FONTS) {
    const fontPath = path.join(fontsDir, fontName);
    assert(fs.existsSync(fontPath), `Missing font file: landing-page/assets/fonts/${fontName}`);
    const buf = fs.readFileSync(fontPath);
    assert(buf.length > 5000, `Font ${fontName} too small (${buf.length} bytes, expected > 5000)`);
    const magic = buf.subarray(0, 4).toString('ascii');
    assert.strictEqual(magic, 'wOF2', `Font ${fontName} invalid magic bytes: ${JSON.stringify(magic)}`);
    assert(
      fontFaceBody.includes(`assets/fonts/${fontName}`),
      `styles.css @font-face missing reference to assets/fonts/${fontName}`
    );
  }

  for (const file of HTML_FILES) {
    assert(!/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(htmlContents[file]), `${file} references external Google Fonts`);
  }
  assert(!/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(stylesCss), 'styles.css references external Google Fonts');

  const redirectsText = readText(path.join(LANDING_DIR, '_redirects'));
  const redirectLines = redirectsText
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0 && !l.startsWith('#'));
  assert(redirectLines.length > 0, 'landing-page/_redirects must contain at least one redirect rule');

  const srcSet = new Set();
  const edges = new Map();
  for (const line of redirectLines) {
    const m = line.match(/^(\S+)\s+(\S+)\s+(301|302|308)$/);
    assert(m, `Invalid _redirects syntax: ${line}`);
    const [, src, dest] = m;
    assert.notStrictEqual(src, dest, `Self-looping _redirects rule: ${line}`);
    assert(!/\*/.test(src) || !/\*/.test(dest), `Wildcard loop risk in _redirects rule: ${line}`);
    assert(!srcSet.has(src), `Duplicate _redirects source: ${src}`);
    srcSet.add(src);
    edges.set(src, dest);
  }
  for (const [src, dest] of edges.entries()) {
    const destPath = dest.split('#')[0];
    assert(!edges.has(destPath) || edges.get(destPath) !== src, `2-step redirect loop detected for ${src} -> ${dest}`);
  }

  const headersText = readText(path.join(LANDING_DIR, '_headers'));
  const cspMatch = headersText.match(/Content-Security-Policy:\s*(.+)/i);
  assert(cspMatch, '_headers missing Content-Security-Policy header');
  const csp = cspMatch[1];
  assert(/default-src\s+'self'/.test(csp), "_headers CSP must enforce default-src 'self'");
  assert(!/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(csp), '_headers CSP must NOT whitelist external Google Fonts');
  assert(/font-src\s+'self'\s+data:/.test(csp), "_headers CSP font-src must stay strict ('self' data:)");
  assert(/object-src\s+'none'/.test(csp), "_headers CSP must include object-src 'none'");
  assert(/base-uri\s+'self'/.test(csp), "_headers CSP must include base-uri 'self'");
  assert(/Cache-Control:\s*public,\s*max-age=31536000,\s*immutable/i.test(headersText), '_headers missing immutable /assets/* caching');
});

// 3. Zero UI emojis/pictographs and zero static/escaped inline style="..."
runCheck(3, 'Zero UI emojis/pictographs and zero inline style="..." across HTML, CSS, app.js, i18n.js', () => {
  const emojiRe = /[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{23F0}-\u{23FF}\u25B6\uFE0F]/u;
  const inlineStyleRe = /\bstyle\s*=\s*\\?["']/;

  const targets = [
    ...HTML_FILES.map(f => ({ name: f, text: htmlContents[f] })),
    { name: '404.html', text: error404Html },
    { name: 'styles.css', text: stylesCss },
    { name: 'app.js', text: appJs },
    { name: 'i18n.js', text: i18nJs }
  ];

  for (const t of targets) {
    const em = t.text.match(emojiRe);
    assert(!em, `Found UI emoji/pictograph ${JSON.stringify(em && em[0])} in ${t.name}`);
    const sm = t.text.match(inlineStyleRe);
    assert(!sm, `Found inline style attribute (${sm && sm[0]}) in ${t.name}`);
  }
});

// 4. Zero banned visual/CSS patterns (scoped precision)
runCheck(4, 'Zero banned visual/CSS patterns (.ambient-glow, backdrop-filter, background-clip: text, section-tag, transition: all, style.maxHeight, infinite, max-height, @keyframes opacity:0 / entry 0%)', () => {
  const filesToScan = [
    ...HTML_FILES.map(f => ({ name: f, text: htmlContents[f] })),
    { name: 'styles.css', text: cleanCss },
    { name: 'app.js', text: appJs }
  ];

  for (const f of filesToScan) {
    assert(!/\.ambient-glow\b|\bambient-glow\b/.test(f.text), `Found ambient-glow in ${f.name}`);
    assert(!/(?:-webkit-)?backdrop-filter\b/i.test(f.text), `Found backdrop-filter in ${f.name}`);
    assert(!/(?:-webkit-)?background-clip\s*:\s*text\b/i.test(f.text), `Found background-clip: text in ${f.name}`);
    assert(!/\bsection-tag\b/.test(f.text), `Found section-tag in ${f.name}`);
    assert(!/\btransition\s*:\s*all\b/i.test(f.text), `Found transition: all in ${f.name}`);
  }

  assert(!/backdropFilter\b/.test(appJs), 'Found style.backdropFilter in app.js');
  assert(!/\bstyle\s*\.\s*maxHeight\b/.test(appJs), 'Found style.maxHeight in app.js');
  for (const file of HTML_FILES) {
    assert(!/\bstyle\s*\.\s*maxHeight\b/.test(htmlContents[file]), `Found style.maxHeight in ${file}`);
  }

  assert(
    !/\banimation(?:-iteration-count)?\s*:[^;{}]*\binfinite\b/i.test(cleanCss),
    'Found infinite inside CSS animation declaration in styles.css'
  );

  assert(
    !/\btransition(?:-property)?\s*:[^;{}]*\bmax-height\b/i.test(cleanCss),
    'Found max-height inside CSS transition declaration in styles.css'
  );

  const faqAnswerBlocks = extractBalancedBlocks(cleanCss, /\.faq-answer\b[^{]*\{/g);
  assert(faqAnswerBlocks.length > 0, 'Missing .faq-answer rule in styles.css');
  for (const blk of faqAnswerBlocks) {
    assert(!/\bmax-height\b/i.test(blk.body), 'Found max-height inside .faq-answer CSS rule');
  }

  const keyframeBlocks = extractBalancedBlocks(cleanCss, /@keyframes\s+[^{]+\{/gi);
  for (const kf of keyframeBlocks) {
    assert(
      !/\bopacity\s*:\s*0+(?:\.0+)?\s*(?=[;}])/i.test(kf.body),
      `Found opacity: 0 inside @keyframes (${kf.header})`
    );
    assert(
      !/\bentry\s+0%/i.test(kf.body),
      `Found entry 0% inside @keyframes (${kf.header})`
    );
  }
});

// 5. Direction 1 micro-motion present in styles.css
runCheck(5, 'Direction 1 micro-motion present in styles.css', () => {
  assert(/@view-transition\b/.test(cleanCss), 'styles.css missing @view-transition');
  assert(/\.scroll-progress\b/.test(cleanCss), 'styles.css missing .scroll-progress');
  assert(/animation-timeline\s*:\s*scroll\(\s*root\s+block\s*\)/.test(cleanCss), 'styles.css missing animation-timeline: scroll(root block)');
  assert(/\.reveal-section\b/.test(cleanCss), 'styles.css missing .reveal-section');
  assert(/\bopacity\s*:\s*0\.35\b/.test(cleanCss), 'styles.css missing opacity: 0.35 for SEO-safe reveal');

  const tabIndicatorBlocks = extractBalancedBlocks(cleanCss, /\.tab-indicator\s*\{/g);
  assert(tabIndicatorBlocks.length > 0, 'styles.css missing .tab-indicator rule');
  const tabIndBody = tabIndicatorBlocks.map(b => b.body).join('\n');
  assert(/border-left\s*:\s*0\b/.test(tabIndBody), '.tab-indicator missing border-left: 0');
  assert(/border-right\s*:\s*0\b/.test(tabIndBody), '.tab-indicator missing border-right: 0');

  assert(/grid-template-rows\s*:\s*1fr\b/.test(cleanCss), 'styles.css missing grid-template-rows: 1fr');
  assert(/@media\s*\(\s*hover\s*:\s*hover\s*\)\s*and\s*\(\s*pointer\s*:\s*fine\s*\)/.test(cleanCss), 'styles.css missing @media (hover: hover) and (pointer: fine)');
  assert(/@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/.test(cleanCss), 'styles.css missing @media (prefers-reduced-motion: reduce)');
});

// 6. All 12 HTML pages have <meta name="description" content="..."> with length 140..160
runCheck(6, 'All 12 HTML pages have <meta name="description"> with length 140..160', () => {
  for (const file of HTML_FILES) {
    const desc = getMetaDescription(htmlContents[file]);
    assert(desc !== null, `${file} missing <meta name="description">`);
    assert(
      desc.length >= 140 && desc.length <= 160,
      `${file} meta description length is ${desc.length} (expected 140..160): ${JSON.stringify(desc)}`
    );
  }
});

// 7. FAQPage JSON-LD Q&As visibly rendered in <body> on 4 FAQ pages
runCheck(7, 'FAQPage JSON-LD Questions and Answers appear in visible HTML <body> on 4 FAQ pages', () => {
  for (const file of FAQ_PAGES) {
    const html = htmlContents[file];
    const ldScripts = [...html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    assert(ldScripts.length > 0, `${file} has no JSON-LD blocks`);

    const faqPages = [];
    for (const m of ldScripts) {
      const parsed = JSON.parse(m[1]);
      collectFaqPages(parsed, faqPages);
    }
    assert(faqPages.length > 0, `${file} missing @type: "FAQPage" in JSON-LD`);

    const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
    assert(bodyMatch, `${file} missing <body> element`);
    const visibleBody = normalizeVisibleText(bodyMatch[1]);

    let questionCount = 0;
    for (const faq of faqPages) {
      assert(Array.isArray(faq.mainEntity) && faq.mainEntity.length > 0, `${file} FAQPage.mainEntity empty`);
      for (const q of faq.mainEntity) {
        questionCount++;
        const qName = normalizeVisibleText(q.name || '');
        const aText = normalizeVisibleText((q.acceptedAnswer && q.acceptedAnswer.text) || '');
        assert(qName.length > 0, `${file} FAQ Question.name is empty`);
        assert(aText.length > 0, `${file} FAQ acceptedAnswer.text is empty`);
        assert(
          visibleBody.includes(qName),
          `${file} visible <body> missing FAQ Question: ${JSON.stringify(qName)}`
        );
        assert(
          visibleBody.includes(aText),
          `${file} visible <body> missing FAQ Answer: ${JSON.stringify(aText)}`
        );
      }
    }
    assert(questionCount > 0, `${file} has zero FAQ questions`);
  }
});

// 8. All 12 HTML pages have single <h1> and legal pages preserve data-legal-mode
runCheck(8, 'All 12 HTML pages have exactly 1 <h1> and legal pages preserve data-legal-mode', () => {
  for (const file of HTML_FILES) {
    const withoutComments = htmlContents[file].replace(/<!--[\s\S]*?-->/g, '');
    const h1Matches = withoutComments.match(/<h1(?:\s|>)/gi) || [];
    assert.strictEqual(
      h1Matches.length,
      1,
      `${file} expected exactly 1 <h1> element, found ${h1Matches.length}`
    );
  }
  for (const file of LEGAL_FILES) {
    assert(
      /\bdata-legal-mode\b/.test(htmlContents[file]),
      `${file} must preserve data-legal-mode attribute/hook`
    );
  }
});

// 9. All 7 SEO guide pages contain unified nav/lang/scripts/hreflang/GA4
runCheck(9, 'All 7 SEO guide pages include .mobile-menu-btn, .lang-switch-wrapper, .lang-chip, i18n.js, app.js, hreflang (en/zh/x-default), strict GA4', () => {
  for (const file of GUIDE_FILES) {
    const html = htmlContents[file];
    assert(/\bmobile-menu-btn\b/.test(html), `${file} missing .mobile-menu-btn`);
    assert(/\blang-switch-wrapper\b/.test(html), `${file} missing .lang-switch-wrapper`);
    assert(/\blang-chip\b/.test(html), `${file} missing .lang-chip`);
    assert(/<script\b[^>]*\bsrc\s*=\s*["']i18n\.js["']/i.test(html), `${file} missing <script src="i18n.js">`);
    assert(/<script\b[^>]*\bsrc\s*=\s*["']app\.js["']/i.test(html), `${file} missing <script src="app.js">`);
    assert(/hreflang\s*=\s*["']en["']/i.test(html), `${file} missing hreflang="en"`);
    assert(/hreflang\s*=\s*["']zh["']/i.test(html), `${file} missing hreflang="zh"`);
    assert(/hreflang\s*=\s*["']x-default["']/i.test(html), `${file} missing hreflang="x-default"`);
    assert(hasStrictGa4HostIsolation(html), `${file} failed strict GA4 cookie_domain: 'none' isolation check`);
  }
});

// 10. Script loading (no cdn.paddle.com in <head>, defer gumroad.js, lazy initPaddle) & zero banned terms
runCheck(10, 'Script loading (no cdn.paddle.com in <head>, defer gumroad.js, lazy initPaddle) & zero banned terms across landing-page/', () => {
  const indexHtml = htmlContents['index.html'];
  const headMatch = indexHtml.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
  assert(headMatch, 'index.html missing <head>');
  assert(!/cdn\.paddle\.com/i.test(headMatch[1]), 'index.html <head> must NOT contain cdn.paddle.com');

  const gumroadTagMatch = indexHtml.match(/<script\b[^>]*\bsrc\s*=\s*["']https:\/\/gumroad\.com\/js\/gumroad\.js["'][^>]*>/i);
  assert(gumroadTagMatch, 'index.html missing gumroad.js script tag');
  assert(/\bdefer\b/i.test(gumroadTagMatch[0]), 'index.html gumroad.js script tag must have defer attribute');

  const initPaddleBlocks = extractBalancedBlocks(appJs, /function\s+initPaddle\s*\([^)]*\)\s*\{/g);
  assert.strictEqual(initPaddleBlocks.length, 1, `Expected 1 initPaddle() definition in app.js, found ${initPaddleBlocks.length}`);
  const initPaddleBlock = initPaddleBlocks[0];
  assert(
    /cdn\.paddle\.com\/paddle\/v2\/paddle\.js/i.test(initPaddleBlock.body),
    'app.js initPaddle() must lazily inject https://cdn.paddle.com/paddle/v2/paddle.js'
  );
  const appJsOutsideInitPaddle = appJs.slice(0, initPaddleBlock.start) + appJs.slice(initPaddleBlock.end);
  assert(
    !/cdn\.paddle\.com/i.test(appJsOutsideInitPaddle),
    'app.js must NOT reference cdn.paddle.com outside initPaddle()'
  );

  const bannedChecks = [
    { label: 'glassmorphic', re: /glassmorphic/i },
    { label: '磨砂玻璃', re: /磨砂玻璃/ },
    { label: '8.8.8.8', re: /8\.8\.8\.8/ },
    { label: 'bytes=0-0', re: /bytes=0-0/i },
    { label: '1-byte', re: /1-byte/i },
    { label: 'Docker', re: /\bDocker\b/i },
    { label: 'Vercel', re: /\bVercel\b/i },
    { label: 'Supabase', re: /\bSupabase\b/i },
    { label: '20 items', re: /\b20 items\b/i },
    { label: 'all personal Chrome browser profiles', re: /all personal Chrome browser profiles/i },
    { label: 'IndexedDB', re: /\bIndexedDB\b/i },
    { label: 'cryptographic delta', re: /cryptographic delta/i },
    { label: 'Rated 5.0', re: /Rated 5\.0/i },
    { label: '$9.90', re: /\$9\.90/ },
    { label: '$24.90', re: /\$24\.90/ },
    { label: '2.1.0', re: /\b2\.1\.0\b/ }
  ];

  const scanTargets = [
    ...HTML_FILES.map(f => ({ name: f, text: htmlContents[f] })),
    { name: 'styles.css', text: stylesCss },
    { name: 'app.js', text: appJs },
    { name: 'i18n.js', text: i18nJs }
  ];

  for (const target of scanTargets) {
    for (const banned of bannedChecks) {
      assert(!banned.re.test(target.text), `Banned term "${banned.label}" found in ${target.name}`);
    }
  }
});

// 11. Preserved DOM hooks in index.html
runCheck(11, 'Preserved DOM hooks present in index.html', () => {
  const indexHtml = htmlContents['index.html'];
  const requiredIds = [
    'heroSimulationBox',
    'runHeroDemoBtn',
    'simCtaBox',
    'simPlaybookTabs',
    'tab-doh',
    'tab-titans',
    'tab-ugc',
    'tab-undo',
    'tab-sidepanel',
    'health-badge-generator',
    'license-lookup',
    'license-lookup-form'
  ];
  for (const id of requiredIds) {
    const idRe = new RegExp(`\\bid\\s*=\\s*["']${id}["']`);
    assert(idRe.test(indexHtml), `index.html missing preserved DOM hook #${id}`);
  }
  assert(
    /\bclass\s*=\s*["'][^"']*\bhidden-i18n-data\b[^"']*["']/.test(indexHtml),
    'index.html missing preserved DOM hook .hidden-i18n-data'
  );
});

console.log('================================================================');
console.log(`SUMMARY: ${passed} Passed, ${failed} Failed (Total 11 Checks)`);
console.log('================================================================');

if (failed > 0) {
  process.exit(1);
}
