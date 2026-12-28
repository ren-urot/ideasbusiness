/* ---------- Hosting helpers ---------- */
// Opened by double-clicking a file: folder links need the file name.
if (window.location.protocol === "file:") {
  document.querySelectorAll('a[href]').forEach((link) => {
    if (link.protocol === "file:" && link.pathname.endsWith("/")) link.pathname += "index.html";
  });
}
// Keep the temporary GitHub copy out of search results.
if (window.location.hostname.endsWith("github.io")) {
  document.head.append(Object.assign(document.createElement("meta"), { name: "robots", content: "noindex" }));
}

"use strict";

/* ---------- Mobile navigation ---------- */
const menuButton = document.querySelector(".menu-button");
const navigation = document.getElementById("main-navigation");

if (menuButton && navigation) {
  const dropdown = navigation.querySelector(".nav-dropdown");
  const dropdownToggle = dropdown.querySelector(".nav-dropdown-toggle");
  const setDropdown = (open) => {
    dropdown.classList.toggle("open", open);
    dropdownToggle.setAttribute("aria-expanded", String(open));
  };
  const setMenu = (open) => {
    navigation.classList.toggle("open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    if (!open) setDropdown(false);
  };
  const isOpen = () => navigation.classList.contains("open");

  menuButton.addEventListener("click", () => setMenu(!isOpen()));
  navigation.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  dropdownToggle.addEventListener("click", () => setDropdown(!dropdown.classList.contains("open")));
  dropdown.addEventListener("focusout", (event) => {
    // Close after tabbing past the last service, but not when a tap leaves nothing focused.
    if (event.relatedTarget && !dropdown.contains(event.relatedTarget)) setDropdown(false);
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".nav-dropdown")) setDropdown(false);
    if (isOpen() && !event.target.closest(".site-header")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (dropdown.classList.contains("open")) {
      setDropdown(false);
      dropdownToggle.focus();
      return;
    }
    if (!isOpen()) return;
    setMenu(false);
    menuButton.focus();
  });
}

/* ---------- Show the caption when a photo fails to load ---------- */
document.querySelectorAll("figure > img").forEach((image) => {
  const showFallback = () => {
    image.hidden = true;
    if (image.nextElementSibling) image.nextElementSibling.hidden = false;
  };
  image.addEventListener("error", showFallback, { once: true });
  if (image.complete && !image.naturalWidth && image.loading !== "lazy") showFallback();
});

/* ---------- Testimonials (from ideasbusiness.ky; the first one is in the HTML) ---------- */
const quote = document.getElementById("testimonial-quote");
if (quote) {
  const author = document.getElementById("testimonial-author");
  const dots = document.querySelector(".dots");
  const testimonials = [
    [quote.textContent, author.textContent],
    ["“Ideas Business has been an invaluable partner for our company over the past year. Their notary services are efficient, professional, and always handled with confidentiality. We’ve also relied on their administrative support for licensing and compliance matters, and the process has been seamless every time. Highly recommended for any business in Grand Cayman.”", "– Financial Services Company Manager (2025)"],
    ["“Starting my small business felt overwhelming, but Ideas Business made it simple. From trade and business licensing to document notarization, everything was handled quickly and professionally. Their guidance saved me time and stress. I wouldn’t go anywhere else.”", "– Local Business Owner (2024)"],
    ["“I have been using Ideas Business for several years now, and their consistency is what stands out. Whether it’s renewing licenses, notarizing documents, or assisting with government paperwork, the service is always prompt and reliable.”", "– Auto Sales Manager (2023)"],
    ["“As someone new to the Cayman Islands, I had no idea where to start with documentation and applications. Ideas Business guided me through every step, from work permit paperwork to notarizing personal documents. Their patience and knowledge made all the difference.”", "– Expatriate Professional (2022)"],
    ["“Our organization has benefited greatly from the compliance and administrative support provided by Ideas Business. Their understanding of nonprofit requirements and attention to detail helped us stay compliant and organized. A trusted and dependable service provider.”", "– Sports Club President (2021)"],
    ["“I needed documents notarized quickly for overseas use, and Ideas Business delivered excellent service. The process was smooth, efficient, and reasonably priced. I appreciated the courteous and professional approach.”", "– Private Client (2019)"],
    ["“From the early days of my business, Ideas Business has been a reliable support system. Their assistance with administrative tasks and document services allowed me to focus on growing my company. Their service has always been trustworthy and professional.”", "– Early Client (2018)"],
  ];
  let active = 0;

  dots.replaceChildren(...testimonials.map(() => document.createElement("span")));
  const show = (index) => {
    active = (index + testimonials.length) % testimonials.length;
    [quote.textContent, author.textContent] = testimonials[active];
    [...dots.children].forEach((dot, i) => dot.classList.toggle("active", i === active));
  };
  show(0);

  // Reserve room for the longest quote so the arrows stay put when the text changes.
  const box = quote.closest("blockquote");
  const reserveHeight = () => {
    const copy = box.cloneNode(true);
    copy.removeAttribute("aria-live");
    copy.setAttribute("aria-hidden", "true");
    copy.style.cssText = `position: absolute; visibility: hidden; min-height: 0; width: ${box.offsetWidth}px;`;
    const [text, name] = copy.children;
    text.removeAttribute("id");
    name.removeAttribute("id");
    box.after(copy);
    const heights = testimonials.map(([words, person]) => {
      text.textContent = words;
      name.textContent = person;
      return copy.offsetHeight;
    });
    copy.remove();
    box.style.minHeight = `${Math.max(...heights)}px`;
  };
  reserveHeight();
  document.fonts.ready.then(reserveHeight);
  window.addEventListener("resize", reserveHeight);

  document.querySelectorAll("[data-testimonial-step]").forEach((button) => {
    button.addEventListener("click", () => show(active + Number(button.dataset.testimonialStep)));
  });
}

/* ---------- Appointment forms (booking dialog and Contact page) ---------- */
// send.php, in the site's main folder, emails each request. It needs a web host with PHP.
const FORM_ENDPOINT = new URL("../send.php", document.currentScript.src);

// Each check returns an error message, or "" when the value is fine.
const validators = {
  name(value) {
    if (!value) return "Please enter your name.";
    return value.length >= 2 && /\p{L}/u.test(value) && !/\d/.test(value) ? "" : "Please enter a valid name, without numbers.";
  },
  email(value) {
    if (!value) return "Please enter your email address.";
    return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(value) ? "" : "Please enter a valid email address, such as name@example.com.";
  },
  phone(value) {
    if (!value) return ""; // optional
    const digits = value.replace(/\D/g, "").length;
    return /^\+?[\d\s().-]+$/.test(value) && digits >= 7 && digits <= 15 ? "" : "Please enter a valid phone number, such as +1 345 946-8081.";
  },
  service(value) {
    return value ? "" : "Please select a service.";
  },
  message(value) {
    if (!value) return "Please tell us what you need.";
    return value.length >= 10 ? "" : "Please add a little more detail (at least 10 characters).";
  },
};

function selectService(form, slug) {
  const index = ["notary-public-services", "real-estate-and-timeshare-closings", "consultancy-services"].indexOf(slug);
  if (index >= 0) form.elements.namedItem("service").selectedIndex = index + 1; // 0 is "Select a service"
}

document.querySelectorAll("[data-contact-form]").forEach((form) => {
  const status = form.querySelector(".form-status");

  // Links such as contact-us/?service=consultancy-services preselect a service.
  selectService(form, new URLSearchParams(window.location.search).get("service"));

  // Show our own messages instead of the browser's pop-ups.
  form.noValidate = true;
  const fields = Object.keys(validators).map((name) => form.elements.namedItem(name));
  const validate = (field) => {
    const message = validators[field.name](field.value.trim());
    field.classList.toggle("is-invalid", Boolean(message));
    field.classList.toggle("is-valid", !message && field.value.trim() !== "");
    field.setAttribute("aria-invalid", String(Boolean(message)));
    document.getElementById(`${field.name}-error`).textContent = message;
    return !message;
  };
  fields.forEach((field) => {
    // Check a field once it has been filled in, then keep it up to date while it is corrected.
    field.addEventListener("change", () => validate(field));
    field.addEventListener("input", () => {
      if (field.classList.contains("is-invalid")) validate(field);
    });
  });
  form.addEventListener("reset", () => {
    status.hidden = true;
    fields.forEach((field) => {
      field.classList.remove("is-invalid", "is-valid");
      field.removeAttribute("aria-invalid");
      document.getElementById(`${field.name}-error`).textContent = "";
    });
  });

  const button = form.querySelector('[type="submit"]');
  const buttonText = button.textContent;
  const showStatus = (type, message) => {
    status.className = `form-status alert alert-${type} mb-0`;
    status.textContent = message;
    status.hidden = false;
    status.focus();
  };

  async function send() {
    const data = new FormData(form);
    const email = data.get("email");
    button.disabled = true;
    button.textContent = "Sending…";
    status.hidden = true;
    try {
      const response = await fetch(FORM_ENDPOINT, {
        method: "POST",
        body: data,
        signal: AbortSignal.timeout(20000),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message);
      form.reset();
      showStatus("success", `Thank you. Your request was sent successfully. We’ll reply to ${email}.`);
    } catch (error) {
      // Keep what the visitor typed so they can try again.
      console.error("Form was not sent:", error);
      showStatus("danger", "Sorry, we couldn’t confirm your request was sent. Please try again, or call +1 345 946-8081.");
    } finally {
      button.disabled = false;
      button.textContent = buttonText;
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (button.disabled) return;
    const invalid = fields.filter((field) => !validate(field));
    if (invalid.length) {
      status.hidden = true;
      invalid[0].focus();
      return;
    }
    fields.forEach((field) => {
      if (field.tagName !== "SELECT") field.value = field.value.trim();
    });
    send();
  });
});

const appointmentDialog = document.getElementById("appointment-modal");
if (appointmentDialog) {
  const modal = new bootstrap.Modal(appointmentDialog);
  const form = appointmentDialog.querySelector("form");
  let trigger;

  document.querySelectorAll("[data-appointment]").forEach((button) => {
    button.addEventListener("click", () => {
      trigger = button;
      form.reset();
      selectService(form, button.dataset.service);
      modal.show();
    });
  });
  appointmentDialog.addEventListener("shown.bs.modal", () => form.elements.namedItem("name").focus());
  appointmentDialog.addEventListener("hidden.bs.modal", () => trigger?.focus());
}

/* ---------- Back to top ---------- */
{
  // "fixed-bottom" lets Bootstrap keep the button in place while a pop-up hides the scrollbar.
  const bar = document.createElement("div");
  bar.className = "back-to-top fixed-bottom";
  bar.innerHTML = `<button type="button" aria-label="Back to top"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>`;
  document.body.append(bar);
  const toggle = () => bar.classList.toggle("is-visible", window.scrollY > 500);
  window.addEventListener("scroll", toggle, { passive: true });
  toggle();
  bar.firstElementChild.addEventListener("click", () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
    document.querySelector(".site-header a")?.focus({ preventScroll: true });
  });
}
