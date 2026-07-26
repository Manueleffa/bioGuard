const WEBHOOK_URL = "https://your-instance.app.n8n.cloud/webhook/vet-report";

const TOTAL_STEPS = 5;
let currentStep = 1;
let highestStepReached = 1;

const SIGN_OPTIONS = [
  "High fever",
  "Excessive drooling",
  "Blisters or lesions on mouth/feet",
  "Lameness",
  "Reduced appetite",
  "Sudden death",
  "Skin hemorrhages or discoloration",
  "Respiratory distress",
  "Swelling of head or neck",
  "Diarrhea",
  "Drop in milk or egg production",
  "Nervous signs (tremors, twisted neck)",
  "Weakness",
];

const MEASURE_OPTIONS = [
  "Isolated affected animals",
  "Restricted farm entry",
  "Carcasses safely disposed",
  "Disinfection carried out",
  "Movement restriction imposed",
  "Vaccination given",
  "Under veterinary observation",
];

const selectedSigns = new Set();
const customSigns = new Set();
const selectedMeasures = new Set();
const customMeasures = new Set();

function buildChips(container, options, selectedSet, customSet) {
  container.innerHTML = "";
  options.forEach((label) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = label;
    chip.addEventListener("click", () => {
      if (selectedSet.has(label)) {
        selectedSet.delete(label);
        chip.classList.remove("is-selected");
      } else {
        selectedSet.add(label);
        chip.classList.add("is-selected");
      }
      if (container.id === "signChips") clearError("signChips");
    });
    container.appendChild(chip);
  });
  // render any custom chips already added
  customSet.forEach((label) =>
    appendCustomChip(container, label, selectedSet, customSet),
  );
}

function appendCustomChip(container, label, selectedSet, customSet) {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "chip is-selected is-custom";
  chip.textContent = label;
  chip.addEventListener("click", () => {
    selectedSet.delete(label);
    customSet.delete(label);
    chip.remove();
    if (container.id === "signChips") clearError("signChips");
  });
  container.appendChild(chip);
}

buildChips(
  document.getElementById("signChips"),
  SIGN_OPTIONS,
  selectedSigns,
  customSigns,
);
buildChips(
  document.getElementById("measureChips"),
  MEASURE_OPTIONS,
  selectedMeasures,
  customMeasures,
);

function wireCustomInput(inputId, container, selectedSet, customSet) {
  const input = document.getElementById(inputId);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const value = input.value.trim();
      if (!value) return;
      if (!selectedSet.has(value)) {
        selectedSet.add(value);
        customSet.add(value);
        appendCustomChip(container, value, selectedSet, customSet);
        if (container.id === "signChips") clearError("signChips");
      }
      input.value = "";
    }
  });
}
wireCustomInput(
  "signCustom",
  document.getElementById("signChips"),
  selectedSigns,
  customSigns,
);
wireCustomInput(
  "measureCustom",
  document.getElementById("measureChips"),
  selectedMeasures,
  customMeasures,
);

document
  .querySelectorAll('input[type="text"], input[type="email"], textarea')
  .forEach((el) => {
    el.addEventListener("blur", () => {
      el.value = el.value.trim();
    });
  });

function setError(fieldKey, message) {
  const errEl = document.getElementById("err-" + fieldKey);
  const inputEl = document.getElementById(fieldKey);
  if (errEl) errEl.textContent = message;
  if (inputEl) {
    const field = inputEl.closest(".field");
    if (field) {
      field.classList.remove("has-error");
      // retrigger shake animation
      void field.offsetWidth;
      field.classList.add("has-error");
    }
  }
}
function clearError(fieldKey) {
  const errEl = document.getElementById("err-" + fieldKey);
  const inputEl = document.getElementById(fieldKey);
  if (errEl) errEl.textContent = "";
  if (inputEl) {
    const field = inputEl.closest(".field");
    if (field) field.classList.remove("has-error");
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GPS_RE = /^-?\d{1,3}(\.\d+)?\s*,\s*-?\d{1,3}(\.\d+)?$/;

function validateStep(step) {
  let valid = true;

  const req = (key, condition, message) => {
    if (!condition) {
      setError(key, message);
      valid = false;
    } else clearError(key);
  };

  if (step === 1) {
    const name = document.getElementById("vetName").value.trim();
    const license = document.getElementById("vetLicense").value.trim();
    const contact = document.getElementById("vetContact").value.trim();
    req("vetName", name.length >= 2, "Enter your full name.");
    req("vetLicense", license.length >= 2, "Enter your license ID.");
    req("vetContact", EMAIL_RE.test(contact), "Enter a valid email address.");
  }

  if (step === 2) {
    const farmName = document.getElementById("farmName").value.trim();
    const region = document.getElementById("region").value.trim();
    const stateProvince = document.getElementById("stateProvince").value.trim();
    const gps = document.getElementById("gps").value.trim();
    req("farmName", farmName.length >= 2, "Enter the farm name.");
    req("region", region.length >= 2, "Enter a region.");
    req(
      "stateProvince",
      stateProvince.length >= 2,
      "Enter a state or province.",
    );
    req(
      "gps",
      gps === "" || GPS_RE.test(gps),
      "Use the format: latitude, longitude",
    );
  }

  if (step === 3) {
    const dateObserved = document.getElementById("dateObserved").value;
    const species = document.getElementById("species").value;
    const total = parseInt(document.getElementById("totalAnimals").value, 10);
    const symptomatic = parseInt(
      document.getElementById("symptomatic").value,
      10,
    );
    const deceased = parseInt(document.getElementById("deceased").value, 10);

    req(
      "dateObserved",
      !!dateObserved && new Date(dateObserved) <= new Date(),
      "Pick a valid date, not in the future.",
    );
    req("species", !!species, "Choose a species.");
    req(
      "totalAnimals",
      Number.isInteger(total) && total >= 1,
      "Enter total animals on farm.",
    );
    req(
      "symptomatic",
      Number.isInteger(symptomatic) &&
        symptomatic >= 0 &&
        symptomatic <= (total || 0),
      "Can't exceed total animals.",
    );
    req(
      "deceased",
      Number.isInteger(deceased) && deceased >= 0 && deceased <= (total || 0),
      "Can't exceed total animals.",
    );
  }

  if (step === 4) {
    const labStatus = document.getElementById("labStatus").value;
    req(
      "signChips",
      selectedSigns.size > 0,
      "Select at least one clinical sign.",
    );
    req("labStatus", !!labStatus, "Choose a lab test status.");
  }

  return valid;
}

const steps = document.querySelectorAll(".step");
const trailItems = document.querySelectorAll(".trail__item");
const trailProgress = document.getElementById("trailProgress");
const backBtn = document.getElementById("backBtn");
const nextBtn = document.getElementById("nextBtn");
const submitBtn = document.getElementById("submitBtn");

function goToStep(step) {
  currentStep = step;
  steps.forEach((s) =>
    s.classList.toggle("is-active", parseInt(s.dataset.step, 10) === step),
  );

  trailItems.forEach((item) => {
    const n = parseInt(item.dataset.step, 10);
    item.classList.toggle("is-current", n === step);
    item.classList.toggle(
      "is-complete",
      n < step || (n < highestStepReached && n !== step),
    );
  });

  const progressPct = ((step - 1) / (TOTAL_STEPS - 1)) * 80;
  trailProgress.style.width = progressPct + "%";

  backBtn.style.visibility = step === 1 ? "hidden" : "visible";
  nextBtn.classList.toggle("is-hidden", step === TOTAL_STEPS);
  submitBtn.classList.toggle("is-hidden", step !== TOTAL_STEPS);

  if (step === TOTAL_STEPS) renderReview();

  const heading = document.getElementById("step" + step + "h");
  if (heading) heading.focus();
}

nextBtn.addEventListener("click", () => {
  if (!validateStep(currentStep)) return;
  highestStepReached = Math.max(highestStepReached, currentStep + 1);
  if (currentStep < TOTAL_STEPS) goToStep(currentStep + 1);
});

backBtn.addEventListener("click", () => {
  if (currentStep > 1) goToStep(currentStep - 1);
});

trailItems.forEach((item) => {
  const node = item.querySelector(".trail__node");
  node.addEventListener("click", () => {
    const target = parseInt(item.dataset.step, 10);
    if (target <= highestStepReached) goToStep(target);
  });
});

function renderReview() {
  const g = (id) => document.getElementById(id).value.trim();
  const allSigns = [...selectedSigns];
  const allMeasures = [...selectedMeasures];

  const groups = [
    {
      title: "Reporting vet",
      rows: [
        ["Name", g("vetName")],
        ["License", g("vetLicense")],
        ["Contact", g("vetContact")],
      ],
    },
    {
      title: "Farm",
      rows: [
        ["Farm name", g("farmName")],
        ["Region", g("region")],
        ["State / province", g("stateProvince")],
        ["GPS", g("gps") || "—"],
      ],
    },
    {
      title: "Event",
      rows: [
        ["Date observed", g("dateObserved")],
        ["Species", g("species")],
        ["Breed", g("breed") || "—"],
        [
          "Total / showing signs / deceased",
          `${g("totalAnimals")} / ${g("symptomatic")} / ${g("deceased")}`,
        ],
      ],
    },
    {
      title: "Clinical picture",
      rows: [],
      tags: allSigns,
    },
    {
      title: "Additional detail",
      rows: [
        ["Your suspicion", g("suspectedDisease") || "—"],
        ["Lab status", g("labStatus")],
        ["Suspected source", g("suspectedSource") || "—"],
        ["Notes", g("notes") || "—"],
      ],
      tagsLabel: "Control measures",
      tags2: allMeasures,
    },
  ];

  const block = document.getElementById("reviewBlock");
  block.innerHTML = "";
  groups.forEach((group) => {
    const div = document.createElement("div");
    div.className = "review__group";
    const h3 = document.createElement("h3");
    h3.textContent = group.title;
    div.appendChild(h3);

    group.rows.forEach(([label, value]) => {
      const row = document.createElement("div");
      row.className = "review__row";
      row.innerHTML = `<dt>${label}</dt><dd>${escapeHtml(String(value))}</dd>`;
      div.appendChild(row);
    });

    if (group.tags) {
      const tagsWrap = document.createElement("div");
      tagsWrap.className = "review__tags";
      tagsWrap.style.justifyContent = "flex-start";
      tagsWrap.style.marginTop = "4px";
      group.tags.forEach((t) => {
        const span = document.createElement("span");
        span.className = "review__tag";
        span.textContent = t;
        tagsWrap.appendChild(span);
      });
      div.appendChild(tagsWrap);
    }

    if (group.tags2 && group.tags2.length) {
      const row = document.createElement("div");
      row.className = "review__row";
      row.style.marginTop = "6px";
      const tagsWrap = document.createElement("div");
      tagsWrap.className = "review__tags";
      group.tags2.forEach((t) => {
        const span = document.createElement("span");
        span.className = "review__tag";
        span.textContent = t;
        tagsWrap.appendChild(span);
      });
      row.innerHTML = `<dt>${group.tagsLabel}</dt>`;
      row.appendChild(tagsWrap);
      div.appendChild(row);
    }

    block.appendChild(div);
  });
}

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

const form = document.getElementById("reportForm");
const submitBanner = document.getElementById("submitBanner");
const stampOverlay = document.getElementById("stampOverlay");

function buildPayload() {
  const g = (id) => document.getElementById(id).value.trim();
  const reportId = "BG-" + Date.now().toString(36).toUpperCase();
  const today = new Date().toISOString().slice(0, 10);

  return {
    report_id: reportId,
    submitted_by: {
      vet_name: g("vetName"),
      vet_license_id: g("vetLicense"),
      contact: g("vetContact"),
    },
    farm: {
      farm_name: g("farmName"),
      region: g("region"),
      state_province: g("stateProvince"),
      gps_coordinates: g("gps") || null,
    },
    event: {
      date_observed: g("dateObserved"),
      date_reported: today,
      species_affected: g("species"),
      breed: g("breed") || null,
      total_animals_on_farm: parseInt(g("totalAnimals"), 10),
      animals_showing_symptoms: parseInt(g("symptomatic"), 10),
      animals_deceased: parseInt(g("deceased"), 10),
    },
    clinical_signs: [...selectedSigns],
    suspected_disease: g("suspectedDisease") || null,
    lab_test_status: g("labStatus"),
    control_measures_taken: [...selectedMeasures],
    suspected_source: g("suspectedSource") || null,
    notes: g("notes") || null,
  };
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!validateStep(4)) {
    goToStep(4);
    return;
  }

  const payload = buildPayload();
  submitBanner.classList.remove("is-visible");
  submitBtn.classList.add("is-loading");
  submitBtn.disabled = true;

  try {
    const res = await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) throw new Error("Webhook responded with status " + res.status);

    showStamp(payload.report_id);
    form.reset();
    resetChipsAndForm();
  } catch (err) {
    submitBanner.textContent =
      "Couldn't reach the BioGuard webhook. Check your connection and try again.";
    submitBanner.classList.add("is-visible");
  } finally {
    submitBtn.classList.remove("is-loading");
    submitBtn.disabled = false;
  }
});

function showStamp(reportId) {
  document.getElementById("stampReportId").textContent = reportId;
  document.getElementById("stampTimestamp").textContent =
    "Submitted " + new Date().toLocaleString();
  stampOverlay.classList.add("is-visible");
}

document.getElementById("stampCloseBtn").addEventListener("click", () => {
  stampOverlay.classList.remove("is-visible");
  goToStep(1);
});

function resetChipsAndForm() {
  selectedSigns.clear();
  customSigns.clear();
  selectedMeasures.clear();
  customMeasures.clear();
  buildChips(
    document.getElementById("signChips"),
    SIGN_OPTIONS,
    selectedSigns,
    customSigns,
  );
  buildChips(
    document.getElementById("measureChips"),
    MEASURE_OPTIONS,
    selectedMeasures,
    customMeasures,
  );
  wireCustomInput(
    "signCustom",
    document.getElementById("signChips"),
    selectedSigns,
    customSigns,
  );
  wireCustomInput(
    "measureCustom",
    document.getElementById("measureChips"),
    selectedMeasures,
    customMeasures,
  );
  highestStepReached = 1;
}

goToStep(1);
