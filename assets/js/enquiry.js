/* Admissions page: enquiry form (three needs, validation, saved in the tab). */
(function () {
const esc = window.esc;
const DATA = window.SCHOOL_DATA;
const track = (event, detail = {}) => { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event, ...detail }); };

const form = document.getElementById("enquiryForm");
const intentDescription = document.getElementById("intentDescription");
const visitFields = document.getElementById("visitFields");
const formError = document.getElementById("formError");
const formMsg = document.getElementById("formMsg");
const intentCopy = {
  inquire: "For families still weighing up pathways, grades or campuses.",
  visit: "Ask us to call you back, or pick a time yourself on the booking page.",
  apply: "Ask for help with applying, or complete the online application above.",
};
const query = new URLSearchParams(window.location.search);
const canonicalValue = (value) => String(value || "").trim().toLowerCase();
const campusFromValue = (value) => DATA.campusById(canonicalValue(value)) || DATA.campuses.find((campus) => canonicalValue(campus.name) === canonicalValue(value));
const programmeFromValue = (value) => DATA.programmeById(canonicalValue(value)) || DATA.programmes.find((programme) => canonicalValue(programme.code) === canonicalValue(value) || canonicalValue(programme.name) === canonicalValue(value));
let intent = query.get("intent") || "inquire";
if (!["inquire", "visit", "apply"].includes(intent)) intent = "inquire";
const contextCampus = campusFromValue(query.get("campus"));
const contextProgramme = programmeFromValue(query.get("program"));
const state = { grade: query.get("grade") || "", program: contextProgramme?.id || "", campus: contextCampus?.id || "" };

function applyContext() {
  if (state.campus) form.elements.campus.value = state.campus;
  if (state.program) form.elements.program.value = state.program;
  if (state.grade) form.elements.student.value = state.grade === "early-years" ? "Early Years" : state.grade === "1-5" ? "Grades 1–5" : state.grade === "6-8" ? "Grades 6–8" : "Grades 9–12";
}
function setIntent(next) {
  intent = next;
  document.querySelectorAll("[data-intent]").forEach((button) => button.setAttribute("aria-selected", String(button.dataset.intent === intent)));
  intentDescription.textContent = intentCopy[intent];
  if (intent === "visit") intentDescription.insertAdjacentHTML("beforeend", ' <a href="../book-a-visit/">Choose a time</a>');
  if (intent === "apply") intentDescription.insertAdjacentHTML("beforeend", ' <a href="#apply">Open the application</a>');
  visitFields.hidden = intent !== "visit";
  form.elements.intentReason.value = intent === "visit" ? "visit" : intent === "apply" ? "apply" : "";
  form.querySelector("button[type=submit]").innerHTML = `${intent === "visit" ? "Request a visit" : intent === "apply" ? "Start applying" : "Send"} <span aria-hidden="true">→</span>`;
}
document.querySelectorAll("[data-intent]").forEach((button) => button.addEventListener("click", () => { setIntent(button.dataset.intent); track("admissions_intent_select", { intent }); }));
applyContext();
setIntent(intent);

function showError(message, field) {
  formError.textContent = message;
  formError.hidden = false;
  formError.setAttribute("role", "alert");
  if (field) { field.setAttribute("aria-invalid", "true"); field.focus(); }
}
function clearErrors() {
  formError.hidden = true;
  form.querySelectorAll("[aria-invalid]").forEach((field) => field.removeAttribute("aria-invalid"));
}
const buildLeadPayload = () => {
  const submittedAt = new Date().toISOString();
  const campus = campusFromValue(form.elements.campus.value) || campusFromValue(state.campus);
  const programme = programmeFromValue(form.elements.program.value) || programmeFromValue(state.program);
  const grade = form.elements.student.value.trim();
  const email = form.elements.email.value.trim();
  const phone = form.elements.phone.value.replace(/\s+/g, "");
  return {
    schemaVersion: form.dataset.formVersion || "admissions-v2",
    submittedAt,
    transmission: "prototype",
    source: query.get("source") || "prototype-site",
    landingPage: window.location.pathname,
    intent,
    intentReason: form.elements.intentReason.value,
    context: { grade: state.grade || null, programmeId: state.program || null, campusId: state.campus || null },
    parent: { name: form.elements.name.value.trim(), phone, email: email || null },
    student: { grade: grade || null },
    preferences: { campusId: campus?.id || null, campusName: campus?.name || null, programmeId: programme?.id || null, programmeCode: programme?.code || null, programmeName: programme?.name || null },
    visit: intent === "visit" ? { type: form.elements.visitType.value, preferredDate: form.elements.date.value || null, preferredTime: form.elements.time.value || null } : null,
    message: form.elements.note.value.trim() || null,
    consent: { accepted: form.elements.consent.checked, acceptedAt: submittedAt },
  };
};
const transmitLead = async (lead) => {
  const endpoint = form.dataset.endpoint || window.SCHOOL_ADMISSIONS_ENDPOINT;
  if (!endpoint) {
    const proto = window.SchoolProto;
    if (!proto) throw new Error("Prototype store unavailable");
    await proto.request(() => proto.store.upsert("inquiries", { ...lead, ref: lead.ref }));
    return { status: "prototype", message: proto.PROTOTYPE_NOTE };
  }
  const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(lead), keepalive: true });
  if (!response.ok) throw new Error(`Admissions endpoint returned ${response.status}`);
  return { status: "remote", message: "Your details have reached Admissions." };
};
form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearErrors();
  const name = form.elements.name;
  const phone = form.elements.phone;
  const email = form.elements.email;
  const reason = form.elements.intentReason;
  const consent = form.elements.consent;
  if (!name.value.trim()) return showError("Enter the parent's name.", name);
  if (!/^0\d{8,10}$/.test(phone.value.replace(/\s+/g, ""))) return showError("Enter a Vietnamese number: 9 to 11 digits, starting with 0.", phone);
  if (email.value && !email.validity.valid) return showError("Check the email address.", email);
  if (!reason.value) return showError("Choose what you would like to ask about.", reason);
  if (intent === "visit" && !form.elements.campus.value) return showError("Choose the campus you would like to visit.", form.elements.campus);
  if (intent === "visit" && !form.elements.date.value) return showError("Choose a preferred day.", form.elements.date);
  if (intent === "visit" && !form.elements.time.value) return showError("Choose a preferred time.", form.elements.time);
  if (intent === "apply" && !form.elements.program.value) return showError("Choose a pathway.", form.elements.program);
  if (!consent.checked) return showError("Tick the box so Aldermere may contact you.", consent);
  const submit = form.querySelector("button[type=submit]");
  submit.disabled = true;
  submit.innerHTML = '<span class="vp-spinner" aria-hidden="true"></span> Sending…';
  form.setAttribute("aria-busy", "true");
  const lead = buildLeadPayload();
  lead.ref = window.SchoolProto ? window.SchoolProto.ref("EN") : `TV-${Date.now()}`;
  transmitLead(lead).then((result) => {
    lead.transmission = result.status;
    lead.transmittedAt = new Date().toISOString();
        form.querySelectorAll("input, select, textarea, button, .form-progress, .intent-switch, .intent-description").forEach((control) => { control.hidden = true; });
    formMsg.hidden = false;
    const title = intent === "visit" ? "We have your visit request." : intent === "apply" ? "Your application has been started." : "We have your question.";
    formMsg.innerHTML = `<strong>${title}</strong><span>Reference: <b data-ref>${esc(lead.ref)}</b></span><span class="form-proto-note">${esc(result.message)}</span><span>On a live site, Admissions would prepare for your first conversation about <b>${esc(lead.preferences.programmeCode || "the three pathways")}</b>${lead.preferences.campusName ? ` at <b>${esc(lead.preferences.campusName)}</b>` : ""}.</span><span class="success-actions"><a class="btn btn-light" href="../find-my-path/?grade=${encodeURIComponent(state.grade || "3")}&program=${encodeURIComponent(state.program || "horizon")}">Review pathways</a><a class="btn btn-outline-light" href="../campuses/#find-a-campus">See campuses</a><a class="btn btn-outline-light" href="#fees">Estimate fees</a><button type="button" class="btn btn-outline-light" id="leadAgain">Send another</button></span>`;
    document.getElementById("leadAgain").addEventListener("click", () => {
      form.reset();
      form.querySelectorAll("input, select, textarea, button, .form-progress, .intent-switch, .intent-description, .phase3-form-meter").forEach((control) => { control.hidden = false; });
      document.getElementById("visitFields").hidden = intent !== "visit";
      formMsg.hidden = true;
      formError.hidden = true;
      submit.disabled = false;
      setIntent(intent);
      form.elements.name.focus();
    });
    track(intent === "visit" ? "tour_submit" : intent === "apply" ? "apply_start" : "inquiry_submit", { lead });
    form.removeAttribute("aria-busy");
  }).catch((error) => {
    console.warn("Admissions transmission failed", error.message);
    formError.textContent = `${error.message || "We could not send this."} Your answers are still here, so press send again.`;
    formError.hidden = false;
    submit.disabled = false;
    submit.textContent = intent === "visit" ? "Request a visit" : intent === "apply" ? "Start applying" : "Send";
    form.removeAttribute("aria-busy");
  });
});

})();
