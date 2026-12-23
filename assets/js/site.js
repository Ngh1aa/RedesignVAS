/* Khung trang: menu di động, tìm kiếm, sự kiện sắp tới, công cụ góp ý. */
(function () {
  const BASE = document.body.dataset.base || "";
  window.SITE_BASE = BASE;
  window.esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
  const esc = window.esc;

  /* ---------- menu di động ---------- */
  const toggle = document.querySelector("[data-menu-toggle]");
  const menu = document.getElementById("mobileMenu");
  if (toggle && menu) {
    const set = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.querySelector("span").textContent = open ? "Đóng" : "Menu";
      menu.hidden = !open;
      document.documentElement.classList.toggle("menu-open", open);
      if (open) menu.querySelector("a")?.focus();
    };
    toggle.addEventListener("click", () => set(toggle.getAttribute("aria-expanded") !== "true"));
    document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !menu.hidden) { set(false); toggle.focus(); } });
    menu.addEventListener("click", (event) => { if (event.target.closest("a")) set(false); });
    window.matchMedia("(min-width: 1181px)").addEventListener("change", (event) => { if (event.matches && !menu.hidden) set(false); });
  }

  /* ---------- tìm kiếm ---------- */
  const INDEX = [
    ["Về Aldermere", "ve-truong/", "lịch sử triết lý đội ngũ giáo viên huy hiệu"],
    ["Ba lộ trình học", "chuong-trinh/", "heritage horizon global chương trình so sánh song ngữ quốc tế"],
    ["Các bậc học", "chuong-trinh/#bac-hoc", "mầm non tiểu học thcs thpt"],
    ["Bốn cơ sở", "co-so/", "thảo điền nam sài gòn vườn xanh ba son bản đồ địa chỉ"],
    ["Cơ sở Thảo Điền", "co-so-thao-dien/", "thư viện nhà hát hồ bơi khu học xá chính"],
    ["Học phí", "tuyen-sinh/#hoc-phi", "chi phí ước tính ưu đãi anh chị em"],
    ["Nộp hồ sơ dự tuyển", "tuyen-sinh/#ung-tuyen", "đăng ký hồ sơ giấy tờ"],
    ["Hồ sơ của tôi", "tuyen-sinh/#ho-so-cua-toi", "trạng thái bản nháp rút hồ sơ"],
    ["Đặt lịch tham quan", "dat-lich-tham-quan/", "lịch hẹn đến trường đổi lịch hủy lịch"],
    ["Tìm lộ trình cho con", "find-my-path/", "gợi ý chọn chương trình"],
    ["Học bổng", "hoc-bong/", "scholar người mở đường điều kiện"],
    ["Đời sống ở trường", "doi-song/", "một ngày câu lạc bộ thể thao nghệ thuật bữa ăn"],
    ["Tin tức và sự kiện", "tin-tuc/", "bài viết sự kiện"],
    ["Hỗ trợ học sinh", "ho-tro-hoc-sinh/", "tâm lý sức khỏe an toàn"],
    ["Cố vấn đại học", "tu-van-huong-nghiep/", "hướng nghiệp du học"],
    ["Cựu học sinh", "cuu-hoc-sinh/", "mạng lưới đăng ký"],
    ["Tuyển dụng", "tuyen-dung/", "việc làm giáo viên ứng tuyển"],
    ["Liên hệ", "lien-he/", "điện thoại email địa chỉ chính sách bảo mật"],
  ];
  const norm = (t) => String(t).toLocaleLowerCase("vi").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  document.querySelectorAll("[data-search]").forEach((button) => button.addEventListener("click", () => {
    const P = window.SchoolProto;
    const { root } = P.openDialog({ title: "Tìm trên trang", body: '<label class="search-field"><span class="sr-only">Từ khóa</span><input type="search" autofocus placeholder="Ví dụ: học phí, hồ bơi" autocomplete="off" /></label><ul class="search-list" aria-live="polite"></ul>' });
    const input = root.querySelector("input");
    const list = root.querySelector("ul");
    const render = () => {
      const q = norm(input.value.trim());
      const found = INDEX.filter(([title, , words]) => !q || norm(`${title} ${words}`).includes(q));
      list.innerHTML = found.length ? found.slice(0, 8).map(([title, href]) => `<li><a href="${BASE}${href}">${esc(title)}</a></li>`).join("") : `<li class="search-none">Không có trang nào khớp “${esc(input.value)}”. Thử “học phí” hoặc “tham quan”.</li>`;
    };
    input.addEventListener("input", render);
    input.addEventListener("keydown", (event) => { if (event.key === "Enter") { const a = list.querySelector("a"); if (a) a.click(); } });
    list.addEventListener("click", (event) => { if (event.target.closest("a")) document.querySelector("#vpDialog [data-vp-close]")?.click(); });
    render();
  }));

  /* ---------- sự kiện sắp tới (ngày tính theo hôm nay) ---------- */
  const DAYS = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
  document.querySelectorAll("[data-events]").forEach((host) => {
    const items = (window.SCHOOL_SEED?.events || []).slice(0, Number(host.dataset.events) || 4);
    host.innerHTML = items.map((e) => {
      const [y, m, d] = e.date.split("-").map(Number);
      return `<li><a href="${BASE}${e.href}"><time datetime="${e.date}"><b>${String(d).padStart(2, "0")}</b><span>Tháng ${m}</span></time><span class="event-copy"><strong>${esc(e.title)}</strong><small>${DAYS[new Date(y, m - 1, d).getDay()]}, ${esc(e.time)}. ${esc(e.place)}</small></span></a></li>`;
    }).join("");
  });
  document.querySelectorAll("[data-latest-news]").forEach((host) => {
    const items = (window.SCHOOL_SEED?.news.articles || []).slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
    host.innerHTML = items.map((a) => `<article class="news-card"><a href="${BASE}tin-tuc/?bai=${a.slug}"><span class="photo"><img src="${a.img}" alt="" loading="lazy" width="1200" height="750"></span><span class="news-meta">${esc(a.cat)}, ${a.date.split("-").reverse().join("/")}</span><h3>${esc(a.title)}</h3><p>${esc(a.excerpt)}</p></a></article>`).join("");
  });
  document.querySelectorAll("[data-school-year]").forEach((n) => { n.textContent = window.SCHOOL_SEED?.tuition.schoolYear || ""; });

  /* Ảnh từ nguồn ngoài không tải được: giữ khung navy có huy hiệu thay vì biểu tượng ảnh hỏng. */
  document.addEventListener("error", (event) => { if (event.target.tagName === "IMG") event.target.classList.add("is-missing"); }, true);
  document.querySelectorAll("img").forEach((img) => { if (img.complete && !img.naturalWidth) img.classList.add("is-missing"); });

  /* ---------- UI Feedback (Q → W → E) ---------- */
  import(new URL(`${BASE}ui-feedback.js?v=4ef8421`, document.baseURI).href)
    .then(({ createUIFeedback }) => createUIFeedback({ storageKey: "aldermere-ui-feedback", accent: "#B08D45", githubRepo: "Ngh1aa/RedesignVAS" }))
    .catch((error) => console.warn("UI Feedback Tool unavailable", error));
})();
