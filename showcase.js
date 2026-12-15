(function () {
"use strict";
/* =====================================================================
   SHOWCASE PAGE SCRIPT
   Everything you are likely to edit is in SHOWCASE_CONFIG below:
     - plans: prices, features, perks, button text and button link
     - rows:  which thumbnails float in each row (paths inside public/images/portfolio/)
   ===================================================================== */

const SHOWCASE_CONFIG = {
  currency: "Rs",

  // ----- PRICING -----
  // The first plan's price is the "single thumbnail" price. The crossed-out
  // "full price" on the bigger packs is calculated from it (single price x quantity).
  // !! PLACEHOLDER PRICES AND FEATURES: replace all of these with your real ones. !!
  plans: [
    {
      thumbnails: 1,
      name: "Single",
      price: 1000,
      description: "One custom thumbnail for a single video.",
      features: [
        "1 custom thumbnail",
        "High-resolution JPG file",
        "Unlimited revisions until you are happy",
      ],
      perks: [],
      featured: false,
      ctaLabel: "Start with 1",
      ctaHref: "#contact",
    },
    {
      thumbnails: 2,
      name: "Duo",
      price: 1800,
      description: "Two thumbnails. The best choice for most creators.",
      features: [
        "2 custom thumbnails",
        "High-resolution JPG file",
        "Unlimited revisions until you are happy",
      ],
      perks: [
        "Everything in Single",
        "Lower price per thumbnail",
        "Priority in the queue",
      ],
      featured: true, // this card gets the glow, the "Most popular" badge and the strongest button
      ctaLabel: "Get the 2-pack",
      ctaHref: "#contact",
    },
    {
      thumbnails: 3,
      name: "Trio",
      price: 2500,
      description: "Three thumbnails for a full week or a batch of uploads.",
      features: [
        "3 custom thumbnails",
        "High-resolution JPG file",
        "Unlimited revisions until you are happy",
      ],
      perks: [],
      featured: false,
      ctaLabel: "Get the 3-pack",
      ctaHref: "#contact",
    },
  ],

  // ----- FLOATING THUMBNAIL ROWS -----
  // Each row lists image paths. Put your own images in the thumbs/ or public/images/portfolio/ folder
  // and list them here. Row 1 moves left, row 2 moves right, row 3 moves left.
  // speed = seconds for one full loop (higher = slower).
  // The owner editor (Owner Mode only) can also add, replace, or remove images. Those are saved in this browser.
  rows: [
    {
      id: "row-1",
      direction: "left",
      speed: 60,
      items: [
        "public/images/portfolio/portfolio-01.jpg",
        "public/images/portfolio/portfolio-02.jpg",
        "public/images/portfolio/portfolio-03.jpg",
        "public/images/portfolio/portfolio-04.jpg",
        "public/images/hero/hero-1.jpg",
      ],
    },
    {
      id: "row-2",
      direction: "right",
      speed: 75,
      items: [
        "public/images/portfolio/portfolio-05.jpg",
        "public/images/portfolio/portfolio-06.jpg",
        "public/images/portfolio/portfolio-07.jpg",
        "public/images/hero/hero-2.jpg",
        "public/images/hero/hero-3.jpg",
      ],
    },
    {
      id: "row-3",
      direction: "left",
      speed: 55,
      items: [
        "public/images/hero/hero-3.jpg",
        "public/images/portfolio/portfolio-06.jpg",
        "public/images/portfolio/portfolio-01.jpg",
        "public/images/portfolio/portfolio-04.jpg",
        "public/images/portfolio/portfolio-07.jpg",
      ],
    },
  ],
};

/* ----- Constants (same keys as the main site, so Owner Mode is shared) ----- */
const SHOWCASE_STORAGE_KEY = "anish-showcase-rows-v1";
const PLANS_STORAGE_KEY = "anish-showcase-plans-v1";
const OWNER_MODE_KEY = "anish-portfolio-owner-mode";
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ROW_IMAGE_MAX_WIDTH = 960; // images are downscaled to this width before saving
const ROW_IMAGE_QUALITY = 0.82;
const MAX_ITEMS_PER_ROW = 30;
const ITEM_WIDTH_ESTIMATE = 262; // smallest item width + gap, used to decide how many copies fill the screen
const MIN_HALF_WIDTH = 2600; // each half of the loop must be wider than the screen

/* ----- DOM references ----- */
const pricingGrid = document.getElementById("pricing-grid");
const rowsContainer = document.getElementById("showcase-rows");
const editor = document.getElementById("showcase-editor");
const editorRows = document.getElementById("showcase-editor-rows");
const editorStatus = document.getElementById("showcase-editor-status");
const resetBtn = document.getElementById("showcase-reset-btn");
const exitOwnerBtn = document.getElementById("showcase-exit-owner-btn");
const showcaseTitle = document.getElementById("showcase-title");

let rowsState = [];
let plansState = []; // the plans shown on the page (defaults for visitors, saved edits for the owner)
let editingPlan = -1; // index of the plan card currently shown as a form
let pendingAction = null; // { type: "add" | "replace", rowIndex, itemIndex }

/* ----- Small helpers ----- */
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  }[c]));
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatMoney(amount) {
  return `${SHOWCASE_CONFIG.currency} ${Math.round(amount).toLocaleString("en-IN")}`;
}

function setEditorStatus(message, type = "") {
  editorStatus.textContent = message || "";
  editorStatus.className = "portfolio-message" + (type ? ` ${type}` : "");
}

/* =====================================================================
   1) PRICING
   ===================================================================== */
function isOwnerBody() {
  return document.body.classList.contains("owner-mode");
}

function cleanPlan(raw, fallback) {
  const lines = (value, maxLines) =>
    (Array.isArray(value) ? value : [])
      .map((line) => String(line || "").trim().slice(0, 90))
      .filter(Boolean)
      .slice(0, maxLines);
  const price = Math.round(Number(raw && raw.price));
  return {
    thumbnails: fallback.thumbnails, // the pack size is fixed by the code
    name: String((raw && raw.name) || fallback.name).trim().slice(0, 30) || fallback.name,
    price: Number.isFinite(price) && price >= 0 && price <= 1000000 ? price : fallback.price,
    description: String((raw && raw.description) ?? fallback.description).trim().slice(0, 120),
    features: lines(raw && raw.features, 8),
    perks: lines(raw && raw.perks, 6),
    featured: Boolean(raw && raw.featured),
    ctaLabel: String((raw && raw.ctaLabel) || fallback.ctaLabel).trim().slice(0, 30) || fallback.ctaLabel,
    ctaHref: fallback.ctaHref,
  };
}

function loadPlans() {
  // Visitors always see the plans written in SHOWCASE_CONFIG; only the owner sees edits saved in this browser.
  let saved = null;
  if (isOwnerMode()) {
    try {
      const parsed = JSON.parse(localStorage.getItem(PLANS_STORAGE_KEY) || "null");
      if (Array.isArray(parsed) && parsed.length === SHOWCASE_CONFIG.plans.length) saved = parsed;
    } catch (error) {
      saved = null;
    }
  }
  plansState = SHOWCASE_CONFIG.plans.map((plan, index) => cleanPlan(saved ? saved[index] : plan, plan));
}

function savePlans() {
  try {
    localStorage.setItem(PLANS_STORAGE_KEY, JSON.stringify(plansState));
    return true;
  } catch (error) {
    console.error("Plans could not be saved.", error);
    return false;
  }
}

function buildPriceCard(plan, index) {
  const single = plansState[0].price;
  const fullPrice = single * plan.thumbnails;      // anchor: single price x quantity
  const savings = fullPrice - plan.price;
  const perThumbnail = plan.price / plan.thumbnails;

  const card = el("article", "price-card" + (plan.featured ? " is-featured" : ""));
  card.dataset.plan = String(plan.thumbnails);

  if (plan.featured) {
    card.appendChild(el("span", "price-badge", "Most popular"));
  }

  if (isOwnerBody()) {
    const editBtn = el("button", "portfolio-action-btn plan-edit-btn", "Edit plan");
    editBtn.type = "button";
    editBtn.setAttribute("aria-label", `Edit the ${plan.name} plan`);
    editBtn.addEventListener("click", () => {
      editingPlan = index;
      renderPricing();
    });
    card.appendChild(editBtn);
  }

  const perks = (plan.perks || []).map((perk) => `<li class="perk">${escapeHtml(perk)}</li>`).join("");
  const features = (plan.features || []).map((f) => `<li>${escapeHtml(f)}</li>`).join("");
  const buttonClass = plan.featured ? "primary-btn plan-cta" : "secondary-btn plan-cta";

  card.insertAdjacentHTML("beforeend", `
    <div class="plan-name">
      <span class="plan-count">${plan.thumbnails}</span>
      ${escapeHtml(plan.name)}
    </div>
    <div class="plan-price">
      <span class="current">${formatMoney(plan.price)}</span>
      ${plan.thumbnails > 1 ? `<span class="full" aria-label="Full price ${formatMoney(fullPrice)}">${formatMoney(fullPrice)}</span>` : ""}
    </div>
    <p class="plan-per">${formatMoney(perThumbnail)} per thumbnail</p>
    ${savings > 0 ? `<span class="save-tag">You save ${formatMoney(savings)}</span>` : ""}
    <p class="plan-desc">${escapeHtml(plan.description)}</p>
    <a class="${buttonClass}" href="${escapeHtml(plan.ctaHref)}">${escapeHtml(plan.ctaLabel)}</a>
    <ul class="plan-perks">
      ${perks}
      ${features}
    </ul>
  `);

  return card;
}

function buildPlanForm(plan, index) {
  const card = el("article", "price-card plan-editing");
  const form = el("form", "plan-form");
  form.noValidate = true;
  form.setAttribute("aria-label", `Edit the ${plan.name} plan`);

  const group = (labelText, control, hint) => {
    const wrap = el("div", "field-group");
    const label = el("label", "", labelText);
    control.id = `plan-${index}-${labelText.toLowerCase().replace(/[^a-z]+/g, "-")}`;
    label.setAttribute("for", control.id);
    wrap.append(label, control);
    if (hint) wrap.appendChild(el("small", "plan-hint", hint));
    return wrap;
  };

  const nameInput = el("input");
  nameInput.type = "text";
  nameInput.maxLength = 30;
  nameInput.value = plan.name;

  const priceInput = el("input");
  priceInput.type = "number";
  priceInput.min = "0";
  priceInput.max = "1000000";
  priceInput.step = "1";
  priceInput.inputMode = "numeric";
  priceInput.value = String(plan.price);

  const descInput = el("textarea");
  descInput.rows = 2;
  descInput.maxLength = 120;
  descInput.value = plan.description;

  const ctaInput = el("input");
  ctaInput.type = "text";
  ctaInput.maxLength = 30;
  ctaInput.value = plan.ctaLabel;

  const featuresInput = el("textarea");
  featuresInput.rows = 4;
  featuresInput.value = (plan.features || []).join("\n");

  const perksInput = el("textarea");
  perksInput.rows = 3;
  perksInput.value = (plan.perks || []).join("\n");

  const featuredInput = el("input");
  featuredInput.type = "checkbox";
  featuredInput.checked = plan.featured;
  featuredInput.id = `plan-${index}-featured`;
  const featuredLabel = el("label", "plan-check");
  featuredLabel.setAttribute("for", featuredInput.id);
  featuredLabel.append(featuredInput, document.createTextNode(" Show the \"Most popular\" badge on this plan"));

  const status = el("p", "plan-form-status");
  status.setAttribute("aria-live", "polite");

  const actions = el("div", "plan-form-actions");
  const saveBtn = el("button", "primary-btn t-small-btn", "Save plan");
  saveBtn.type = "submit";
  const cancelBtn = el("button", "secondary-btn t-small-btn", "Cancel");
  cancelBtn.type = "button";
  cancelBtn.addEventListener("click", () => {
    editingPlan = -1;
    renderPricing();
  });
  actions.append(saveBtn, cancelBtn);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = nameInput.value.trim();
    const price = Number(priceInput.value);
    if (!name) {
      status.textContent = "Add a plan name.";
      nameInput.focus();
      return;
    }
    if (priceInput.value.trim() === "" || !Number.isFinite(price) || price < 0 || price > 1000000) {
      status.textContent = "Enter the price as a number, for example 1500.";
      priceInput.focus();
      return;
    }
    const toLines = (text) => text.split("\n");
    const next = cleanPlan(
      {
        name,
        price,
        description: descInput.value,
        ctaLabel: ctaInput.value,
        features: toLines(featuresInput.value),
        perks: toLines(perksInput.value),
        featured: featuredInput.checked,
      },
      SHOWCASE_CONFIG.plans[index]
    );
    const previous = plansState.map((entry) => ({ ...entry }));
    if (next.featured) plansState.forEach((entry) => { entry.featured = false; }); // only one badge at a time
    plansState[index] = next;
    if (!savePlans()) {
      plansState = previous;
      status.textContent = "Could not save in this browser (storage is blocked or full).";
      return;
    }
    editingPlan = -1;
    renderPricing();
    setPricingStatus("Plan saved in this browser.");
  });

  form.append(
    group("Plan name", nameInput),
    group("Price (Rs)", priceInput, plan.thumbnails > 1 ? "The crossed-out price and savings are worked out from the Single price." : ""),
    group("Short description", descInput),
    group("Button text", ctaInput),
    group("What is included (one per line)", featuresInput),
    group("Extra perks (one per line)", perksInput),
    featuredLabel,
    status,
    actions
  );
  card.appendChild(form);
  return card;
}

let pricingToolsEl = null;
let pricingToolsStatus = null;

function setPricingStatus(message) {
  if (pricingToolsStatus) pricingToolsStatus.textContent = message || "";
}

function ensurePricingTools() {
  if (pricingToolsEl) return;
  pricingToolsEl = el("div", "price-owner-tools");
  pricingToolsEl.appendChild(
    el("p", "price-owner-note", "Owner Mode: use Edit plan on a card to change its price and text. Edits are saved in this browser only. Visitors see the plans written in showcase.js.")
  );
  const reset = el("button", "secondary-btn t-small-btn", "Reset plans to defaults");
  reset.type = "button";
  reset.addEventListener("click", () => {
    if (!window.confirm("Reset all pricing plans to the defaults in showcase.js? Your edits in this browser will be removed.")) return;
    try {
      localStorage.removeItem(PLANS_STORAGE_KEY);
    } catch (error) {
      /* ignore */
    }
    editingPlan = -1;
    loadPlans();
    renderPricing();
    setPricingStatus("Plans reset to the defaults.");
  });
  pricingToolsStatus = el("p", "price-owner-status");
  pricingToolsStatus.setAttribute("aria-live", "polite");
  pricingToolsEl.append(reset, pricingToolsStatus);
  pricingGrid.parentNode.insertBefore(pricingToolsEl, pricingGrid);
}

function renderPricing() {
  ensurePricingTools();
  pricingToolsEl.hidden = !isOwnerBody();
  pricingGrid.innerHTML = "";
  plansState.forEach((plan, index) => {
    pricingGrid.appendChild(isOwnerBody() && index === editingPlan ? buildPlanForm(plan, index) : buildPriceCard(plan, index));
  });
}

/* =====================================================================
   2) FLOATING THUMBNAIL ROWS
   ===================================================================== */
function readSavedRows() {
  try {
    const raw = localStorage.getItem(SHOWCASE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch (error) {
    console.warn("Saved showcase rows could not be read.", error);
    return null;
  }
}

function loadRowsState() {
  // Visitors always see the published rows; only the owner uses edits saved in this browser.
  const saved = isOwnerMode() ? readSavedRows() : null;
  rowsState = SHOWCASE_CONFIG.rows.map((row) => {
    const savedItems = saved && Array.isArray(saved[row.id]) ? saved[row.id].filter((s) => typeof s === "string") : null;
    return {
      id: row.id,
      direction: row.direction,
      speed: row.speed,
      items: savedItems ? savedItems.slice(0, MAX_ITEMS_PER_ROW) : [...row.items],
    };
  });
}

function saveRowsState() {
  const payload = Object.fromEntries(rowsState.map((row) => [row.id, row.items]));
  try {
    localStorage.setItem(SHOWCASE_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch (error) {
    // Usually means the browser's storage is full (images are stored as text).
    console.error("Showcase rows could not be saved.", error);
    return false;
  }
}

function buildItem(src) {
  const item = el("div", "showcase-item");
  if (!src) {
    item.appendChild(el("div", "showcase-placeholder", "Your thumbnail"));
    return item;
  }

  const img = document.createElement("img");
  img.alt = "Sample thumbnail design";
  img.loading = "eager"; // rows scroll sideways, so lazy loading would leave blank tiles
  img.decoding = "async";
  img.src = src;
  img.addEventListener("error", () => {
    item.replaceChildren(el("div", "showcase-placeholder", "Image missing"));
  });
  item.appendChild(img);
  return item;
}

function buildRow(row) {
  const wrap = el("div", "showcase-row" + (row.direction === "right" ? " is-reverse" : ""));
  wrap.setAttribute("role", "region");
  wrap.setAttribute("aria-label", "Thumbnail row");

  const track = el("div", "showcase-track");
  track.style.setProperty("--dur", `${row.speed || 60}s`);

  // Show placeholders until the owner adds real images.
  const sources = row.items.length ? row.items : ["", "", "", ""];
  const copies = Math.max(1, Math.ceil(MIN_HALF_WIDTH / (sources.length * ITEM_WIDTH_ESTIMATE)));

  // Two identical halves make a seamless loop: the track moves exactly -50%.
  for (let half = 0; half < 2; half += 1) {
    const group = el("div", "showcase-half");
    if (half === 1) group.setAttribute("aria-hidden", "true"); // the loop copy is not read twice
    for (let c = 0; c < copies; c += 1) {
      sources.forEach((src) => group.appendChild(buildItem(src)));
    }
    track.appendChild(group);
  }

  wrap.appendChild(track);
  return wrap;
}

function renderRows() {
  rowsContainer.innerHTML = "";
  rowsState.forEach((row) => rowsContainer.appendChild(buildRow(row)));
}

/* =====================================================================
   3) OWNER EDITOR (only visible in Owner Mode)
   ===================================================================== */
function isOwnerMode() {
  try {
    return localStorage.getItem(OWNER_MODE_KEY) === "true";
  } catch (error) {
    return false;
  }
}

function setOwnerMode(on) {
  try {
    localStorage.setItem(OWNER_MODE_KEY, String(on));
  } catch (error) {
    console.warn("Owner mode preference could not be saved.", error);
  }
  editor.hidden = !on;
  if (on) renderEditor();
}

function renderEditor() {
  editorRows.innerHTML = "";

  rowsState.forEach((row, rowIndex) => {
    const block = el("div", "editor-row");

    const head = el("div", "editor-row-head");
    head.appendChild(el("strong", "", `Row ${rowIndex + 1} · moves ${row.direction}`));
    const addBtn = el("button", "editor-add", "+ Add image");
    addBtn.type = "button";
    addBtn.addEventListener("click", () => {
      if (row.items.length >= MAX_ITEMS_PER_ROW) {
        setEditorStatus(`This row already has ${MAX_ITEMS_PER_ROW} images.`, "error");
        return;
      }
      pendingAction = { type: "add", rowIndex, itemIndex: null };
      openFilePicker();
    });
    head.appendChild(addBtn);
    block.appendChild(head);

    if (!row.items.length) {
      block.appendChild(el("p", "editor-empty", "No images in this row. Placeholders are shown on the page."));
    } else {
      const grid = el("div", "editor-thumbs");
      row.items.forEach((src, itemIndex) => {
        const card = el("div", "editor-thumb");
        const imgBox = el("div", "editor-thumb-img");
        const img = document.createElement("img");
        img.alt = "";
        img.src = src;
        imgBox.appendChild(img);
        card.appendChild(imgBox);

        const actions = el("div", "editor-thumb-actions");
        const make = (label, action, extraClass = "") => {
          const btn = el("button", `portfolio-action-btn ${extraClass}`.trim(), label);
          btn.type = "button";
          btn.addEventListener("click", () => handleItemAction(action, rowIndex, itemIndex));
          return btn;
        };
        actions.appendChild(make("◀", "left"));
        actions.appendChild(make("▶", "right"));
        actions.appendChild(make("Replace", "replace"));
        actions.appendChild(make("Remove", "remove", "delete"));
        card.appendChild(actions);

        grid.appendChild(card);
      });
      block.appendChild(grid);
    }

    editorRows.appendChild(block);
  });
}

function handleItemAction(action, rowIndex, itemIndex) {
  const items = rowsState[rowIndex].items;

  if (action === "replace") {
    pendingAction = { type: "replace", rowIndex, itemIndex };
    openFilePicker();
    return;
  }

  if (action === "remove") {
    if (!window.confirm("Remove this image from the row?")) return;
    items.splice(itemIndex, 1);
  } else if (action === "left" && itemIndex > 0) {
    [items[itemIndex - 1], items[itemIndex]] = [items[itemIndex], items[itemIndex - 1]];
  } else if (action === "right" && itemIndex < items.length - 1) {
    [items[itemIndex + 1], items[itemIndex]] = [items[itemIndex], items[itemIndex + 1]];
  } else {
    return;
  }

  commitChange(action === "remove" ? "Image removed." : "Order updated.");
}

function openFilePicker() {
  const input = document.getElementById("showcase-file-input");
  input.value = "";
  input.click();
}

async function validateFile(file) {
  if (!file) return "No image was selected.";
  const extension = (file.name.split(".").pop() || "").toLowerCase();
  const typeOk = ALLOWED_TYPES.includes(file.type) || ["jpg", "jpeg", "png", "webp"].includes(extension);
  if (!typeOk) return "Please choose a JPG, PNG, or WEBP image.";
  if (!file.size) return "That file is empty.";
  if (file.size > MAX_UPLOAD_BYTES) return "That image is larger than 10 MB.";
  return "";
}

// Downscale to ROW_IMAGE_MAX_WIDTH and store as JPEG so localStorage fits more images.
async function downscaleToDataUrl(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, ROW_IMAGE_MAX_WIDTH / bitmap.width);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--white").trim(); // PNG transparency becomes white instead of black
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return canvas.toDataURL("image/jpeg", ROW_IMAGE_QUALITY);
}

async function handleFilePicked(file) {
  const action = pendingAction;
  pendingAction = null;
  if (!action || !file) return;

  const problem = await validateFile(file);
  if (problem) {
    setEditorStatus(problem, "error");
    return;
  }

  let dataUrl;
  try {
    dataUrl = await downscaleToDataUrl(file);
  } catch (error) {
    console.error("Image could not be processed.", error);
    setEditorStatus("That file could not be read as an image.", "error");
    return;
  }

  const items = rowsState[action.rowIndex].items;
  const previous = [...items];
  if (action.type === "add") {
    items.push(dataUrl);
  } else if (action.type === "replace" && action.itemIndex !== null) {
    items[action.itemIndex] = dataUrl;
  }

  commitChange("Image saved.", previous, action.rowIndex);
}

// Save the rows and redraw. If browser storage is full, undo the change.
function commitChange(successMessage, previousItems = null, rowIndex = null) {
  if (!saveRowsState()) {
    if (previousItems && rowIndex !== null) rowsState[rowIndex].items = previousItems;
    setEditorStatus("Browser storage is full. Remove some images, then try again.", "error");
    return;
  }
  renderRows();
  renderEditor();
  setEditorStatus(successMessage, "success");
}

resetBtn.addEventListener("click", () => {
  if (!window.confirm("Reset all showcase rows to the default images?")) return;
  try {
    localStorage.removeItem(SHOWCASE_STORAGE_KEY);
  } catch (error) {
    setEditorStatus("Could not reset the saved rows.", "error");
    return;
  }
  loadRowsState();
  renderRows();
  renderEditor();
  setEditorStatus("Rows reset to the defaults.", "success");
});

exitOwnerBtn.addEventListener("click", () => {
  const mainToggle = document.getElementById("owner-mode-toggle");
  if (mainToggle && !mainToggle.hidden) mainToggle.click();
  else setOwnerMode(false);
});

// Owner mode is controlled by script.js (Ctrl+Shift+M, double-click a section heading).
// Double-clicking this heading triggers the same shortcut, then the editor follows the body class.
showcaseTitle.addEventListener("dblclick", () => {
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "M", ctrlKey: true, shiftKey: true, bubbles: true }));
});

function syncEditorWithOwnerMode() {
  const on = document.body.classList.contains("owner-mode");
  if (editor.hidden === !on) return;
  editor.hidden = !on;
  if (on) renderEditor();
}
new MutationObserver(syncEditorWithOwnerMode).observe(document.body, { attributes: true, attributeFilter: ["class"] });

// Pricing follows the same Owner Mode switch: show or hide the Edit plan buttons and reload the right plans.
let lastOwnerForPricing = isOwnerBody();
new MutationObserver(() => {
  const now = isOwnerBody();
  if (now === lastOwnerForPricing) return;
  lastOwnerForPricing = now;
  editingPlan = -1;
  loadPlans();
  renderPricing();
}).observe(document.body, { attributes: true, attributeFilter: ["class"] });

// Hidden file input used by the editor for add and replace.
const fileInputEl = document.createElement("input");
fileInputEl.type = "file";
fileInputEl.id = "showcase-file-input";
fileInputEl.accept = "image/jpeg,image/png,image/webp";
fileInputEl.hidden = true;
fileInputEl.addEventListener("change", (event) => {
  const [file] = event.target.files || [];
  handleFilePicked(file);
});
document.body.appendChild(fileInputEl);

/* =====================================================================
   INIT
   ===================================================================== */
// Pause / play button (also helps on touch screens, where there is no hover).
const pauseBtn = document.getElementById("showcase-pause-btn");
if (pauseBtn) {
  pauseBtn.addEventListener("click", () => {
    const paused = rowsContainer.classList.toggle("is-paused");
    pauseBtn.setAttribute("aria-pressed", String(paused));
    pauseBtn.textContent = paused ? "Play motion" : "Pause motion";
  });
}

loadPlans();
renderPricing();
loadRowsState();
renderRows();
editor.hidden = !isOwnerMode(); // hidden for visitors; shown only in Owner Mode
if (!editor.hidden) renderEditor();

})();
