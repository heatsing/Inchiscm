(() => {
  "use strict";
  const siteKey = document.currentScript?.dataset.sitekey;
  if (!siteKey || location.origin !== "https://inchiscm.com" || location.pathname !== "/") return;

  async function assess() {
    try {
      await new Promise(resolve => window.grecaptcha.ready(resolve));
      const token = await window.grecaptcha.execute(siteKey, { action: "homepage" });
      if (token) await fetch("/api/recaptcha", {
        method: "POST", body: token, mode: "same-origin", credentials: "omit",
        cache: "no-store", referrerPolicy: "origin", redirect: "error",
      });
    } catch { /* Assessment is optional. The converter works offline and with blockers. */ }
  }
  function load() {
    if (!navigator.onLine || document.getElementById("homepage-recaptcha")) return;
    const script = document.createElement("script");
    script.id = "homepage-recaptcha";
    script.src = "https://www.google.com/recaptcha/api.js?render=" + encodeURIComponent(siteKey);
    script.async = true;
    script.addEventListener("load", assess, { once: true });
    document.head.append(script);
  }
  if ("requestIdleCallback" in window) window.requestIdleCallback(load, { timeout: 3000 });
  else setTimeout(load, 1000);
})();
