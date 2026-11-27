(() => {
  const form = document.querySelector(".contact-form");
  const container = document.getElementById("contact-captcha");
  const status = document.getElementById("contact-status");
  const send = form.querySelector(".contact-send");
  const endpoint = "https://script.google.com/macros/s/AKfycbzraSyokiECouPkjZWCLtaLK7gskCrGufV5uDcKdcy_hcsDVbB2KS_lQ5tpOOHYoOjh/exec";
  const siteKey = "6Le-cjUuAAAAABmp_I60xGySMTbWrqbS46qi6oD9";
  let widget;
  let loading = false;
  let sending = false;
  let previousFields;
  let requestId;

  function notice(message, emailFallback = false) {
    status.textContent = message;
    if (emailFallback) {
      const link = document.createElement("a");
      link.href = "mailto:contact@nomadai.org";
      link.textContent = "Email support directly";
      status.append(" ", link, ".");
    }
  }

  function loadCaptcha() {
    if (loading) return;
    loading = true;
    window.dictionaryCaptchaReady = () => {
      widget = window.grecaptcha.render(container, {
        sitekey: siteKey,
        size: window.matchMedia("(max-width: 360px)").matches ? "compact" : "normal",
        callback: () => { send.disabled = sending; notice(""); },
        "expired-callback": () => { send.disabled = true; notice("The checkbox expired. Please complete it again."); },
        "error-callback": () => { send.disabled = true; notice("Google’s spam check couldn’t load. Refresh the page to retry.", true); }
      });
    };
    const script = document.createElement("script");
    script.src = "https://www.google.com/recaptcha/api.js?onload=dictionaryCaptchaReady&render=explicit";
    script.async = true;
    script.onerror = () => notice("Google’s spam check couldn’t load. Refresh the page to retry.", true);
    document.head.append(script);
  }

  form.addEventListener("focusin", loadCaptcha, { once: true });
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        loadCaptcha();
      }
    }, { rootMargin: "240px" });
    observer.observe(form);
  } else {
    loadCaptcha();
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (sending) return;
    const token = widget === undefined ? "" : window.grecaptcha.getResponse(widget);
    if (!token) { notice("Complete the checkbox before sending."); return; }
    const data = new FormData(form);
    const fields = { app: form.dataset.app, name: data.get("name").trim(), email: data.get("email").trim(), message: data.get("message").trim() };
    if (!fields.message) { notice("Please enter a message."); form.elements.message.focus(); return; }
    const fingerprint = JSON.stringify(fields);
    if (fingerprint !== previousFields) {
      previousFields = fingerprint;
      requestId = crypto.randomUUID();
    }
    sending = true;
    send.disabled = true;
    form.setAttribute("aria-busy", "true");
    for (const field of [form.elements.name, form.elements.email, form.elements.message]) field.readOnly = true;
    notice("Sending your message…");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 35000);
    try {
      // A plain-text POST can reach the public Apps Script endpoint without a CORS preflight.
      const response = await fetch(endpoint, {
        method: "POST", credentials: "omit", referrerPolicy: "no-referrer",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: JSON.stringify({ ...fields, id: requestId, captcha: token, website: data.get("website") }),
        signal: controller.signal
      });
      if (!response.ok) throw new Error("Delivery unavailable");
      const result = await response.json();
      switch (result.status) {
        case "sent":
          form.reset();
          previousFields = undefined;
          notice("Your message was sent. We’ll reply to " + fields.email + ".");
          break;
        case "captcha": notice("The spam check expired or failed. Please complete the checkbox again."); break;
        case "invalid": notice("Check your email address and message, then try again."); break;
        case "limited": notice("The form has received too many messages. Please try again later.", true); break;
        case "pending": notice("Delivery is still unconfirmed. Keep your message here and retry in a minute.", true); break;
        default: throw new Error("Delivery unavailable");
      }
    } catch {
      notice("We couldn’t confirm delivery. Your message is still here. Complete the checkbox and retry.", true);
    } finally {
      clearTimeout(timeout);
      sending = false;
      send.disabled = true;
      form.removeAttribute("aria-busy");
      for (const field of [form.elements.name, form.elements.email, form.elements.message]) field.readOnly = false;
      window.grecaptcha.reset(widget);
    }
  });
})();
