/* صنايعي — حاسبة تقدير الزيارة */
(function () {
  "use strict";

  var services = [
    {
      id: "plumb",
      label: "سباكة",
      hint: "مياه وصرف",
      problems: [
        { id: "leak", label: "تسريب مياه تحت الحوض أو في الحمام", min: 180, max: 320 },
        { id: "clog", label: "صرف مسدود أو سيفون بيرجع", min: 250, max: 450 },
        { id: "mixer", label: "تغيير أو تركيب خلاط", min: 150, max: 280 },
        { id: "heater", label: "تسريب من السخان", min: 300, max: 600 }
      ]
    },
    {
      id: "elec",
      label: "كهربا",
      hint: "لوحة وبريزات",
      problems: [
        { id: "board", label: "مشكلة في لوحة الكهربا أو القاطع", min: 200, max: 380 },
        { id: "socket", label: "بريزة أو مفتاح مش شغال", min: 120, max: 220 },
        { id: "light", label: "تركيب نجف أو إضاءة", min: 150, max: 300 },
        { id: "trip", label: "القاطع بيفصل على طول", min: 250, max: 500 }
      ]
    },
    {
      id: "ac",
      label: "تكييف",
      hint: "تنظيف وتركيب",
      problems: [
        { id: "clean", label: "صيانة وتنظيف تكييف", min: 200, max: 350 },
        { id: "nocool", label: "التكييف مش مبرّد أو بيسخن", min: 300, max: 650 },
        { id: "install", label: "تركيب تكييف جديد", min: 600, max: 1200 },
        { id: "move", label: "فك وتركيب للنقل", min: 500, max: 900 }
      ]
    }
  ];

  var areas = [
    { id: "ma", label: "المشاية", fee: 0 },
    { id: "wasat", label: "وسط البلد", fee: 20 },
    { id: "mahakem", label: "مجمع المحاكم", fee: 20 },
    { id: "asa", label: "عبد السلام عارف", fee: 25 },
    { id: "toriel", label: "توريل", fee: 30 },
    { id: "sandoub", label: "سندوب", fee: 30 },
    { id: "gamalia", label: "الجمالية", fee: 40 },
    { id: "talkha", label: "طلخا", fee: 45 }
  ];

  var urgency = [
    { id: "normal", label: "ميعاد عادي", hint: "خلال 48 ساعة", mult: 1 },
    { id: "today", label: "النهاردة", hint: "خلال 6 ساعات", mult: 1.15 },
    { id: "urgent", label: "مستعجل", hint: "خلال ساعتين", mult: 1.35 }
  ];

  var state = { service: services[0].id, problem: services[0].problems[0].id, area: areas[0].id, urgency: urgency[0].id };
  var lastEstimate = null;

  var $ = function (sel) { return document.querySelector(sel); };
  var serviceBox = $("#service-opts");
  var problemBox = $("#problem-opts");
  var urgencyBox = $("#urgency-opts");
  var areaSelect = $("#area");
  var priceRange = $("#price-range");
  var priceNote = $("#price-note");
  var breakdown = $("#breakdown");
  var live = $("#live");
  var booking = $("#booking");
  var bookingForm = $("#booking-form");
  var bookingDone = $("#booking-done");

  function fmt(n) { return n.toLocaleString("en-US"); }
  function currentService() {
    for (var i = 0; i < services.length; i++) { if (services[i].id === state.service) { return services[i]; } }
    return services[0];
  }
  function currentProblem() {
    var list = currentService().problems;
    for (var i = 0; i < list.length; i++) { if (list[i].id === state.problem) { return list[i]; } }
    return list[0];
  }
  function currentArea() {
    for (var i = 0; i < areas.length; i++) { if (areas[i].id === state.area) { return areas[i]; } }
    return areas[0];
  }
  function currentUrgency() {
    for (var i = 0; i < urgency.length; i++) { if (urgency[i].id === state.urgency) { return urgency[i]; } }
    return urgency[0];
  }
  function round10(n) { return Math.round(n / 10) * 10; }

  function optionHtml(group, id, label, hint, checked) {
    return '<label class="opt">' +
      '<input type="radio" name="' + group + '" value="' + id + '"' + (checked ? " checked" : "") + '>' +
      '<span class="dot" aria-hidden="true"></span>' +
      '<span class="txt">' + label + (hint ? '<span class="hint">' + hint + "</span>" : "") + "</span>" +
      "</label>";
  }

  function renderServices() {
    var html = "";
    for (var i = 0; i < services.length; i++) {
      var s = services[i];
      html += optionHtml("service", s.id, s.label, s.hint, s.id === state.service);
    }
    serviceBox.innerHTML = html;
  }

  function renderProblems() {
    var list = currentService().problems;
    var found = false;
    for (var i = 0; i < list.length; i++) { if (list[i].id === state.problem) { found = true; } }
    if (!found) { state.problem = list[0].id; }
    var html = "";
    for (var j = 0; j < list.length; j++) {
      var p = list[j];
      html += optionHtml("problem", p.id, p.label, "من " + fmt(p.min) + " لـ " + fmt(p.max) + " ج.م", p.id === state.problem);
    }
    problemBox.innerHTML = html;
  }

  function renderUrgency() {
    var html = "";
    for (var i = 0; i < urgency.length; i++) {
      var u = urgency[i];
      html += optionHtml("urgency", u.id, u.label, u.hint, u.id === state.urgency);
    }
    urgencyBox.innerHTML = html;
  }

  function renderAreas() {
    var html = "";
    for (var i = 0; i < areas.length; i++) {
      var a = areas[i];
      html += '<option value="' + a.id + '"' + (a.id === state.area ? " selected" : "") + ">" +
        a.label + (a.fee ? " (+" + fmt(a.fee) + " انتقال)" : " (بدون انتقال)") + "</option>";
    }
    areaSelect.innerHTML = html;
  }

  function compute() {
    var p = currentProblem();
    var a = currentArea();
    var u = currentUrgency();
    var baseMin = p.min;
    var baseMax = p.max;
    var min = round10((baseMin + a.fee) * u.mult);
    var max = round10((baseMax + a.fee) * u.mult);
    return { p: p, a: a, u: u, baseMin: baseMin, baseMax: baseMax, min: min, max: max, extraMin: min - baseMin - a.fee, extraMax: max - baseMax - a.fee };
  }

  function renderEstimate(announce) {
    var e = compute();
    lastEstimate = e;
    priceRange.innerHTML = "من " + fmt(e.min) + " لـ " + fmt(e.max) + " <small>ج.م</small>";
    priceNote.textContent = currentService().label + " · " + e.p.label + " · " + e.a.label + " · " + e.u.label;
    var rows = "";
    rows += "<div><dt>نطاق الشغل</dt><dd>من " + fmt(e.baseMin) + " لـ " + fmt(e.baseMax) + " ج.م</dd></div>";
    rows += "<div><dt>انتقال " + e.a.label + "</dt><dd>" + (e.a.fee ? "+" + fmt(e.a.fee) + " ج.م" : "مجانًا") + "</dd></div>";
    rows += "<div><dt>زيادة الاستعجال (" + e.u.label + ")</dt><dd>" + (e.u.mult > 1 ? "من +" + fmt(round10(e.extraMin)) + " لـ +" + fmt(round10(e.extraMax)) + " ج.م" : "بدون زيادة") + "</dd></div>";
    rows += "<div><dt>الكشف</dt><dd>50 ج.م (بيتخصم)</dd></div>";
    breakdown.innerHTML = rows;
    if (announce) {
      live.textContent = "التقدير بقى من " + fmt(e.min) + " لـ " + fmt(e.max) + " جنيه";
    }
  }

  function onChange(group, value) {
    if (group === "service") {
      state.service = value;
      renderProblems();
    } else if (group === "problem") {
      state.problem = value;
    } else if (group === "urgency") {
      state.urgency = value;
    }
    renderEstimate(true);
  }

  document.addEventListener("change", function (ev) {
    var t = ev.target;
    if (!t || t.tagName !== "INPUT" || t.type !== "radio") { return; }
    if (t.name === "service" || t.name === "problem" || t.name === "urgency") {
      onChange(t.name, t.value);
    }
  });

  areaSelect.addEventListener("change", function () {
    state.area = areaSelect.value;
    renderEstimate(true);
  });

  $("#go-booking").addEventListener("click", function () {
    booking.hidden = false;
    booking.scrollIntoView({ behavior: "smooth", block: "start" });
    var first = document.getElementById("b-name");
    window.setTimeout(function () { first.focus({ preventScroll: true }); }, 320);
  });

  function setInvalid(id, invalid) {
    var field = document.getElementById(id).closest(".field");
    if (invalid) { field.classList.add("is-invalid"); } else { field.classList.remove("is-invalid"); }
    document.getElementById(id).setAttribute("aria-invalid", invalid ? "true" : "false");
  }

  function validate() {
    var name = document.getElementById("b-name");
    var phone = document.getElementById("b-phone");
    var address = document.getElementById("b-address");
    var okName = name.value.trim().length >= 3;
    var okPhone = /^01[0125][0-9]{8}$/.test(phone.value.replace(/\s|-/g, ""));
    var okAddress = address.value.trim().length >= 5;
    setInvalid("b-name", !okName);
    setInvalid("b-phone", !okPhone);
    setInvalid("b-address", !okAddress);
    if (!okName) { name.focus(); return null; }
    if (!okPhone) { phone.focus(); return null; }
    if (!okAddress) { address.focus(); return null; }
    return {
      name: name.value.trim(),
      phone: phone.value.replace(/\s|-/g, ""),
      address: address.value.trim(),
      notes: document.getElementById("b-notes").value.trim()
    };
  }

  function buildMessage(data, e) {
    var lines = [];
    lines.push("طلب زيارة — صنايعي");
    lines.push("الاسم: " + data.name);
    lines.push("الموبايل: " + data.phone);
    lines.push("الخدمة: " + currentService().label);
    lines.push("المشكلة: " + e.p.label);
    lines.push("المنطقة: " + e.a.label);
    lines.push("الوقت: " + e.u.label);
    lines.push("التقدير: من " + fmt(e.min) + " لـ " + fmt(e.max) + " ج.م");
    lines.push("العنوان: " + data.address);
    if (data.notes) { lines.push("ملاحظات: " + data.notes); }
    return lines.join("\n");
  }

  bookingForm.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var data = validate();
    if (!data) { return; }
    var e = lastEstimate || compute();
    var ref = "SP-" + String(Math.floor(1000 + Math.random() * 9000));
    document.getElementById("ref-code").textContent = ref;
    var summary = document.getElementById("done-summary");
    summary.innerHTML =
      "<div><dt>الخدمة</dt><dd>" + currentService().label + " — " + e.p.label + "</dd></div>" +
      "<div><dt>المنطقة</dt><dd>" + e.a.label + "</dd></div>" +
      "<div><dt>الوقت</dt><dd>" + e.u.label + "</dd></div>" +
      "<div><dt>التقدير</dt><dd>من " + fmt(e.min) + " لـ " + fmt(e.max) + " ج.م</dd></div>" +
      "<div><dt>الموبايل</dt><dd>" + data.phone + "</dd></div>";
    document.getElementById("wa-link").href = "https://wa.me/201023456789?text=" + encodeURIComponent(buildMessage(data, e));
    bookingForm.hidden = true;
    bookingDone.hidden = false;
    bookingDone.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  document.getElementById("restart").addEventListener("click", function () {
    bookingDone.hidden = true;
    bookingForm.hidden = false;
    bookingForm.reset();
    ["b-name", "b-phone", "b-address"].forEach(function (id) { setInvalid(id, false); });
    document.getElementById("b-name").focus();
  });

  renderServices();
  renderProblems();
  renderUrgency();
  renderAreas();
  renderEstimate(false);
})();
