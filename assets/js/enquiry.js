/* Trang Tuyển sinh: form nhận tư vấn (ba nhu cầu, kiểm tra dữ liệu, lưu tạm trong tab). */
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
  inquire: "Dành cho gia đình đang tìm hiểu chương trình, cấp học hoặc cơ sở phù hợp.",
  visit: "Gửi mong muốn tham quan để được gọi lại, hoặc chọn ngay khung giờ còn trống tại trang Đặt lịch tham quan.",
  apply: "Gửi nhu cầu dự tuyển để được hướng dẫn, hoặc nộp hồ sơ đầy đủ ở mục Hồ sơ dự tuyển trực tuyến phía trên.",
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
  if (state.grade) form.elements.student.value = state.grade === "mam-non" ? "Mầm non" : state.grade === "1-5" ? "Lớp 1–5" : state.grade === "6-8" ? "Lớp 6–8" : "Lớp 9–12";
}
function setIntent(next) {
  intent = next;
  document.querySelectorAll("[data-intent]").forEach((button) => button.setAttribute("aria-selected", String(button.dataset.intent === intent)));
  intentDescription.textContent = intentCopy[intent];
  if (intent === "visit") intentDescription.insertAdjacentHTML("beforeend", ' <a href="../dat-lich-tham-quan/">Chọn khung giờ →</a>');
  if (intent === "apply") intentDescription.insertAdjacentHTML("beforeend", ' <a href="#ung-tuyen">Mở hồ sơ trực tuyến →</a>');
  visitFields.hidden = intent !== "visit";
  form.elements.intentReason.value = intent === "visit" ? "visit" : intent === "apply" ? "apply" : "";
  form.querySelector("button[type=submit]").innerHTML = `${intent === "visit" ? "Gửi yêu cầu tham quan" : intent === "apply" ? "Bắt đầu dự tuyển" : "Gửi nhu cầu"} <span aria-hidden="true">→</span>`;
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
  return { status: "remote", message: "Thông tin đã được chuyển tới hệ thống tuyển sinh." };
};
form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearErrors();
  const name = form.elements.name;
  const phone = form.elements.phone;
  const email = form.elements.email;
  const reason = form.elements.intentReason;
  const consent = form.elements.consent;
  if (!name.value.trim()) return showError("Vui lòng nhập tên phụ huynh.", name);
  if (!/^0\d{8,10}$/.test(phone.value.replace(/\s+/g, ""))) return showError("Vui lòng nhập số điện thoại gồm 9–11 chữ số và bắt đầu bằng 0.", phone);
  if (email.value && !email.validity.valid) return showError("Vui lòng kiểm tra lại địa chỉ email.", email);
  if (!reason.value) return showError("Vui lòng chọn nhu cầu của gia đình.", reason);
  if (intent === "visit" && !form.elements.campus.value) return showError("Vui lòng chọn cơ sở muốn tham quan.", form.elements.campus);
  if (intent === "visit" && !form.elements.date.value) return showError("Vui lòng chọn ngày mong muốn.", form.elements.date);
  if (intent === "visit" && !form.elements.time.value) return showError("Vui lòng chọn khung giờ mong muốn.", form.elements.time);
  if (intent === "apply" && !form.elements.program.value) return showError("Vui lòng chọn lộ trình quan tâm.", form.elements.program);
  if (!consent.checked) return showError("Vui lòng xác nhận đồng ý để Aldermere liên hệ.", consent);
  const submit = form.querySelector("button[type=submit]");
  submit.disabled = true;
  submit.innerHTML = '<span class="vp-spinner" aria-hidden="true"></span> Đang gửi…';
  form.setAttribute("aria-busy", "true");
  const lead = buildLeadPayload();
  lead.ref = window.SchoolProto ? window.SchoolProto.ref("TV") : `TV-${Date.now()}`;
  transmitLead(lead).then((result) => {
    lead.transmission = result.status;
    lead.transmittedAt = new Date().toISOString();
        form.querySelectorAll("input, select, textarea, button, .form-progress, .intent-switch, .intent-description").forEach((control) => { control.hidden = true; });
    formMsg.hidden = false;
    const title = intent === "visit" ? "Đã nhận yêu cầu tham quan Aldermere." : intent === "apply" ? "Đã bắt đầu hồ sơ dự tuyển." : "Đã nhận nhu cầu tư vấn.";
    formMsg.innerHTML = `<strong>${title}</strong><span>Mã yêu cầu: <b data-ref>${esc(lead.ref)}</b></span><span class="form-proto-note">${esc(result.message)}</span><span>Khi kết nối hệ thống thật, chúng tôi sẽ dùng lựa chọn <b>${esc(lead.preferences.programmeCode || "chương trình phù hợp")}</b>${lead.preferences.campusName ? ` tại <b>${esc(lead.preferences.campusName)}</b>` : ""} để chuẩn bị bước tiếp theo.</span><span class="success-actions"><a class="btn btn-light" href="../find-my-path/?grade=${encodeURIComponent(state.grade || "3")}&program=${encodeURIComponent(state.program || "horizon")}">Xem lại lộ trình</a><a class="btn btn-outline-light" href="../co-so/#tim-co-so">Xem cơ sở</a><a class="btn btn-outline-light" href="#hoc-phi">Ước tính học phí</a><button type="button" class="btn btn-outline-light" id="leadAgain">Gửi nhu cầu khác</button></span>`;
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
    formError.textContent = `${error.message || "Chưa thể gửi yêu cầu."} Thông tin bạn nhập vẫn còn nguyên, hãy bấm gửi lại.`;
    formError.hidden = false;
    submit.disabled = false;
    submit.textContent = intent === "visit" ? "Gửi yêu cầu tham quan" : intent === "apply" ? "Bắt đầu dự tuyển" : "Gửi nhu cầu";
    form.removeAttribute("aria-busy");
  });
});

})();
