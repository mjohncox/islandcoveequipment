/* Island Cove Equipment LLC — Main Site JS */
(function () {
  // Replace with your deployed Google Apps Script Web App URL after setup (see apps-script/README.md)
  const FORM_ENDPOINT = "https://script.google.com/macros/s/AKfycbxvtEqbtdBQIc6Xa1GIGjdW7Brlu4HH3yJ4dr0dbMaVTOJ9omx3oIeXiZBtqvcdqeqj/exec";
  // Icebox Accounting lead intake (primary). The Apps Script above stays on as a backup copy to the Website Leads sheet.
  const ICEBOX_ENDPOINT = "https://icebox-accounting.apps.grok.bot/api/public/leads/6ca6cf30-3712-41a9-9f4b-31b49015d740";

  // Mobile menu toggle
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav-links");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  // Dropdown toggle for mobile & keyboard
  document.querySelectorAll(".has-dropdown > .nav-drop-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const li = btn.closest(".has-dropdown");
      const open = li.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
    });
  });

  // Footer copyright year
  const yr = document.getElementById("year");
  if (yr) yr.textContent = String(new Date().getFullYear());

  // Native Lead Form
  const form = document.getElementById("lead-form");
  if (!form) return;
  const startedAt = Date.now();
  const utm = {};
  try {
    const qs = new URLSearchParams(window.location.search);
    ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].forEach((k) => { if (qs.get(k)) utm[k] = qs.get(k); });
  } catch (_) {}

  const hearSelect = document.getElementById("hear-about");
  const otherWrap = document.getElementById("other-specify-wrap");
  const otherInput = document.getElementById("hear-other");
  const phoneInput = document.getElementById("phone");
  const submitBtn = document.getElementById("submit-btn");
  const statusBox = document.getElementById("form-status");

  if (hearSelect && otherWrap) {
    const syncOther = () => {
      const isOther = hearSelect.value === "Other";
      otherWrap.style.display = isOther ? "block" : "none";
      if (otherInput) otherInput.required = isOther;
    };
    hearSelect.addEventListener("change", syncOther);
    syncOther();
  }

  // Light phone number formatting
  if (phoneInput) {
    phoneInput.addEventListener("input", () => {
      const digits = phoneInput.value.replace(/\D/g, "").slice(0, 10);
      if (digits.length >= 7) {
        phoneInput.value = "(" + digits.slice(0, 3) + ") " + digits.slice(3, 6) + "-" + digits.slice(6);
      } else if (digits.length >= 4) {
        phoneInput.value = "(" + digits.slice(0, 3) + ") " + digits.slice(3);
      } else {
        phoneInput.value = digits;
      }
    });
  }

  function showStatus(type, html) {
    if (!statusBox) return;
    statusBox.className = "form-status show " + type;
    statusBox.innerHTML = html;
    statusBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;

    const services = Array.from(form.querySelectorAll('input[name="services"]:checked')).map((el) => el.value);
    const payload = {
      firstName: form.firstName.value.trim(),
      lastName: form.lastName.value.trim(),
      phone: form.phone.value.trim(),
      email: form.email.value.trim(),
      services: services.join(", "),
      hearAbout: form.hearAbout.value,
      hearOther: form.hearOther ? form.hearOther.value.trim() : "",
      street: form.street ? form.street.value.trim() : "",
      city: form.city ? form.city.value.trim() : "",
      state: form.state ? form.state.value.trim() : "MI",
      zip: form.zip ? form.zip.value.trim() : "",
      details: form.details ? form.details.value.trim() : "",
      website: form.website ? form.website.value : "",
      pageUrl: window.location.href,
      submittedAt: new Date().toISOString()
    };

    // Honeypot triggered — silently pretend success
    if (payload.website) {
      form.reset();
      showStatus("success", "<strong>Thank you!</strong> Your request has been received. Matthew will be in touch soon.");
      return;
    }

    // Graceful fallback if Apps Script endpoint isn't wired yet
    if (!FORM_ENDPOINT) {
      const subject = encodeURIComponent("Free Estimate Request — " + payload.firstName + " " + payload.lastName);
      const body = encodeURIComponent(
        "Name: " + payload.firstName + " " + payload.lastName + "\n" +
        "Phone: " + payload.phone + "\n" +
        "Email: " + (payload.email || "N/A") + "\n" +
        "Services: " + (payload.services || "Not specified") + "\n" +
        "Heard About Us: " + payload.hearAbout + (payload.hearOther ? " (" + payload.hearOther + ")" : "") + "\n" +
        "Address: " + [payload.street, payload.city, payload.state, payload.zip].filter(Boolean).join(", ") + "\n\n" +
        "Project Details:\n" + (payload.details || "N/A")
      );
      showStatus(
        "info",
        '<strong>Almost there!</strong> Our online form backend is being connected. Please call Matthew directly at <a href="tel:2485345651">(248) 534-5651</a> or <a href="mailto:island.cove.equipment@gmail.com?subject=' +
          subject + '&body=' + body + '">click here to send your details by email</a>.'
      );
      return;
    }

    const origText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending request...";

    try {
      const iceboxPayload = Object.assign({}, payload, utm, { services: services, startedAt: startedAt });
      const sendIcebox = fetch(ICEBOX_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(iceboxPayload)
      }).then((r) => { if (!r.ok) throw new Error("Icebox HTTP " + r.status); return r; });
      const sendSheet = fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      }).then((r) => { if (!r.ok) throw new Error("Sheet HTTP " + r.status); return r; });
      // Succeed if either destination accepted the lead.
      const results = await Promise.allSettled([sendIcebox, sendSheet]);
      if (!results.some((x) => x.status === "fulfilled")) throw new Error("All lead destinations failed");
      form.reset();
      if (otherWrap) otherWrap.style.display = "none";
      showStatus(
        "success",
        "<strong>Request received!</strong> Thanks, " + payload.firstName + ". Matthew will review your project details and follow up shortly. Need something sooner? Call <a href=\"tel:2485345651\">(248) 534-5651</a>."
      );
    } catch (err) {
      showStatus(
        "error",
        '<strong>Could not send online right now.</strong> Please call or text Matthew at <a href="tel:2485345651">(248) 534-5651</a> or email <a href="mailto:island.cove.equipment@gmail.com">island.cove.equipment@gmail.com</a>.'
      );
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
  });
})();
