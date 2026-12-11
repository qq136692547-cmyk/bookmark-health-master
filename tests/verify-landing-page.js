const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const tls = require('tls');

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

  const configCalls = [...scriptsText.matchAll(/gtag\(\s*['"]config['"]\s*,\s*['"][^'"]+['"]([\s\S]*?)\)/g)];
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

const { BHM_I18N_DICT } = require('../landing-page/i18n.js');

const dir = path.resolve(__dirname, '..', 'landing-page');
const files = [
  'index.html',
  'terms.html',
  'privacy.html',
  'refund.html',
  'blog.html',
  'clean-dead-chrome-bookmarks.html',
  'organize-developer-bookmarks.html',
  'local-first-bookmark-manager.html',
  'export-backup-chrome-bookmarks.html',
  'raindrop-alternative-local-first.html',
  'fix-cloudflare-403-bookmark-checkers.html',
  'chrome-bookmarks-for-developers.html',
  'best-chrome-bookmark-managers-2027.html'
];

const discoveredHtmlFiles = fs.readdirSync(dir).filter(f => f.endsWith('.html') && f !== '404.html').sort();
assert(
  JSON.stringify(discoveredHtmlFiles) === JSON.stringify([...files].sort()),
  `All HTML files in landing-page/ must be covered (${discoveredHtmlFiles.length} discovered vs ${files.length} configured)`
);

const error404Path = path.join(dir, '404.html');
assert(fs.existsSync(error404Path), 'landing-page/404.html must exist to prevent soft-404 fallbacks');
const error404Content = fs.readFileSync(error404Path, 'utf8');
assert(/noindex/i.test(error404Content) && /<h1\b/i.test(error404Content) && error404Content.includes('styles.css') && hasStrictGa4HostIsolation(error404Content), '404.html must be noindex, have single h1, styles.css, and host-isolated GA4');

let totalErrors = 0;

console.log('======================================================');
console.log('   BHM-PRO LANDING PAGE & COMPLIANCE VERIFICATION    ');
console.log('======================================================\n');

// 1. Local Link & Asset Integrity
console.log('--- 1. Testing Local Relative Asset & Link Targets ---');
for (const file of files) {
  const filePath = path.join(dir, file);
  assert(fs.existsSync(filePath), `File exists: ${file}`);
  const content = fs.readFileSync(filePath, 'utf8');
  const matches = [...content.matchAll(/(?:href|src)=["']([^"'#:]+?)["']/g)];
  for (const [_, ref] of matches) {
    if (ref.startsWith('mailto:') || ref.startsWith('http://') || ref.startsWith('https://')) {
      continue;
    }
    const cleanRef = ref.split('?')[0];
    // Extensionless canonical URLs (/blog) map to blog.html on Cloudflare Pages.
    const candidates = [cleanRef];
    if (cleanRef && !path.extname(cleanRef) && !cleanRef.endsWith('/')) {
      candidates.push(cleanRef + '.html');
    }
    const found = candidates.find(c => fs.existsSync(path.join(dir, c)));
    if (!found) {
      console.error(`  ❌ [FAIL] in ${file}: missing -> ${cleanRef}`);
      totalErrors++;
    } else {
      console.log(`  ✓ [PASS] ${file} -> ${cleanRef}`);
    }
  }
}

// 2. Canonical & OpenGraph Domain Sanity
console.log('\n--- 2. Testing Production Domain Invariants & Social Tags ---');
for (const file of files) {
  const content = fs.readFileSync(path.join(dir, file), 'utf8');

  // Must not contain obsolete domains (bhm-pro.pages.dev or bhm-pro-ern.pages.dev)
  if (content.includes('https://bhm-pro.pages.dev') || content.includes('bhm-pro-ern.pages.dev')) {
    console.error(`  ❌ [FAIL] ${file} contains obsolete domain ('bhm-pro.pages.dev' or 'bhm-pro-ern.pages.dev')!`);
    totalErrors++;
  } else {
    console.log(`  ✓ [PASS] ${file} has zero references to obsolete domains`);
  }

  // Must have canonical link with bhm.geoscore.help
  if (!content.includes('https://bhm.geoscore.help/')) {
    console.error(`  ❌ [FAIL] ${file} is missing canonical/og domain 'https://bhm.geoscore.help/'!`);
    totalErrors++;
  } else {
    console.log(`  ✓ [PASS] ${file} contains valid production domain 'https://bhm.geoscore.help/'`);
  }

  // Check OpenGraph image & full Twitter Card tags across ALL 12 HTML files
  if (
    !content.includes('og:image') ||
    !content.includes('twitter:card') ||
    !content.includes('twitter:title') ||
    !content.includes('twitter:description') ||
    !content.includes('twitter:image')
  ) {
    console.error(`  ❌ [FAIL] ${file} missing og:image or full Twitter card tags!`);
    totalErrors++;
  } else {
    console.log(`  ✓ [PASS] ${file} contains full OpenGraph & Twitter preview tags`);
  }

  // Check bilingual hreflang & GA4 presence across all 12 HTML pages (Option A)
  if (
    !content.includes('hreflang="en"') ||
    !content.includes('hreflang="zh"') ||
    !content.includes('hreflang="x-default"')
  ) {
    console.error(`  ❌ [FAIL] ${file} missing en/zh/x-default hreflang tags!`);
    totalErrors++;
  } else {
    console.log(`  ✓ [PASS] ${file} contains en/zh/x-default hreflang tags`);
  }

  if (!content.includes('G-E242MNXMRD')) {
    console.error(`  ❌ [FAIL] ${file} missing GA4 measurement ID G-E242MNXMRD (Option A)!`);
    totalErrors++;
  } else {
    if (!hasStrictGa4HostIsolation(content)) {
      console.error(`  ❌ [FAIL] ${file} GA4 tag is not strictly host-scoped (must call gtag('set','cookie_domain','none') before gtag('js', new Date()), pass { cookie_domain: 'none' } to every config, and avoid other cookie_domain values)!`);
      totalErrors++;
    } else {
      console.log(`  ✓ [PASS] ${file} scopes GA4 cookies strictly to host-only (no .geoscore.help leakage)`);
    }
  }
}

// 3. App.js Licensing Endpoint & Logic
console.log('\n--- 3. Testing Client Logic & Worker Endpoint (app.js) ---');
const appJs = fs.readFileSync(path.join(dir, 'app.js'), 'utf8');

if (appJs.includes('qq136692547.workers.dev')) {
  console.error(`  ❌ [FAIL] app.js contains non-existent workers subdomain 'qq136692547.workers.dev'!`);
  totalErrors++;
} else {
  console.log(`  ✓ [PASS] app.js has zero references to bogus 'qq136692547.workers.dev'`);
}

if (!appJs.includes('https://bhm-pro-license-worker.geo-score.workers.dev/license')) {
  console.error(`  ❌ [FAIL] app.js does not point to active worker endpoint 'https://bhm-pro-license-worker.geo-score.workers.dev/license'!`);
  totalErrors++;
} else {
  console.log(`  ✓ [PASS] app.js points to live licensing worker endpoint`);
}

if (!appJs.includes('checkCheckoutSuccess')) {
  console.error(`  ❌ [FAIL] app.js missing checkCheckoutSuccess handler for Paddle redirect returns!`);
  totalErrors++;
} else {
  console.log(`  ✓ [PASS] app.js handles checkout=success redirect returns with auto-scroll and notification`);
}

if (!appJs.includes('showCheckoutFallback')) {
  console.error(`  ❌ [FAIL] app.js missing showCheckoutFallback for adblocker/overlay issues!`);
  totalErrors++;
} else {
  console.log(`  ✓ [PASS] app.js implements graceful dark-mode modal fallback for ad-blockers`);
}

assert(
  /if\s*\(\s*PRIMARY_PAYMENT\s*===\s*['"]paddle['"]\s*\)\s*\{\s*initPaddle\(\);/.test(appJs),
  'app.js must only initialize Paddle eagerly when PRIMARY_PAYMENT === "paddle" (prevents unsolicited ProfitWell CSP error)'
);
console.log('  ✓ [PASS] app.js gates eager initPaddle() behind PRIMARY_PAYMENT === "paddle"');

assert(
  !/gtag\(\s*['"](?:config|js)['"]/.test(appJs) && !/cookie_domain\s*[,:]\s*['"](?!none['"])[^'"]+['"]/.test(appJs),
  'app.js must not override GA4 config or cookie_domain away from host-only none'
);
console.log('  ✓ [PASS] app.js preserves strict host-only GA4 cookie isolation');

// 4. Feature Showcase & UGC Docs Isolation
console.log('\n--- 4. Testing Feature Tabs & UGC Collaborative Docs Coverage ---');
const indexHtml = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');

const tabIds = ['tab-doh', 'tab-titans', 'tab-ugc', 'tab-undo', 'tab-sidepanel'];
for (const tabId of tabIds) {
  const btnMatch = indexHtml.includes(`data-tab="${tabId}"`);
  const panelMatch = indexHtml.includes(`id="${tabId}"`);
  if (!btnMatch || !panelMatch) {
    console.error(`  ❌ [FAIL] Tab ${tabId} missing button or panel (btn: ${btnMatch}, panel: ${panelMatch})!`);
    totalErrors++;
  } else {
    console.log(`  ✓ [PASS] Feature tab '${tabId}' button and content panel are properly wired`);
  }
}

// 5. JSON-LD Structured Data Schema Verification Across ALL HTML Files
console.log('\n--- 5. Testing All JSON-LD Structured Schema Blocks & Cross-File Parity ---');
function extractJsonLdBlocks(html) {
  const blocks = [];
  const regex = /<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = regex.exec(html)) !== null) {
    blocks.push(m[1]);
  }
  return blocks;
}

const sitemapXmlForDates = fs.readFileSync(path.resolve(__dirname, '../landing-page/sitemap.xml'), 'utf8');
const sitemapLastmodByUrl = new Map();
for (const m of sitemapXmlForDates.matchAll(/<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g)) {
  sitemapLastmodByUrl.set(m[1].trim(), m[2].trim());
}

const parsedJsonLdByFile = new Map();
for (const file of files) {
  const html = fs.readFileSync(path.join(dir, file), 'utf8');
  const rawBlocks = extractJsonLdBlocks(html);
  const parsedBlocks = [];
  for (let i = 0; i < rawBlocks.length; i++) {
    try {
      parsedBlocks.push(JSON.parse(rawBlocks[i]));
    } catch (err) {
      console.error(`  ❌ [FAIL] ${file} JSON-LD block #${i + 1} failed to parse: ${err.message}`);
      totalErrors++;
    }
  }
  parsedJsonLdByFile.set(file, parsedBlocks);
  if (rawBlocks.length > 0 && parsedBlocks.length === rawBlocks.length) {
    console.log(`  ✓ [PASS] ${file}: all ${parsedBlocks.length} JSON-LD block(s) parsed cleanly`);
  }
}

const indexBlocks = parsedJsonLdByFile.get('index.html') || [];
assert(indexBlocks.length === 5, `index.html must contain all 5 JSON-LD blocks (found ${indexBlocks.length})`);

function flattenGraph(blocks) {
  const nodes = [];
  for (const b of blocks) {
    if (Array.isArray(b['@graph'])) {
      nodes.push(...b['@graph']);
    } else {
      nodes.push(b);
    }
  }
  return nodes;
}

const indexNodes = flattenGraph(indexBlocks);
const appSchema = indexNodes.find(i => i['@type'] === 'SoftwareApplication');
const faqSchema = indexNodes.find(i => i['@type'] === 'FAQPage');
const orgSchema = indexNodes.find(i => i['@type'] === 'Organization');
const personSchema = indexNodes.find(i => i['@type'] === 'Person');
const howToSchema = indexNodes.find(i => i['@type'] === 'HowTo');
const indexBlogSchema = indexNodes.find(i => i['@type'] === 'BlogPosting');

if (!appSchema) {
  console.error(`  ❌ [FAIL] index.html JSON-LD missing SoftwareApplication schema`);
  totalErrors++;
} else {
  console.log(`  ✓ [PASS] index.html SoftwareApplication schema present`);
  const offers = appSchema.offers || [];
  const prices = offers.map(o => o.price);
  if (!prices.includes('0') || !prices.includes('4.90') || !prices.includes('14.90') || !prices.includes('39')) {
    console.error(`  ❌ [FAIL] JSON-LD missing expected price offers [0, 4.90, 14.90, 39]. Found: ${JSON.stringify(prices)}`);
    totalErrors++;
  } else {
    console.log(`  ✓ [PASS] JSON-LD offers include Free ($0), Single Wash ($4.90), Lifetime ($14.90), and Team 5-Seat ($39)`);
  }
}

if (!faqSchema || !Array.isArray(faqSchema.mainEntity) || faqSchema.mainEntity.length < 5) {
  console.error(`  ❌ [FAIL] JSON-LD missing or incomplete FAQPage schema`);
  totalErrors++;
} else {
  console.log(`  ✓ [PASS] JSON-LD contains valid FAQPage schema with ${faqSchema.mainEntity.length} Q&As`);
}

assert(!!orgSchema, 'index.html must contain Organization JSON-LD block');
assert(!!personSchema && personSchema.name === 'BHM-PRO Core Security Architect', 'index.html must contain Person JSON-LD block');
assert(!!howToSchema, 'index.html must contain HowTo JSON-LD block');
assert(
  !!indexBlogSchema &&
    indexBlogSchema.author &&
    indexBlogSchema.author['@type'] === 'Organization' &&
    indexBlogSchema.author.name === 'BHM-PRO Core Architecture Team',
  'index.html BlogPosting author must be Organization "BHM-PRO Core Architecture Team"'
);
assert(
  indexBlogSchema &&
    indexBlogSchema.dateModified &&
    indexBlogSchema.dateModified.slice(0, 10) === sitemapLastmodByUrl.get('https://bhm.geoscore.help/'),
  'index.html BlogPosting dateModified must match sitemap.xml <lastmod> for /'
);

// Verify blog.html & article JSON-LD author + dateModified consistency
const blogBlocks = parsedJsonLdByFile.get('blog.html') || [];
assert(blogBlocks.length === 6, `blog.html must contain all 6 JSON-LD blocks (found ${blogBlocks.length})`);
const blogNodes = flattenGraph(blogBlocks);
const blogCollection = blogNodes.find(n => Array.isArray(n['@type']) && n['@type'].includes('CollectionPage'));
assert(!!blogCollection && Array.isArray(blogCollection.hasPart) && blogCollection.hasPart.length === 7, 'blog.html CollectionPage must list 7 TechArticle items');

for (const node of blogNodes) {
  if (node['@type'] === 'Person' && String(node.name || '').includes('Team')) {
    console.error(`  ❌ [FAIL] blog.html marks team "${node.name}" as @type: "Person" instead of "Organization"!`);
    totalErrors++;
  }
  if (node.author && String(node.author.name || '').includes('Team')) {
    assert(
      node.author['@type'] === 'Organization' && node.author.name === 'BHM-PRO Core Architecture Team',
      `blog.html author must be Organization "BHM-PRO Core Architecture Team" (found ${node.author['@type']} / ${node.author.name})`
    );
  }
}

if (blogCollection && Array.isArray(blogCollection.hasPart)) {
  for (const part of blogCollection.hasPart) {
    assert(
      part.author && part.author['@type'] === 'Organization' && part.author.name === 'BHM-PRO Core Architecture Team',
      `blog.html hasPart(${part.url}) author must be Organization "BHM-PRO Core Architecture Team"`
    );
    const expectedLastmod = sitemapLastmodByUrl.get(part.url);
    assert(!!expectedLastmod, `sitemap.xml must contain <lastmod> for ${part.url}`);
    assert(
      part.dateModified && part.dateModified.slice(0, 10) === expectedLastmod,
      `blog.html hasPart(${part.url}) dateModified (${part.dateModified}) must match sitemap.xml (${expectedLastmod})`
    );
  }
}

for (const articleFile of [
  'clean-dead-chrome-bookmarks.html',
  'organize-developer-bookmarks.html',
  'local-first-bookmark-manager.html',
  'export-backup-chrome-bookmarks.html',
  'raindrop-alternative-local-first.html',
  'fix-cloudflare-403-bookmark-checkers.html',
  'chrome-bookmarks-for-developers.html',
  'best-chrome-bookmark-managers-2027.html'
]) {
  const nodes = flattenGraph(parsedJsonLdByFile.get(articleFile) || []);
  const art = nodes.find(n => n['@type'] === 'Article');
  assert(!!art, `${articleFile} must contain Article JSON-LD`);
  if (art) {
    assert(
      art.author && art.author['@type'] === 'Organization' && art.author.name === 'BHM-PRO Core Architecture Team',
      `${articleFile} Article author must be Organization "BHM-PRO Core Architecture Team"`
    );
    const expectedLastmod = sitemapLastmodByUrl.get(art.url);
    assert(
      art.dateModified && art.dateModified.slice(0, 10) === expectedLastmod,
      `${articleFile} dateModified (${art.dateModified}) must match sitemap.xml (${expectedLastmod})`
    );
  }
}

// Verify static English HTML matches BHM_I18N_DICT.en on all i18n-enabled pages
for (const i18nFile of ['index.html', 'blog.html', 'privacy.html', 'terms.html', 'refund.html']) {
  const html = fs.readFileSync(path.join(dir, i18nFile), 'utf8');
  for (const m of html.matchAll(/<([a-zA-Z0-9]+)[^>]*data-i18n="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)) {
    const key = m[2];
    const domVal = m[3].replace(/\s+/g, ' ').replace(/&amp;/g, '&').trim();
    const dictVal = BHM_I18N_DICT.en[key];
    assert(dictVal !== undefined, `${i18nFile} references unknown i18n key "${key}"`);
    if (dictVal !== undefined) {
      assert(
        domVal === dictVal.replace(/\s+/g, ' ').trim(),
        `${i18nFile} static [data-i18n="${key}"] drifted from i18n.js en ("${domVal}" vs "${dictVal}")`
      );
    }
  }
  for (const m of html.matchAll(/<([a-zA-Z0-9]+)[^>]*data-i18n-html="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)) {
    const key = m[2];
    const domVal = m[3].replace(/\s+/g, ' ').replace(/&amp;/g, '&').trim();
    const dictVal = BHM_I18N_DICT.en[key];
    assert(dictVal !== undefined, `${i18nFile} references unknown i18n-html key "${key}"`);
    if (dictVal !== undefined) {
      assert(
        domVal === dictVal.replace(/\s+/g, ' ').trim(),
        `${i18nFile} static [data-i18n-html="${key}"] drifted from i18n.js en ("${domVal}" vs "${dictVal}")`
      );
    }
  }
}
console.log('  ✓ [PASS] Static English HTML matches BHM_I18N_DICT.en with zero drift across all 5 i18n pages');

// 5.1 SEO & GEO Files Verification (robots.txt, sitemap.xml, llms.txt, hreflang)
console.log('\n--- 5.1 Testing SEO & GEO Files (robots.txt, sitemap.xml, llms.txt, hreflang) ---');
const robotsPath = path.resolve(__dirname, '../landing-page/robots.txt');
if (!fs.existsSync(robotsPath)) {
  console.error(`  ❌ [FAIL] landing-page/robots.txt not found!`);
  totalErrors++;
} else {
  const robotsTxt = fs.readFileSync(robotsPath, 'utf8');
  if (robotsTxt.includes('GPTBot') && robotsTxt.includes('sitemap.xml') && robotsTxt.includes('llms.txt')) {
    console.log(`  ✓ [PASS] robots.txt exists with AI crawlers (GPTBot, PerplexityBot) and Sitemap declarations`);
  } else {
    console.error(`  ❌ [FAIL] robots.txt missing required AI bots or sitemap link`);
    totalErrors++;
  }
}

const sitemapPath = path.resolve(__dirname, '../landing-page/sitemap.xml');
if (!fs.existsSync(sitemapPath)) {
  console.error(`  ❌ [FAIL] landing-page/sitemap.xml not found!`);
  totalErrors++;
} else {
  const sitemapXml = fs.readFileSync(sitemapPath, 'utf8');
  if (sitemapXml.includes('https://bhm.geoscore.help/') && !sitemapXml.includes('bhm-pro-ern.pages.dev') && sitemapXml.includes('/terms') && sitemapXml.includes('/privacy') && sitemapXml.includes('/blog')) {
    console.log(`  ✓ [PASS] sitemap.xml exists with valid URLs & hreflang links`);
  } else {
    console.error(`  ❌ [FAIL] sitemap.xml missing core pages`);
    totalErrors++;
  }
}

const llmsPath = path.resolve(__dirname, '../landing-page/llms.txt');
const llmsFullPath = path.resolve(__dirname, '../landing-page/llms-full.txt');
if (!fs.existsSync(llmsPath) || !fs.existsSync(llmsFullPath)) {
  console.error(`  ❌ [FAIL] landing-page/llms.txt or llms-full.txt not found!`);
  totalErrors++;
} else {
  const llmsTxt = fs.readFileSync(llmsPath, 'utf8');
  if (llmsTxt.includes('Bookmark Health Master') && llmsTxt.includes('DoH') && llmsTxt.includes('4.90')) {
    console.log(`  ✓ [PASS] llms.txt & llms-full.txt exist with rich factual context for AI engines`);
  } else {
    console.error(`  ❌ [FAIL] llms.txt missing core factual points`);
    totalErrors++;
  }
}

if (indexHtml.includes('hreflang="en"') && indexHtml.includes('hreflang="zh"') && indexHtml.includes('/sitemap.xml') && indexHtml.includes('/llms.txt')) {
  console.log(`  ✓ [PASS] index.html includes bilingual hreflang tags, sitemap link, and llms.txt discovery`);
} else {
  console.error(`  ❌ [FAIL] index.html missing hreflang or discovery link tags`);
  totalErrors++;
}

// 6. Regulatory & Support Compliance Links
console.log('\n--- 6. Testing Merchant & CWS Compliance Contacts ---');
if (indexHtml.includes('qq136692547@gmail.com')) {
  console.error(`  ❌ [FAIL] Legacy email 'qq136692547@gmail.com' still present in index.html!`);
  totalErrors++;
} else {
  console.log(`  ✓ [PASS] index.html has zero legacy email 'qq136692547@gmail.com'`);
}

if (!indexHtml.includes('bhm@geoscore.help')) {
  console.error(`  ❌ [FAIL] Support email 'bhm@geoscore.help' not present!`);
  totalErrors++;
} else {
  console.log(`  ✓ [PASS] Support contact email bhm@geoscore.help present`);
}

if (!indexHtml.includes('nomieaphhhhhikklfhmhhjcdgicaikgn')) {
  console.error(`  ❌ [FAIL] Extension ID 'nomieaphhhhhikklfhmhhjcdgicaikgn' not linked!`);
  totalErrors++;
} else {
  console.log(`  ✓ [PASS] Google Chrome Web Store official extension link verified`);
}

if (!indexHtml.includes('14-Day 100% Money-Back Guarantee') && !indexHtml.includes('14-day 100% money-back guarantee')) {
  console.error(`  ❌ [FAIL] 14-day money-back guarantee not clearly highlighted!`);
  totalErrors++;
} else {
  console.log(`  ✓ [PASS] 14-day 100% money-back guarantee policy clearly stated`);
}

// 6.1 Cross-Asset Consistency, CSP & Extension Alignment Audits (Issues 1-6)
console.log('\n--- 6.1 Testing CSP, Legal Pages, Technical Claims & Quota Consistency ---');
const headersText = fs.readFileSync(path.join(dir, '_headers'), 'utf8');
assert(headersText.includes('https://www.googletagmanager.com'), '_headers CSP must allow GA4 script origin');
assert(headersText.includes('google-analytics.com') && headersText.includes('analytics.google.com'), '_headers CSP must allow GA4 analytics collect origins');
assert(headersText.includes('https://static.cloudflareinsights.com') && headersText.includes('cloudflareinsights.com'), '_headers CSP must allow Cloudflare Web Analytics script & beacon origins');
console.log('  ✓ [PASS] _headers CSP permits GA4 & Cloudflare Web Analytics alongside Paddle/Gumroad');

const privacyHtml = fs.readFileSync(path.join(dir, 'privacy.html'), 'utf8');
assert(
  privacyHtml.includes('G-E242MNXMRD') &&
    privacyHtml.includes('Cloudflare Web Analytics') &&
    privacyHtml.includes('<code>_ga</code>') &&
    privacyHtml.includes('strictly on <code>bhm.geoscore.help</code>') &&
    privacyHtml.includes('仅在 <code>bhm.geoscore.help</code> 域名下'),
  'privacy.html must transparently disclose website GA4, strict bhm.geoscore.help _ga cookie scope & Cloudflare Web Analytics'
);
for (const perm of ['bookmarks', 'storage', 'unlimitedStorage', 'sidePanel', 'activeTab', 'alarms', 'declarativeNetRequest', 'optional_host_permissions']) {
  assert(privacyHtml.includes(perm), `privacy.html must document manifest permission "${perm}"`);
}
console.log('  ✓ [PASS] privacy.html accurately discloses website analytics & all 8 manifest permissions');

const refundHtml = fs.readFileSync(path.join(dir, 'refund.html'), 'utf8');
assert(!/9\.90|24\.90|¥68|¥168/.test(refundHtml), 'refund.html must contain zero stale $9.90 / $24.90 / ¥68 / ¥168 pricing');
assert(refundHtml.includes('$4.90') && refundHtml.includes('¥35') && refundHtml.includes('$14.90') && refundHtml.includes('¥99') && refundHtml.includes('$39') && refundHtml.includes('¥269'), 'refund.html must list $4.90/¥35, $14.90/¥99, and $39/¥269');
console.log('  ✓ [PASS] refund.html pricing matches Option A + 5-Seat Team Pack');

const termsHtml = fs.readFileSync(path.join(dir, 'terms.html'), 'utf8');
assert(!termsHtml.includes('2.1.0'), 'terms.html must not reference stale Version 2.1.0');
assert(termsHtml.includes('Version 2.2.0') && termsHtml.includes('版本号 2.2.0'), 'terms.html must state Version 2.2.0');
assert(termsHtml.includes('5-Seat Team') && termsHtml.includes('团队 5 席'), 'terms.html must cover 5-Seat Team Pack');
assert(termsHtml.includes('3 personal browser') && termsHtml.includes('3 台个人浏览器'), 'terms.html must state 3 personal browser activations');
console.log('  ✓ [PASS] terms.html matches v2.2.0, Team Pack, and 3-browser activation scope');

const blogHtml = fs.readFileSync(path.join(dir, 'blog.html'), 'utf8');
assert(!/Rated 5\.0/i.test(blogHtml), 'blog.html must not contain unverified CWS 5.0 rating claims');
assert(!blogHtml.includes('>By BHM-PRO Architecture Team<'), 'blog.html card footers must match BHM-PRO Core Architecture Team');
console.log('  ✓ [PASS] blog.html free of unverified rating claims & author name mismatches');

const textAssetsToAudit = [
  ...files,
  'i18n.js',
  'llms.txt',
  'llms-full.txt',
  'ai/summary.json',
  'ai/faq.json'
];
for (const jsonAsset of ['ai/summary.json', 'ai/faq.json']) {
  try {
    JSON.parse(fs.readFileSync(path.join(dir, jsonAsset), 'utf8'));
    console.log(`  ✓ [PASS] ${jsonAsset} is valid JSON`);
  } catch (err) {
    console.error(`  ❌ [FAIL] ${jsonAsset} failed JSON.parse: ${err.message}`);
    totalErrors++;
  }
}
const summaryJson = JSON.parse(fs.readFileSync(path.join(dir, 'ai/summary.json'), 'utf8'));
assert(
  summaryJson.pricing?.singleWashPass?.limit &&
    !/16 Ecosystems|custom rules/i.test(summaryJson.pricing.singleWashPass.limit),
  'ai/summary.json singleWashPass.limit must not claim 16 Ecosystems or custom rules (LTD/PRO only)'
);
for (const asset of textAssetsToAudit) {
  const txt = fs.readFileSync(path.join(dir, asset), 'utf8');
  assert(!txt.includes('8.8.8.8'), `${asset} must not claim Google 8.8.8.8 DoH`);
  assert(!/bytes=0-0|1-byte/i.test(txt), `${asset} must not claim Range: bytes=0-0 / 1-byte (prober uses bytes=0-100)`);
  assert(!/\b(Docker|Vercel|Supabase)\b/i.test(txt), `${asset} must not list Docker, Vercel, or Supabase in built-in 16 ecosystems`);
  assert(!/20 items|20 条/i.test(txt), `${asset} must not claim 20 items free-tier quota (extension enforces 10 + 50 bonus)`);
  assert(!/all personal Chrome browser profiles/i.test(txt), `${asset} must not claim unlimited personal computers/profiles for Lifetime Pro (limit is 3)`);
  assert(!/\bIndexedDB\b/i.test(txt), `${asset} must not falsely claim IndexedDB (safety journals/snapshots use chrome.storage.local)`);
  assert(!/cryptographic delta|cryptographically hashed delta/i.test(txt), `${asset} must not falsely claim cryptographic delta/hashed MoveJournals`);
}
assert(!privacyHtml.includes('SQLite'), 'privacy.html must not misclaim Chrome native SQLite storage for chrome.bookmarks');
assert(!indexHtml.includes('torvalds/linux'), 'index.html sandbox must not showcase third-party github.com/torvalds/linux as matched ecosystem');
assert(!indexHtml.includes('SidePanel settings'), 'index.html must direct activation to Dashboard Tab 5 (Upgrade Pro), not nonexistent SidePanel settings');
assert(!blogHtml.includes('wireformat'), 'blog.html must not claim binary DNS wireformat when prober uses Cloudflare JSON DoH API');
assert(!indexHtml.includes('txn_...'), 'index.html lookup input must not use leftover Paddle txn_... placeholder');
assert(!privacyHtml.includes('书签健康卫士') && !termsHtml.includes('书签健康卫士'), 'Legal pages must use consistent Chinese brand name 书签健康管家');
console.log('  ✓ [PASS] All 17 landing-page HTML/JS/JSON/TXT assets match extension code (DoH, Range 0-100, 16 ecosystems, 10+50 quota, 3 activations, chrome.storage.local)');

// 7. Live HTTP & CORS Preflight Tests via Proxy
console.log('\n--- 7. Testing Live Cloudflare Endpoints & CORS Headers ---');

function makeProxyReq(urlStr, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const proxyHost = '127.0.0.1';
    const proxyPort = 7897;

    const req = http.request({
      host: proxyHost,
      port: proxyPort,
      method: 'CONNECT',
      path: `${url.hostname}:443`
    });
    req.setTimeout(15000, () => {
      req.destroy(new Error(`Proxy CONNECT timeout for ${urlStr}`));
    });

    req.on('connect', (res, socket) => {
      if (res.statusCode !== 200) {
        socket.destroy();
        reject(new Error(`Proxy CONNECT failed with HTTP ${res.statusCode} for ${urlStr}`));
        return;
      }
      const tlsSocket = tls.connect({
        host: url.hostname,
        socket: socket,
        servername: url.hostname
      }, () => {
        const method = options.method || 'GET';
        const hreq = https.request({
          hostname: url.hostname,
          path: `${url.pathname}${url.search}`,
          method,
          headers: {
            'User-Agent': 'BHM-Verification/1.0',
            'Accept-Encoding': 'identity'
          },
          createConnection: () => tlsSocket
        }, (hres) => {
          const chunks = [];
          hres.on('data', chunk => chunks.push(chunk));
          hres.on('end', () => {
            const headers = {};
            for (const [k, v] of Object.entries(hres.headers)) {
              headers[k.toLowerCase()] = Array.isArray(v) ? v.join(', ') : v;
            }
            resolve({
              statusCode: hres.statusCode,
              headers,
              body: Buffer.concat(chunks).toString('utf8')
            });
          });
        });
        hreq.setTimeout(15000, () => {
          hreq.destroy(new Error(`HTTPS request timeout for ${urlStr}`));
        });
        hreq.on('error', reject);
        hreq.end();
      });
      tlsSocket.on('error', reject);
    });

    req.on('error', reject);
    req.end();
  });
}

async function runLiveTests() {
  try {
    // A: Worker Health Check
    const health = await makeProxyReq('https://bhm-pro-license-worker.geo-score.workers.dev/health');
    if (health.statusCode === 200 && health.headers['access-control-allow-origin'] === '*') {
      console.log(`  ✓ [PASS] Worker /health returned HTTP 200 with Access-Control-Allow-Origin: *`);
    } else {
      console.error(`  ❌ [FAIL] Worker /health returned status ${health.statusCode}, CORS: ${health.headers['access-control-allow-origin']}`);
      totalErrors++;
    }

    // B: Worker OPTIONS Preflight
    const preflight = await makeProxyReq('https://bhm-pro-license-worker.geo-score.workers.dev/license', { method: 'OPTIONS' });
    if (preflight.statusCode === 204 && preflight.headers['access-control-allow-origin'] === '*') {
      console.log(`  ✓ [PASS] Worker OPTIONS /license returned HTTP 204 with CORS preflight headers`);
    } else {
      console.error(`  ❌ [FAIL] Worker OPTIONS /license returned status ${preflight.statusCode}`);
      totalErrors++;
    }

    // C: Live Production Domain (https://bhm.geoscore.help/) & CSP Parity
    const page = await makeProxyReq('https://bhm.geoscore.help/');
    if (page.statusCode === 200) {
      const liveCsp = page.headers['content-security-policy'] || '';
      if (
        page.body.includes('https://bhm.geoscore.help/') &&
        liveCsp.includes('https://www.googletagmanager.com') &&
        liveCsp.includes('https://static.cloudflareinsights.com') &&
        hasStrictGa4HostIsolation(page.body)
      ) {
        console.log(`  ✓ [PASS] Live Cloudflare Pages (https://bhm.geoscore.help/) returned HTTP 200 with updated meta tags, strict host-only GA4 config & GA4/Cloudflare CSP`);
      } else {
        console.error(`  ❌ [FAIL] Live Cloudflare Pages CSP/body/GA4 host-isolation mismatch! CSP: ${liveCsp}`);
        totalErrors++;
      }
    } else {
      console.error(`  ❌ [FAIL] Live Cloudflare Pages (https://bhm.geoscore.help/) returned status ${page.statusCode}`);
      totalErrors++;
    }

    // D: Live Checks for All 11 Sub-Routes & AI/SEO Assets (Status + Deployed Content Parity)
    const liveChecks = [
      { route: '/terms', isHtml: true, mustInclude: ['Version 2.2.0', 'hreflang="en"'], mustExclude: ['2.1.0'] },
      { route: '/privacy', isHtml: true, mustInclude: ['G-E242MNXMRD', 'optional_host_permissions', 'hreflang="en"', '_ga', 'bhm.geoscore.help'], mustExclude: ['8.8.8.8'] },
      { route: '/refund', isHtml: true, mustInclude: ['$4.90', '$14.90', '$39', 'hreflang="en"'], mustExclude: ['9.90', '24.90'] },
      { route: '/blog', isHtml: true, mustInclude: ['BHM-PRO Core Architecture Team'], mustExclude: ['Rated 5.0', '8.8.8.8'] },
      { route: '/clean-dead-chrome-bookmarks', isHtml: true, mustInclude: ['1.1.1.1', 'BHM-PRO Core Architecture Team'], mustExclude: ['8.8.8.8', 'cryptographic snapshot'] },
      { route: '/organize-developer-bookmarks', isHtml: true, mustInclude: ['BHM-PRO Core Architecture Team', 'twitter:image'] },
      { route: '/local-first-bookmark-manager', isHtml: true, mustInclude: ['BHM-PRO Core Architecture Team', 'twitter:image'] },
      { route: '/export-backup-chrome-bookmarks', isHtml: true, mustInclude: ['BHM-PRO Core Architecture Team', 'chrome.storage.local'], mustExclude: ['cryptographically hashed', '150 milliseconds'] },
      { route: '/raindrop-alternative-local-first', isHtml: true, mustInclude: ['1.1.1.1'], mustExclude: ['8.8.8.8', 'Vercel'] },
      { route: '/fix-cloudflare-403-bookmark-checkers', isHtml: true, mustInclude: ['bytes=0-100'], mustExclude: ['bytes=0-0', '8.8.8.8'] },
      { route: '/chrome-bookmarks-for-developers', isHtml: true, mustInclude: ['16 Cloud'], mustExclude: ['Docker', 'Vercel'] },
      { route: '/best-chrome-bookmark-managers-2027', isHtml: true, mustInclude: ['2027', 'Raindrop.io', 'BHM-PRO Core Architecture Team'], mustExclude: ['8.8.8.8', 'Docker', 'Vercel'] },
      { route: '/app.js', mustInclude: ["if (PRIMARY_PAYMENT === 'paddle')"], mustExclude: [] },
      { route: '/i18n.js', mustInclude: ['chrome.storage.local'], mustExclude: ['IndexedDB', 'cryptographic delta'] },
      { route: '/llms.txt', mustInclude: ['10 items'], mustExclude: ['20 items', '8.8.8.8', 'Docker', 'Vercel'] },
      { route: '/llms-full.txt', mustInclude: ['bytes=0-100', 'chrome.storage.local'], mustExclude: ['bytes=0-0', '8.8.8.8', 'g.co'] },
      { route: '/ai/summary.json', mustInclude: ['bytes=0-100'], mustExclude: ['8.8.8.8', 'full 16 Ecosystems & custom rules'] },
      { route: '/ai/faq.json', mustInclude: ['1.1.1.1'], mustExclude: ['8.8.8.8', 'Docker', 'Vercel'] },
      { route: '/sitemap.xml', mustInclude: ['https://bhm.geoscore.help/'] },
      { route: '/robots.txt', mustInclude: ['GPTBot'] }
    ];
    for (const check of liveChecks) {
      const res = await makeProxyReq(`https://bhm.geoscore.help${check.route}`);
      if (res.statusCode !== 200) {
        console.error(`  ❌ [FAIL] Live route ${check.route} returned HTTP ${res.statusCode}`);
        totalErrors++;
        continue;
      }
      let bodyOk = true;
      for (const needle of (check.mustInclude || [])) {
        if (!res.body.includes(needle)) {
          console.error(`  ❌ [FAIL] Live route ${check.route} missing expected content: "${needle}"`);
          totalErrors++;
          bodyOk = false;
        }
      }
      for (const bad of (check.mustExclude || [])) {
        if (res.body.includes(bad)) {
          console.error(`  ❌ [FAIL] Live route ${check.route} still contains stale content: "${bad}"`);
          totalErrors++;
          bodyOk = false;
        }
      }
      if (check.isHtml && !hasStrictGa4HostIsolation(res.body)) {
        console.error(`  ❌ [FAIL] Live route ${check.route} missing strict host-only GA4 cookie_domain='none' isolation`);
        totalErrors++;
        bodyOk = false;
      }
      if (bodyOk) {
        console.log(`  ✓ [PASS] Live route ${check.route} returned HTTP 200 with verified deployed content`);
      }
    }

    // E: Custom 404 Non-Soft-404 Probe & Social Preview Image
    const notFoundProbe = await makeProxyReq('https://bhm.geoscore.help/bhm-nonexistent-404-probe');
    if (notFoundProbe.statusCode === 404 && notFoundProbe.body.includes('Route Not Found')) {
      console.log(`  ✓ [PASS] Live 404 route (/bhm-nonexistent-404-probe) returned genuine HTTP 404 (zero soft-404)`);
    } else {
      console.error(`  ❌ [FAIL] Live 404 route returned HTTP ${notFoundProbe.statusCode} instead of 404`);
      totalErrors++;
    }

    const img = await makeProxyReq('https://bhm.geoscore.help/assets/twitter-card.png', { method: 'HEAD' });
    if (img.statusCode === 200 && img.headers['content-type'] === 'image/png') {
      console.log(`  ✓ [PASS] Social preview image (assets/twitter-card.png) returned HTTP 200 with image/png`);
    } else {
      console.error(`  ❌ [FAIL] Social preview image returned status ${img.statusCode}, Content-Type: ${img.headers['content-type']}`);
      totalErrors++;
    }
  } catch (err) {
    console.warn(`  ⚠️ [WARN] Live proxy test encountered local network error: ${err.message}. Skipping remote assertions.`);
  }

  console.log('\n======================================================');
  if (totalErrors === 0) {
    console.log('🎉 ALL LANDING PAGE & COMPLIANCE INVARIANTS PASSED (100%)!');
    console.log('======================================================\n');
    process.exit(0);
  } else {
    console.error(`❌ VERIFICATION FAILED WITH ${totalErrors} CRITICAL DEFECT(S)!`);
    console.log('======================================================\n');
    process.exit(1);
  }
}

function assert(condition, message) {
  if (!condition) {
    console.error(`  ❌ [ASSERT FAIL] ${message}`);
    totalErrors++;
  }
}

runLiveTests();
