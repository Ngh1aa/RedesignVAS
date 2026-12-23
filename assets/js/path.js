(() => {
  const DATA = window.SCHOOL_DATA;
  const esc = window.esc;
  const fitContent = document.getElementById("fitContent");
  const progressLabel = document.getElementById("fitProgressLabel");
  const progressBar = document.getElementById("fitProgressBar");
  const recommendation = document.getElementById("recommendation");
  const fitResult = document.getElementById("fitResult");
  const params = new URLSearchParams(window.location.search);
  const state = {
    step: params.get("direction") ? 2 : params.get("grade") ? 1 : 0,
    grade: params.get("grade") || "",
    direction: params.get("direction") || "",
    program: params.get("program") || "",
    campus: params.get("campus") || "",
  };
  let completionTracked = false;

  const gradeOptions = [
    ["early-years", "Early Years", "Ages 2–5"],
    ["3", "Grades 1–5", "For example: Grade 3"],
    ["7", "Grades 6–8", "For example: Grade 7"],
    ["10", "Grades 9–12", "For example: Grade 10"],
  ];
  const directionOptions = [
    ["vn", "The full Vietnamese curriculum, with stronger English"],
    ["balanced", "Vietnamese and international curricula side by side"],
    ["international", "Mostly in English, aiming for universities abroad"],
    ["unsure", "I am not sure and would like advice"],
  ];

  const track = (name, detail = {}) => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: name, ...detail });
  };
  const levelFromGrade = (grade) => grade === "early-years" ? "early-years" : grade === "3" ? "primary" : grade === "7" ? "lower" : "upper";
  const gradeLabel = (grade) => gradeOptions.find((item) => item[0] === grade)?.[1] || "Not chosen";
  const directionToProgram = (direction, grade) => {
    if (direction === "vn") return "heritage";
    if (direction === "international" && grade !== "early-years") return "global";
    return "horizon";
  };
  const programme = () => DATA.programmeById(state.program || directionToProgram(state.direction, state.grade));
  const selectedCampus = () => DATA.campusById(state.campus);
  const matchingCampuses = () => DATA.matchingCampuses(levelFromGrade(state.grade), programme()?.id || "horizon");
  const syncUrl = () => {
    const next = new URL(window.location.href);
    ["grade", "direction", "program", "campus"].forEach((key) => { if (state[key]) next.searchParams.set(key, state[key]); else next.searchParams.delete(key); });
    history.replaceState({}, "", next);
  };

  function renderQuestion(title, kicker, options, currentValue, step) {
    progressLabel.textContent = `Step ${step} / 3`;
    progressBar.style.width = `${step === 1 ? 33 : 66}%`;
    fitContent.innerHTML = `<p class="fit-kicker">${esc(kicker)}</p><h3>${esc(title)}</h3><div class="fit-options">${options.map(([value, label, note]) => `<button class="fit-option" type="button" data-value="${esc(value)}"><span><strong>${esc(label)}</strong>${note ? `<small>${esc(note)}</small>` : ""}</span><span aria-hidden="true">→</span></button>`).join("")}</div>${step > 1 ? `<button class="fit-back" type="button" id="fitBack">← Previous question</button>` : ""}`;
    fitContent.querySelectorAll(".fit-option").forEach((button) => button.addEventListener("click", () => {
      if (step === 1) { state.grade = button.dataset.value; state.direction = ""; state.program = ""; state.campus = ""; state.step = 1; track("find_my_path_grade_select", { grade: state.grade }); }
      else { state.direction = button.dataset.value; state.program = directionToProgram(state.direction, state.grade); state.campus = ""; state.step = 2; track("find_my_path_direction_select", { direction: state.direction, program: state.program }); }
      syncUrl();
      render();
    }));
    const back = document.getElementById("fitBack");
    if (back) back.addEventListener("click", () => { state.step -= 1; if (state.step === 0) { state.grade = ""; state.direction = ""; state.program = ""; state.campus = ""; } else { state.direction = ""; state.program = ""; state.campus = ""; } syncUrl(); render(); });
  }

  function campusTemplate(campus) {
    const selected = campus.id === state.campus;
    return `<article class="fit-campus ${selected ? "is-selected" : ""}"><div><strong>${esc(campus.name)}</strong><p>${esc(campus.district)}, ${esc(campus.address)}</p><small>✓ ${esc(gradeLabel(state.grade))}, ✓ ${esc(programme().code)}</small></div><button class="text-link" type="button" data-campus-select="${esc(campus.id)}">${selected ? "Chosen" : "Choose"}</button></article>`;
  }

  function feeTemplate() {
    const P = window.SchoolProto;
    const band = { "early-years": "early-years", 3: "1-5", 7: "6-8", 10: "9-12" }[state.grade];
    const est = P.tuitionEstimate({ band, programme: state.program, campus: state.campus });
    return `<div class="fit-fee"><span>Sample tuition, ${esc(P.SEED.tuition.schoolYear)}</span><strong>${est.valid ? `${esc(P.money(est.annual))} a year` : "No estimate"}</strong><p>${esc(est.valid ? "Meals, bus and registration fee not included." : est.reason)}</p></div>`;
  }

  function renderResult() {
    const path = programme();
    const available = matchingCampuses();
    progressLabel.textContent = "Done";
    progressBar.style.width = "100%";
    recommendation.hidden = false;
    fitContent.innerHTML = `<p class="fit-kicker">Step 3 / 3, our suggestion</p><h3>${esc(path.code)} is a good place to start.</h3><p class="fit-result-lead">${esc(path.summary)}</p><div class="fit-context"><div class="fit-context-item"><span>Grades</span><strong>${esc(gradeLabel(state.grade))}</strong></div><div class="fit-context-item"><span>Direction</span><strong>${esc(state.direction === "unsure" ? "To discuss with Admissions" : path.code)}</strong></div><div class="fit-context-item"><span>Next</span><strong>Choose a campus</strong></div></div><div class="fit-save" data-vp-path-actions><button type="button" class="btn btn-primary" data-vp-save-path>Save result</button><a class="btn btn-outline" data-vp-use-path href="../admissions/?from=path#apply">Use in an application</a></div><button class="fit-restart" type="button" id="fitRestart">Start again</button>`;
    fitResult.innerHTML = `<article class="fit-result-card"><span class="fit-code">${esc(path.code)}</span><h3>${esc(path.name)}</h3><p>${esc(path.fit)}</p><div class="fit-actions"><a class="btn btn-primary" href="../programmes/#${encodeURIComponent(path.id)}">Explore ${esc(path.code)} <span aria-hidden="true">→</span></a><a class="btn btn-outline" href="../programmes/#compare">Compare pathways</a></div></article><article class="fit-result-card"><span class="eyebrow">Matching campuses</span><h3>Choose where your child will learn.</h3><p>Only campuses that teach this grade and pathway are shown.</p><div class="fit-campus-list">${available.length ? available.map(campusTemplate).join("") : `<p>No campus offers this combination. Admissions can suggest alternatives.</p>`}</div>${state.campus ? feeTemplate() : "<p class=\"fit-selection-note\">Choose a campus to see sample tuition and next steps.</p>"}<div class="fit-next">${state.campus ? `<h4>Next steps</h4><div class="fit-actions"><a class="btn btn-primary" href="../book-a-visit/?campus=${encodeURIComponent(state.campus)}">Visit ${esc(selectedCampus()?.name || "a campus")} <span aria-hidden="true">→</span></a><a class="btn btn-outline" href="../admissions/?intent=inquire&grade=${encodeURIComponent(state.grade)}&program=${encodeURIComponent(path.id)}&campus=${encodeURIComponent(state.campus)}#enquire">Ask Admissions</a><a class="btn btn-outline" href="../admissions/#fees">See fees</a></div>` : ""}</div></article>`;
    fitResult.querySelectorAll("[data-campus-select]").forEach((button) => button.addEventListener("click", () => { state.campus = button.dataset.campusSelect; syncUrl(); renderResult(); track("find_my_path_campus_select", { campus: state.campus, program: path.id }); }));
    document.getElementById("fitRestart").addEventListener("click", () => { state.step = 0; state.grade = ""; state.direction = ""; state.program = ""; state.campus = ""; syncUrl(); recommendation.hidden = true; render(); document.getElementById("find-path").scrollIntoView({ behavior: "smooth" }); });
    if (!completionTracked) { completionTracked = true; track("find_my_path_complete", { grade: state.grade, program: path.id, campus: state.campus || null }); }
  }

  function render() {
    if (state.step === 0) return renderQuestion("Which grade is your child in?", "Where you are now", gradeOptions, state.grade, 1);
    if (state.step === 1) return renderQuestion("What matters most to your family?", "Direction", directionOptions, state.direction, 2);
    renderResult();
  }

  render();
})();
