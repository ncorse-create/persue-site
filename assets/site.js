(() => {
  const header = document.querySelector(".site-header");
  const menu = header.querySelector(".menu");
  const links = header.querySelector("nav");
  const features = header.querySelector("details");
  const desktop = matchMedia("(min-width: 941px)");
  const expanded = () => menu.getAttribute("aria-expanded") === "true";

  function closeMenu() {
    features.open = false;
    menu.setAttribute("aria-expanded", "false");
  }

  menu.addEventListener("click", () => {
    if (expanded()) closeMenu();
    else menu.setAttribute("aria-expanded", "true");
  });
  desktop.addEventListener("change", closeMenu);
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (features.open) {
      features.open = false;
      features.querySelector("summary").focus();
    } else if (expanded()) {
      closeMenu();
      menu.focus();
    }
  });
  document.addEventListener("click", event => {
    if (event.target.closest("a") || !header.contains(event.target)) closeMenu();
    else if (!features.contains(event.target)) features.open = false;
  });
  document.addEventListener("focusin", event => {
    if (!features.contains(event.target)) features.open = false;
    if (!links.contains(event.target) && !menu.contains(event.target)) closeMenu();
  });

  // Native mailto forms and direct email links also work without JavaScript.
  const fieldLabels = {
    name: "Name", business: "Business", email: "Email", phone: "Phone",
    kind: "Project type", budget: "Rough budget", message: "Message"
  };
  document.querySelectorAll("form[data-subject]").forEach(form => {
    const status = form.querySelector('[role="status"]');
    const instructions = status.textContent;
    form.addEventListener("input", () => {
      if (status.textContent !== instructions) status.textContent = instructions;
    });
    form.addEventListener("submit", event => {
      event.preventDefault();
      const lines = [];
      for (const [key, value] of new FormData(form)) {
        if (value) lines.push(`${fieldLabels[key]}: ${value}`);
      }
      const subject = encodeURIComponent(form.dataset.subject);
      const body = encodeURIComponent(lines.join("\n").replace(/\r?\n/g, "\r\n"));
      status.textContent = "Press Send in your email app to finish. If no draft opens, use the email address above.";
      window.location.href = `${form.action}?subject=${subject}&body=${body}`;
    });
  });

  // Visible by default. Only animate new sections as they enter the viewport.
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("in");
      reveal.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -4%" });
  document.querySelectorAll(".rv").forEach(el => reveal.observe(el));
})();
