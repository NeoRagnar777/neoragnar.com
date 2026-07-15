(() => {
  "use strict";

  const SITE_NAME = "NeoRagnar";
  const MEASUREMENT_ID = "G-36GB6196C2";
  const STORAGE_KEY = "neoragnar:analytics-consent";
  const PRODUCTION_HOSTS = new Set(["neoragnar.com", "www.neoragnar.com"]);
  const ACCENT = "#35e7ff";
  const PANEL = "#070a0f";
  const TEXT = "#eafcff";

  let analyticsLoaded = false;
  let analyticsAllowed = false;
  let lastPath = "";

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = window.gtag || gtag;

  gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    wait_for_update: 500,
  });
  gtag("set", "ads_data_redaction", true);

  function readChoice() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }

  function writeChoice(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // Consent still applies for this page when storage is unavailable.
    }
  }

  function sanitizedReferrer() {
    if (!document.referrer) return "";
    try {
      const referrer = new URL(document.referrer);
      return referrer.origin + referrer.pathname;
    } catch {
      return "";
    }
  }

  function clearAnalyticsCookies() {
    document.cookie.split(";").forEach((part) => {
      const name = part.split("=")[0].trim();
      if (!/^_ga(?:_|$)|^_gid$|^_gat/.test(name)) return;
      document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
      document.cookie = `${name}=; Max-Age=0; path=/; domain=.${location.hostname.replace(/^www\./, "")}; SameSite=Lax`;
    });
  }

  function trackPage() {
    if (!analyticsAllowed) return;
    const path = location.pathname || "/";
    if (path === lastPath) return;
    lastPath = path;
    gtag("event", "page_view", {
      page_title: document.title,
      page_location: location.origin + path,
      page_path: path,
      page_referrer: sanitizedReferrer(),
    });
  }

  function watchNavigation() {
    ["pushState", "replaceState"].forEach((method) => {
      const original = history[method];
      history[method] = function () {
        const result = original.apply(this, arguments);
        queueMicrotask(trackPage);
        return result;
      };
    });
    window.addEventListener("popstate", trackPage);
  }

  function loadAnalytics() {
    analyticsAllowed = true;
    gtag("consent", "update", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });

    if (analyticsLoaded || !PRODUCTION_HOSTS.has(location.hostname)) return;
    analyticsLoaded = true;

    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(MEASUREMENT_ID)}`;
    document.head.appendChild(script);

    gtag("js", new Date());
    gtag("config", MEASUREMENT_ID, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_flags: "SameSite=None;Secure",
    });
    watchNavigation();
    trackPage();
  }

  function installStyles() {
    if (document.getElementById("site-analytics-styles")) return;
    const style = document.createElement("style");
    style.id = "site-analytics-styles";
    style.textContent = `
      .site-analytics-panel{position:fixed;z-index:2147483646;left:clamp(12px,3vw,32px);right:clamp(12px,3vw,32px);bottom:clamp(12px,3vw,28px);max-width:760px;margin:auto;padding:18px 20px;border:1px solid color-mix(in srgb,${ACCENT} 42%,transparent);border-radius:14px;background:${PANEL};color:${TEXT};box-shadow:0 20px 70px rgba(0,0,0,.55);font:14px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace}
      .site-analytics-panel strong{display:block;margin-bottom:5px;color:${ACCENT};font-size:12px;letter-spacing:.12em;text-transform:uppercase}
      .site-analytics-panel p{margin:0;color:color-mix(in srgb,${TEXT} 78%,transparent)}
      .site-analytics-panel a{color:${ACCENT};text-underline-offset:3px}
      .site-analytics-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
      .site-analytics-actions button{min-height:42px;padding:9px 15px;border:1px solid color-mix(in srgb,${TEXT} 24%,transparent);border-radius:8px;background:transparent;color:${TEXT};cursor:pointer;font:600 12px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.04em}
      .site-analytics-actions button[data-consent="granted"]{border-color:${ACCENT};background:${ACCENT};color:#08090d}
      .site-analytics-actions button:focus-visible,.site-analytics-choices:focus-visible{outline:2px solid ${ACCENT};outline-offset:3px}
      .site-analytics-choices{position:fixed;z-index:2147483645;right:12px;bottom:12px;padding:7px 10px;border:1px solid color-mix(in srgb,${ACCENT} 45%,transparent);border-radius:999px;background:${PANEL};color:${TEXT};cursor:pointer;font:10px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.06em;text-transform:uppercase}
      @media (min-width:720px){.site-analytics-panel{display:grid;grid-template-columns:1fr auto;align-items:center;gap:22px}.site-analytics-actions{margin-top:0}}
    `;
    document.head.appendChild(style);
  }

  function choicesControl() {
    let control = document.querySelector("[data-analytics-choices]");
    if (control) return control;
    control = document.createElement("button");
    control.type = "button";
    control.dataset.analyticsChoices = "";
    control.dataset.generated = "true";
    control.className = "site-analytics-choices";
    control.textContent = "Privacy choices";
    document.body.appendChild(control);
    return control;
  }

  function closePanel() {
    document.getElementById("site-analytics-consent")?.remove();
    const control = choicesControl();
    if (control.dataset.generated) control.hidden = false;
  }

  function saveChoice(value) {
    const wasLoaded = analyticsLoaded;
    writeChoice(value);
    closePanel();

    if (value === "granted") {
      loadAnalytics();
      return;
    }

    analyticsAllowed = false;
    gtag("consent", "update", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    clearAnalyticsCookies();
    if (wasLoaded) location.reload();
  }

  function showPanel(focusPanel = false) {
    installStyles();
    document.getElementById("site-analytics-consent")?.remove();
    const control = choicesControl();
    if (control.dataset.generated) control.hidden = true;

    const panel = document.createElement("aside");
    panel.id = "site-analytics-consent";
    panel.className = "site-analytics-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "false");
    panel.setAttribute("aria-labelledby", "site-analytics-title");
    panel.innerHTML = `
      <div>
        <strong id="site-analytics-title">${SITE_NAME} analytics</strong>
        <p>Optional Google Analytics helps us understand page views and basic interactions. It stays off unless you allow it, advertising storage stays off, and URL query strings are excluded. <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google privacy information</a>.</p>
      </div>
      <div class="site-analytics-actions">
        <button type="button" data-consent="denied">Keep analytics off</button>
        <button type="button" data-consent="granted">Allow analytics</button>
      </div>
    `;
    panel.querySelector('[data-consent="denied"]').addEventListener("click", () => saveChoice("denied"));
    panel.querySelector('[data-consent="granted"]').addEventListener("click", () => saveChoice("granted"));
    document.body.appendChild(panel);
    if (focusPanel) panel.querySelector("button")?.focus();
  }

  document.addEventListener("click", (event) => {
    const origin = event.target;
    const target = origin instanceof Element
      ? origin.closest("[data-analytics-choices]")
      : origin instanceof Node
        ? origin.parentElement?.closest("[data-analytics-choices]")
        : null;
    if (!target) return;
    event.preventDefault();
    showPanel(true);
  });

  installStyles();
  choicesControl();
  const savedChoice = readChoice();
  if (savedChoice === "granted") loadAnalytics();
  else if (savedChoice !== "denied") showPanel();
})();
