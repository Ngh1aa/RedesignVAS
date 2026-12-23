/* Trang Các cơ sở: bộ lọc, thẻ cơ sở, sơ đồ vị trí, bảng so sánh. */
(function () {
  const { campuses, programmes, labels } = window.SCHOOL_DATA;
  const esc = window.esc;
  const FILTERS = { level: "all", programme: "all", district: "all" };
  const PARAM = { level: "level", programme: "program", district: "district" };
  const img = (id, w, h) => `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&auto=format&q=75`;
  const levels = (c) => c.levels.map((l) => labels.levels[l]).join(", ");

  const card = (c) => `<article class="campus-card" data-campus-card="${c.id}"><div class="photo"><img src="${img(c.photo, 1100, 740)}" alt="Ảnh minh họa cơ sở ${esc(c.name)}: ${esc(c.alt.charAt(0).toLowerCase() + c.alt.slice(1))}" loading="lazy" width="1100" height="740"></div><div class="campus-card-body"><h3>${esc(c.name)}</h3><p class="campus-place">${esc(c.district)}, ${esc(c.ages)}, ${esc(c.area)}</p><p>${esc(c.highlight)}</p><ul class="tags">${c.facilities.slice(0, 4).map((f) => `<li>${esc(f)}</li>`).join("")}</ul><div class="link-row"><button class="text-link" type="button" data-vp-campus-detail="${c.id}">Chi tiết cơ sở</button><a class="text-link" href="../dat-lich-tham-quan/?campus=${c.id}">Đặt lịch tham quan</a></div></div></article>`;

  function render() {
    const found = campuses.filter((c) => (FILTERS.level === "all" || c.levels.includes(FILTERS.level)) && (FILTERS.programme === "all" || c.programmes.includes(FILTERS.programme)) && (FILTERS.district === "all" || c.districtKey === FILTERS.district));
    const grid = document.getElementById("campusGrid");
    grid.innerHTML = found.length ? found.map(card).join("") : '<div class="finder-empty vp-empty"><strong>Chưa có cơ sở nào khớp</strong><p>Không cơ sở nào có đủ các điều kiện này. Hãy bỏ bớt một điều kiện hoặc xem lại tất cả.</p><button class="btn btn-primary" type="button" id="emptyReset">Xem tất cả cơ sở</button></div>';
    document.getElementById("finderCount").textContent = found.length ? `${found.length} cơ sở phù hợp` : "Không có cơ sở phù hợp";
    document.getElementById("emptyReset")?.addEventListener("click", reset);
    document.querySelectorAll("[data-filter]").forEach((b) => b.setAttribute("aria-pressed", String(FILTERS[b.dataset.filter] === b.dataset.value)));
  }
  function sync() {
    const url = new URL(location.href);
    Object.entries(FILTERS).forEach(([k, v]) => { if (v === "all") url.searchParams.delete(PARAM[k]); else url.searchParams.set(PARAM[k], v); });
    history.replaceState({}, "", url);
  }
  function reset() { Object.keys(FILTERS).forEach((k) => { FILTERS[k] = "all"; }); sync(); render(); }

  const query = new URLSearchParams(location.search);
  Object.entries(PARAM).forEach(([k, p]) => { const v = query.get(p); if (v && document.querySelector(`[data-filter="${k}"][data-value="${CSS.escape(v)}"]`)) FILTERS[k] = v; });
  document.querySelectorAll("[data-filter]").forEach((b) => b.addEventListener("click", () => { FILTERS[b.dataset.filter] = b.dataset.value; sync(); render(); }));
  document.getElementById("resetFinder").addEventListener("click", reset);

  const mapCard = document.getElementById("mapCard");
  function showOnMap(id) {
    const c = campuses.find((x) => x.id === id) || campuses[0];
    mapCard.innerHTML = `<h3>${esc(c.name)}</h3><p class="campus-tagline">${esc(c.tagline)}</p><dl class="vp-dl"><div><dt>Địa chỉ</dt><dd>${esc(c.address)}</dd></div><div><dt>Điện thoại</dt><dd><a href="tel:${c.phone.replace(/\s/g, "")}">${esc(c.phone)}</a></dd></div><div><dt>Bậc học</dt><dd>${esc(levels(c))}</dd></div></dl><div class="vp-actions"><button type="button" class="btn btn-gold" data-vp-campus-detail="${c.id}">Chi tiết cơ sở</button></div>`;
    document.querySelectorAll("[data-pin]").forEach((p) => p.setAttribute("aria-pressed", String(p.dataset.pin === c.id)));
  }
  document.querySelectorAll("[data-pin]").forEach((p) => p.addEventListener("click", () => showOnMap(p.dataset.pin)));

  document.getElementById("comparisonBody").innerHTML = campuses.map((c) => `<tr><th scope="row">${esc(c.name)}</th><td>${esc(levels(c))}</td><td>${esc(c.area)}</td><td>${programmes.filter((p) => c.programmes.includes(p.id) && p.levels.some((l) => c.levels.includes(l))).map((p) => p.code).join(", ")}</td><td>${esc(c.facilities.slice(0, 3).join(", "))}</td></tr>`).join("");

  render();
  showOnMap("thao-dien");
})();
