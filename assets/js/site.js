/* Page shell: mobile menu, search, upcoming events, feedback tool. */
(function () {
  const BASE = document.body.dataset.base || "";
  window.SITE_BASE = BASE;
  window.esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
  const esc = window.esc;

  /* ---------- mobile menu ---------- */
  const toggle = document.querySelector("[data-menu-toggle]");
  const menu = document.getElementById("mobileMenu");
  if (toggle && menu) {
    const set = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.querySelector("span").textContent = open ? "Close" : "Menu";
      menu.hidden = !open;
      document.documentElement.classList.toggle("menu-open", open);
      if (open) menu.querySelector("a")?.focus();
    };
    toggle.addEventListener("click", () => set(toggle.getAttribute("aria-expanded") !== "true"));
    document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !menu.hidden) { set(false); toggle.focus(); } });
    menu.addEventListener("click", (event) => { if (event.target.closest("a")) set(false); });
    window.matchMedia("(min-width: 1181px)").addEventListener("change", (event) => { if (event.matches && !menu.hidden) set(false); });
  }

  /* ---------- search ---------- */
  const INDEX = [
    ["About Aldermere", "about/", "history philosophy teachers staff crest"],
    ["The three pathways", "programmes/", "heritage horizon global curriculum programme compare bilingual international"],
    ["The four stages", "programmes/#stages", "early years primary lower upper secondary"],
    ["The four campuses", "campuses/", "thao dien saigon south garden ba son map address location"],
    ["Thảo Điền campus", "thao-dien-campus/", "library theatre pool main campus"],
    ["Fees", "admissions/#fees", "cost tuition price estimate sibling discount"],
    ["Apply", "admissions/#apply", "apply admissions form documents"],
    ["My applications", "admissions/#my-applications", "status draft withdraw"],
    ["Book a visit", "book-a-visit/", "tour appointment reschedule cancel"],
    ["Find a pathway", "find-my-path/", "quiz recommend choose programme"],
    ["Scholarships", "scholarships/", "scholar trailblazer eligibility financial aid"],
    ["School life", "school-life/", "day clubs sport swimming pool arts music meals food"],
    ["News and events", "news/", "articles events"],
    ["Student support", "student-support/", "wellbeing counselling health safeguarding"],
    ["University counselling", "university-counselling/", "careers college applications"],
    ["Alumni", "alumni/", "network graduates join"],
    ["Careers", "careers/", "jobs teachers vacancies apply"],
    ["Contact", "contact/", "phone email address privacy policy"],
  ];
  const norm = (t) => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  document.querySelectorAll("[data-search]").forEach((button) => button.addEventListener("click", () => {
    const P = window.SchoolProto;
    const { root } = P.openDialog({ title: "Search the site", body: '<label class="search-field"><span class="sr-only">Search terms</span><input type="search" autofocus placeholder="For example: fees, swimming" autocomplete="off" /></label><ul class="search-list" aria-live="polite"></ul>' });
    const input = root.querySelector("input");
    const list = root.querySelector("ul");
    const render = () => {
      const q = norm(input.value.trim());
      const found = INDEX.filter(([title, , words]) => !q || norm(`${title} ${words}`).includes(q));
      list.innerHTML = found.length ? found.slice(0, 8).map(([title, href]) => `<li><a href="${BASE}${href}">${esc(title)}</a></li>`).join("") : `<li class="search-none">No page matches “${esc(input.value)}”. Try “fees” or “visit”.</li>`;
    };
    input.addEventListener("input", render);
    input.addEventListener("keydown", (event) => { if (event.key === "Enter") { const a = list.querySelector("a"); if (a) a.click(); } });
    list.addEventListener("click", (event) => { if (event.target.closest("a")) document.querySelector("#vpDialog [data-vp-close]")?.click(); });
    render();
  }));

  /* ---------- upcoming events (dates relative to today) ---------- */
  const P = () => window.SchoolProto;
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  document.querySelectorAll("[data-events]").forEach((host) => {
    const items = (window.SCHOOL_SEED?.events || []).slice(0, Number(host.dataset.events) || 4);
    host.innerHTML = items.map((e) => {
      const [y, m, d] = e.date.split("-").map(Number);
      return `<li><a href="${BASE}${e.href}"><time datetime="${e.date}"><b>${String(d).padStart(2, "0")}</b><span>${P().MONTHS[m - 1]}</span></time><span class="event-copy"><strong>${esc(e.title)}</strong><small>${DAYS[new Date(y, m - 1, d).getDay()]} at ${esc(e.time)}, ${esc(e.place)}</small></span></a></li>`;
    }).join("");
  });
  document.querySelectorAll("[data-latest-news]").forEach((host) => {
    const items = (window.SCHOOL_SEED?.news.articles || []).slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
    host.innerHTML = items.map((a) => `<article class="news-card"><a href="${BASE}news/?article=${a.slug}"><span class="photo"><img src="${a.img}" alt="" loading="lazy" width="1200" height="750"></span><span class="news-meta">${esc(a.cat)}, ${P().dateVi(a.date)}</span><h3>${esc(a.title)}</h3><p>${esc(a.excerpt)}</p></a></article>`).join("");
  });
  document.querySelectorAll("[data-school-year]").forEach((n) => { n.textContent = window.SCHOOL_SEED?.tuition.schoolYear || ""; });

  /* If a remote photo fails, show a navy frame with the crest instead of a broken image. */
  document.addEventListener("error", (event) => { if (event.target.tagName === "IMG") event.target.classList.add("is-missing"); }, true);
  document.querySelectorAll("img").forEach((img) => { if (img.complete && !img.naturalWidth) img.classList.add("is-missing"); });

  /* ---------- UI Feedback (Q → W → E) ---------- */
  import(new URL(`${BASE}ui-feedback.js?v=4ef8421`, document.baseURI).href)
    .then(({ createUIFeedback }) => createUIFeedback({ storageKey: "aldermere-ui-feedback", accent: "#B08D45", githubRepo: "Ngh1aa/RedesignVAS" }))
    .catch((error) => console.warn("UI Feedback Tool unavailable", error));
})();
