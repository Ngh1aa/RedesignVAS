/* =====================================================================
   Aldermere — PROTOTYPE FLOWS (flows.js)
   Page flows: admissions, visits, find a pathway, scholarships,
   news, campuses, careers, alumni, contact.
   Depends on: data.js, core.js.
   ===================================================================== */
(function () {
  const P = window.SchoolProto;
  if (!P) return;
  const { SEED, store, esc, $, $$ } = P;

  const campusOptions = (placeholder = "Choose a campus") => [["", placeholder], ...SEED.campuses.map((c) => [c.id, c.name])];
  const gradeOptions = (placeholder = "Choose a grade") => [["", placeholder], ...SEED.grades.map((g) => [g.id, g.label])];
  const consentField = (name = "consent", text = "I agree that Aldermere may use these details for admissions") => `<div class="vp-check" data-field="${name}"><label><input type="checkbox" name="${name}" /> <span>${esc(text)}, theo <a href="${P.BASE}contact/#privacy">privacy policy</a>.</span></label><small class="vp-error" hidden></small></div>`;
  const scrollTo = (node) => node?.scrollIntoView({ behavior: "smooth", block: "start" });
  const fmpGradeToGrade = { "early-years": "k3", 3: "g3", 7: "g7", 10: "g10" };
  const fmpGradeLabel = { "early-years": "Early Years", 3: "Grades 1–5", 7: "Grades 6–8", 10: "Grades 9–12" };

  /* =================================================================
     ADMISSIONS: application, my applications, fee estimate
     ================================================================= */
  P.flow("admissions", () => {
    initTuition();
    initApplication();
  });

  function initTuition() {
    const root = document.getElementById("tuitionEstimator");
    if (!root) return;
    const result = document.getElementById("tcResult");
    const fields = { band: $("#tcBand"), programme: $("#tcProgramme"), campus: $("#tcCampus"), plan: $("#tcPlan"), sibling: $("#tcSibling") };
    const q = P.params();
    const saved = store.get("tuitionCalc");
    if (saved) Object.entries(fields).forEach(([key, node]) => { if (saved[key]) node.value = saved[key]; });
    if (saved?.extras) $$('input[name="extras"]', root).forEach((box) => { box.checked = saved.extras.includes(box.value); });
    const campusQ = q.get("campus"); if (P.campus(campusQ)) fields.campus.value = campusQ;
    const progQ = q.get("program"); if (P.programme(progQ)) fields.programme.value = progQ;
    const gradeQ = q.get("grade"); const bandFromGrade = { "early-years": "early-years", 3: "1-5", 7: "6-8", 10: "9-12", "1-5": "1-5", "6-8": "6-8", "9-12": "9-12" }[gradeQ];
    if (bandFromGrade) fields.band.value = bandFromGrade;

    const values = () => ({ band: fields.band.value, programme: fields.programme.value, campus: fields.campus.value, plan: fields.plan.value, sibling: fields.sibling.value, extras: $$('input[name="extras"]:checked', root).map((box) => box.value) });
    function render() {
      const v = values();
      store.set("tuitionCalc", v);
      const r = P.tuitionEstimate(v);
      const visit = document.getElementById("tcVisit");
      visit.href = `../book-a-visit/?campus=${encodeURIComponent(v.campus)}`;
      if (!r.valid) {
        result.innerHTML = `<span>Estimated tuition for ${esc(SEED.tuition.schoolYear)}</span><strong>This combination is not available</strong><p data-tc-reason>${esc(r.reason)}</p>`;
        document.getElementById("tcApply").setAttribute("aria-disabled", "true");
        return;
      }
      document.getElementById("tcApply").removeAttribute("aria-disabled");
      result.innerHTML = `<span>Estimated tuition for ${esc(r.schoolYear)}</span><strong data-tc-total>${esc(P.money(r.total))} a year</strong><dl class="tc-breakdown"><div><dt>${esc(r.programme.code)} tuition at ${esc(r.campus.name)}</dt><dd>${esc(P.money(r.annual))}</dd></div>${r.discount ? `<div><dt>Sibling discount</dt><dd>− ${esc(P.money(r.discount))}</dd></div>` : ""}${r.extraItems.map((item) => `<div><dt>${esc(item.label)}</dt><dd>${esc(P.money(item.amount))}</dd></div>`).join("")}<div class="is-total"><dt>Each payment (${esc(r.plan.label)})</dt><dd data-tc-installment>${esc(P.money(r.perInstallment))}</dd></div></dl><p>${esc(r.plan.note)}. A registration fee of ${esc(P.money(r.applicationFee))} and a place deposit of ${esc(P.money(r.reservationFee))} are paid once. This is a sample estimate, not an official fee schedule.</p>`;
    }
    root.addEventListener("change", render);
    document.getElementById("tcApply").addEventListener("click", (event) => {
      const v = values();
      const r = P.tuitionEstimate(v);
      if (!r.valid) { event.preventDefault(); P.toast("Choose an available combination first."); return; }
      event.preventDefault();
      window.dispatchEvent(new CustomEvent("vp:prefill-application", { detail: { band: v.band, programme: v.programme, campus: v.campus, source: "fee estimate" } }));
    });
    render();
  }

  function initApplication() {
    const app = document.getElementById("applyApp");
    const list = document.getElementById("myApplications");
    if (!app || !list) return;
    const STEPS = ["Student", "Parent", "Campus and pathway", "Documents", "Review"];
    const DOCS = [
      { id: "birth", label: "Birth certificate", required: true },
      { id: "report", label: "Most recent school report", required: "notPreschool" },
      { id: "photo", label: "Student photo", required: false },
      { id: "other", label: "Other documents (certificates, references)", required: false },
    ];
    const blank = () => ({ ref: null, status: "draft", student: { fullName: "", dob: "", gender: "", currentSchool: "" }, grade: "", parent: { fullName: "", relation: "", phone: "", email: "" }, campus: "", programme: "", startTerm: "", docs: { birth: [], report: [], photo: [], other: [] }, note: "", source: "" });
    let work = store.wizard("apply") || { step: 0, data: blank(), banner: "" };
    let view = "form"; // form | done
    let lastResult = null;
    const save = () => store.wizard("apply", work);

    const level = () => P.grade(work.data.grade)?.level || "";
    const docRequired = (doc) => doc.required === true || (doc.required === "notPreschool" && level() && level() !== "early-years");

    function progress() {
      return `<ol class="vp-steps" aria-label="Application steps">${STEPS.map((label, index) => `<li class="${index === work.step ? "is-current" : index < work.step ? "is-done" : ""}"${index === work.step ? ' aria-current="step"' : ""}><span>${String(index + 1).padStart(2, "0")}</span>${esc(label)}</li>`).join("")}</ol>`;
    }

    function stepBody() {
      const d = work.data;
      if (work.step === 0) return `<div class="vp-grid">${P.field({ name: "studentName", label: "Student's full name", value: d.student.fullName, required: true, placeholder: "Nguyen Minh An", attrs: 'autocomplete="off"' })}${P.field({ name: "dob", label: "Date of birth", type: "date", value: d.student.dob, required: true })}${P.field({ name: "gender", label: "Gender", value: d.student.gender, options: [["", "Prefer not to say"], ["nam", "Male"], ["nu", "Female"]] })}${P.field({ name: "grade", label: "Grade applying for", value: d.grade, required: true, options: gradeOptions() })}${P.field({ name: "currentSchool", label: "Current school", value: d.student.currentSchool, placeholder: "Leave blank if not at school yet", full: true })}</div>`;
      if (work.step === 1) return `<div class="vp-grid">${P.field({ name: "parentName", label: "Parent's full name", value: d.parent.fullName, required: true, placeholder: "Nguyen Van A" })}${P.field({ name: "relation", label: "Relationship to student", value: d.parent.relation, required: true, options: [["", "Choose one"], ["bo", "Father"], ["me", "Mother"], ["guardian", "Guardian"]] })}${P.field({ name: "phone", label: "Phone number", type: "tel", value: d.parent.phone, required: true, placeholder: "09xx xxx xxx", attrs: 'inputmode="tel" autocomplete="tel"' })}${P.field({ name: "email", label: "Email", type: "email", value: d.parent.email, required: true, placeholder: "name@example.com", attrs: 'autocomplete="email"' })}</div>`;
      if (work.step === 2) {
        const lv = level();
        const campuses = SEED.campuses.map((c) => { const ok = !lv || c.levels.includes(lv); return `<label class="vp-option${ok ? "" : " is-disabled"}"><input type="radio" name="campus" value="${c.id}"${d.campus === c.id ? " checked" : ""}${ok ? "" : " disabled"} /><span><strong>${esc(c.name)}</strong><small>${esc(ok ? `${c.district}` : `Does not teach this grade`)}</small></span></label>`; }).join("");
        const progs = SEED.programmes.map((p) => { const ok = !lv || p.levels.includes(lv); return `<label class="vp-option${ok ? "" : " is-disabled"}"><input type="radio" name="programme" value="${p.id}"${d.programme === p.id ? " checked" : ""}${ok ? "" : " disabled"} /><span><strong>${esc(p.code)}</strong><small>${esc(ok ? p.name : "Starts from Grade 1")}</small></span></label>`; }).join("");
        return `<fieldset class="vp-fieldset" data-field="campus"><legend>Campus <span class="vp-req" aria-hidden="true">*</span></legend><div class="vp-options">${campuses}</div><small class="vp-error" hidden></small></fieldset><fieldset class="vp-fieldset" data-field="programme"><legend>Pathway <span class="vp-req" aria-hidden="true">*</span></legend><div class="vp-options is-3">${progs}</div><small class="vp-error" hidden></small></fieldset><div class="vp-grid">${P.field({ name: "startTerm", label: "Start date", value: d.startTerm, required: true, options: [["", "Choose a start date"], ...SEED.terms] })}</div>`;
      }
      if (work.step === 3) {
        return `<p class="vp-muted">Choose PDF, JPG, PNG or DOC files. The prototype only records file names; nothing is uploaded.</p><div class="vp-docs">${DOCS.map((doc) => `<div class="vp-doc" data-field="doc-${doc.id}"><div><strong>${esc(doc.label)}${docRequired(doc) ? ' <span class="vp-req" aria-hidden="true">*</span>' : ' <span class="vp-optional">(optional)</span>'}</strong><ul class="vp-files">${(d.docs[doc.id] || []).map((name, i) => `<li><span>${esc(name)}</span><button type="button" class="vp-link" data-remove-doc="${doc.id}" data-index="${i}" aria-label="Remove ${esc(name)}">Remove</button></li>`).join("") || '<li class="vp-files-empty">No file chosen</li>'}</ul><small class="vp-error" hidden></small></div><label class="btn btn-outline vp-file-btn">Choose file<input type="file" name="doc-${doc.id}" data-doc="${doc.id}" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" multiple /></label></div>`).join("")}</div>${P.field({ name: "note", label: "Note for Admissions", type: "textarea", value: d.note, rows: 3, placeholder: "Learning support, health needs, school bus…", full: true })}`;
      }
      const g = P.grade(d.grade); const c = P.campus(d.campus); const p = P.programme(d.programme);
      const est = P.tuitionEstimate({ band: g?.band, programme: d.programme, campus: d.campus });
      const term = SEED.terms.find((t) => t[0] === d.startTerm)?.[1] || "";
      const rel = { bo: "Father", me: "Mother", "guardian": "Guardian" }[d.parent.relation] || "";
      const docCount = Object.values(d.docs).reduce((n, files) => n + files.length, 0);
      const row = (k, v) => `<div><dt>${esc(k)}</dt><dd>${esc(v || "Not given")}</dd></div>`;
      return `<div class="vp-review"><section><header><h4>Student</h4><button type="button" class="vp-link" data-goto="0">Edit</button></header><dl>${row("Name", d.student.fullName)}${row("Date of birth", P.dateVi(d.student.dob))}${row("Grade applying for", g?.label)}${row("Current school", d.student.currentSchool || "Not at school yet")}</dl></section><section><header><h4>Parent</h4><button type="button" class="vp-link" data-goto="1">Edit</button></header><dl>${row("Name", `${d.parent.fullName}${rel ? ` (${rel})` : ""}`)}${row("Phone", d.parent.phone)}${row("Email", d.parent.email)}</dl></section><section><header><h4>Campus and pathway</h4><button type="button" class="vp-link" data-goto="2">Edit</button></header><dl>${row("Campus", c?.name)}${row("Pathway", p ? `${p.code}, ${p.name}` : "")}${row("Start date", term)}${row("Estimated tuition", est.valid ? `${P.money(est.total)} a year` : est.reason)}</dl></section><section><header><h4>Documents (${docCount})</h4><button type="button" class="vp-link" data-goto="3">Edit</button></header><ul class="vp-files">${DOCS.map((doc) => (d.docs[doc.id] || []).map((name) => `<li><span>${esc(name)}</span><small>${esc(doc.label)}</small></li>`).join("")).join("") || '<li class="vp-files-empty">No files</li>'}</ul></section></div>${consentField("consent", "I confirm these details are correct and agree that Aldermere may use them for admissions")}`;
    }

    function collect(form) {
      const d = work.data;
      const v = (name) => form.elements[name]?.value?.trim?.() ?? "";
      if (work.step === 0) { d.student.fullName = v("studentName"); d.student.dob = v("dob"); d.student.gender = v("gender"); d.student.currentSchool = v("currentSchool"); const prev = d.grade; d.grade = v("grade"); if (prev !== d.grade) { const lv = level(); if (d.campus && !P.campus(d.campus)?.levels.includes(lv)) d.campus = ""; if (d.programme && !P.programme(d.programme)?.levels.includes(lv)) d.programme = ""; } }
      if (work.step === 1) { d.parent.fullName = v("parentName"); d.parent.relation = v("relation"); d.parent.phone = v("phone").replace(/[\s.]/g, ""); d.parent.email = v("email"); }
      if (work.step === 2) { d.campus = form.elements.campus?.value || ""; d.programme = form.elements.programme?.value || ""; d.startTerm = v("startTerm"); }
      if (work.step === 3) { d.note = v("note"); }
      save();
    }

    function validate(form) {
      const R = P.rules;
      if (work.step === 0) return P.check(form, { studentName: R.required("the student's full name"), dob: (value) => { if (!value) return "Enter the date of birth."; const d = P.parseDate(value); const age = (Date.now() - d.getTime()) / 31557600000; return age < 2 || age > 19 ? "The student must be between 2 and 19 years old." : ""; }, grade: R.choose("a grade") });
      if (work.step === 1) return P.check(form, { parentName: R.required("the parent's full name"), relation: R.choose("the relationship to the student"), phone: R.phone(false), email: R.email(false) });
      if (work.step === 2) return P.check(form, { campus: (value) => (value ? "" : "Choose a campus."), programme: (value) => (value ? "" : "Choose a pathway."), startTerm: R.choose("a start date") });
      if (work.step === 3) {
        let ok = true; let first = null;
        DOCS.forEach((doc) => {
          const wrap = form.querySelector(`[data-field="doc-${doc.id}"]`);
          const error = wrap.querySelector(".vp-error");
          const missing = docRequired(doc) && !(work.data.docs[doc.id] || []).length;
          error.hidden = !missing; error.textContent = missing ? `Add a file for: ${doc.label.toLowerCase()}.` : "";
          if (missing) { ok = false; first = first || wrap; }
        });
        if (first) { first.querySelector("input")?.focus({ preventScroll: true }); first.scrollIntoView({ block: "center", behavior: "smooth" }); }
        return ok;
      }
      return P.check(form, { consent: R.consent });
    }

    function render(focus = false) {
      if (view === "done") return renderDone();
      const editing = work.data.ref ? `<p class="vp-banner">Editing draft <b>${esc(work.data.ref)}</b>. <button type="button" class="vp-link" data-new-app>Start a new application</button></p>` : "";
      const banner = work.banner ? `<p class="vp-banner is-info" data-prefill-banner>${esc(work.banner)}</p>` : "";
      const saved = store.get("savedPath");
      const pathOffer = !work.data.ref && !work.banner && saved ? `<div class="vp-banner is-info" data-path-offer><span>You saved a pathway result: <b>${esc(saved.programmeCode)}</b>, ${esc(saved.gradeLabel)}${saved.campusName ? `, ${esc(saved.campusName)}` : ""}.</span><button type="button" class="vp-link" data-use-path>Use it here</button></div>` : "";
      app.innerHTML = `${progress()}<form class="vp-card vp-form" novalidate data-step="${work.step}"><header class="vp-form-head"><span class="vp-step-label">Step ${work.step + 1} / ${STEPS.length}</span><h3 tabindex="-1">${esc(STEPS[work.step])}</h3></header>${editing}${banner}${pathOffer}<div data-vp-alert></div>${stepBody()}<div class="vp-form-nav">${work.step > 0 ? '<button type="button" class="btn btn-outline" data-back>Back</button>' : "<span></span>"}<div class="vp-form-nav-end"><button type="button" class="btn btn-outline" data-save-draft>Save draft</button>${work.step < STEPS.length - 1 ? '<button type="submit" class="btn btn-primary" data-next>Continue</button>' : '<button type="submit" class="btn btn-primary" data-submit>Submit application</button>'}</div></div></form>`;
      bind();
      if (focus) { $(".vp-form-head h3", app).focus({ preventScroll: true }); scrollTo(app); }
    }

    function bind() {
      const form = $("form", app);
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        collect(form);
        if (!validate(form)) return;
        if (work.step < STEPS.length - 1) { work.step += 1; work.banner = ""; save(); render(true); return; }
        submit(form);
      });
      $("[data-back]", app)?.addEventListener("click", () => { collect(form); work.step -= 1; save(); render(true); });
      $("[data-save-draft]", app).addEventListener("click", (event) => saveDraft(form, event.currentTarget));
      $$("[data-goto]", app).forEach((button) => button.addEventListener("click", () => { work.step = Number(button.dataset.goto); save(); render(true); }));
      $("[data-new-app]", app)?.addEventListener("click", () => { work = { step: 0, data: blank(), banner: "" }; save(); P.setParam("application", null); render(true); });
      $("[data-use-path]", app)?.addEventListener("click", () => applyPath(store.get("savedPath")));
      $$("input[type=file][data-doc]", app).forEach((input) => input.addEventListener("change", () => {
        collect(form);
        const { good, bad } = P.fileNames(input);
        const id = input.dataset.doc;
        work.data.docs[id] = [...new Set([...(work.data.docs[id] || []), ...good])];
        save();
        render();
        if (bad.length) { const wrap = app.querySelector(`[data-field="doc-${id}"] .vp-error`); wrap.hidden = false; wrap.textContent = `${bad.join(", ")} cannot be used. Choose a PDF, JPG, PNG or DOC file.`; }
        else P.toast(`${good.length === 1 ? "1 file" : `${good.length} files`} added.`);
      }));
      $$("[data-remove-doc]", app).forEach((button) => button.addEventListener("click", () => { collect(form); work.data.docs[button.dataset.removeDoc].splice(Number(button.dataset.index), 1); save(); render(); }));
    }

    function saveDraft(form, button) {
      collect(form);
      if (!work.data.student.fullName) { P.check(form, work.step === 0 ? { studentName: P.rules.required("the student's full name before saving a draft") } : {}); if (work.step !== 0) P.toast("Enter the student's name in step 1 before saving a draft."); return; }
      const alert = $("[data-vp-alert]", app);
      alert.innerHTML = "";
      P.busy(button, true, "Saving…");
      const record = { ...JSON.parse(JSON.stringify(work.data)), ref: work.data.ref || P.ref("AP"), status: "draft", step: work.step, updatedAt: new Date().toISOString() };
      P.request(() => store.upsert("applications", record)).then(() => {
        work.data.ref = record.ref; save();
        P.busy(button, false);
        P.toast(`Draft ${record.ref} saved. You can continue at any time.`);
        render(); renderList();
      }).catch((error) => {
        P.busy(button, false);
        alert.innerHTML = P.errorBox(error.message, "Save again");
        $("[data-vp-retry]", alert).addEventListener("click", () => saveDraft($("form", app), $("[data-save-draft]", app)));
      });
    }

    function submit(form) {
      const button = $("[data-submit]", form);
      const alert = $("[data-vp-alert]", app);
      alert.innerHTML = "";
      P.busy(button, true, "Submitting…");
      $$("button", form).forEach((b) => { if (b !== button) b.disabled = true; });
      const now = new Date().toISOString();
      const record = { ...JSON.parse(JSON.stringify(work.data)), ref: work.data.ref || P.ref("AP"), status: "submitted", submittedAt: now, updatedAt: now };
      P.request(() => store.upsert("applications", record), { delay: 900 }).then(() => {
        lastResult = record;
        work = { step: 0, data: blank(), banner: "" }; save();
        view = "done"; P.setParam("application", null);
        render(); renderList();
        scrollTo(app);
      }).catch((error) => {
        P.busy(button, false);
        $$("button", form).forEach((b) => { b.disabled = false; });
        alert.innerHTML = P.errorBox(error.message, "Submit again");
        $("[data-vp-retry]", alert).addEventListener("click", () => submit($("form", app)));
        alert.scrollIntoView({ block: "center", behavior: "smooth" });
      });
    }

    function renderDone() {
      const r = lastResult;
      const c = P.campus(r.campus);
      app.innerHTML = `<div class="vp-card vp-success" role="status" tabindex="-1"><span class="eyebrow">Application submitted</span><h3>Thank you, ${esc(r.parent.fullName)}.</h3><p>We have the application for <b>${esc(r.student.fullName)}</b> (${esc(P.grade(r.grade)?.label || "")}) at <b>${esc(c?.name || "")}</b>.</p><p class="vp-ref">Reference <b data-app-ref>${esc(r.ref)}</b></p>${P.prototypeNote()}<ol class="vp-next"><li>Admissions calls you within two working days.</li><li>We arrange a trial day in class.</li><li>You receive a decision and the next steps.</li></ol><div class="vp-actions"><a class="btn btn-primary" href="#my-applications">See my applications</a><a class="btn btn-outline" href="../book-a-visit/?campus=${encodeURIComponent(r.campus)}">Book a visit ${esc(c?.name || "")}</a><button type="button" class="btn btn-outline" data-another>Apply for another child</button></div></div>`;
      $("[data-another]", app).addEventListener("click", () => { view = "form"; render(true); });
      $(".vp-success", app).focus({ preventScroll: true });
    }

    function applyPath(saved) {
      if (!saved) return;
      const d = work.data;
      if (fmpGradeToGrade[saved.grade]) d.grade = fmpGradeToGrade[saved.grade];
      if (saved.program) d.programme = saved.program;
      if (saved.campus) d.campus = saved.campus;
      work.banner = `Filled in from your pathway result: ${P.grade(d.grade)?.label || ""}, ${saved.programmeCode}${saved.campusName ? `, ${saved.campusName}` : ""}. You can still change it.`;
      view = "form"; save(); render(true);
    }

    window.addEventListener("vp:prefill-application", (event) => {
      const { band: bandId, programme, campus, source } = event.detail;
      const d = work.data;
      const firstGrade = SEED.grades.find((g) => g.band === bandId);
      if (firstGrade && P.grade(d.grade)?.band !== bandId) d.grade = firstGrade.id;
      d.programme = programme; d.campus = campus;
      work.banner = `Filled in from the ${source}: ${P.programme(programme)?.code} at ${P.campus(campus)?.name}. Check the grade before you continue.`;
      view = "form"; save(); render(true);
    });

    /* -------- My applications -------- */
    function renderList() {
      const apps = store.get("applications") || [];
      const wanted = P.params().get("application");
      const notFound = wanted && !apps.some((a) => a.ref === wanted) ? `<div class="vp-alert is-warning" role="alert" data-not-found><div><strong>Application ${esc(wanted)} not found</strong><p>The reference may be wrong, or the demo data was reset.</p></div><button type="button" class="btn btn-outline" data-clear-ref>See all applications</button></div>` : "";
      if (!apps.length) {
        list.innerHTML = notFound + P.emptyBlock("No applications yet", "Drafts and submitted applications appear here.", '<a class="btn btn-primary" href="#apply">Start an application</a>');
      } else {
        list.innerHTML = notFound + `<ul class="vp-records">${apps.map((a) => { const c = P.campus(a.campus); const p = P.programme(a.programme); return `<li class="vp-record" data-ref="${esc(a.ref)}"><div class="vp-record-main"><div class="vp-record-top">${P.statusChip(a.status)}<span class="vp-record-ref">${esc(a.ref)}</span></div><h3>${esc(a.student.fullName || "Unnamed student")}</h3><p>${esc([P.grade(a.grade)?.label, p?.code, c?.name].filter(Boolean).join(", ") || "Grade, pathway and campus not chosen")}</p><small>${a.status === "draft" ? `Saved at ${esc(P.stamp(a.updatedAt))}` : a.status === "withdrawn" ? `Withdrawn at ${esc(P.stamp(a.withdrawnAt))}` : `Submitted at ${esc(P.stamp(a.submittedAt))}`}</small></div><div class="vp-record-actions"><button type="button" class="btn btn-outline" data-view="${esc(a.ref)}">View details</button>${a.status === "draft" ? `<button type="button" class="btn btn-primary" data-edit="${esc(a.ref)}">Continue editing</button><button type="button" class="vp-link is-danger" data-delete="${esc(a.ref)}">Delete draft</button>` : ""}${a.status === "submitted" ? `<button type="button" class="vp-link is-danger" data-withdraw="${esc(a.ref)}">Withdraw</button>` : ""}</div></li>`; }).join("")}</ul>`;
      }
      $("[data-clear-ref]", list)?.addEventListener("click", () => { P.setParam("application", null); renderList(); });
      $$("[data-view]", list).forEach((b) => b.addEventListener("click", () => openDetail(b.dataset.view)));
      $$("[data-edit]", list).forEach((b) => b.addEventListener("click", () => editDraft(b.dataset.edit)));
      $$("[data-withdraw]", list).forEach((b) => b.addEventListener("click", () => withdraw(b.dataset.withdraw)));
      $$("[data-delete]", list).forEach((b) => b.addEventListener("click", () => removeDraft(b.dataset.delete)));
    }

    function openDetail(ref) {
      const a = store.find("applications", ref);
      if (!a) { P.setParam("application", ref); renderList(); return; }
      P.setParam("application", ref);
      const c = P.campus(a.campus); const p = P.programme(a.programme);
      const files = Object.values(a.docs || {}).flat();
      const row = (k, v) => `<div><dt>${esc(k)}</dt><dd>${esc(v || "Not given")}</dd></div>`;
      P.openDialog({ title: a.student.fullName || "Application", eyebrow: `Application ${a.ref}`, body: `<div class="vp-detail-status">${P.statusChip(a.status)}</div><dl class="vp-dl">${row("Grade applying for", P.grade(a.grade)?.label)}${row("Date of birth", P.dateVi(a.student.dob))}${row("Campus", c?.name)}${row("Pathway", p ? `${p.code}, ${p.name}` : "")}${row("Parent", a.parent.fullName)}${row("Contact", [a.parent.phone, a.parent.email].filter(Boolean).join(", "))}${row("Documents", files.length ? files.join(", ") : "")}${row("Updated", P.stamp(a.updatedAt))}</dl>${a.status === "withdrawn" ? `<p class="vp-muted">Reason: ${esc(a.withdrawReason || "Not given")}</p>` : ""}`, onClose: () => P.setParam("application", null) });
    }

    function editDraft(ref) {
      const a = store.find("applications", ref);
      if (!a) return;
      work = { step: Math.min(a.step || 0, STEPS.length - 1), data: { ...blank(), ...JSON.parse(JSON.stringify(a)) }, banner: "" };
      view = "form"; save(); render(true);
    }

    async function withdraw(ref) {
      const answer = await P.confirmDialog({ title: `Withdraw application ${ref}?`, message: "It will be marked as withdrawn and not considered. You can apply again at any time.", confirmLabel: "Withdraw", extra: `<div class="vp-grid">${P.field({ name: "reason", label: "Reason (optional)", options: [["", "Choose a reason"], ["Chose another school", "Chose another school"], ["Family plans changed", "Family plans changed"], ["Want to apply again differently", "Want to apply again differently"]], full: true })}</div>` });
      if (!answer) return;
      const node = list.querySelector(`[data-ref="${CSS.escape(ref)}"] [data-withdraw]`);
      P.busy(node, true, "Withdrawing…");
      P.request(() => store.update("applications", (items) => items.map((a) => (a.ref === ref ? { ...a, status: "withdrawn", withdrawnAt: new Date().toISOString(), withdrawReason: answer.reason || "" } : a)))).then(() => {
        P.toast(`Application ${ref} withdrawn.`); renderList();
      }).catch((error) => { P.busy(node, false); P.toast(`${error.message} The application has not been withdrawn. Try again.`); });
    }

    async function removeDraft(ref) {
      const ok = await P.confirmDialog({ title: `Delete draft ${ref}?`, message: "The draft will be removed and cannot be recovered.", confirmLabel: "Delete draft" });
      if (!ok) return;
      P.request(() => store.update("applications", (items) => items.filter((a) => a.ref !== ref))).then(() => {
        if (work.data.ref === ref) { work = { step: 0, data: blank(), banner: "" }; save(); render(); }
        P.toast(`Draft ${ref} deleted.`); renderList();
      }).catch((error) => P.toast(`${error.message} The draft is still here.`));
    }

    // Prefill from Find My Path when arriving with ?from=path
    const q = P.params();
    if (q.get("from") === "path" && store.get("savedPath") && !work.data.ref) { applyPath(store.get("savedPath")); P.setParam("from", null); }
    else render();
    renderList();
    const wanted = q.get("application");
    if (wanted && store.find("applications", wanted)) { openDetail(wanted); }
    else if (wanted) { setTimeout(() => scrollTo(list), 300); }
  }

  /* =================================================================
     BOOK A VISIT: campus, day, time, details, confirmation;
     My visits: reschedule, cancel
     ================================================================= */
  P.flow("book-a-visit", () => {
    const app = document.getElementById("tourApp");
    const list = document.getElementById("myTours");
    if (!app || !list) return;
    const STEPS = ["Campus", "Day and time", "Details", "Confirm"];
    const blank = () => ({ campus: "", date: "", slot: "", name: "", phone: "", email: "", people: "2", interest: "", note: "" });
    let work = store.wizard("tour") || { step: 0, data: blank() };
    let view = "form";
    let lastTour = null;
    const save = () => store.wizard("tour", work);
    const q = P.params();
    if (P.campus(q.get("campus"))) {
      work = { step: 1, data: { ...work.data, campus: q.get("campus"), date: "", slot: "" } };
      const date = q.get("date"); const slot = q.get("slot");
      if (date && slot && P.tourDates(work.data.campus).includes(date) && P.slotState(work.data.campus, date, slot) === "open") { work.data.date = date; work.data.slot = slot; }
      save();
      P.setParam("campus", null); P.setParam("date", null); P.setParam("slot", null);
    }

    function summary() {
      const d = work.data;
      const set = (key, value) => { const node = document.querySelector(`[data-summary-${key}]`); if (node) node.textContent = value; };
      set("campus", P.campus(d.campus)?.name || "Not chosen");
      set("date", d.date ? P.dateLong(d.date) : "Not chosen");
      set("time", d.slot || "Not chosen");
      set("family", d.name ? `${d.name}, ${d.people} attending` : "Not entered");
    }

    function datePicker(campusId, selectedDate, selectedSlot, ignoreRef) {
      const dates = P.tourDates(campusId);
      const chips = dates.map((date) => { const full = P.dayIsFull(campusId, date, ignoreRef); const d = P.parseDate(date); return `<button type="button" class="vp-date${date === selectedDate ? " is-selected" : ""}" data-date="${date}"${full ? " disabled" : ""} aria-pressed="${date === selectedDate}"><small>${esc(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()])}</small><strong>${d.getDate()} ${P.MONTHS[d.getMonth()]}</strong><em>${full ? "Full" : "Available"}</em></button>`; }).join("");
      const slots = selectedDate ? SEED.tours.slots.map((slot) => { const state = P.slotState(campusId, selectedDate, slot, ignoreRef); const label = state === "open" ? "Available" : state === "mine" ? "Your booking" : "Taken"; return `<button type="button" class="vp-slot is-${state}${slot === selectedSlot ? " is-selected" : ""}" data-slot="${slot}"${state !== "open" ? " disabled" : ""} aria-pressed="${slot === selectedSlot}"><strong>${slot}</strong><small>${label}</small></button>`; }).join("") : "";
      return `<fieldset class="vp-fieldset" data-field="date"><legend>Day</legend><div class="vp-dates">${chips}</div><small class="vp-error" hidden></small></fieldset><fieldset class="vp-fieldset" data-field="slot"><legend>Time</legend>${selectedDate ? `<div class="vp-slots">${slots}</div>` : '<p class="vp-muted">Choose a day to see times.</p>'}<small class="vp-error" hidden></small><p class="vp-muted">${esc(SEED.tours.capacityNote)}</p></fieldset>`;
    }

    function body() {
      const d = work.data;
      if (work.step === 0) return `<h3 tabindex="-1">Which campus would you like to visit?</h3><div class="campus-choice-grid" data-field="campus">${SEED.campuses.map((c) => `<button class="campus-choice${d.campus === c.id ? " active" : ""}" type="button" data-tour-campus="${c.id}" aria-pressed="${d.campus === c.id}"><strong>${esc(c.name)}</strong><span>${esc(c.district)}</span></button>`).join("")}<small class="vp-error" hidden></small></div>`;
      if (work.step === 1) return `<h3 tabindex="-1">Choose a day and time at ${esc(P.campus(d.campus)?.name || "")}</h3>${datePicker(d.campus, d.date, d.slot)}`;
      if (work.step === 2) return `<h3 tabindex="-1">Your family</h3><div class="vp-grid">${P.field({ name: "name", label: "Parent's full name", value: d.name, required: true, placeholder: "Nguyen Van A" })}${P.field({ name: "phone", label: "Phone number", type: "tel", value: d.phone, required: true, placeholder: "09xx xxx xxx", attrs: 'inputmode="tel"' })}${P.field({ name: "email", label: "Email for confirmation", type: "email", value: d.email, placeholder: "name@example.com" })}${P.field({ name: "people", label: "People attending", value: d.people, options: [["1", "1 person"], ["2", "2 people"], ["3", "3 people"], ["4", "4 people"], ["5", "5 people"]] })}${P.field({ name: "interest", label: "Grades of interest", value: d.interest, required: true, options: [["", "Choose grades"], ...SEED.tuition.bands.map((b) => [b.id, b.label])] })}${P.field({ name: "note", label: "What you would like to see", type: "textarea", value: d.note, rows: 3, placeholder: "For example: Grade 3, Horizon, school bus", full: true })}</div>${consentField("consent", "I agree that Aldermere may contact me about this visit")}`;
      const c = P.campus(d.campus);
      return `<h3 tabindex="-1">Check and confirm</h3><dl class="vp-dl"><div><dt>Campus</dt><dd>${esc(c?.name)}, ${esc(c?.address)}</dd></div><div><dt>When</dt><dd>${esc(P.dateLong(d.date))}, ${esc(d.slot)}</dd></div><div><dt>Parent</dt><dd>${esc(d.name)}, ${esc(d.phone)}${d.email ? `, ${esc(d.email)}` : ""}</dd></div><div><dt>People</dt><dd>${esc(d.people)}</dd></div><div><dt>Grades of interest</dt><dd>${esc(P.band(d.interest)?.label || "")}</dd></div>${d.note ? `<div><dt>Note</dt><dd>${esc(d.note)}</dd></div>` : ""}</dl>`;
    }

    function render(focus = false) {
      summary();
      if (view === "done") return renderDone();
      app.innerHTML = `<ol class="vp-steps is-compact" aria-label="Booking steps">${STEPS.map((label, i) => `<li class="${i === work.step ? "is-current" : i < work.step ? "is-done" : ""}"${i === work.step ? ' aria-current="step"' : ""}><span>${String(i + 1).padStart(2, "0")}</span>${esc(label)}</li>`).join("")}</ol><form class="visit-body vp-form" novalidate data-step="${work.step}"><span class="vp-step-label">Step ${work.step + 1} / ${STEPS.length}</span><div data-vp-alert></div>${body()}<div class="vp-form-nav">${work.step > 0 ? '<button type="button" class="btn btn-outline" data-back>Back</button>' : "<span></span>"}<button type="submit" class="btn btn-primary" ${work.step === STEPS.length - 1 ? "data-confirm-tour" : "data-next"}>${work.step === STEPS.length - 1 ? "Confirm visit" : "Continue"}</button></div></form>`;
      bind();
      if (focus) { $("h3", app)?.focus({ preventScroll: true }); app.scrollIntoView({ behavior: "smooth", block: "start" }); }
    }

    function collect(form) {
      if (work.step !== 2) return;
      const v = (n) => form.elements[n]?.value?.trim() || "";
      Object.assign(work.data, { name: v("name"), phone: v("phone").replace(/[\s.]/g, ""), email: v("email"), people: v("people") || "2", interest: v("interest"), note: v("note") });
      save(); summary();
    }

    function showFieldError(form, name, message) {
      const wrap = form.querySelector(`[data-field="${name}"]`);
      const error = wrap?.querySelector(".vp-error");
      if (error) { error.textContent = message; error.hidden = false; }
      wrap?.scrollIntoView({ block: "center", behavior: "smooth" });
      wrap?.querySelector("button:not([disabled])")?.focus({ preventScroll: true });
    }

    function validate(form) {
      const d = work.data;
      if (work.step === 0) { if (!d.campus) { showFieldError(form, "campus", "Choose a campus."); return false; } return true; }
      if (work.step === 1) {
        if (!d.date) { showFieldError(form, "date", "Choose a day."); return false; }
        if (!d.slot) { showFieldError(form, "slot", "Choose an available time."); return false; }
        return true;
      }
      if (work.step === 2) { const R = P.rules; return P.check(form, { name: R.required("the parent's full name"), phone: R.phone(false), email: R.email(true), interest: R.choose("the grades you are interested in"), consent: R.consent }); }
      return true;
    }

    function bind() {
      const form = $("form", app);
      $$("[data-tour-campus]", app).forEach((b) => b.addEventListener("click", () => { if (work.data.campus !== b.dataset.tourCampus) { work.data.date = ""; work.data.slot = ""; } work.data.campus = b.dataset.tourCampus; save(); render(); $(`[data-tour-campus="${b.dataset.tourCampus}"]`, app)?.focus(); }));
      $$("[data-date]", app).forEach((b) => b.addEventListener("click", () => { work.data.date = b.dataset.date; work.data.slot = ""; save(); render(); $(`[data-date="${b.dataset.date}"]`, app)?.focus(); }));
      $$("[data-slot]", app).forEach((b) => b.addEventListener("click", () => { work.data.slot = b.dataset.slot; save(); render(); $(`[data-slot="${b.dataset.slot}"]`, app)?.focus(); }));
      form.addEventListener("input", () => collect(form));
      $("[data-back]", app)?.addEventListener("click", () => { collect(form); work.step -= 1; save(); render(true); });
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        collect(form);
        if (!validate(form)) return;
        if (work.step < STEPS.length - 1) { work.step += 1; save(); render(true); return; }
        confirmTour(form);
      });
    }

    function confirmTour(form) {
      const button = $("[data-confirm-tour]", form);
      const alert = $("[data-vp-alert]", form);
      alert.innerHTML = "";
      P.busy(button, true, "Booking…");
      const d = work.data;
      P.request(() => {
        if (P.slotState(d.campus, d.date, d.slot) !== "open") { const error = new Error("That time has just been taken. Choose another; your details have been kept."); error.code = "slot-taken"; throw error; }
        const tour = { ref: P.ref("VS"), status: "confirmed", ...JSON.parse(JSON.stringify(d)), createdAt: new Date().toISOString(), history: [] };
        store.upsert("tours", tour);
        return tour;
      }, { delay: 850 }).then((tour) => {
        lastTour = tour;
        work = { step: 0, data: blank() }; save();
        view = "done"; render(); renderList();
        app.scrollIntoView({ behavior: "smooth", block: "start" });
      }).catch((error) => {
        P.busy(button, false);
        alert.innerHTML = P.errorBox(error.message, error.code === "slot-taken" ? "Choose another time" : "Try again");
        $("[data-vp-retry]", alert).addEventListener("click", () => { if (error.code === "slot-taken") { work.step = 1; work.data.slot = ""; save(); render(true); } else confirmTour($("form", app)); });
      });
    }

    function renderDone() {
      const t = lastTour; const c = P.campus(t.campus);
      app.innerHTML = `<div class="visit-body vp-success" role="status" tabindex="-1"><span class="vp-step-label">Visit booked</span><h3>See you at ${esc(c.name)}.</h3><p>${esc(P.dateLong(t.date))} at <b>${esc(t.slot)}</b>. Address: ${esc(c.address)}. Campus phone: <a href="tel:${esc(c.phone.replace(/\s/g, ""))}">${esc(c.phone)}</a>.</p><p class="vp-ref">Reference <b data-tour-ref>${esc(t.ref)}</b></p>${P.prototypeNote()}<div class="vp-actions"><a class="btn btn-primary" href="#my-visits">See my visits</a><button type="button" class="btn btn-outline" data-again>Book another visit</button><a class="btn btn-outline" href="../admissions/#apply">Apply</a></div></div>`;
      $("[data-again]", app).addEventListener("click", () => { view = "form"; render(true); });
      $(".vp-success", app).focus({ preventScroll: true });
      ["campus", "date", "time", "family"].forEach((k) => { const node = document.querySelector(`[data-summary-${k}]`); if (node) node.textContent = k === "campus" ? c.name : k === "date" ? P.dateLong(t.date) : k === "time" ? t.slot : `${t.name}, ${t.people} attending`; });
    }

    function renderList() {
      const tours = store.get("tours") || [];
      const wanted = P.params().get("visit");
      const notFound = wanted && !tours.some((t) => t.ref === wanted) ? `<div class="vp-alert is-warning" role="alert" data-not-found><div><strong>Visit ${esc(wanted)} not found</strong><p>The reference may be wrong, or the demo data was reset.</p></div><button type="button" class="btn btn-outline" data-clear-ref>See all visits</button></div>` : "";
      if (!tours.length) list.innerHTML = notFound + P.emptyBlock("No visits booked yet", "Your visits appear here, where you can move or cancel them.", '<a class="btn btn-primary" href="#booking">Book a visit</a>');
      else list.innerHTML = notFound + `<ul class="vp-records">${tours.map((t) => { const c = P.campus(t.campus); return `<li class="vp-record${wanted === t.ref ? " is-highlight" : ""}" data-ref="${esc(t.ref)}"><div class="vp-record-main"><div class="vp-record-top">${P.statusChip(t.status)}<span class="vp-record-ref">${esc(t.ref)}</span></div><h3>${esc(c?.name || "")}, ${esc(t.slot)}</h3><p>${esc(P.dateLong(t.date))}, ${esc(t.people)} attending</p>${t.history?.length ? `<small>Rescheduled ${t.history.length === 1 ? "once" : `${t.history.length} times`}, last from ${esc(P.dateVi(t.history[t.history.length - 1].date))} ${esc(t.history[t.history.length - 1].slot)}</small>` : ""}${t.status === "cancelled" ? `<small>Cancelled${t.cancelReason ? `: ${esc(t.cancelReason)}` : ""}</small>` : ""}</div><div class="vp-record-actions">${t.status === "confirmed" ? `<button type="button" class="btn btn-outline" data-reschedule="${esc(t.ref)}">Reschedule</button><button type="button" class="vp-link is-danger" data-cancel="${esc(t.ref)}">Cancel visit</button>` : `<a class="btn btn-outline" href="?campus=${esc(t.campus)}#booking">Book again</a>`}</div></li>`; }).join("")}</ul>`;
      $("[data-clear-ref]", list)?.addEventListener("click", () => { P.setParam("visit", null); renderList(); });
      $$("[data-reschedule]", list).forEach((b) => b.addEventListener("click", () => reschedule(b.dataset.reschedule)));
      $$("[data-cancel]", list).forEach((b) => b.addEventListener("click", () => cancel(b.dataset.cancel)));
      $$("[href^='?campus=']", list).forEach((a) => a.addEventListener("click", (event) => { event.preventDefault(); work = { step: 1, data: { ...blank(), campus: a.getAttribute("href").match(/campus=([^#&]+)/)[1] } }; view = "form"; save(); render(true); }));
    }

    function reschedule(ref) {
      const tour = store.find("tours", ref);
      if (!tour) return;
      let pick = { date: tour.date, slot: "" };
      const { root, close } = P.openDialog({ title: `Reschedule ${ref}`, eyebrow: P.campus(tour.campus)?.name, body: '<div data-picker></div><div data-vp-alert></div><div class="vp-actions"><button type="button" class="btn btn-primary" data-save-reschedule>Save new time</button><button type="button" class="btn btn-outline" data-vp-close-inline>Keep current time</button></div>' });
      const draw = () => {
        $("[data-picker]", root).innerHTML = `<p class="vp-muted">Current booking: ${esc(P.dateLong(tour.date))}, ${esc(tour.slot)}.</p>${datePicker(tour.campus, pick.date, pick.slot, null)}`;
        $$("[data-date]", root).forEach((b) => b.addEventListener("click", () => { pick = { date: b.dataset.date, slot: "" }; draw(); $(`[data-date="${b.dataset.date}"]`, root)?.focus(); }));
        $$("[data-slot]", root).forEach((b) => b.addEventListener("click", () => { pick.slot = b.dataset.slot; draw(); $(`[data-slot="${b.dataset.slot}"]`, root)?.focus(); }));
      };
      draw();
      $("[data-vp-close-inline]", root).addEventListener("click", () => close());
      $("[data-save-reschedule]", root).addEventListener("click", (event) => {
        const alert = $("[data-vp-alert]", root);
        alert.innerHTML = "";
        if (!pick.date || !pick.slot) { alert.innerHTML = '<p class="vp-error" role="alert">Choose a new day and time.</p>'; return; }
        const button = event.currentTarget;
        P.busy(button, true, "Moving…");
        P.request(() => {
          if (P.slotState(tour.campus, pick.date, pick.slot, null) !== "open") throw new Error("That time has just been taken. Choose another.");
          store.update("tours", (items) => items.map((t) => (t.ref === ref ? { ...t, date: pick.date, slot: pick.slot, history: [...(t.history || []), { date: t.date, slot: t.slot, at: new Date().toISOString() }] } : t)));
        }).then(() => { close(); P.toast(`Visit ${ref} moved to ${P.dateVi(pick.date)} at ${pick.slot}.`); renderList(); })
          .catch((error) => { P.busy(button, false); alert.innerHTML = P.errorBox(error.message); $("[data-vp-retry]", alert).addEventListener("click", () => button.click()); });
      });
    }

    async function cancel(ref) {
      const answer = await P.confirmDialog({ title: `Cancel visit ${ref}?`, message: "The time will go to another family. You can book again whenever you like.", confirmLabel: "Cancel visit", cancelLabel: "Keep visit", extra: `<div class="vp-grid">${P.field({ name: "reason", label: "Reason (optional)", options: [["", "Choose a reason"], ["Something came up", "Something came up"], ["Want to see another campus", "Want to see another campus"], ["Already visited online", "Already visited online"]], full: true })}</div>` });
      if (!answer) return;
      const node = list.querySelector(`[data-cancel="${CSS.escape(ref)}"]`);
      P.busy(node, true, "Cancelling…");
      P.request(() => store.update("tours", (items) => items.map((t) => (t.ref === ref ? { ...t, status: "cancelled", cancelReason: answer.reason || "", cancelledAt: new Date().toISOString() } : t))))
        .then(() => { P.toast(`Visit ${ref} cancelled.`); renderList(); })
        .catch((error) => { P.busy(node, false); P.toast(`${error.message} The visit is still booked. Try cancelling again.`); });
    }

    render();
    renderList();
    if (P.params().get("visit")) setTimeout(() => list.scrollIntoView({ behavior: "smooth", block: "start" }), 300);
  });

  /* =================================================================
     FIND A PATHWAY: save the result and carry it into an application
     ================================================================= */
  P.flow("find-my-path", () => {
    const layout = document.querySelector(".fit-layout");
    const content = document.getElementById("fitContent");
    if (!layout || !content) return;
    const currentResult = () => {
      const q = P.params();
      const grade = q.get("grade"); const direction = q.get("direction"); const program = q.get("program");
      if (!grade || !direction || !program) return null;
      const prog = P.programme(program); const camp = P.campus(q.get("campus"));
      return { grade, direction, program, campus: camp?.id || "", programmeCode: prog?.code || program.toUpperCase(), programmeName: prog?.name || "", gradeLabel: fmpGradeLabel[grade] || grade, campusName: camp?.name || "", savedAt: new Date().toISOString() };
    };
    const same = (a, b) => a && b && a.grade === b.grade && a.direction === b.direction && a.program === b.program && a.campus === b.campus;

    function banner() {
      let host = document.getElementById("fitSaved");
      const saved = store.get("savedPath");
      if (!saved) { host?.remove(); return; }
      if (!host) { host = document.createElement("div"); host.id = "fitSaved"; host.className = "vp-banner is-info fit-saved"; layout.querySelector(".section-head")?.appendChild(host); }
      host.innerHTML = `<span>Saved result: <b>${esc(saved.programmeCode)}</b>, ${esc(saved.gradeLabel)}${saved.campusName ? `, ${esc(saved.campusName)}` : ""}.</span><span class="vp-banner-actions"><a class="vp-link" href="?grade=${encodeURIComponent(saved.grade)}&direction=${encodeURIComponent(saved.direction)}&program=${encodeURIComponent(saved.program)}${saved.campus ? `&campus=${encodeURIComponent(saved.campus)}` : ""}#find-path">Review</a><a class="vp-link" href="../admissions/?from=path#apply">Use in application</a><button type="button" class="vp-link is-danger" data-vp-clear-path>Clear</button></span>`;
      host.querySelector("[data-vp-clear-path]").addEventListener("click", () => { store.set("savedPath", null); banner(); syncButtons(); P.toast("Saved result cleared."); });
    }
    function syncButtons() {
      const button = document.querySelector("[data-vp-save-path]");
      if (!button || button.getAttribute("aria-busy")) return;
      const saved = same(store.get("savedPath"), currentResult());
      button.textContent = saved ? "Result saved" : "Save result";
      button.classList.toggle("is-saved", saved);
    }
    function persist(button, then) {
      const result = currentResult();
      if (!result) return;
      P.busy(button, true, "Saving…");
      P.request(() => store.set("savedPath", result), { delay: 500 }).then(() => {
        P.busy(button, false); banner(); syncButtons();
        P.toast("Result saved. You can use it when you apply.");
        then?.();
      }).catch((error) => { P.busy(button, false); syncButtons(); P.toast(`${error.message} Press save again.`); });
    }
    document.addEventListener("click", (event) => {
      const save = event.target.closest("[data-vp-save-path]");
      if (save) { event.preventDefault(); persist(save); return; }
      const use = event.target.closest("[data-vp-use-path]");
      if (use) {
        if (same(store.get("savedPath"), currentResult())) return;
        event.preventDefault();
        persist(use, () => { window.location.href = use.href; });
      }
    });
    new MutationObserver(syncButtons).observe(content, { childList: true });
    banner(); syncButtons();
  });

  /* =================================================================
     NEWS: topic filter, search, article
     ================================================================= */
  P.flow("news", () => {
    const app = document.getElementById("newsApp");
    if (!app) return;
    const N = SEED.news;
    const PAGE = 6;
    const state = { cat: P.params().get("topic") || "all", q: P.params().get("q") || "", shown: PAGE };
    if (state.cat !== "all" && !N.categories.includes(state.cat)) state.cat = "all";
    let loaded = false;
    const articles = () => N.articles.slice().sort((a, b) => b.date.localeCompare(a.date));
    const norm = (text) => String(text).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
    const matches = (a) => (state.cat === "all" || a.cat === state.cat) && (!state.q || norm(`${a.title} ${a.excerpt} ${a.body.join(" ")}`).includes(norm(state.q)));
    const img = (a) => `<img src="${esc(a.img)}" alt="${esc(a.title)}" loading="lazy" />`;

    function load(then) {
      app.innerHTML = P.loadingBlock("Loading news…");
      P.request(() => true, { delay: 450 }).then(() => { loaded = true; then(); }).catch((error) => {
        app.innerHTML = `<div class="vp-alert is-error" role="alert"><div><strong>News did not load</strong><p>${esc(error.message.replace(" What you typed has been kept.", ""))}</p></div><button type="button" class="btn btn-outline" data-vp-retry>Reload</button></div>`;
        $("[data-vp-retry]", app).addEventListener("click", () => load(then));
      });
    }

    function renderList(focusSearch = false) {
      const all = articles();
      const found = all.filter(matches);
      const counts = Object.fromEntries(N.categories.map((c) => [c, all.filter((a) => a.cat === c).length]));
      app.innerHTML = `<form class="vp-news-tools" role="search" data-news-search><label class="vp-search"><span class="sr-only">Search articles</span><input type="search" name="q" value="${esc(state.q)}" placeholder="Search, for example: robot" autocomplete="off" /></label><button type="submit" class="btn btn-primary">Search</button></form><div class="vp-chips" role="group" aria-label="Filter by topic"><button type="button" class="vp-chip-btn${state.cat === "all" ? " is-active" : ""}" data-cat="all" aria-pressed="${state.cat === "all"}">All <b>${all.length}</b></button>${N.categories.map((c) => `<button type="button" class="vp-chip-btn${state.cat === c ? " is-active" : ""}" data-cat="${esc(c)}" aria-pressed="${state.cat === c}">${esc(c)} <b>${counts[c]}</b></button>`).join("")}</div><p class="vp-result-count" data-news-count>${found.length ? `${found.length === 1 ? "1 article" : `${found.length} articles`}${state.q ? ` matching “${esc(state.q)}”` : ""}` : "No matching articles"}</p>${found.length ? `<div class="vp-news-grid">${found.slice(0, state.shown).map((a) => `<article class="vp-news-card"><a href="?article=${esc(a.slug)}" data-article="${esc(a.slug)}"><div class="vp-news-thumb">${img(a)}</div><div class="vp-news-body"><p class="vp-meta"><b>${esc(a.cat)}</b><span>${esc(P.dateVi(a.date))}</span></p><h3>${esc(a.title)}</h3><p>${esc(a.excerpt)}</p><span class="text-link">Read more <span aria-hidden="true">→</span></span></div></a></article>`).join("")}</div>${found.length > state.shown ? `<button type="button" class="btn btn-outline vp-more" data-more>Show ${Math.min(PAGE, found.length - state.shown)} more</button>` : ""}` : P.emptyBlock("Article not found", state.q ? `Nothing matches “${state.q}”${state.cat !== "all" ? ` in ${state.cat}` : ""}. Try another word or clear the filters.` : "Nothing in this topic yet.", '<button type="button" class="btn btn-primary" data-clear-filters>Clear filters</button>')}`;
      $("[data-news-search]", app).addEventListener("submit", (event) => { event.preventDefault(); state.q = event.target.elements.q.value.trim(); state.shown = PAGE; P.setParam("q", state.q || null); renderList(true); });
      $("input[name=q]", app).addEventListener("search", (event) => { if (!event.target.value && state.q) { state.q = ""; P.setParam("q", null); renderList(true); } });
      $$("[data-cat]", app).forEach((b) => b.addEventListener("click", () => { state.cat = b.dataset.cat; state.shown = PAGE; P.setParam("topic", state.cat === "all" ? null : state.cat); renderList(); $(`[data-cat="${CSS.escape(state.cat)}"]`, app)?.focus(); }));
      $("[data-more]", app)?.addEventListener("click", () => { state.shown += PAGE; renderList(); });
      $("[data-clear-filters]", app)?.addEventListener("click", () => { state.cat = "all"; state.q = ""; P.setParam("q", null); P.setParam("topic", null); renderList(true); });
      $$("[data-article]", app).forEach((a) => a.addEventListener("click", (event) => { event.preventDefault(); openArticle(a.dataset.article, true); }));
      if (focusSearch) $("input[name=q]", app).focus();
    }

    function openArticle(slug, push) {
      if (push) P.setParam("article", slug, true);
      app.innerHTML = P.loadingBlock("Opening article…");
      document.getElementById("latest").scrollIntoView({ behavior: "smooth", block: "start" });
      P.request(() => N.articles.find((a) => a.slug === slug) || null, { delay: 350 }).then((a) => {
        if (!a) {
          app.innerHTML = `<div class="vp-empty is-not-found" data-article-not-found><strong>Article not found</strong><p>The article “${esc(slug)}” does not exist or has been removed.</p><button type="button" class="btn btn-primary" data-back-list>Back to news</button></div>`;
          $("[data-back-list]", app).addEventListener("click", backToList);
          return;
        }
        const related = N.articles.filter((x) => x.cat === a.cat && x.slug !== a.slug).slice(0, 2);
        app.innerHTML = `<article class="vp-article" data-article-view="${esc(a.slug)}"><button type="button" class="vp-link vp-back" data-back-list>← All news</button><p class="vp-meta"><b>${esc(a.cat)}</b><span>${esc(P.dateLong(a.date))}</span><span>${esc(a.author)}</span></p><h3 class="vp-article-title" tabindex="-1">${esc(a.title)}</h3><p class="vp-article-lead">${esc(a.excerpt)}</p><div class="vp-article-media">${img(a)}</div><div class="vp-article-body">${a.body.map((para) => `<p>${esc(para)}</p>`).join("")}</div><div class="vp-actions"><button type="button" class="btn btn-outline" data-copy-link>Copy link</button><a class="btn btn-primary" href="../admissions/?intent=inquire#enquire">Ask Admissions</a></div>${related.length ? `<aside class="vp-related"><h4>More in ${esc(a.cat)}</h4><ul>${related.map((r) => `<li><a href="?article=${esc(r.slug)}" data-article="${esc(r.slug)}">${esc(r.title)}</a><small>${esc(P.dateVi(r.date))}</small></li>`).join("")}</ul></aside>` : ""}</article>`;
        $("[data-back-list]", app).addEventListener("click", backToList);
        $("[data-copy-link]", app).addEventListener("click", () => {
          const url = window.location.href;
          const done = () => P.toast("Link copied.");
          if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(done, () => P.toast(url)); else P.toast(url);
        });
        $$("[data-article]", app).forEach((link) => link.addEventListener("click", (event) => { event.preventDefault(); openArticle(link.dataset.article, true); }));
        $(".vp-article-title", app).focus({ preventScroll: true });
        document.title = `${a.title} | Aldermere News`;
      }).catch((error) => {
        app.innerHTML = `<div class="vp-alert is-error" role="alert"><div><strong>The article did not open</strong><p>${esc(error.message.replace(" What you typed has been kept.", ""))}</p></div><button type="button" class="btn btn-outline" data-vp-retry>Try again</button></div>`;
        $("[data-vp-retry]", app).addEventListener("click", () => openArticle(slug, false));
      });
    }
    const baseTitle = document.title;
    function backToList() { P.setParam("article", null, true); document.title = baseTitle; renderList(); document.getElementById("latest").scrollIntoView({ behavior: "smooth", block: "start" }); }
    window.addEventListener("popstate", () => { const slug = P.params().get("article"); if (slug) openArticle(slug, false); else { document.title = baseTitle; renderList(); } });

    const slug = P.params().get("article");
    if (slug) openArticle(slug, false); else load(() => renderList());
    if (!loaded && slug) loaded = true;
  });

  /* =================================================================
     CAMPUSES: details for each campus (dialog linked by ?detail=)
     ================================================================= */
  P.flow("campuses", () => {
    function open(id) {
      const c = P.campus(id);
      P.setParam("detail", id);
      if (!c) {
        P.openDialog({ title: "Campus not found", eyebrow: "Campuses", body: `<p class="vp-dialog-text" data-campus-not-found>There is no campus called “${esc(id)}”. Choose one of the four below.</p><ul class="vp-campus-links">${SEED.campuses.map((x) => `<li><button type="button" class="vp-link" data-vp-campus-detail="${x.id}">${esc(x.name)}, ${esc(x.district)}</button></li>`).join("")}</ul>`, onClose: () => P.setParam("detail", null) });
        return;
      }
      const levels = c.levels.map((l) => window.SCHOOL_DATA?.labels?.levels?.[l] || l).join(", ");
      const progs = c.programmes.map((p) => P.programme(p)?.code).join(", ");
      const fromBand = SEED.tuition.bands.find((b) => P.BAND_LEVELS[b.id].some((l) => c.levels.includes(l)));
      const est = P.tuitionEstimate({ band: fromBand.id, programme: "heritage", campus: c.id, plan: "two" });
      const slots = P.nextOpenSlots(c.id, 3);
      const { root } = P.openDialog({
        title: c.name,
        eyebrow: c.district,
        wide: true,
        body: `<div class="vp-campus-detail" data-campus-detail="${c.id}"><div><p class="vp-dialog-text">${esc(c.highlight)}</p><dl class="vp-dl"><div><dt>Address</dt><dd>${esc(c.address)}</dd></div><div><dt>Phone</dt><dd><a href="tel:${esc(c.phone.replace(/\s/g, ""))}">${esc(c.phone)}</a></dd></div><div><dt>Grades</dt><dd>${esc(levels)}</dd></div><div><dt>Pathway</dt><dd>${esc(progs)}</dd></div><div><dt>Sample tuition</dt><dd>From ${esc(P.millions(est.annual))} a year (${esc(fromBand.label)}, Heritage)</dd></div></dl><h4>Facilities</h4><ul class="vp-tags">${c.facilities.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div><div class="vp-campus-side"><h4>Next available visits</h4>${slots.length ? `<ul class="vp-slot-links">${slots.map((s) => `<li><a href="../book-a-visit/?campus=${c.id}&date=${s.date}&slot=${encodeURIComponent(s.slot)}#booking"><b>${esc(s.slot)}</b> ${esc(P.dateLong(s.date))}</a></li>`).join("")}</ul>` : '<p class="vp-muted">The next two weeks are full. Call the campus to arrange a time.</p>'}<div class="vp-actions is-stack"><a class="btn btn-primary" href="../book-a-visit/?campus=${c.id}#booking">Book a visit</a><a class="btn btn-outline" href="../admissions/?campus=${c.id}#fees">Estimate fees</a><a class="btn btn-outline" href="../admissions/#apply">Apply</a></div></div></div>`,
        onClose: () => P.setParam("detail", null),
      });
      return root;
    }
    document.addEventListener("click", (event) => {
      const trigger = event.target.closest("[data-vp-campus-detail]");
      if (!trigger) return;
      event.preventDefault();
      open(trigger.dataset.vpCampusDetail);
    });
    const wanted = P.params().get("detail");
    if (wanted) open(wanted);
  });

  /* =================================================================
     SCHOLARSHIPS: eligibility, apply, withdraw
     ================================================================= */
  function scholarshipCheck({ grade, score, achievements = [], community = "none" }) {
    return SEED.scholarships.map((s) => {
      const reasons = [];
      const g = Number(grade); const sc = Number(score);
      if (!(g >= s.minGrade && g <= s.maxGrade)) reasons.push(`For students in Grades ${s.minGrade}–${s.maxGrade}.`);
      if (!(sc >= s.minScore)) reasons.push(`Needs an average of ${s.minScore.toFixed(1)} or higher.`);
      if (s.needs === "achievement" && !achievements.length) reasons.push("Needs at least one academic, arts or sports achievement.");
      if (s.needs === "community" && community !== "led") reasons.push("Needs a community project the student started or led.");
      return { scholarship: s, eligible: !reasons.length, reasons };
    });
  }

  P.flow("scholarships", () => {
    const checker = document.getElementById("eligibilityApp");
    const appHost = document.getElementById("scholarshipApp");
    const list = document.getElementById("myScholarships");
    if (!checker || !appHost || !list) return;
    const gradeNumbers = [["", "Choose a grade"], ...Array.from({ length: 12 }, (_, i) => [String(i + 1), `Grade ${i + 1}`])];
    let last = store.wizard("scholarshipCheck");

    function renderChecker() {
      const v = last?.input || {};
      checker.innerHTML = `<form class="vp-card vp-form" novalidate data-eligibility><div class="vp-grid">${P.field({ name: "grade", label: "Current grade", value: v.grade || "", required: true, options: gradeNumbers })}${P.field({ name: "score", label: "Last year's average (out of 10)", type: "number", value: v.score ?? "", required: true, placeholder: "For example: 8.7", attrs: 'min="0" max="10" step="0.1" inputmode="decimal"' })}</div><fieldset class="vp-fieldset"><legend>Achievements</legend><div class="vp-checks">${[["city", "City-level academic award or higher"], ["cambridge", "Distinction in an academic English certificate"], ["talent", "Arts or sports award"]].map(([id, label]) => `<label><input type="checkbox" name="achievements" value="${id}"${(v.achievements || []).includes(id) ? " checked" : ""} /> ${esc(label)}</label>`).join("")}</div></fieldset>${P.field({ name: "community", label: "Community work", value: v.community || "none", options: [["none", "None yet"], ["joined", "Took part in a project"], ["led", "Started or led a project"]] })}<div class="vp-actions"><button type="submit" class="btn btn-primary">See result</button></div></form><div class="vp-card vp-eligibility" data-eligibility-result aria-live="polite">${last ? resultHtml(last.result) : P.emptyBlock("No result yet", "Fill in the form above to see which scholarships your child can apply for.")}</div>`;
      const form = $("[data-eligibility]", checker);
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const ok = P.check(form, { grade: P.rules.choose("the current grade"), score: (value) => { if (value === "") return "Enter the average."; const n = Number(String(value).replace(",", ".")); return Number.isFinite(n) && n >= 0 && n <= 10 ? "" : "The average must be between 0 and 10."; } });
        if (!ok) return;
        const input = { grade: form.elements.grade.value, score: Number(form.elements.score.value.replace(",", ".")), achievements: $$("input[name=achievements]:checked", form).map((x) => x.value), community: form.elements.community.value };
        last = { input, result: scholarshipCheck(input) };
        store.wizard("scholarshipCheck", last);
        $("[data-eligibility-result]", checker).innerHTML = resultHtml(last.result);
        bindResult();
        $("[data-eligibility-result]", checker).scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
      bindResult();
    }
    function resultHtml(result) {
      const any = result.some((r) => r.eligible);
      return `<h3 tabindex="-1">${any ? "Your child can apply" : "Not eligible yet"}</h3><ul class="vp-elig-list">${result.map((r) => `<li class="${r.eligible ? "is-ok" : "is-no"}" data-elig="${r.scholarship.id}"><div><strong>${esc(r.scholarship.name)}</strong><span>${r.eligible ? `Eligible. ${esc(r.scholarship.value)}.` : esc(r.reasons.join(" "))}</span></div>${r.eligible ? `<button type="button" class="btn btn-primary" data-apply-scholarship="${r.scholarship.id}">Submit application</button>` : ""}</li>`).join("")}</ul>${any ? "" : '<p class="vp-muted">Admissions can still talk you through other support.</p>'}`;
    }
    function bindResult() {
      $$("[data-apply-scholarship]", checker).forEach((b) => b.addEventListener("click", () => {
        const draft = store.wizard("scholarshipForm") || {};
        Object.assign(draft, { scholarship: b.dataset.applyScholarship, grade: last.input.grade, score: String(last.input.score) });
        store.wizard("scholarshipForm", draft);
        renderForm(true);
      }));
    }

    function renderForm(focus) {
      const d = store.wizard("scholarshipForm") || {};
      appHost.innerHTML = `<form class="vp-card vp-form" novalidate data-scholarship-form><div data-vp-alert></div><div class="vp-grid">${P.field({ name: "scholarship", label: "Scholarship", value: d.scholarship || "", required: true, options: [["", "Choose a scholarship"], ...SEED.scholarships.map((s) => [s.id, s.name])] })}${P.field({ name: "studentName", label: "Student's full name", value: d.studentName || "", required: true })}${P.field({ name: "grade", label: "Current grade", value: d.grade || "", required: true, options: gradeNumbers })}${P.field({ name: "campus", label: "Current or intended campus", value: d.campus || "", required: true, options: campusOptions() })}${P.field({ name: "score", label: "Last year's average", type: "number", value: d.score || "", required: true, attrs: 'min="0" max="10" step="0.1" inputmode="decimal"' })}${P.field({ name: "studentCode", label: "Aldermere student number", value: d.studentCode || "", hint: "Leave blank if not yet at Aldermere." })}${P.field({ name: "essay", label: "Achievements, in the student's words", type: "textarea", value: d.essay || "", required: true, rows: 5, full: true, hint: "At least 80 characters about an achievement, activity or project." })}<div class="vp-field is-full" data-field="evidence"><label for="hbEvidence">Evidence (awards, certificates)</label><input id="hbEvidence" type="file" name="evidence" multiple accept=".pdf,.jpg,.jpeg,.png" /><ul class="vp-files">${(d.evidence || []).map((n) => `<li><span>${esc(n)}</span></li>`).join("") || '<li class="vp-files-empty">No file chosen. Only the file name is recorded.</li>'}</ul><small class="vp-error" hidden></small></div>${P.field({ name: "parentName", label: "Parent's full name", value: d.parentName || "", required: true })}${P.field({ name: "phone", label: "Phone number", type: "tel", value: d.phone || "", required: true, attrs: 'inputmode="tel"' })}${P.field({ name: "email", label: "Email", type: "email", value: d.email || "", required: true })}</div>${consentField("consent", "I confirm the details and evidence are true")}<div class="vp-form-nav"><span></span><button type="submit" class="btn btn-primary" data-submit-scholarship>Submit application</button></div></form>`;
      const form = $("form", appHost);
      const persist = () => { const x = store.wizard("scholarshipForm") || {}; ["scholarship", "studentName", "grade", "campus", "score", "studentCode", "essay", "parentName", "phone", "email"].forEach((k) => { x[k] = form.elements[k].value; }); store.wizard("scholarshipForm", x); };
      form.addEventListener("input", persist);
      form.addEventListener("change", persist);
      $("#hbEvidence", form).addEventListener("change", (event) => {
        persist();
        const { good, bad } = P.fileNames(event.target, /\.(pdf|jpe?g|png)$/i);
        const x = store.wizard("scholarshipForm") || {}; x.evidence = [...new Set([...(x.evidence || []), ...good])]; store.wizard("scholarshipForm", x);
        renderForm();
        if (bad.length) { const err = $("[data-field=evidence] .vp-error", appHost); err.hidden = false; err.textContent = `${bad.join(", ")} cannot be used. Choose a PDF, JPG or PNG file.`; }
      });
      form.addEventListener("submit", (event) => {
        event.preventDefault(); persist();
        const R = P.rules;
        const ok = P.check(form, {
          scholarship: R.choose("a scholarship"), studentName: R.required("the student's full name"), grade: R.choose("the current grade"), campus: R.choose("a campus"),
          score: (value) => { const n = Number(String(value).replace(",", ".")); if (value === "") return "Enter the average."; if (!(n >= 0 && n <= 10)) return "The average must be between 0 and 10."; const s = SEED.scholarships.find((x) => x.id === form.elements.scholarship.value); return s && n < s.minScore ? `${s.short} needs an average of ${s.minScore.toFixed(1)} or higher.` : ""; },
          essay: R.minLength(80, "This answer"), parentName: R.required("the parent's full name"), phone: R.phone(false), email: R.email(false), consent: R.consent,
        });
        if (!ok) return;
        const s = SEED.scholarships.find((x) => x.id === form.elements.scholarship.value);
        const g = Number(form.elements.grade.value);
        if (g < s.minGrade || g > s.maxGrade) { P.check(form, { grade: () => `${s.short} is for Grades ${s.minGrade}–${s.maxGrade}.` }); return; }
        const dup = (store.get("scholarshipApps") || []).find((a) => a.status === "submitted" && a.scholarship === s.id && a.studentName.toLowerCase() === form.elements.studentName.value.trim().toLowerCase());
        if (dup) { $("[data-vp-alert]", form).innerHTML = `<div class="vp-alert is-warning" role="alert"><div><strong>This student has already applied</strong><p>Application ${esc(dup.ref)} is waiting for review. Withdraw it first if you want to apply again.</p></div></div>`; return; }
        submit(form);
      });
      if (focus) { form.scrollIntoView({ behavior: "smooth", block: "start" }); form.elements.studentName.focus({ preventScroll: true }); }
    }
    function submit(form) {
      const button = $("[data-submit-scholarship]", form);
      const alert = $("[data-vp-alert]", form);
      alert.innerHTML = "";
      P.busy(button, true, "Submitting…");
      const x = store.wizard("scholarshipForm");
      const record = { ref: P.ref("SC"), status: "submitted", ...x, studentName: x.studentName.trim(), submittedAt: new Date().toISOString() };
      P.request(() => store.upsert("scholarshipApps", record), { delay: 800 }).then(() => {
        store.wizard("scholarshipForm", null);
        const s = SEED.scholarships.find((y) => y.id === record.scholarship);
        appHost.innerHTML = `<div class="vp-card vp-success" role="status" tabindex="-1"><span class="eyebrow">Scholarship application submitted</span><h3>${esc(s.name)}</h3><p>We have the application for <b>${esc(record.studentName)}</b>. The scholarship panel meets after the deadline, ${esc(P.dateVi(s.deadline))}.</p><p class="vp-ref">Reference <b data-scholarship-ref>${esc(record.ref)}</b></p>${P.prototypeNote()}<div class="vp-actions"><a class="btn btn-primary" href="#myScholarships">See my applications</a><button type="button" class="btn btn-outline" data-another>Apply for another child</button></div></div>`;
        $("[data-another]", appHost).addEventListener("click", () => renderForm(true));
        $(".vp-success", appHost).focus({ preventScroll: true });
        renderList();
      }).catch((error) => {
        P.busy(button, false);
        alert.innerHTML = P.errorBox(error.message, "Submit again");
        $("[data-vp-retry]", alert).addEventListener("click", () => submit(form));
      });
    }
    function renderList() {
      const apps = store.get("scholarshipApps") || [];
      if (!apps.length) { list.innerHTML = P.emptyBlock("No scholarship applications yet", "Applications you submit appear here with their status."); return; }
      list.innerHTML = `<ul class="vp-records">${apps.map((a) => { const s = SEED.scholarships.find((x) => x.id === a.scholarship); return `<li class="vp-record" data-ref="${esc(a.ref)}"><div class="vp-record-main"><div class="vp-record-top">${P.statusChip(a.status)}<span class="vp-record-ref">${esc(a.ref)}</span></div><h3>${esc(a.studentName)}</h3><p>${esc(s?.name || "")}, Grade ${esc(a.grade)}, ${esc(P.campus(a.campus)?.name || "")}</p><small>${a.status === "withdrawn" ? `Withdrawn at ${esc(P.stamp(a.withdrawnAt))}` : `Submitted at ${esc(P.stamp(a.submittedAt))}`}</small></div><div class="vp-record-actions">${a.status === "submitted" ? `<button type="button" class="vp-link is-danger" data-withdraw-scholarship="${esc(a.ref)}">Withdraw</button>` : ""}</div></li>`; }).join("")}</ul>`;
      $$("[data-withdraw-scholarship]", list).forEach((b) => b.addEventListener("click", async () => {
        const ref = b.dataset.withdrawScholarship;
        const ok = await P.confirmDialog({ title: `Withdraw application ${ref}?`, message: "The panel will not consider it. You can apply again before the deadline.", confirmLabel: "Withdraw" });
        if (!ok) return;
        P.busy(b, true, "Withdrawing…");
        P.request(() => store.update("scholarshipApps", (items) => items.map((a) => (a.ref === ref ? { ...a, status: "withdrawn", withdrawnAt: new Date().toISOString() } : a))))
          .then(() => { P.toast(`Application ${ref} withdrawn.`); renderList(); })
          .catch((error) => { P.busy(b, false); P.toast(`${error.message} The application has not been withdrawn.`); });
      }));
    }
    renderChecker();
    renderForm();
    renderList();
  });

  /* =================================================================
     CAREERS: list, filter, detail, apply, withdraw
     ================================================================= */
  P.flow("careers", () => {
    const app = document.getElementById("jobsApp");
    const list = document.getElementById("myJobApps");
    if (!app || !list) return;
    const state = { dept: "all", q: "" };
    const DEPTS = [["all", "All"], ["teaching", "Teaching"], ["support", "Student support"], ["office", "Office"]];
    const job = (id) => SEED.jobs.find((j) => j.id === id) || null;
    const activeApp = (id) => (store.get("jobApps") || []).find((a) => a.jobId === id && a.status === "submitted");
    const norm = (t) => String(t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");

    function renderList() {
      const jobs = SEED.jobs.filter((j) => (state.dept === "all" || j.dept === state.dept) && (!state.q || norm(`${j.title} ${j.campus} ${j.summary}`).includes(norm(state.q))));
      app.innerHTML = `<div class="job-toolbar" role="group" aria-label="Filter positions">${DEPTS.map(([id, label]) => `<button class="job-filter${state.dept === id ? " active" : ""}" type="button" data-dept="${id}" aria-pressed="${state.dept === id}">${esc(label)}</button>`).join("")}<form class="vp-inline-search" role="search" data-job-search><label><span class="sr-only">Search positions</span><input type="search" name="q" value="${esc(state.q)}" placeholder="Search by role or campus" /></label><button type="submit" class="btn btn-outline">Search</button></form></div><p class="vp-result-count" data-job-count>${jobs.length ? `${jobs.length === 1 ? "1 open position" : `${jobs.length} open positions`}` : "No matching positions"}</p>${jobs.length ? `<div class="job-list">${jobs.map((j) => `<article class="job-row" data-job-role="${j.dept}"><h3>${esc(j.title)}</h3><span>${esc(j.deptLabel)}</span><span>${esc(j.campus)}</span><a href="?role=${j.id}" data-job="${j.id}">${activeApp(j.id) ? "Applied" : "View position"}</a></article>`).join("")}</div>` : P.emptyBlock("Position not found", "Try another word or a different team.", '<button type="button" class="btn btn-primary" data-clear-jobs>See all positions</button>')}`;
      $$("[data-dept]", app).forEach((b) => b.addEventListener("click", () => { state.dept = b.dataset.dept; renderList(); $(`[data-dept="${state.dept}"]`, app).focus(); }));
      $("[data-job-search]", app).addEventListener("submit", (event) => { event.preventDefault(); state.q = event.target.elements.q.value.trim(); renderList(); $("input[name=q]", app).focus(); });
      $("[data-clear-jobs]", app)?.addEventListener("click", () => { state.dept = "all"; state.q = ""; renderList(); });
      $$("[data-job]", app).forEach((a) => a.addEventListener("click", (event) => { event.preventDefault(); openJob(a.dataset.job, true); }));
    }

    function openJob(id, push) {
      if (push) P.setParam("role", id, true);
      const j = job(id);
      document.getElementById("positions").scrollIntoView({ behavior: "smooth", block: "start" });
      if (!j) {
        app.innerHTML = `<div class="vp-empty is-not-found" data-job-not-found><strong>Position not found</strong><p>The position “${esc(id)}” does not exist or has closed.</p><button type="button" class="btn btn-primary" data-back-jobs>See open positions</button></div>`;
        $("[data-back-jobs]", app).addEventListener("click", backToList);
        return;
      }
      const applied = activeApp(j.id);
      const closed = j.deadline < P.isoDate(new Date());
      app.innerHTML = `<article class="vp-card vp-job" data-job-view="${j.id}"><button type="button" class="vp-link vp-back" data-back-jobs>← All positions</button><p class="vp-meta"><b>${esc(j.deptLabel)}</b><span>${esc(j.campus)}</span><span>${esc(j.type)}</span><span>Apply by ${esc(P.dateVi(j.deadline))}</span></p><h3 class="vp-article-title" tabindex="-1">${esc(j.title)}</h3><p class="vp-article-lead">${esc(j.summary)}</p><div class="vp-two"><div><h4>What you will do</h4><ul class="vp-bullets">${j.duties.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div><div><h4>What you need</h4><ul class="vp-bullets">${j.requirements.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div><div data-apply-area></div></article>`;
      const area = $("[data-apply-area]", app);
      if (closed) area.innerHTML = '<div class="vp-alert is-warning"><div><strong>This position has closed</strong><p>See the other open positions.</p></div></div>';
      else if (applied) area.innerHTML = `<div class="vp-alert is-info" data-already-applied><div><strong>You have applied for this position</strong><p>Reference ${esc(applied.ref)}, sent at ${esc(P.stamp(applied.submittedAt))}.</p></div><a class="btn btn-outline" href="#my-applications">See my applications</a></div>`;
      else renderApplyForm(area, j);
      $("[data-back-jobs]", app).addEventListener("click", backToList);
      $(".vp-article-title", app).focus({ preventScroll: true });
    }

    function renderApplyForm(area, j) {
      const d = store.wizard(`job-${j.id}`) || {};
      area.innerHTML = `<form class="vp-form vp-apply" novalidate data-job-apply><h4>Apply for this position</h4><div data-vp-alert></div><div class="vp-grid">${P.field({ name: "fullName", label: "Full name", value: d.fullName || "", required: true })}${P.field({ name: "email", label: "Email", type: "email", value: d.email || "", required: true })}${P.field({ name: "phone", label: "Phone number", type: "tel", value: d.phone || "", required: true, attrs: 'inputmode="tel"' })}${P.field({ name: "experience", label: "Years of experience", value: d.experience || "", required: true, options: [["", "Choose"], ["0", "None yet"], ["1-2", "1–2 years"], ["3-5", "3–5 years"], ["5+", "More than 5 years"]] })}<div class="vp-field is-full" data-field="cv"><label for="cvFile">Your CV <span class="vp-req" aria-hidden="true">*</span></label><input id="cvFile" type="file" name="cv" accept=".pdf,.doc,.docx" /><small class="vp-hint" data-cv-name>${d.cv ? `Selected: ${esc(d.cv)}` : "PDF or DOC. The prototype only records the file name."}</small><small class="vp-error" hidden></small></div>${P.field({ name: "cover", label: "Short cover note", type: "textarea", value: d.cover || "", rows: 4, full: true })}</div>${consentField("consent", "I agree that Aldermere may keep my application")}<div class="vp-form-nav"><span></span><button type="submit" class="btn btn-primary" data-submit-job>Send application</button></div></form>`;
      const form = $("form", area);
      const key = `job-${j.id}`;
      const persist = () => { const x = store.wizard(key) || {}; ["fullName", "email", "phone", "experience", "cover"].forEach((k) => { x[k] = form.elements[k].value; }); store.wizard(key, x); };
      form.addEventListener("input", persist);
      $("#cvFile", form).addEventListener("change", (event) => {
        const { good, bad } = P.fileNames(event.target, /\.(pdf|docx?)$/i);
        const err = $("[data-field=cv] .vp-error", form);
        if (bad.length) { err.hidden = false; err.textContent = `${bad[0]} cannot be used. Choose a PDF or DOC file.`; event.target.value = ""; return; }
        err.hidden = true;
        const x = store.wizard(key) || {}; x.cv = good[0] || ""; store.wizard(key, x);
        $("[data-cv-name]", form).textContent = x.cv ? `Selected: ${x.cv}` : "";
      });
      form.addEventListener("submit", (event) => {
        event.preventDefault(); persist();
        const R = P.rules;
        const ok = P.check(form, { fullName: R.required("your full name"), email: R.email(false), phone: R.phone(false), experience: R.choose("your years of experience"), cv: () => ((store.wizard(key) || {}).cv ? "" : "Choose your CV as a PDF or DOC file."), consent: R.consent });
        if (!ok) return;
        send(form, j);
      });
    }

    function send(form, j) {
      const button = $("[data-submit-job]", form);
      const alert = $("[data-vp-alert]", form);
      alert.innerHTML = "";
      P.busy(button, true, "Sending…");
      const x = store.wizard(`job-${j.id}`);
      const record = { ref: P.ref("JB"), status: "submitted", jobId: j.id, jobTitle: j.title, campus: j.campus, ...x, submittedAt: new Date().toISOString() };
      P.request(() => store.upsert("jobApps", record), { delay: 800 }).then(() => {
        store.wizard(`job-${j.id}`, null);
        const area = form.parentElement;
        area.innerHTML = `<div class="vp-success" role="status" tabindex="-1"><span class="eyebrow">Application sent</span><h3>Thank you, ${esc(record.fullName)}.</h3><p>We have your application for <b>${esc(j.title)}</b> with <b>${esc(record.cv)}</b>. The people team replies within five working days.</p><p class="vp-ref">Reference <b data-job-ref>${esc(record.ref)}</b></p>${P.prototypeNote()}<div class="vp-actions"><a class="btn btn-primary" href="#my-applications">See my applications</a><button type="button" class="btn btn-outline" data-back-jobs-2>See other positions</button></div></div>`;
        $("[data-back-jobs-2]", area).addEventListener("click", backToList);
        $(".vp-success", area).focus({ preventScroll: true });
        renderMine();
      }).catch((error) => {
        P.busy(button, false);
        alert.innerHTML = P.errorBox(error.message, "Send again");
        $("[data-vp-retry]", alert).addEventListener("click", () => send(form, j));
      });
    }

    function backToList() { P.setParam("role", null, true); renderList(); document.getElementById("positions").scrollIntoView({ behavior: "smooth", block: "start" }); }

    function renderMine() {
      const apps = store.get("jobApps") || [];
      if (!apps.length) { list.innerHTML = P.emptyBlock("No applications yet", "Choose a position above and send your CV.", '<a class="btn btn-primary" href="#positions">See open positions</a>'); return; }
      list.innerHTML = `<ul class="vp-records">${apps.map((a) => `<li class="vp-record" data-ref="${esc(a.ref)}"><div class="vp-record-main"><div class="vp-record-top">${P.statusChip(a.status)}<span class="vp-record-ref">${esc(a.ref)}</span></div><h3>${esc(a.jobTitle)}</h3><p>${esc(a.campus)}, CV ${esc(a.cv)}</p><small>${a.status === "withdrawn" ? `Withdrawn at ${esc(P.stamp(a.withdrawnAt))}` : `Sent at ${esc(P.stamp(a.submittedAt))}`}</small></div><div class="vp-record-actions"><a class="btn btn-outline" href="?role=${esc(a.jobId)}" data-job-link="${esc(a.jobId)}">View position</a>${a.status === "submitted" ? `<button type="button" class="vp-link is-danger" data-withdraw-job="${esc(a.ref)}">Withdraw</button>` : ""}</div></li>`).join("")}</ul>`;
      $$("[data-job-link]", list).forEach((a) => a.addEventListener("click", (event) => { event.preventDefault(); openJob(a.dataset.jobLink, true); }));
      $$("[data-withdraw-job]", list).forEach((b) => b.addEventListener("click", async () => {
        const ref = b.dataset.withdrawJob;
        const ok = await P.confirmDialog({ title: `Withdraw application ${ref}?`, message: "It will not be considered. You can apply again while the position is open.", confirmLabel: "Withdraw" });
        if (!ok) return;
        P.busy(b, true, "Withdrawing…");
        P.request(() => store.update("jobApps", (items) => items.map((a) => (a.ref === ref ? { ...a, status: "withdrawn", withdrawnAt: new Date().toISOString() } : a))))
          .then(() => { P.toast(`Application ${ref} withdrawn.`); renderMine(); const open = P.params().get("role"); if (open) openJob(open, false); else renderList(); })
          .catch((error) => { P.busy(b, false); P.toast(`${error.message} The application has not been withdrawn.`); });
      }));
    }

    window.addEventListener("popstate", () => { const id = P.params().get("role"); if (id) openJob(id, false); else renderList(); });
    const wanted = P.params().get("role");
    if (wanted) openJob(wanted, false); else renderList();
    renderMine();
  });

  /* =================================================================
     ALUMNI: join, update, leave
     ================================================================= */
  P.flow("alumni", () => {
    const app = document.getElementById("alumniApp");
    if (!app) return;
    const years = [["", "Choose a year"], ...Array.from({ length: 19 }, (_, i) => { const y = String(2026 - i); return [y, y]; })];
    const INTERESTS = [["mentoring", "Mentoring students in Grades 11–12"], ["events", "Reunions and alumni events"], ["story", "Sharing my story with the school"]];
    function renderProfile(flashMsg) {
      const a = store.get("alumni");
      if (!a) return renderForm();
      app.innerHTML = `<div class="vp-card vp-profile" data-alumni-profile tabindex="-1">${flashMsg ? `<div class="vp-success-inline" role="status"><strong>${esc(flashMsg)}</strong>${P.prototypeNote()}</div>` : ""}<div class="vp-record-top">${P.statusChip("received")}<span class="vp-record-ref">${esc(a.ref)}</span></div><h3>${esc(a.fullName)}</h3><p>Class of ${esc(a.year)}, ${esc(P.campus(a.campus)?.name || "")}</p><dl class="vp-dl"><div><dt>Now</dt><dd>${esc(a.role === "study" ? "Studying" : "Working")} at ${esc(a.organisation)}, ${esc(a.country)}</dd></div><div><dt>Contact</dt><dd>${esc([a.email, a.phone].filter(Boolean).join(", "))}</dd></div><div><dt>Interested in</dt><dd>${esc((a.interests || []).map((i) => INTERESTS.find((x) => x[0] === i)?.[1]).filter(Boolean).join("; ") || "Not chosen")}</dd></div><div><dt>Updated</dt><dd>${esc(P.stamp(a.updatedAt))}</dd></div></dl><div class="vp-actions"><button type="button" class="btn btn-primary" data-edit-alumni>Update my details</button><button type="button" class="vp-link is-danger" data-leave-alumni>Leave the network</button></div></div>`;
      $("[data-edit-alumni]", app).addEventListener("click", () => renderForm(a));
      $("[data-leave-alumni]", app).addEventListener("click", async () => {
        const ok = await P.confirmDialog({ title: "Leave the alumni network?", message: "Your details will be deleted and invitations will stop.", confirmLabel: "Delete my details" });
        if (!ok) return;
        P.request(() => store.set("alumni", null)).then(() => { P.toast("Your alumni details have been deleted."); renderForm(); }).catch((error) => P.toast(`${error.message} Your details are still saved.`));
      });
      if (flashMsg) $("[data-alumni-profile]", app).focus({ preventScroll: true });
    }
    function renderForm(existing) {
      const d = existing || store.wizard("alumni") || {};
      app.innerHTML = `<form class="vp-card vp-form" novalidate data-alumni-form><div data-vp-alert></div>${existing ? `<p class="vp-banner">Updating record <b>${esc(existing.ref)}</b>. <button type="button" class="vp-link" data-cancel-edit>Discard changes</button></p>` : ""}<div class="vp-grid">${P.field({ name: "fullName", label: "Full name", value: d.fullName || "", required: true })}${P.field({ name: "year", label: "Graduation year", value: d.year || "", required: true, options: years })}${P.field({ name: "campus", label: "Campus attended", value: d.campus || "", required: true, options: campusOptions() })}${P.field({ name: "email", label: "Email", type: "email", value: d.email || "", required: true })}${P.field({ name: "phone", label: "Phone number", type: "tel", value: d.phone || "", attrs: 'inputmode="tel"' })}${P.field({ name: "role", label: "What are you doing now?", value: d.role || "", required: true, options: [["", "Choose"], ["study", "Studying"], ["work", "Working"]] })}${P.field({ name: "organisation", label: "University or workplace", value: d.organisation || "", required: true, placeholder: "For example: a university or company" })}${P.field({ name: "country", label: "Country", value: d.country || "", required: true, options: [["", "Choose a country"], ...["Vietnam", "Australia", "United States", "United Kingdom", "Canada", "Singapore", "Other"].map((c) => [c, c])] })}</div><fieldset class="vp-fieldset"><legend>I would like to help with</legend><div class="vp-checks">${INTERESTS.map(([id, label]) => `<label><input type="checkbox" name="interests" value="${id}"${(d.interests || []).includes(id) ? " checked" : ""} /> ${esc(label)}</label>`).join("")}</div></fieldset>${consentField("consent", "I agree that Aldermere may keep my details and contact me about alumni activities")}<div class="vp-form-nav"><span></span><button type="submit" class="btn btn-primary" data-submit-alumni>${existing ? "Save changes" : "Join the network"}</button></div></form>`;
      const form = $("form", app);
      if (!existing) form.addEventListener("input", () => { const x = {}; ["fullName", "year", "campus", "email", "phone", "role", "organisation", "country"].forEach((k) => { x[k] = form.elements[k].value; }); x.interests = $$("input[name=interests]:checked", form).map((i) => i.value); store.wizard("alumni", x); });
      $("[data-cancel-edit]", app)?.addEventListener("click", () => renderProfile());
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const R = P.rules;
        const ok = P.check(form, { fullName: R.required("your full name"), year: R.choose("your graduation year"), campus: R.choose("the campus you attended"), email: R.email(false), phone: R.phone(true), role: R.choose("what you are doing now"), organisation: R.required("your university or workplace"), country: R.choose("a country"), consent: R.consent });
        if (!ok) return;
        const button = $("[data-submit-alumni]", form);
        const alert = $("[data-vp-alert]", form);
        const send = () => {
          alert.innerHTML = "";
          P.busy(button, true, "Saving…");
          const record = { ref: existing?.ref || P.ref("AL"), createdAt: existing?.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString(), interests: $$("input[name=interests]:checked", form).map((i) => i.value) };
          ["fullName", "year", "campus", "email", "phone", "role", "organisation", "country"].forEach((k) => { record[k] = form.elements[k].value.trim(); });
          P.request(() => store.set("alumni", record), { delay: 700 }).then(() => {
            store.wizard("alumni", null);
            renderProfile(existing ? "Your details have been updated." : `Welcome back to Aldermere. Your alumni reference is ${record.ref}.`);
          }).catch((error) => { P.busy(button, false); alert.innerHTML = P.errorBox(error.message, "Save again"); $("[data-vp-retry]", alert).addEventListener("click", send); });
        };
        send();
      });
    }
    renderProfile();
  });

  /* =================================================================
     CONTACT: message form
     ================================================================= */
  P.flow("contact", () => {
    const app = document.getElementById("contactApp");
    if (!app) return;
    const TOPICS = [["admissions", "Admissions"], ["visit", "Visiting a campus"], ["career", "Careers"], ["general", "Something else"]];
    function renderForm(prefTopic) {
      const d = store.wizard("contact") || {};
      if (prefTopic) d.topic = prefTopic;
      app.innerHTML = `<form class="vp-card vp-form" novalidate data-contact-form><div data-vp-alert></div><div class="vp-grid">${P.field({ name: "topic", label: "Topic", value: d.topic || "", required: true, options: [["", "Choose a topic"], ...TOPICS] })}${P.field({ name: "campus", label: "Campus", value: d.campus || "", options: campusOptions("No specific campus") })}${P.field({ name: "name", label: "Full name", value: d.name || "", required: true })}${P.field({ name: "phone", label: "Phone number", type: "tel", value: d.phone || "", attrs: 'inputmode="tel"', hint: "Give a phone number or an email so we can reply." })}${P.field({ name: "email", label: "Email", type: "email", value: d.email || "" })}${P.field({ name: "message", label: "Message", type: "textarea", value: d.message || "", required: true, rows: 5, full: true })}</div>${consentField("consent", "I agree that Aldermere may reply about this message")}<div class="vp-form-nav"><span></span><button type="submit" class="btn btn-primary" data-submit-contact>Send message</button></div></form>`;
      const form = $("form", app);
      form.addEventListener("input", () => { const x = {}; ["topic", "campus", "name", "phone", "email", "message"].forEach((k) => { x[k] = form.elements[k].value; }); store.wizard("contact", x); });
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const R = P.rules;
        const ok = P.check(form, { topic: R.choose("a topic"), name: R.required("your full name"), phone: (v) => (!v && !form.elements.email.value.trim() ? "Enter a phone number or an email address." : R.phone(true)(v)), email: R.email(true), message: R.minLength(10, "Message"), consent: R.consent });
        if (!ok) return;
        send(form);
      });
    }
    function send(form) {
      const button = $("[data-submit-contact]", form);
      const alert = $("[data-vp-alert]", form);
      alert.innerHTML = "";
      P.busy(button, true, "Sending…");
      const record = { ref: P.ref("MS"), status: "received", submittedAt: new Date().toISOString() };
      ["topic", "campus", "name", "phone", "email", "message"].forEach((k) => { record[k] = form.elements[k].value.trim(); });
      P.request(() => store.upsert("contacts", record), { delay: 700 }).then(() => {
        store.wizard("contact", null);
        const topic = TOPICS.find((t) => t[0] === record.topic)?.[1];
        app.innerHTML = `<div class="vp-card vp-success" role="status" tabindex="-1"><span class="eyebrow">Message sent</span><h3>Thank you, ${esc(record.name)}.</h3><p>Your message about <b>${esc(topic)}</b> has gone to the right team. We will reply to ${esc(record.email || record.phone)}.</p><p class="vp-ref">Reference <b data-contact-ref>${esc(record.ref)}</b></p>${P.prototypeNote()}<div class="vp-actions"><button type="button" class="btn btn-primary" data-new-message>Send another message</button><a class="btn btn-outline" href="../admissions/#apply">Apply</a></div></div>`;
        $("[data-new-message]", app).addEventListener("click", () => renderForm());
        $(".vp-success", app).focus({ preventScroll: true });
      }).catch((error) => {
        P.busy(button, false);
        alert.innerHTML = P.errorBox(error.message, "Send again");
        $("[data-vp-retry]", alert).addEventListener("click", () => send(form));
      });
    }
    // Keep in step with the topic picker above.
    $$("[data-contact-reason]").forEach((b) => b.addEventListener("click", () => { const select = app.querySelector("select[name=topic]"); if (select) { select.value = b.dataset.contactReason; select.dispatchEvent(new Event("input", { bubbles: true })); } }));
    renderForm();
  });

})();

window.SchoolProto && window.SchoolProto.boot();
