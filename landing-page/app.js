/**
 * BHM-PRO Official Landing Page Logic, Micro-Motion & Checkout Integration
 */

// Active Payment Gateway Configuration
const PRIMARY_PAYMENT = 'gumroad'; // 'gumroad' (Instant live) or 'paddle'

// Gumroad Direct & Overlay Links
const GUMROAD_URLS = {
  SINGLE_WASH: 'https://dengli.gumroad.com/l/bhm-pro-30day',
  LIFETIME: 'https://dengli.gumroad.com/l/bhm-pro-lifetime',
  TEAM: 'https://dengli.gumroad.com/l/bhm-pro-team'
};

// Paddle Production Client Token & Price IDs
const PADDLE_CLIENT_TOKEN = 'live_5b5b8dd066fd28efac60f909dcc';
const PRICE_IDS = {
  SINGLE_WASH: 'pri_01m708ecngjxf937bz9zcs9m6f', // $4.90 USD
  LIFETIME: 'pri_01m708eevn06vvarffpabpyprd'     // $14.90 USD (Early Bird)
};

// Helper: Escape HTML to prevent Reflected DOM XSS (LND-01, LND-08)
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  const s = String(str);
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Global copy helper for license key (LND-06)
window.copyLicenseKeyToClipboard = function(btn, key) {
  const isZh = window.BHM_CURRENT_LANG === 'zh';
  if (!navigator.clipboard || !navigator.clipboard.writeText) {
    const input = document.createElement('textarea');
    input.value = key;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
  } else {
    navigator.clipboard.writeText(key).catch(() => {});
  }
  const origText = btn.textContent;
  btn.textContent = isZh ? '已复制' : 'Copied';
  btn.classList.add('is-copied');
  setTimeout(() => {
    btn.textContent = origText;
    btn.classList.remove('is-copied');
  }, 2500);
};

// Initialize Paddle Billing lazily only when PRIMARY_PAYMENT === 'paddle'
let paddleInitialized = false;
let paddleScriptLoading = false;
let activeCheckoutPriceId = null;
let checkoutOpenTimer = null;

function initPaddle() {
  if (typeof Paddle === 'undefined') {
    if (typeof document !== 'undefined' && !paddleScriptLoading && !document.querySelector('script[data-bhm-paddle-lazy="true"]')) {
      paddleScriptLoading = true;
      const script = document.createElement('script');
      script.src = 'https://cdn.paddle.com/paddle/v2/paddle.js';
      script.async = true;
      script.setAttribute('data-bhm-paddle-lazy', 'true');
      script.onload = () => {
        paddleScriptLoading = false;
        initPaddle();
      };
      script.onerror = () => {
        paddleScriptLoading = false;
        console.warn('Failed to lazy-load Paddle.js.');
      };
      document.head.appendChild(script);
    }
    return;
  }

  if (paddleInitialized) return;

  try {
    Paddle.Environment.set('production');
    Paddle.Initialize({
      token: PADDLE_CLIENT_TOKEN,
      eventCallback: function(event) {
        if (event.name === 'checkout.loaded') {
          if (checkoutOpenTimer) clearTimeout(checkoutOpenTimer);
        }

        if (event.name === 'checkout.completed') {
          if (checkoutOpenTimer) clearTimeout(checkoutOpenTimer);
          const customerEmail = event.data?.customer?.email || '';
          const orderId = event.data?.id || '';
          showSuccessNotification(orderId, customerEmail);
        }

        if (event.name === 'checkout.error' || event.name === 'checkout.failed' || event.name === 'checkout.warning') {
          if (checkoutOpenTimer) clearTimeout(checkoutOpenTimer);
          const errorMsg = event.data?.message || event.data?.detail || 'Paddle payment gateway encountered a temporary validation issue.';
          console.error('[Paddle Error Event]', event.name, event.data);
          showCheckoutFallback(activeCheckoutPriceId, errorMsg);
        }
      }
    });
    paddleInitialized = true;
  } catch (err) {
    console.error('Failed to initialize Paddle.js:', err);
  }
}

// Show friendly checkout fallback modal when checkout overlay is unavailable or blocked
function showCheckoutFallback(priceId, reason) {
  const isZh = window.BHM_CURRENT_LANG === 'zh';
  const existing = document.querySelector('.checkout-fallback-modal');
  if (existing) existing.remove();

  const safeReason = escapeHtml(reason || (isZh ? '支付结算组件未能正常初始化浮层模式。' : 'The payment checkout library could not initialize overlay mode.'));
  const safeTitle = escapeHtml(isZh ? '支付网关安全提醒' : 'Payment Gateway Notice');
  const safeStepsTitle = escapeHtml(isZh ? '推荐排查与解决步骤：' : 'Recommended Next Steps:');
  const safeStep1 = escapeHtml(isZh
    ? '如果您开启了广告拦截插件 (如 uBlock Origin, Brave Shields, AdGuard)，请对本站暂时放行后刷新页面。'
    : 'If you use an ad-blocker (uBlock Origin, Brave Shields, AdGuard), please pause it for this page and refresh.');
  const safeStep2 = escapeHtml(isZh
    ? '请确保浏览器未禁用第三方 Cookie 或跨域结算安全框架。'
    : 'Ensure cookies and cross-origin frames are allowed for payment checkout.');
  const safeStep3Html = isZh
    ? '或者直接发送邮件至 <a href="mailto:bhm@geoscore.help?subject=BHM-PRO%20Purchase%20Assistance" class="bhm-modal-link">bhm@geoscore.help</a> 获取人工优先结算协助。'
    : 'Or directly email us at <a href="mailto:bhm@geoscore.help?subject=BHM-PRO%20Purchase%20Assistance" class="bhm-modal-link">bhm@geoscore.help</a> for immediate priority checkout assistance.';
  const safeCloseBtn = escapeHtml(isZh ? '关闭' : 'Close');
  const safeRefreshBtn = escapeHtml(isZh ? '刷新页面' : 'Refresh Page');

  const modal = document.createElement('div');
  modal.className = 'checkout-fallback-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');

  modal.innerHTML = `
    <div class="bhm-modal-card">
      <div class="bhm-modal-head">
        <div class="bhm-modal-title-group">
          <span class="bhm-modal-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          </span>
          <h3 class="bhm-modal-title">${safeTitle}</h3>
        </div>
        <button type="button" class="bhm-modal-close" aria-label="${safeCloseBtn}">&times;</button>
      </div>
      <p class="bhm-modal-desc">${safeReason}</p>
      <div class="bhm-modal-steps">
        <h4 class="bhm-modal-steps-title">${safeStepsTitle}</h4>
        <ul class="bhm-modal-steps-list">
          <li>${safeStep1}</li>
          <li>${safeStep2}</li>
          <li>${safeStep3Html}</li>
        </ul>
      </div>
      <div class="bhm-modal-actions">
        <button type="button" class="bhm-modal-btn-secondary" data-bhm-modal-close="true">${safeCloseBtn}</button>
        <button type="button" class="bhm-modal-btn-primary" data-bhm-modal-refresh="true">${safeRefreshBtn}</button>
      </div>
    </div>
  `;

  modal.querySelectorAll('.bhm-modal-close, [data-bhm-modal-close="true"]').forEach(btn => {
    btn.addEventListener('click', () => modal.remove());
  });
  const refreshBtn = modal.querySelector('[data-bhm-modal-refresh="true"]');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => window.location.reload());
  }

  document.body.appendChild(modal);
}

// Global Checkout Opener
window.openCheckout = function(priceKeyOrId, event) {
  let gumroadUrl = GUMROAD_URLS.LIFETIME;
  if (priceKeyOrId === 'SINGLE_WASH' || priceKeyOrId === PRICE_IDS.SINGLE_WASH) {
    gumroadUrl = GUMROAD_URLS.SINGLE_WASH;
  } else if (priceKeyOrId === 'TEAM') {
    gumroadUrl = GUMROAD_URLS.TEAM;
  }

  if (PRIMARY_PAYMENT === 'gumroad') {
    if (typeof GumroadOverlay !== 'undefined' && GumroadOverlay.open) {
      if (event && event.preventDefault) event.preventDefault();
      GumroadOverlay.open({ url: gumroadUrl });
      return;
    }
    if (event) {
      return;
    }
    window.open(gumroadUrl, '_blank', 'noopener,noreferrer');
    return;
  }

  openPaddleCheckout(priceKeyOrId);
};

window.openPaddleCheckout = function(priceKeyOrId) {
  const priceId = PRICE_IDS[priceKeyOrId] || priceKeyOrId;
  activeCheckoutPriceId = priceId;
  const tier = (priceKeyOrId === 'SINGLE_WASH' || priceId === PRICE_IDS.SINGLE_WASH) ? 'SINGLE_WASH' : 'LTD';

  if (!paddleInitialized) {
    initPaddle();
  }

  if (typeof Paddle !== 'undefined' && Paddle.Checkout) {
    try {
      if (checkoutOpenTimer) clearTimeout(checkoutOpenTimer);
      checkoutOpenTimer = setTimeout(() => {
        showCheckoutFallback(priceId, window.BHM_CURRENT_LANG === 'zh'
          ? '结算浮层加载时间超过预期，这可能是由于网络拦截插件阻断或支付通道临时维护。'
          : 'The checkout modal is taking longer than expected to load. This may be due to ad-blockers or temporary gateway maintenance.');
      }, 8000);

      Paddle.Checkout.open({
        items: [
          {
            priceId: priceId,
            quantity: 1
          }
        ],
        customData: {
          tier: tier,
          source: 'bhm_official_landing'
        },
        settings: {
          displayMode: 'overlay',
          theme: 'dark',
          locale: (window.BHM_CURRENT_LANG === 'zh' ? 'zh-CN' : 'en'),
          successUrl: window.location.origin + '/?checkout=success'
        }
      });
    } catch (e) {
      if (checkoutOpenTimer) clearTimeout(checkoutOpenTimer);
      console.error('Checkout error:', e);
      showCheckoutFallback(priceId, window.BHM_CURRENT_LANG === 'zh'
        ? '调起结算弹窗遇到异常，请联系开发者邮箱获取协助。'
        : 'Encountered an issue opening checkout overlay. Please reach out to support.');
    }
  } else {
    showCheckoutFallback(priceId, window.BHM_CURRENT_LANG === 'zh'
      ? '未能加载支付结算组件（可能被广告过滤扩展或隐私防护阻断）。'
      : 'Payment checkout library could not be loaded (likely blocked by an ad-blocker or privacy extension).');
  }
};

// Notification on checkout complete (LND-01: escaped HTML)
function showSuccessNotification(orderId, email) {
  const isZh = window.BHM_CURRENT_LANG === 'zh';
  const existing = document.querySelector('.payment-success-modal-overlay');
  if (existing) existing.remove();

  const safeOrderId = escapeHtml(orderId);
  const safeEmail = escapeHtml(email);

  const safeTitle = escapeHtml(isZh ? '支付成功' : 'Payment Successful');
  const safeDescHtml = isZh
    ? '感谢您升级至 BHM-PRO！您的 Ed25519 数字授权密钥已经铸造完成，并已同步发送至 <strong>' + (safeEmail || '您的邮箱') + '</strong>。'
    : 'Thank you for upgrading to BHM-PRO! Your Ed25519 digital license key has been minted and will be sent to <strong>' + (safeEmail || 'your email') + '</strong>.';
  const safeOrderLabel = escapeHtml(isZh ? '订单编号: ' : 'Order ID: ');
  const safeOrderBlockHtml = safeOrderId
    ? '<div class="bhm-modal-order-box">' + safeOrderLabel + safeOrderId + '</div>'
    : '';
  const safeLookupHint = escapeHtml(isZh
    ? '您也可以在下方自助找回模块中直接提取密钥。'
    : 'You can also retrieve your license immediately below using your Order ID and Email.');
  const safeBtnText = escapeHtml(isZh ? '我知道了' : 'Got It');

  const modal = document.createElement('div');
  modal.className = 'payment-success-modal-overlay';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');

  modal.innerHTML = `
    <div class="bhm-modal-card bhm-modal-card--success">
      <div class="bhm-modal-icon" aria-hidden="true">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
      </div>
      <h3 class="bhm-modal-title">${safeTitle}</h3>
      <p class="bhm-modal-desc">${safeDescHtml}</p>
      ${safeOrderBlockHtml}
      <p class="bhm-modal-desc">${safeLookupHint}</p>
      <div class="bhm-modal-actions">
        <button type="button" class="bhm-modal-btn-primary" data-bhm-modal-close="true">${safeBtnText}</button>
      </div>
    </div>
  `;

  const closeBtn = modal.querySelector('[data-bhm-modal-close="true"]');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => modal.remove());
  }

  document.body.appendChild(modal);
}

// License Lookup Form Handler (LND-06: resilient lookup, 404 auto-retry, copy button)
let lookupRetryCount = 0;
const MAX_LOOKUP_RETRIES = 3;

async function handleLicenseLookup(e) {
  if (e && e.preventDefault) e.preventDefault();
  const isZh = window.BHM_CURRENT_LANG === 'zh';
  const orderInput = document.getElementById('lookup-order-id');
  const emailInput = document.getElementById('lookup-email');
  const resultBox = document.getElementById('lookup-result');

  if (!orderInput || !emailInput || !resultBox) return;

  const rawOrderId = orderInput.value.trim().replace(/^#/, '');
  const email = emailInput.value.trim().toLowerCase();

  if (!rawOrderId || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    resultBox.className = 'lookup-result is-visible error';
    resultBox.textContent = isZh
      ? '请输入有效的 Gumroad 订单号/交易编号与购买时填写的邮箱地址。'
      : 'Please enter a valid Gumroad Order ID and purchase Email.';
    return;
  }

  resultBox.className = 'lookup-result is-visible';
  resultBox.textContent = lookupRetryCount > 0
    ? (isZh
        ? '正在向边缘授权节点查询授权记录 (第 ' + (lookupRetryCount + 1) + '/' + (MAX_LOOKUP_RETRIES + 1) + ' 次尝试)...'
        : 'Querying licensing server (Attempt ' + (lookupRetryCount + 1) + '/' + (MAX_LOOKUP_RETRIES + 1) + ')...')
    : (isZh
        ? '正在向边缘授权节点查询授权记录...'
        : 'Querying licensing server...');

  try {
    const workerUrl = `https://bhm-pro-license-worker.geo-score.workers.dev/license?order_id=${encodeURIComponent(rawOrderId)}&email=${encodeURIComponent(email)}`;
    const res = await fetch(workerUrl);

    let data = {};
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await res.json();
    }

    if (res.ok && data.success && (data.licenseKey || (Array.isArray(data.licenseKeys) && data.licenseKeys.length > 0))) {
      lookupRetryCount = 0;
      const safeTier = escapeHtml(data.tier || 'PRO');
      resultBox.className = 'lookup-result is-visible success';

      if (Array.isArray(data.licenseKeys) && data.licenseKeys.length > 1) {
        const safeTeamTitle = escapeHtml(isZh
          ? '团队包授权密钥查询成功（共 ' + data.licenseKeys.length + ' 枚独立席位）：'
          : 'Team Pack Licenses Retrieved (' + data.licenseKeys.length + ' Independent Seats):');
        const safeCopySeatText = escapeHtml(isZh ? '复制' : 'Copy');
        const safeCopyAllText = escapeHtml(isZh
          ? '一键复制全部 ' + data.licenseKeys.length + ' 枚密钥'
          : 'Copy All ' + data.licenseKeys.length + ' Keys');
        const safeTierHintHtml = isZh
          ? '授权版本: <strong>' + safeTier + '</strong> • 每位团队成员打开 BHM-PRO 全景大盘 → 升级 Pro 标签页粘贴独立席位密钥即可激活。'
          : 'Tier: <strong>' + safeTier + '</strong> • Each team member pastes one seat key in BHM-PRO Dashboard → Upgrade Pro tab to activate.';

        const safeKeysHtml = data.licenseKeys.map((rawKey, idx) => {
          const safeSeatKey = escapeHtml(rawKey);
          const safeSeatLabel = escapeHtml(isZh ? '席位 #' + (idx + 1) : 'Seat #' + (idx + 1));
          return (
            '<div class="bhm-seat-row">' +
              '<div class="bhm-seat-info">' +
                '<span class="bhm-seat-label">' + safeSeatLabel + '</span>' +
                '<div class="bhm-seat-key">' + safeSeatKey + '</div>' +
              '</div>' +
              '<button type="button" class="bhm-btn-copy" data-key="' + safeSeatKey + '">' + safeCopySeatText + '</button>' +
            '</div>'
          );
        }).join('');

        const safeAllKeys = escapeHtml(data.licenseKeys.join('\n'));
        resultBox.innerHTML = `
          <strong>${safeTeamTitle}</strong>
          <div class="bhm-seat-list">${safeKeysHtml}</div>
          <div class="bhm-copy-all-row">
            <button type="button" class="bhm-btn-copy" data-key="${safeAllKeys}">${safeCopyAllText}</button>
            <small class="bhm-muted-note">${safeTierHintHtml}</small>
          </div>
        `;
      } else {
        const primaryKey = data.licenseKey || data.licenseKeys[0];
        const safeKey = escapeHtml(primaryKey);
        const safeSuccessTitle = escapeHtml(isZh ? '授权密钥查询成功：' : 'License Retrieved Successfully:');
        const safeCopyBtnText = escapeHtml(isZh ? '复制授权码' : 'Copy License Key');
        const safeTierHintHtml = isZh
          ? '授权版本: <strong>' + safeTier + '</strong> • 复制后打开 BHM-PRO 全景大盘 → 升级 Pro 标签页粘贴即可离线激活。'
          : 'Tier: <strong>' + safeTier + '</strong> • Open BHM-PRO Dashboard → Upgrade Pro tab and paste to activate offline.';

        resultBox.innerHTML = `
          <strong>${safeSuccessTitle}</strong>
          <div class="bhm-single-key-box">${safeKey}</div>
          <div class="bhm-copy-all-row">
            <button type="button" class="bhm-btn-copy" data-key="${safeKey}">${safeCopyBtnText}</button>
            <small class="bhm-muted-note">${safeTierHintHtml}</small>
          </div>
        `;
      }

      resultBox.querySelectorAll('.bhm-btn-copy').forEach(btn => {
        btn.addEventListener('click', () => {
          window.copyLicenseKeyToClipboard(btn, btn.getAttribute('data-key') || '');
        });
      });
    } else if (res.status === 404 && lookupRetryCount < MAX_LOOKUP_RETRIES) {
      lookupRetryCount++;
      resultBox.className = 'lookup-result is-visible';
      const safeRetryPrefix = escapeHtml(isZh
        ? '订单正在由 Gumroad Webhook 处理中，将在 5 秒后自动重试...'
        : 'Order processing by Gumroad Webhook. Auto-retrying in 5 seconds...');
      resultBox.innerHTML = `<span>${safeRetryPrefix} (${lookupRetryCount}/${MAX_LOOKUP_RETRIES})</span>`;
      setTimeout(() => handleLicenseLookup({}), 5000);
    } else {
      lookupRetryCount = 0;
      resultBox.className = 'lookup-result is-visible error';
      resultBox.textContent = data.error || (isZh
        ? '未查询到该订单号与邮箱对应的有效授权。如果您刚刚完成支付，请稍候 1-2 分钟等待 Gumroad Webhook 处理完毕，或联系开发者邮箱 bhm@geoscore.help。'
        : 'No active license found for this Order ID and Email. If you just completed checkout, please wait 1-2 minutes for Gumroad webhook verification, or contact support at bhm@geoscore.help.');
    }
  } catch (err) {
    lookupRetryCount = 0;
    resultBox.className = 'lookup-result is-visible error';
    const safeGatewayErrHtml = isZh
      ? '无法连接至授权网关。只要您的订单扣款成功，授权记录已永久安全存档。请发送邮件至 <strong>bhm@geoscore.help</strong> 附上您的付款凭据。'
      : 'Unable to reach verification gateway. If your order was processed, your license key is safely recorded. Please contact <strong>bhm@geoscore.help</strong> with your order receipt.';
    resultBox.innerHTML = `${safeGatewayErrHtml}`;
  }
}

// ==========================================================================
// 2D GPU Sliding Tab Indicator Controller
// ==========================================================================
function initTabIndicatorGroup(containerSelector, buttonSelector) {
  const container = document.querySelector(containerSelector);
  if (!container) return null;

  let indicator = container.querySelector('.tab-indicator');
  if (!indicator) {
    indicator = document.createElement('div');
    indicator.className = 'tab-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    container.prepend(indicator);
  }

  function sync() {
    const activeBtn = container.querySelector(buttonSelector + '.active');
    if (!indicator || !activeBtn) return;
    const x = activeBtn.offsetLeft;
    const y = activeBtn.offsetTop + activeBtn.offsetHeight - 2;
    const w = activeBtn.offsetWidth;
    indicator.style.transform = `translate(${x}px, ${y}px) scaleX(${Math.max(1, w)})`;
  }

  requestAnimationFrame(sync);
  window.addEventListener('resize', sync);
  window.addEventListener('bhm-lang-changed', () => requestAnimationFrame(sync));

  return { sync };
}

// Interactive Feature Tabs
function setupTabs() {
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');
  if (!tabBtns.length || !tabPanels.length) return;

  const indicatorCtrl = initTabIndicatorGroup('.features-tabs-nav', '.tab-btn');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-tab');

      tabBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      tabPanels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      const targetPanel = document.getElementById(targetId);
      if (targetPanel) {
        targetPanel.classList.add('active');
      }
      if (indicatorCtrl) indicatorCtrl.sync();
    });
  });
}

// FAQ Accordion (CSS grid-template-rows: 0fr -> 1fr)
function setupFAQ() {
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach(item => {
    const question = item.querySelector('.faq-question, .faq-btn');
    if (!question) return;

    question.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');

      faqItems.forEach(other => {
        other.classList.remove('open');
        const q = other.querySelector('.faq-question, .faq-btn');
        if (q) q.setAttribute('aria-expanded', 'false');
      });

      if (!isOpen) {
        item.classList.add('open');
        question.setAttribute('aria-expanded', 'true');
      }
    });
  });
}

// Mobile Menu Toggle (Locked to .nav-links.active across all 12 HTML pages)
function setupMobileMenu() {
  const menuBtn = document.querySelector('.mobile-menu-btn');
  const navLinks = document.querySelector('.nav-links');

  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      const isActive = navLinks.classList.toggle('active');
      menuBtn.setAttribute('aria-expanded', String(isActive));
    });

    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('active');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }
}

// Legal Page View Mode Switcher (privacy.html, terms.html, refund.html)
function setupLegalMode() {
  const content = document.querySelector('.legal-content');
  const viewBtns = document.querySelectorAll('.legal-view-btn');
  if (!content && !viewBtns.length) return;

  function updateLegalView(mode) {
    if (!content) return;
    const validMode = (mode === 'zh' || mode === 'en' || mode === 'bilingual') ? mode : 'en';
    content.setAttribute('data-legal-mode', validMode);

    viewBtns.forEach(btn => {
      const btnMode = btn.getAttribute('data-mode') || btn.getAttribute('data-view-mode');
      const isActive = btnMode === validMode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
  }

  viewBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-mode') || btn.getAttribute('data-view-mode');
      updateLegalView(mode);
      if ((mode === 'zh' || mode === 'en') && window.BHM_LANDING_I18N && typeof window.BHM_LANDING_I18N.setLang === 'function') {
        window.BHM_LANDING_I18N.setLang(mode);
      }
    });
  });

  window.addEventListener('bhm-lang-changed', (e) => {
    const curMode = content ? content.getAttribute('data-legal-mode') : null;
    if (curMode !== 'bilingual' && e && e.detail && e.detail.lang) {
      updateLegalView(e.detail.lang);
    }
  });

  const initialMode = (window.BHM_CURRENT_LANG === 'zh' || window.BHM_CURRENT_LANG === 'en')
    ? window.BHM_CURRENT_LANG
    : (content ? content.getAttribute('data-legal-mode') || 'en' : 'en');
  updateLegalView(initialMode);
}

// Spotlight Pointer Tracking (strictly fine pointers / desktop hover only)
function setupSpotlight() {
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const panels = document.querySelectorAll('.spotlight-panel');
  if (!panels.length) return;

  panels.forEach(panel => {
    panel.addEventListener('pointermove', (e) => {
      const rect = panel.getBoundingClientRect();
      panel.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
      panel.style.setProperty('--my', (e.clientY - rect.top) + 'px');
    });
  });
}

// Check URL parameters for return after checkout redirect
function checkCheckoutSuccess() {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('checkout') === 'success' || urlParams.has('order_number') || urlParams.has('sale_id') || urlParams.has('_paddle_checkout') || urlParams.has('transaction_id')) {
    const orderId = urlParams.get('order_id') ||
                    urlParams.get('order_number') ||
                    urlParams.get('sale_id') ||
                    urlParams.get('transaction_id') ||
                    urlParams.get('_paddle_checkout') ||
                    urlParams.get('paddle_transaction_id') ||
                    urlParams.get('p_order_id') || '';
    const email = urlParams.get('email') || urlParams.get('customer_email') || '';
    showSuccessNotification(orderId, email);

    if (orderId) {
      const orderInput = document.getElementById('lookup-order-id');
      if (orderInput) orderInput.value = orderId;
    }
    if (email) {
      const emailInput = document.getElementById('lookup-email');
      if (emailInput) emailInput.value = email;
    }

    const lookupSection = document.getElementById('license-lookup');
    if (lookupSection) {
      setTimeout(() => {
        lookupSection.scrollIntoView({ behavior: 'smooth' });
      }, 400);
    }
  }
}

// ==========================================================================
// Hero Interactive Simulation Sandbox & Playbook Tabs
// ==========================================================================
function trackGA4Event(eventName, params = {}) {
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    try {
      window.gtag('event', eventName, params);
    } catch (_) {}
  }
}

let simPlaybookIndicatorCtrl = null;

function prefersReducedMotion() {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function animateCount(el, from, to, durationMs) {
  if (!el) return;
  if (prefersReducedMotion() || durationMs <= 0) {
    el.textContent = to.toLocaleString('en-US');
    return;
  }
  const start = performance.now();
  el.classList.remove('is-ticking');
  void el.offsetWidth;
  el.classList.add('is-ticking');

  function frame(now) {
    const t = Math.min(1, (now - start) / durationMs);
    const eased = 1 - Math.pow(1 - t, 3);
    const current = Math.round(from + (to - from) * eased);
    el.textContent = current.toLocaleString('en-US');
    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      el.textContent = to.toLocaleString('en-US');
    }
  }
  requestAnimationFrame(frame);
}

function triggerClassPop(el, className) {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

function setupHeroSimulation() {
  const runBtn = document.getElementById('runHeroDemoBtn');
  const ctaBox = document.getElementById('simCtaBox');
  const statsBar = document.querySelector('.simulation-stats');
  const simScannedVal = document.getElementById('simScannedVal');
  const simDeadVal = document.getElementById('simDeadVal');
  const simEcoVal = document.getElementById('simEcoVal');
  const simShieldVal = document.getElementById('simShieldVal');

  const simRows = [
    document.getElementById('simRow2'),
    document.getElementById('simRow3'),
    document.getElementById('simRow4'),
    document.getElementById('simRow5')
  ];
  const simTag2 = document.getElementById('simTag2');
  const simTag3 = document.getElementById('simTag3');
  const simTag4 = document.getElementById('simTag4');
  const simTag5 = document.getElementById('simTag5');

  if (!runBtn) return;

  let simTimers = [];
  let simRunning = false;
  let simPhase = 'idle';

  function clearSimTimers() {
    simTimers.forEach(id => clearTimeout(id));
    simTimers = [];
  }

  function setScanProgress(ratio) {
    if (statsBar) {
      statsBar.style.setProperty('--scan-progress', String(ratio));
    }
  }

  function syncSimLocale(lang) {
    const isZh = (lang || window.BHM_CURRENT_LANG) === 'zh';
    const labelEl = runBtn.querySelector('[data-i18n]') || runBtn.querySelector('span') || runBtn;
    if (simPhase === 'running') {
      labelEl.textContent = isZh ? '正在本地沙箱极速重构...' : 'Simulating Local Sandbox Engine...';
    } else if (simPhase === 'done') {
      labelEl.textContent = isZh ? '再次体验重构' : 'Re-run Simulation';
    } else {
      const defLabel = window.BHM_LANDING_I18N ? window.BHM_LANDING_I18N.t('demo.runBtn') : '';
      if (defLabel && defLabel !== 'demo.runBtn') labelEl.textContent = defLabel;
    }

    const rowMap = [
      { row: simRows[0], tag: simTag2, zhDone: '404 死链 (DoH 确诊)', enDone: '404 Dead (DoH Confirmed)' },
      { row: simRows[1], tag: simTag3, zhDone: '已归拢: 微软 / GitHub 生态', enDone: 'Clustered: Microsoft / GitHub' },
      { row: simRows[2], tag: simTag4, zhDone: '已保护: Figma 协作库', enDone: 'Shielded: Figma' },
      { row: simRows[3], tag: simTag5, zhDone: '已归拢: AWS 云生态', enDone: 'Clustered: AWS Cloud' }
    ];
    rowMap.forEach(({ row, tag, zhDone, enDone }) => {
      if (!tag) return;
      if (row && row.classList.contains('is-resolved')) {
        tag.textContent = isZh ? zhDone : enDone;
      } else {
        tag.textContent = isZh ? '等待探测' : 'Waiting';
      }
    });
  }

  function resetRows(isZh) {
    [simTag2, simTag3, simTag4, simTag5].forEach(tag => {
      if (!tag) return;
      tag.className = 'sim-tag sim-tag-pending';
      tag.textContent = isZh ? '等待探测' : 'Waiting';
    });
    simRows.forEach(row => {
      if (!row) return;
      row.classList.remove('is-scanning', 'is-resolved');
    });
  }

  function runSimulation(options) {
    const isAuto = !!(options && options.isAuto);
    if (simRunning) return;
    simRunning = true;
    simPhase = 'running';
    clearSimTimers();

    if (!isAuto) {
      trackGA4Event('run_hero_demo', { event_category: 'engagement' });
    }

    runBtn.disabled = true;
    const isZh = window.BHM_CURRENT_LANG === 'zh';
    const labelEl = runBtn.querySelector('[data-i18n]') || runBtn.querySelector('span') || runBtn;
    labelEl.textContent = isZh ? '正在本地沙箱极速重构...' : 'Simulating Local Sandbox Engine...';

    if (ctaBox) ctaBox.classList.add('hidden');
    resetRows(isZh);
    if (simScannedVal) simScannedVal.textContent = '0';
    if (simDeadVal) simDeadVal.textContent = '0';
    if (simEcoVal) simEcoVal.textContent = '0';
    if (simShieldVal) simShieldVal.textContent = '0';
    setScanProgress(0.08);

    const row2 = document.getElementById('simRow2');
    const row3 = document.getElementById('simRow3');
    const row4 = document.getElementById('simRow4');
    const row5 = document.getElementById('simRow5');

    animateCount(simScannedVal, 0, 1248, 1800);
    if (row2) row2.classList.add('is-scanning');

    simTimers.push(setTimeout(() => {
      setScanProgress(0.30);
      if (row2) { row2.classList.remove('is-scanning'); row2.classList.add('is-resolved'); }
      if (row3) row3.classList.add('is-scanning');
      animateCount(simDeadVal, 0, 48, 420);
      if (simTag2) {
        simTag2.className = 'sim-tag sim-tag-dead';
        simTag2.textContent = isZh ? '404 死链 (DoH 确诊)' : '404 Dead (DoH Confirmed)';
        triggerClassPop(simTag2, 'is-popping');
      }
    }, 350));

    simTimers.push(setTimeout(() => {
      setScanProgress(0.58);
      if (row3) { row3.classList.remove('is-scanning'); row3.classList.add('is-resolved'); }
      if (row4) row4.classList.add('is-scanning');
      animateCount(simDeadVal, 48, 142, 420);
      animateCount(simEcoVal, 0, 210, 450);
      if (simTag3) {
        simTag3.className = 'sim-tag sim-tag-eco';
        simTag3.textContent = isZh ? '已归拢: 微软 / GitHub 生态' : 'Clustered: Microsoft / GitHub';
        triggerClassPop(simTag3, 'is-popping');
      }
    }, 950));

    simTimers.push(setTimeout(() => {
      setScanProgress(0.82);
      if (row4) { row4.classList.remove('is-scanning'); row4.classList.add('is-resolved'); }
      if (row5) row5.classList.add('is-scanning');
      animateCount(simShieldVal, 0, 28, 380);
      if (simTag4) {
        simTag4.className = 'sim-tag sim-tag-shield';
        simTag4.textContent = isZh ? '已保护: Figma 协作库' : 'Shielded: Figma';
        triggerClassPop(simTag4, 'is-popping');
      }
    }, 1550));

    simTimers.push(setTimeout(() => {
      setScanProgress(1);
      if (row5) { row5.classList.remove('is-scanning'); row5.classList.add('is-resolved'); }
      animateCount(simEcoVal, 210, 486, 450);
      if (simTag5) {
        simTag5.className = 'sim-tag sim-tag-eco';
        simTag5.textContent = isZh ? '已归拢: AWS 云生态' : 'Clustered: AWS Cloud';
        triggerClassPop(simTag5, 'is-popping');
      }

      runBtn.disabled = false;
      simRunning = false;
      simPhase = 'done';
      syncSimLocale(window.BHM_CURRENT_LANG);
      if (ctaBox) {
        ctaBox.classList.remove('hidden');
        if (simPlaybookIndicatorCtrl) {
          requestAnimationFrame(() => simPlaybookIndicatorCtrl.sync());
        }
      }
    }, 2150));
  }

  runBtn.addEventListener('click', () => runSimulation({ isAuto: false }));
  window.addEventListener('bhm-lang-changed', (e) => {
    syncSimLocale((e && e.detail && e.detail.lang) || window.BHM_CURRENT_LANG);
  });
  syncSimLocale(window.BHM_CURRENT_LANG);

  if (!prefersReducedMotion()) {
    setTimeout(() => runSimulation({ isAuto: true }), 400);
  }
}

function setupScrollStagger() {
  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return;
  const containers = document.querySelectorAll('.pricing-grid, .arch-grid, .comparison-grid, .blog-grid');
  if (!containers.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const cards = entry.target.querySelectorAll('.pricing-card, .arch-card, .comparison-card, .blog-card');
      cards.forEach(card => card.classList.add('stagger-in'));
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });

  containers.forEach(grid => {
    const cards = grid.querySelectorAll('.pricing-card, .arch-card, .comparison-card, .blog-card');
    cards.forEach((card, idx) => {
      card.classList.add('stagger-ready', `stagger-delay-${Math.min(idx, 3)}`);
    });
    observer.observe(grid);
  });
}

function setupSimPlaybookTabs() {
  const tabBtns = document.querySelectorAll('.sim-playbook-tab');
  const panels = document.querySelectorAll('.sim-playbook-panel');
  if (!tabBtns.length || !panels.length) return;

  simPlaybookIndicatorCtrl = initTabIndicatorGroup('#simPlaybookTabs', '.sim-playbook-tab');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-sim-tab');
      tabBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      panels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      const targetPanel = document.getElementById(targetId);
      if (targetPanel) {
        targetPanel.classList.add('active');
      }
      if (simPlaybookIndicatorCtrl) simPlaybookIndicatorCtrl.sync();
      trackGA4Event('click_sim_playbook_tab', { event_category: 'engagement', tab: targetId });
    });
  });
}

function renderFallbackBadgeSvg(svgEl, score, dead) {
  if (!svgEl || typeof document === 'undefined') return;
  const ns = 'http://www.w3.org/2000/svg';
  while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);

  const labelText = 'Bookmark Health';
  const valueText = `${score}/100 · ${dead} dead`;
  const leftW = 112;
  const rightW = Math.max(96, valueText.length * 7 + 16);
  const totalW = leftW + rightW;
  const color = score >= 90 ? '#10B981' : (score >= 70 ? '#38BDF8' : (score >= 50 ? '#F59E0B' : '#EF4444'));

  svgEl.setAttribute('width', String(totalW));
  svgEl.setAttribute('height', '24');
  svgEl.setAttribute('viewBox', `0 0 ${totalW} 24`);

  const leftRect = document.createElementNS(ns, 'rect');
  leftRect.setAttribute('width', String(leftW));
  leftRect.setAttribute('height', '24');
  leftRect.setAttribute('rx', '4');
  leftRect.setAttribute('fill', '#161B22');
  svgEl.appendChild(leftRect);

  const rightRect = document.createElementNS(ns, 'rect');
  rightRect.setAttribute('x', String(leftW));
  rightRect.setAttribute('width', String(rightW));
  rightRect.setAttribute('height', '24');
  rightRect.setAttribute('rx', '4');
  rightRect.setAttribute('fill', color);
  svgEl.appendChild(rightRect);

  const leftTxt = document.createElementNS(ns, 'text');
  leftTxt.setAttribute('x', String(leftW / 2));
  leftTxt.setAttribute('y', '16');
  leftTxt.setAttribute('fill', '#F3F5F8');
  leftTxt.setAttribute('font-family', 'JetBrains Mono,ui-monospace,monospace');
  leftTxt.setAttribute('font-size', '11');
  leftTxt.setAttribute('font-weight', '600');
  leftTxt.setAttribute('text-anchor', 'middle');
  leftTxt.textContent = labelText;
  svgEl.appendChild(leftTxt);

  const rightTxt = document.createElementNS(ns, 'text');
  rightTxt.setAttribute('x', String(leftW + rightW / 2));
  rightTxt.setAttribute('y', '16');
  rightTxt.setAttribute('fill', '#04130D');
  rightTxt.setAttribute('font-family', 'JetBrains Mono,ui-monospace,monospace');
  rightTxt.setAttribute('font-size', '11');
  rightTxt.setAttribute('font-weight', '700');
  rightTxt.setAttribute('text-anchor', 'middle');
  rightTxt.textContent = valueText;
  svgEl.appendChild(rightTxt);
}

function setupBadgeGenerator() {
  const scoreRange = document.getElementById('badgeScoreRange');
  const scoreInput = document.getElementById('badgeScoreInput');
  const deadRange = document.getElementById('badgeDeadRange');
  const deadInput = document.getElementById('badgeDeadInput');
  const previewImg = document.getElementById('badgePreviewImg');
  const fallbackSvg = document.getElementById('badgeFallbackSvg');
  const mdInput = document.getElementById('badgeMarkdownCode');
  const htmlInput = document.getElementById('badgeHtmlCode');
  const copyMdBtn = document.getElementById('copyBadgeMdBtn');
  const copyHtmlBtn = document.getElementById('copyBadgeHtmlBtn');

  if (!scoreRange || !scoreInput || !deadRange || !deadInput || !previewImg || !mdInput || !htmlInput) return;

  function clampInt(val, min, max, fallback) {
    const n = parseInt(val, 10);
    if (Number.isNaN(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function updateBadge(scoreRaw, deadRaw, animateStage) {
    const score = clampInt(scoreRaw, 0, 100, 98);
    const dead = clampInt(deadRaw, 0, 50, 0);

    scoreRange.value = String(score);
    scoreInput.value = String(score);
    deadRange.value = String(dead);
    deadInput.value = String(dead);

    const badgeUrl = `https://bhm-pro-license-worker.geo-score.workers.dev/badge.svg?score=${score}&dead=${dead}`;
    const homeUrl = 'https://bhm.geoscore.help/';

    previewImg.classList.remove('hidden');
    if (fallbackSvg) {
      fallbackSvg.classList.add('hidden');
      renderFallbackBadgeSvg(fallbackSvg, score, dead);
    }
    previewImg.src = badgeUrl;

    if (animateStage) {
      triggerClassPop(document.getElementById('badgePreviewStage'), 'is-updated');
    }

    mdInput.value = `[![Bookmark Health](${badgeUrl})](${homeUrl})`;
    htmlInput.value = `<a href="${homeUrl}"><img src="${badgeUrl}" alt="Bookmark Health"></a>`;
  }

  previewImg.addEventListener('error', () => {
    previewImg.classList.add('hidden');
    if (fallbackSvg) {
      renderFallbackBadgeSvg(fallbackSvg, clampInt(scoreInput.value, 0, 100, 98), clampInt(deadInput.value, 0, 50, 0));
      fallbackSvg.classList.remove('hidden');
    }
  });

  previewImg.addEventListener('load', () => {
    previewImg.classList.remove('hidden');
    if (fallbackSvg) fallbackSvg.classList.add('hidden');
  });

  scoreRange.addEventListener('input', () => updateBadge(scoreRange.value, deadInput.value, true));
  scoreInput.addEventListener('input', () => updateBadge(scoreInput.value, deadInput.value, true));
  deadRange.addEventListener('input', () => updateBadge(scoreInput.value, deadRange.value, true));
  deadInput.addEventListener('input', () => updateBadge(scoreInput.value, deadInput.value, true));

  const copyStatusEl = document.getElementById('badgeCopyStatus');
  let copyStatusTimer = null;

  function fallbackCopyInput(inputEl) {
    try {
      inputEl.focus();
      inputEl.select();
      document.execCommand('copy');
    } catch (e) {}
  }

  function copySnippet(btn, inputEl, eventName) {
    if (!btn || !inputEl) return;
    const text = inputEl.value;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        navigator.clipboard.writeText(text).catch(() => fallbackCopyInput(inputEl));
      } catch (e) {
        fallbackCopyInput(inputEl);
      }
    } else {
      fallbackCopyInput(inputEl);
    }
    const isZh = window.BHM_CURRENT_LANG === 'zh';
    if (!btn.dataset.origLabel) {
      btn.dataset.origLabel = btn.textContent;
    }
    if (btn._copyTimer) clearTimeout(btn._copyTimer);
    if (copyStatusTimer) clearTimeout(copyStatusTimer);

    btn.textContent = isZh ? '已复制' : 'Copied!';
    btn.classList.add('is-copied');
    if (copyStatusEl) {
      copyStatusEl.textContent = isZh ? '已复制到剪贴板。' : 'Snippet copied to clipboard.';
    }

    btn._copyTimer = setTimeout(() => {
      const i18nKey = btn.getAttribute('data-i18n');
      const liveText = (i18nKey && window.BHM_LANDING_I18N) ? window.BHM_LANDING_I18N.t(i18nKey) : '';
      btn.textContent = (liveText && liveText !== i18nKey) ? liveText : (btn.dataset.origLabel || 'Copy');
      btn.classList.remove('is-copied');
    }, 2500);

    copyStatusTimer = setTimeout(() => {
      if (copyStatusEl) copyStatusEl.textContent = '';
    }, 2500);

    trackGA4Event(eventName, { event_category: 'engagement' });
  }

  if (copyMdBtn) {
    copyMdBtn.addEventListener('click', () => copySnippet(copyMdBtn, mdInput, 'copy_badge_markdown'));
  }
  if (copyHtmlBtn) {
    copyHtmlBtn.addEventListener('click', () => copySnippet(copyHtmlBtn, htmlInput, 'copy_badge_html'));
  }

  updateBadge(scoreInput.value, deadInput.value);
}

function setupGA4Tracking() {
  document.querySelectorAll('a[href*="chromewebstore.google.com"]').forEach(link => {
    link.addEventListener('click', () => {
      trackGA4Event('click_cws_install', { event_category: 'conversion', link_url: link.href });
    });
  });

  document.querySelectorAll('a[href*="bhm-pro-lifetime"]').forEach(link => {
    link.addEventListener('click', () => {
      trackGA4Event('click_gumroad_lifetime', { event_category: 'conversion', value: 14.90, currency: 'USD' });
    });
  });

  document.querySelectorAll('a[href*="bhm-pro-team"]').forEach(link => {
    link.addEventListener('click', () => {
      trackGA4Event('click_gumroad_team', { event_category: 'conversion', value: 39.00, currency: 'USD' });
    });
  });

  document.querySelectorAll('a[href*="bhm-pro-30day"]').forEach(link => {
    link.addEventListener('click', () => {
      trackGA4Event('click_gumroad_30d', { event_category: 'conversion', value: 4.90, currency: 'USD' });
    });
  });
}

// DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  if (PRIMARY_PAYMENT === 'paddle') {
    initPaddle();
  }
  setupTabs();
  setupFAQ();
  setupMobileMenu();
  setupLegalMode();
  setupSpotlight();
  setupScrollStagger();
  setupHeroSimulation();
  setupSimPlaybookTabs();
  setupBadgeGenerator();
  setupGA4Tracking();
  checkCheckoutSuccess();

  const lookupForm = document.getElementById('license-lookup-form');
  if (lookupForm) {
    lookupForm.addEventListener('submit', handleLicenseLookup);
  }
});
