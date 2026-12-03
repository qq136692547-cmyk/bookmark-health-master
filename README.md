# Bookmark Health Master (BHM-PRO)

<p align="center">
  <img src="landing-page/assets/icon-128.png" alt="Bookmark Health Master Logo" width="112" height="112" />
</p>

<h3 align="center">Resurrect Your Bookmarks. Zero 404s. Zero Telemetry.</h3>

<p align="center">
  A high-performance, local-first Chrome Extension (Manifest V3) that eliminates dead bookmarks with Dual-Stage DNS-over-HTTPS (DoH) verification, organizes sprawling links into 16 Tech Titan ecosystems, and provides atomic sibling-anchor rollback with 100% position fidelity.
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/nomieaphhhhhikklfhmhhjcdgicaikgn"><img src="https://img.shields.io/badge/Chrome_Web_Store-Available_Now-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Chrome Web Store" /></a>
  <a href="https://github.com/qq136692547-cmyk/bookmark-health-master/releases"><img src="https://img.shields.io/badge/Version-v2.2.0-emerald?style=for-the-badge" alt="Version 2.2.0" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" alt="License MIT" /></a>
  <a href="#"><img src="https://img.shields.io/badge/Manifest-V3_Ready-orange?style=for-the-badge&logo=googlechrome" alt="Manifest V3" /></a>
  <a href="SECURITY.md"><img src="https://img.shields.io/badge/Privacy-100%25_Local--First_%2F_Zero_Telemetry-9cf?style=for-the-badge" alt="Privacy: 100% Local-First / Zero Telemetry" /></a>
  <a href="#"><img src="https://img.shields.io/badge/Tests-20%2F20_Suites_Passing-brightgreen?style=for-the-badge" alt="Tests 100% Passing" /></a>
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/nomieaphhhhhikklfhmhhjcdgicaikgn">
    <img src="https://img.shields.io/badge/%E2%96%B6_Add_to_Chrome-Free_Install-1a73e8?style=for-the-badge&logo=google-chrome&logoColor=white" height="38" alt="Add to Chrome" />
  </a>
  &nbsp;&nbsp;
  <a href="https://bhm.geoscore.help/">
    <img src="https://img.shields.io/badge/%E2%9C%A8_Official_Website-bhm.geoscore.help-6366f1?style=for-the-badge" height="38" alt="Official Website" />
  </a>
</p>

---

## ⚡ The Problem BHM-PRO Solves

Most bookmark cleaners rely on naive HTTP scrapers that break:
- **False Positives**: Cloudflare, Akamai, and bot protection return HTTP 403/503 for normal scrapers, causing tools to falsely delete alive links.
- **SSRF & Intranet Hazards**: Naive scrapers hammer internal IP addresses (`192.168.x.x`, `10.x.x.x`, `localhost`), triggering routers or internal services.
- **Destructive Deletions**: Deleting bookmarks is usually permanent; restoring via browser sync causes index order loss and folder disorder.
- **Privacy Invasive**: Many bookmark managers require cloud accounts and beam your entire browsing catalog to remote analytical servers.

**Bookmark Health Master fixes all of this** through an open-core, local-first engine with military-grade safety.

---

## ✨ Key Features & Visual Walkthrough

### 1. Multi-Stage Dead Link Diagnostics (WAF Shield + Cloudflare DoH NXDOMAIN)
Traditional cleaners mistake Cloudflare WAF anti-crawler challenges (HTTP 403 / 429) for dead links. BHM-PRO uses a hardened multi-stage probe: `HEAD` falls back to `Range: bytes=0-100` `GET` (`credentials: 'omit'`) to protect `401`/`403`/`429` WAF and auth responses directly, and on network/DNS errors falls back to **Cloudflare DNS-over-HTTPS (`1.1.1.1` / `cloudflare-dns.com`)** to verify `NXDOMAIN` status. A domain is only marked **DEAD** when DNS confirms `NXDOMAIN` (deregistered or abandoned), eliminating false deletions.

<p align="center">
  <img src="landing-page/assets/01-health-scan-doh.png" alt="Dual-Stage Health Scan with DoH" width="850" />
</p>

### 2. 16 Tech Titans Ecosystem Auto-Clustering + Custom Rules & Folder Protection (v2.2.0)
Automatically groups disorganized bookmarks across 16 global technology giants using Longest-Suffix Specificity (e.g. AWS Cloud, Google Cloud, Gemini, Microsoft Azure, OpenAI, Cloudflare, NVIDIA, Apple Developer). **New in v2.2.0**:
- **🔒 Protected Folders Whitelist**: Click to recursively lock your existing folders (e.g. `My Self-Hosted` / `自建网站`) so reorganization never breaks your custom hierarchy.
- **🎯 Safe Default Scope**: Defaults to *Loose Root Bookmarks Only*—keeping all existing user folders intact.
- **✨ Personal Custom Domain Rules**: Highest-priority user rules (`geoscore.help`, `*.pages.dev`, `github.com/myorg`) that route straight into your chosen Bookmarks Bar folder.

<p align="center">
  <img src="landing-page/assets/02-16-titans-organizer.png" alt="16 Tech Titans Ecosystem Clustering" width="850" />
</p>

### 3. UGC Collaborative Docs Smart Isolation
Smartly shields collaborative document URLs (Google Docs, Sheets, Slides, Notion, Feishu/Lark docx/wiki, Figma) from being swallowed by broad domain matching, keeping active team documents categorized into a dedicated UGC workspace.

### 4. Sibling-Anchor Time-Machine Rollback
Every movement and quarantine is recorded in an append-only `MoveJournal`. If you ever want to revert, BHM-PRO reverses the log in exact ascending order, restoring bookmarks to their precise previous folders and relative indices with 0 shifts, 0 drops, and 0 duplicates.

<p align="center">
  <img src="landing-page/assets/03-time-machine-undo.png" alt="Time-Machine Sibling Anchor Rollback" width="850" />
</p>

### 5. Exact URL-Preserving Deduplication & Native Chrome SidePanel (v2.2.0)
Detects and quarantines exact duplicate bookmarks while strictly preserving `?query` params and `#hash` fragments so distinct docs pages are never merged by mistake. Work directly alongside your active tab with the native Chrome SidePanel (powered by lightweight `activeTab` capture), or expand into the full-screen Diagnostic Dashboard for 10,000+ bookmark collections.

<p align="center">
  <img src="landing-page/assets/04-native-sidepanel.png" alt="Native Chrome SidePanel Interface" width="850" />
</p>

---

## 🏗️ Technical Architecture

```
                                  +-------------------------------------------------+
                                  |         Chrome Browser Local Sandbox            |
                                  |           (Manifest V3 Service Worker)          |
                                  +-----------------------+-------------------------+
                                                          |
                                      +-------------------+-------------------+
                                      |                                       |
                         [ chrome.bookmarks API ]               [ chrome.storage.local ]
                                      |                                       |
                   +------------------v------------------+       +------------v------------+
                   |       SafetyManager Engine          |       |   Ed25519 WebCrypto     |
                   | - Netscape HTML Backup Snapshot     |       | - 100% Offline Verifier |
                   | - Sibling-Anchor Move Journal       |       | - Zero Telemetry Daemon |
                   +------------------+------------------+       +-------------------------+
                                      |
                     +----------------+----------------+
                     |                                 |
         +-----------v-------------+       +-----------v-------------+
         | EcosystemClassifier     |       |   BookmarkProber        |
         | - 16 Tech Titans Trees  |       | - RFC 1918 SSRF Shield  |
         | - UGC Docs Shield       |       | - Stream Cancellation   |
         | - Domain Bucketing      |       | - DNR Referer Stripping |
         +-------------------------+       +-----------+-------------+
                                                       |
                                        [ HTTP Error / Timeout ]
                                                       |
                                           +-----------v-------------+
                                           |  DoH Engine (Stage 3)   |
                                           |  Cloudflare 1.1.1.1     |
                                           |  (401/403/429 shielded  |
                                           |   in Stage 2 Range GET) |
                                           |  NXDOMAIN Verified DEAD |
                                           +-------------------------+
```

### Architectural Highlights
1. **RFC 1918 & Intranet Shielding**: Explicitly filters private IPs (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `127.0.0.0/8`, `localhost`) and pseudo-schemes (`javascript:`, `chrome:`, `file:`) before outbound fetches.
2. **DeclarativeNetRequest Session Isolation**: Dynamically installs ephemeral rules to strip `Origin` and `Referer` headers on probe fetches, preventing information leakage to checked websites.
3. **Pure Stream Cancellation**: Fetch calls cancel streaming bodies immediately upon receiving response headers, saving network bandwidth.
4. **Offline Ed25519 Verification**: Public key `crypto.subtle.verify()` validates digital signatures locally without remote pings.

---

## 📊 Feature Comparison Matrix (Open-Core Strategy)

| Feature | Community Edition (Free) | Single Wash Pass ($4.90) | BHM-PRO Lifetime Buyout ($14.90) |
| :--- | :---: | :---: | :---: |
| **Dead Link Prober (Scan & Quarantine)** | ✅ Full Scan + 10 Quarantine (+50 Report Bonus) | ✅ Full Scan + 500 Quarantine (30d) | 🚀 **Unlimited Forever** |
| **DNS-over-HTTPS (DoH) Deep NXDOMAIN** | ✅ Full Access | ✅ Full Access | 🚀 **Unlimited Forever** |
| **RFC 1918 Intranet SSRF Shield** | ✅ Included | ✅ Included | 🚀 **Included** |
| **DNR Origin & Referer Stripping** | ✅ Included | ✅ Included | 🚀 **Included** |
| **Netscape HTML Full Tree Export Backup** | ✅ Included | ✅ Included | 🚀 **Included** |
| **Sibling-Anchor Move Journal Undo** | ✅ Included | ✅ 30 Days Access | 🚀 **Unlimited Perpetual History** |
| **16 Cloud & Dev Ecosystems Auto-Clustering** | ⚠️ Preview Only | ⚠️ Preview Only | 🚀 **Full Uncapped Engine** |
| **UGC Docs Protective Isolation** | ✅ Included | ✅ Included | 🚀 **Included** |
| **Protected Folders & Custom Rules (v2.2.0)** | ⚠️ Protected Folders Preview | ⚠️ Protected Folders (Quarantine) | 🚀 **Full Uncapped Engine (Custom Rules + Reorg)** |
| **Exact URL-Preserving Deduplication (v2.2.0)** | ✅ Scan + 10 Quarantine | ✅ Up to 500 Links | 🚀 **Unlimited Forever** |
| **Native Chrome SidePanel Integration** | ✅ Included | ✅ Included | 🚀 **Included** |
| **Cloud Telemetry & Privacy Tracking** | ❌ **Zero (100% Local)** | ❌ **Zero (100% Local)** | ❌ **Zero (100% Local)** |
| **License Verification Method** | Open Source | 100% Offline Ed25519 | 100% Offline Ed25519 |
| **Price** | **Free (MIT License)** | **$4.90 (30-day pass)** | **$14.90 (One-Time Buyout)** |

👉 Upgrade to BHM-PRO Lifetime Buyout: **[https://bhm.geoscore.help/](https://bhm.geoscore.help/)**

---

## 🛠️ Developer Local Build & Load Instructions

You can build and test Bookmark Health Master directly from source in under 60 seconds.

### 1. Clone the Repository
```bash
git clone https://github.com/qq136692547-cmyk/bookmark-health-master.git
cd bookmark-health-master
```

### 2. Run the Verification & Regression Suite
The test runner has zero npm dependencies and runs on native Node.js (v18+):
```bash
node tests/run_all_tests.js
```
Expected output:
```
Total Suites: 20 | Passed: 20 | Failed: 0
🎉 ALL 4 TIERS OF E2E TESTS PASSED WITH 100% SUCCESS RATE!
```

### 3. Load into Google Chrome
1. Open Google Chrome and visit `chrome://extensions/`.
2. Turn ON **Developer mode** (top-right toggle switch).
3. Click the **Load unpacked** button.
4. Select the `bookmark-organizer/` folder inside this repository.
5. The extension will load instantly. Click the extension icon or open Chrome's SidePanel to start using it.

---

## 🔒 Security & Privacy Guarantee

- **Zero Remote Storage**: Your bookmarks are never transmitted, stored, or indexed on external servers.
- **No Third-Party Analytics**: No Google Analytics, Segment, Sentry, or trackers exist in the extension code.
- **Full Security Audit Documentation**: See [`SECURITY.md`](SECURITY.md) for full architectural disclosures.

---

## 🤝 Contributing

We welcome community pull requests, bug fixes, and new ecosystem clustering rules! Please review our [`CONTRIBUTING.md`](CONTRIBUTING.md) guide before submitting a PR.

---

## 📄 License

This repository is distributed under the **MIT License**. See the [`LICENSE`](LICENSE) file for complete details.

---

<p align="center">
  Crafted with care by the <b>BHM-PRO Team / L.D. Studio (2026)</b><br>
  Official Landing Page: <a href="https://bhm.geoscore.help/">https://bhm.geoscore.help/</a> &bull; Chrome Web Store: <a href="https://chromewebstore.google.com/detail/nomieaphhhhhikklfhmhhjcdgicaikgn">Add to Chrome</a>
</p>
