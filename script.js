const DEFAULT_PORTFOLIO = [
  {
    id: "default-01",
    title: "Podcast Thumbnail",
    category: "Podcast",
    description: "A clean, attention-led concept designed to feel instantly credible.",
    brief: "Make a podcast episode stand out in a crowded feed with a clear face, a short hook and strong contrast.",
    contribution: "Concept, layout, cutout, text design and final export.",
    choices: "One clear focal point, large readable text, and colors that match the show.",
    imagePath: "public/images/portfolio/portfolio-01.jpg",
    fitMode: "cover",
    source: "default",
  },
  {
    id: "default-02",
    title: "Technology Thumbnail",
    category: "Technology",
    description: "A sharp, premium tech concept that leads with a visual hook.",
    brief: "A tech video needed a thumbnail that looks sharp and premium without too many small details.",
    contribution: "Concept, composition, lighting and color work, and text.",
    choices: "A strong visual hook, limited text, and high contrast so it reads on a phone.",
    imagePath: "public/images/portfolio/portfolio-02.jpg",
    fitMode: "cover",
    source: "default",
  },
  {
    id: "default-03",
    title: "AI Thumbnail",
    category: "AI",
    description: "Built to feel futuristic, clear, and high-contrast without clutter.",
    brief: "An AI topic needed to feel modern and easy to understand at a glance.",
    contribution: "Concept, layout, glow and lighting effects, typography.",
    choices: "Cool blue tones, plenty of empty space, and one simple idea per thumbnail.",
    imagePath: "public/images/portfolio/portfolio-03.jpg",
    fitMode: "cover",
    source: "default",
  },
  {
    id: "default-04",
    title: "Business Thumbnail",
    category: "Business",
    description: "A conversion-style composition that blends trust and clarity.",
    brief: "A business video needed to look trustworthy and professional while still getting the click.",
    contribution: "Concept, subject cutout, layout and text hierarchy.",
    choices: "Clean layout, confident type, and a warm focal point to build trust.",
    imagePath: "public/images/portfolio/portfolio-04.jpg",
    fitMode: "cover",
    source: "default",
  },
  {
    id: "default-05",
    title: "Educational Thumbnail",
    category: "Education",
    description: "A concept designed for visual clarity and quick comprehension.",
    brief: "An educational video needed a thumbnail that explains the topic quickly for students.",
    contribution: "Concept, layout, icons and text design.",
    choices: "Bright, friendly colors, simple shapes and large text that is easy to read.",
    imagePath: "public/images/portfolio/portfolio-05.jpg",
    fitMode: "cover",
    source: "default",
  },
  {
    id: "default-06",
    title: "Documentary Thumbnail",
    category: "Documentary",
    description: "A cinematic composition built to pull the viewer into the story.",
    brief: "A documentary-style video needed a cinematic look that draws viewers into the story.",
    contribution: "Concept, color grading, composition and title design.",
    choices: "Dark, moody tones, strong depth and a short, bold title.",
    imagePath: "public/images/portfolio/portfolio-06.jpg",
    fitMode: "cover",
    source: "default",
  },
  {
    id: "default-07",
    title: "IRL Thumbnail",
    category: "IRL",
    description: "An authentic feel-good concept that emphasizes personality and framing.",
    brief: "An IRL video needed to feel natural and personal while still looking polished.",
    contribution: "Concept, framing, color correction and text.",
    choices: "Natural expressions, simple background and a light touch of text.",
    imagePath: "public/images/portfolio/portfolio-07.jpg",
    fitMode: "cover",
    source: "default",
  },
];

const STORAGE_KEY = "anish-portfolio-items-v1";
const HERO_STORAGE_KEY = "anish-hero-slots-v1";
const OWNER_MODE_KEY = "anish-portfolio-owner-mode";
const DB_NAME = "anish-portfolio-image-db";
const STORE_NAME = "portfolio-images";
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;
const VALID_FIT_MODES = new Set(["cover", "contain"]);
const HERO_SLOTS = {
  "card-one": "public/images/hero/hero-1.jpg",
  "card-two": "public/images/hero/hero-2.jpg",
  "card-three": "public/images/hero/hero-3.jpg",
};

const filterContainer = document.getElementById("filters");
const portfolioGrid = document.getElementById("portfolio-grid");
const heroCards = new Map(
  [...document.querySelectorAll(".visual-card[data-hero-slot]")].map((card) => [card.dataset.heroSlot, card])
);
const ownerToggle = document.getElementById("owner-mode-toggle");
const addThumbnailBtn = document.getElementById("add-thumbnail-btn");
const ownerTools = document.getElementById("portfolio-owner-tools");
const exportBtn = document.getElementById("export-portfolio-btn");
const importBtn = document.getElementById("import-portfolio-btn");
const importInput = document.getElementById("import-portfolio-input");
const modal = document.getElementById("portfolio-modal");
const closeModalBtn = document.getElementById("portfolio-modal-close");
const modalTitle = document.getElementById("portfolio-modal-title");
const saveBtn = document.getElementById("save-thumbnail-btn");
const portfolioMessage = document.getElementById("portfolio-message");
const portfolioStatus = document.getElementById("portfolio-status");
const uploadDropzone = document.getElementById("upload-dropzone");
const fileInput = document.getElementById("portfolio-image-input");
const replaceImageBtn = document.getElementById("replace-upload-btn");
const removeImageBtn = document.getElementById("remove-upload-btn");
const imagePreviewPanel = document.getElementById("image-preview-panel");
const imagePreview = document.getElementById("image-preview");
const imageRatioWarning = document.getElementById("image-ratio-warning");
const titleInput = document.getElementById("thumbnail-title");
const categoryInput = document.getElementById("thumbnail-category");
const descriptionInput = document.getElementById("thumbnail-description");
const briefInput = document.getElementById("thumbnail-brief");
const contributionInput = document.getElementById("thumbnail-contribution");
const choicesInput = document.getElementById("thumbnail-choices");
const navToggle = document.querySelector(".nav-toggle");
const mainNav = document.querySelector(".main-nav");
const navLinks = document.querySelectorAll(".main-nav a");
const sectionHeading = document.querySelector("#portfolio .section-heading");

const sectionIds = [...navLinks].map((link) => link.getAttribute("href")).filter(Boolean);

let portfolioItems = [];
let currentFilter = "All";
let currentEditId = null;
let currentSelectedFile = null;
let selectedPreviewUrl = null;
let selectionVersion = 0;
let isSavingPortfolioItem = false;
let isExportingPortfolio = false;
let ownerMode = readStorageValue(OWNER_MODE_KEY) === "true";
let dbReady = null;
let heroSlots = {};
const heroBusySlots = new Set();
const heroObjectUrls = new Map();

function createId() {
  return "thumb-" + Date.now() + "-" + Math.random().toString(16).slice(2, 8);
}

function safeText(value) {
  return String(value || "").replace(/[&<>"']/g, (match) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  }[match]));
}

function readStorageValue(key, fallback = null) {
  try {
    const value = window.localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch (error) {
    console.warn(`Unable to read "${key}" from browser storage.`, error);
    return fallback;
  }
}

function writeStorageValue(key, value) {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.warn(`Unable to write "${key}" to browser storage.`, error);
    return false;
  }
}

function getStoredItems() {
  try {
    const raw = readStorageValue(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch (error) {
    console.warn("Portfolio metadata corrupted.", error);
    return null;
  }
}

function getStoredHeroSlots() {
  try {
    const raw = readStorageValue(HERO_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};

    return Object.fromEntries(
      Object.entries(parsed).filter(([slot, imageId]) =>
        Object.hasOwn(HERO_SLOTS, slot) && typeof imageId === "string" && imageId
      )
    );
  } catch (error) {
    console.warn("Hero image metadata corrupted.", error);
    return {};
  }
}

function saveStoredItems(items) {
  return writeStorageValue(STORAGE_KEY, JSON.stringify(items));
}

function setMessage(message, type = "") {
  portfolioMessage.textContent = message || "";
  portfolioMessage.className = "portfolio-message" + (type ? ` ${type}` : "");
}

function setPortfolioStatus(message, type = "") {
  portfolioStatus.textContent = message || "";
  portfolioStatus.className = "portfolio-message" + (type ? ` ${type}` : "");
  portfolioStatus.hidden = !message;
}

function updateHeroControls() {
  heroCards.forEach((card) => {
    const controls = card.querySelector(".hero-card-controls");
    if (controls) controls.hidden = !ownerMode;
  });
}

async function hydrateHeroImages() {
  // Visitors always see the published hero image files; only the owner uses local edits.
  heroSlots = ownerMode ? getStoredHeroSlots() : {};

  for (const [slot, imageId] of Object.entries(heroSlots)) {
    try {
      const blob = await readBlobFromDatabase(imageId);
      if (!blob) continue;

      const imageUrl = URL.createObjectURL(blob);
      heroObjectUrls.set(slot, imageUrl);
      heroCards.get(slot)?.querySelector("img")?.setAttribute("src", imageUrl);
    } catch (error) {
      console.warn(`Unable to load saved image for hero ${slot}; using the default image.`, error);
    }
  }
}

function openDatabase() {
  if (dbReady) return dbReady;

  dbReady = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Unable to access browser storage."));
  });

  dbReady.catch(() => {
    dbReady = null;
  });
  return dbReady;
}

function runStoreRequest(db, mode, operation) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    let result;

    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error || new Error("Browser storage transaction failed."));
    tx.onabort = () => reject(tx.error || new Error("Browser storage transaction was aborted."));

    try {
      const request = operation(tx.objectStore(STORE_NAME));
      request.onsuccess = () => {
        result = request.result;
      };
      request.onerror = () => reject(request.error || new Error("Browser storage request failed."));
    } catch (error) {
      reject(error);
    }
  });
}

async function saveBlobToDatabase(file, imageId = createId()) {
  const db = await openDatabase();
  await runStoreRequest(db, "readwrite", (store) =>
    store.put({ id: imageId, blob: file, createdAt: Date.now() })
  );
  return imageId;
}

async function readBlobFromDatabase(imageId) {
  if (!imageId) return null;

  const db = await openDatabase();
  const record = await runStoreRequest(db, "readonly", (store) => store.get(imageId));
  return record ? record.blob : null;
}

async function deleteBlobFromDatabase(imageId) {
  if (!imageId) return;

  const db = await openDatabase();
  await runStoreRequest(db, "readwrite", (store) => store.delete(imageId));
}

function getCategoryList() {
  const categories = new Set(DEFAULT_PORTFOLIO.map((item) => item.category));
  portfolioItems.forEach((item) => categories.add(item.category));
  return ["All", ...Array.from(categories)];
}

function renderFilters() {
  const categories = getCategoryList();
  const buttons = categories
    .map(
      (category) =>
        `<button class="filter-btn ${category === currentFilter ? "active" : ""}" type="button" data-filter="${safeText(category)}">${safeText(category)}</button>`
    )
    .join("");

  filterContainer.innerHTML = buttons;
}

// Saved items from before the project-detail fields existed get the sample text, until you edit them.
function defaultDetailsFor(item) {
  if (item.detailsEdited || item.brief || item.contribution || item.choices) return {};
  const base = DEFAULT_PORTFOLIO.find((entry) => entry.id === item.id);
  return base ? { brief: base.brief, contribution: base.contribution, choices: base.choices } : {};
}

async function hydratePortfolio() {
  // Visitors always see the published DEFAULT_PORTFOLIO list (real image files).
  // Only the owner (Owner Mode) uses edits saved in this browser.
  let stored = ownerMode ? getStoredItems() : null;

  if (stored === null) {
    stored = DEFAULT_PORTFOLIO.map((item) => ({ ...item }));
    if (ownerMode) saveStoredItems(stored);
  }

  portfolioItems = stored.map((item) => ({
    ...item,
    ...defaultDetailsFor(item),
    fitMode: VALID_FIT_MODES.has(item.fitMode) ? item.fitMode : "cover",
    imageUrl: item.imagePath || item.imageDataUrl || "",
  }));

  for (const item of portfolioItems) {
    if (item.imageId) {
      try {
        const blob = await readBlobFromDatabase(item.imageId);
        if (blob) {
          item.imageUrl = URL.createObjectURL(blob);
        } else {
          item.imageUrl = "";
          console.warn(`Portfolio image ${item.imageId} is missing from browser storage.`);
        }
      } catch (error) {
        item.imageUrl = "";
        console.error("Unable to load a saved portfolio image.", error);
      }
    }
  }

  renderPortfolio();
  if (portfolioItems.some((item) => item.imageId && !item.imageUrl)) {
    setPortfolioStatus("Some saved images could not be loaded. Import a backup or replace the missing images.", "error");
  }
}

function getPortfolioMeta(items = portfolioItems) {
  return items.map(({ id, title, category, description, brief, contribution, choices, detailsEdited, fitMode, imageId, imagePath, source }) => ({
    id,
    title,
    category,
    description,
    brief,
    contribution,
    choices,
    detailsEdited,
    fitMode,
    imageId,
    imagePath,
    source,
  }));
}

function renderPortfolio() {
  const visibleItems = currentFilter === "All" ? portfolioItems : portfolioItems.filter((item) => item.category === currentFilter);

  portfolioGrid.innerHTML = visibleItems
    .map((item, index) => {
      const descriptionMarkup = item.description ? `<p>${safeText(item.description)}</p>` : "";
      const managementMarkup = ownerMode
        ? `
          <div class="portfolio-card-management">
            <button type="button" class="portfolio-action-btn" data-action="edit" data-id="${safeText(item.id)}">Edit</button>
            <button type="button" class="portfolio-action-btn delete" data-action="delete" data-id="${safeText(item.id)}">Delete</button>
          </div>
        `
        : "";

      const imageUrl = item.imageUrl || item.imagePath || "";
      return `
        <article class="portfolio-card" data-id="${safeText(item.id)}" style="--i:${index}" tabindex="0" aria-label="Open ${safeText(item.title)} preview">
          ${managementMarkup}
          <div class="thumb-wrap">
            ${imageUrl ? `<img src="${safeText(imageUrl)}" alt="${safeText(item.title)} thumbnail" loading="lazy" decoding="async" style="object-fit: ${VALID_FIT_MODES.has(item.fitMode) ? item.fitMode : "cover"};" />` : `<div class="portfolio-image-missing" role="img" aria-label="Image missing for ${safeText(item.title)}">Image unavailable</div>`}
          </div>
          <div class="portfolio-details">
            <span class="category-pill">${safeText(item.category)}</span>
            <h3>${safeText(item.title)}</h3>
            ${descriptionMarkup}
          </div>
        </article>
      `;
    })
    .join("") || `<p class="portfolio-empty">No thumbnails in this category yet.</p>`;

  renderFilters();
}

function toggleOwnerMode(nextValue) {
  ownerMode = typeof nextValue === "boolean" ? nextValue : !ownerMode;
  if (!writeStorageValue(OWNER_MODE_KEY, String(ownerMode))) {
    setPortfolioStatus("Owner mode preference could not be saved in this browser.", "error");
  }
  document.body.classList.toggle("owner-mode", ownerMode);
  updateHeroControls();
  // Visible only while owner mode is on (so the owner can exit); hidden for normal visitors.
  ownerToggle.hidden = !ownerMode;

  ownerToggle.textContent = ownerMode ? "Exit Owner Mode" : "Local Owner Mode";
  addThumbnailBtn.hidden = !ownerMode;
  ownerTools.hidden = !ownerMode;
  renderPortfolio();
}

async function updateRatioWarning(file) {
  const image = await createImageBitmap(file);
  const ratio = image.width / image.height;
  image.close();
  imageRatioWarning.hidden = Math.abs(ratio - 16 / 9) < 0.12;
}

function setSelectedImage(file) {
  if (!file) {
    selectionVersion += 1;
    saveBtn.disabled = isSavingPortfolioItem;
  }

  if (selectedPreviewUrl) {
    URL.revokeObjectURL(selectedPreviewUrl);
    selectedPreviewUrl = null;
  }

  if (!file) {
    currentSelectedFile = null;
    imagePreviewPanel.hidden = true;
    imagePreview.removeAttribute("src");
    imageRatioWarning.hidden = true;
    return;
  }

  currentSelectedFile = file;
  selectedPreviewUrl = URL.createObjectURL(file);
  imagePreview.src = selectedPreviewUrl;
  imagePreviewPanel.hidden = false;
}

async function validateImageFile(file) {
  if (!file) {
    return "Please choose an image first.";
  }

  const extension = (file.name || "").split(".").pop()?.toLowerCase();
  const filenameAllowsType = ["jpg", "jpeg", "png", "webp"].includes(extension || "");

  if (!ALLOWED_TYPES.includes(file.type) && !filenameAllowsType) {
    return "Unsupported file type. Please upload JPG, JPEG, PNG, or WEBP.";
  }

  if (!file.size) {
    return "The selected file is empty. Please choose another image.";
  }

  if (file.size > MAX_SIZE_BYTES) {
    return "Image is too large. Please upload a file that is 10 MB or smaller.";
  }

  try {
    await updateRatioWarning(file);
  } catch (error) {
    console.warn("The selected file could not be decoded as an image.", error);
    return "This file is not a valid JPG, PNG, or WEBP image.";
  }

  return "";
}

function setHeroSlotBusy(slot, isBusy) {
  const card = heroCards.get(slot);
  if (!card) return;

  card.querySelectorAll(".hero-card-controls button, .hero-image-input").forEach((control) => {
    control.disabled = isBusy;
  });
  if (isBusy) {
    heroBusySlots.add(slot);
  } else {
    heroBusySlots.delete(slot);
  }
}

async function saveHeroImage(slot, file) {
  if (!ownerMode || !Object.hasOwn(HERO_SLOTS, slot) || heroBusySlots.has(slot)) return;

  setHeroSlotBusy(slot, true);
  let newImageId = null;
  let newImageUrl = null;
  try {
    const validationError = await validateImageFile(file);
    if (validationError) {
      setPortfolioStatus(validationError, "error");
      return;
    }

    const hasRatioWarning = !imageRatioWarning.hidden;
    newImageId = await saveBlobToDatabase(file);
    newImageUrl = URL.createObjectURL(file);
    const previousImageId = heroSlots[slot];
    const previousImageUrl = heroObjectUrls.get(slot);
    const nextHeroSlots = { ...heroSlots, [slot]: newImageId };

    if (!writeStorageValue(HERO_STORAGE_KEY, JSON.stringify(nextHeroSlots))) {
      throw new Error("Hero image could not be saved because browser storage is unavailable.");
    }

    heroSlots = nextHeroSlots;
    heroObjectUrls.set(slot, newImageUrl);
    heroCards.get(slot).querySelector("img").src = newImageUrl;
    newImageUrl = null;

    if (previousImageUrl) URL.revokeObjectURL(previousImageUrl);

    let cleanupWarning = false;
    if (previousImageId) {
      try {
        await deleteBlobFromDatabase(previousImageId);
      } catch (error) {
        cleanupWarning = true;
        console.error(`Hero image changed, but the previous image for ${slot} could not be cleaned up.`, error);
      }
    }

    setPortfolioStatus(
      cleanupWarning
        ? `Hero image changed, but its previous image could not be cleaned up.${hasRatioWarning ? " This image is not close to 16:9 and will be cropped." : ""}`
        : hasRatioWarning
          ? "Hero image updated. This image is not close to 16:9 and will be cropped."
          : "Hero image updated successfully.",
      cleanupWarning ? "error" : hasRatioWarning ? "warning" : "success"
    );
  } catch (error) {
    console.error(`Unable to update hero image for ${slot}.`, error);
    if (newImageUrl) URL.revokeObjectURL(newImageUrl);
    if (newImageId) {
      try {
        await deleteBlobFromDatabase(newImageId);
      } catch (cleanupError) {
        console.error("Unable to clean up the new hero image after a failed update.", cleanupError);
      }
    }
    setPortfolioStatus(`Unable to update hero image: ${error.message || "browser storage failed."}`, "error");
  } finally {
    setHeroSlotBusy(slot, false);
  }
}

async function resetHeroImage(slot) {
  if (!ownerMode || !Object.hasOwn(HERO_SLOTS, slot) || heroBusySlots.has(slot)) return;

  setHeroSlotBusy(slot, true);
  try {
    const previousImageId = heroSlots[slot];
    const previousImageUrl = heroObjectUrls.get(slot);
    const nextHeroSlots = { ...heroSlots };
    delete nextHeroSlots[slot];

    if (!writeStorageValue(HERO_STORAGE_KEY, JSON.stringify(nextHeroSlots))) {
      throw new Error("Hero image could not be reset because browser storage is unavailable.");
    }

    heroSlots = nextHeroSlots;
    heroObjectUrls.delete(slot);
    heroCards.get(slot).querySelector("img").src = HERO_SLOTS[slot];
    if (previousImageUrl) URL.revokeObjectURL(previousImageUrl);

    if (previousImageId) {
      try {
        await deleteBlobFromDatabase(previousImageId);
      } catch (error) {
        console.error(`Hero image reset, but the previous image for ${slot} could not be cleaned up.`, error);
        setPortfolioStatus("Hero image reset, but its previous image could not be cleaned up.", "error");
        return;
      }
    }
    setPortfolioStatus("Hero image reset to its default.", "success");
  } catch (error) {
    console.error(`Unable to reset hero image for ${slot}.`, error);
    setPortfolioStatus(`Unable to reset hero image: ${error.message || "browser storage failed."}`, "error");
  } finally {
    setHeroSlotBusy(slot, false);
  }
}

async function handleSelectedFile(file) {
  const requestVersion = ++selectionVersion;
  saveBtn.disabled = true;

  try {
    const validationError = await validateImageFile(file);
    if (requestVersion !== selectionVersion) return;
    if (validationError) {
      setMessage(validationError, "error");
      return;
    }

    setSelectedImage(file);
    setMessage("Image ready to add.", "success");
  } catch (error) {
    console.error("Unable to preview the selected image.", error);
    setMessage("Unable to preview this image. Please choose another file.", "error");
  } finally {
    if (requestVersion === selectionVersion) {
      saveBtn.disabled = isSavingPortfolioItem;
    }
  }
}

function handlePasteImage(event) {
  const target = event.target;
  const targetTag = target && target.tagName ? target.tagName.toLowerCase() : "";

  if (
    targetTag === "input" ||
    targetTag === "textarea" ||
    target.isContentEditable ||
    saveBtn.disabled ||
    !modal.classList.contains("is-visible") ||
    !(target === uploadDropzone || uploadDropzone.contains(target))
  ) {
    return;
  }

  const items = event.clipboardData && event.clipboardData.items ? event.clipboardData.items : [];
  const file = Array.from(items).find((item) => item.kind === "file" && item.type.startsWith("image/"))?.getAsFile();

  if (!file) {
    setMessage("No image was found in the clipboard.", "error");
    return;
  }

  event.preventDefault();
  handleSelectedFile(file);
}

function openModal(itemId = null) {
  currentEditId = itemId;
  modal.classList.add("is-visible");
  modal.setAttribute("aria-hidden", "false");
  setMessage("");
  setPortfolioStatus("");
  setSelectedImage(null);
  fileInput.value = "";

  if (itemId) {
    const item = portfolioItems.find((entry) => entry.id === itemId);
    if (!item) {
      closeModal();
      setPortfolioStatus("The selected thumbnail could not be found.", "error");
      return;
    }

    modalTitle.textContent = "Edit Thumbnail";
    saveBtn.textContent = "Update Portfolio";
    titleInput.value = item.title;
    categoryInput.value = item.category;
    descriptionInput.value = item.description || "";
    briefInput.value = item.brief || "";
    contributionInput.value = item.contribution || "";
    choicesInput.value = item.choices || "";
    if (item.imageUrl) {
      imagePreview.src = item.imageUrl;
      imagePreviewPanel.hidden = false;
    } else {
      imagePreviewPanel.hidden = true;
    }
    const fitOption = document.querySelector(`input[name="fitMode"][value="${item.fitMode || "cover"}"]`);
    if (fitOption) fitOption.checked = true;
    imagePreview.style.objectFit = item.fitMode || "cover";
    imageRatioWarning.hidden = true;
  } else {
    modalTitle.textContent = "Add Thumbnail";
    saveBtn.textContent = "Add to Portfolio";
    titleInput.value = "";
    categoryInput.value = "";
    descriptionInput.value = "";
    briefInput.value = "";
    contributionInput.value = "";
    choicesInput.value = "";
    imagePreviewPanel.hidden = true;
    imagePreview.removeAttribute("src");
    currentSelectedFile = null;
    document.querySelector('input[name="fitMode"][value="cover"]').checked = true;
  }
}

function closeModal() {
  modal.classList.remove("is-visible");
  modal.setAttribute("aria-hidden", "true");
  currentEditId = null;
  setSelectedImage(null);
  fileInput.value = "";
  setMessage("");
  imagePreviewPanel.hidden = true;
  imagePreview.removeAttribute("src");
  imageRatioWarning.hidden = true;
}

function setModalBusy(isBusy) {
  modal.querySelectorAll("button, input, textarea").forEach((control) => {
    control.disabled = isBusy;
  });
  uploadDropzone.tabIndex = isBusy ? -1 : 0;
  uploadDropzone.setAttribute("aria-disabled", String(isBusy));
}

async function savePortfolioItem() {
  if (isSavingPortfolioItem) return;

  const title = titleInput.value.trim();
  const category = categoryInput.value.trim() || "Other";
  const description = descriptionInput.value.trim();
  const brief = briefInput.value.trim();
  const contribution = contributionInput.value.trim();
  const choices = choicesInput.value.trim();
  const fitMode = document.querySelector('input[name="fitMode"]:checked')?.value || "cover";

  if (!title) {
    setMessage("Thumbnail title is required.", "error");
    return;
  }

  isSavingPortfolioItem = true;
  setModalBusy(true);
  try {
    if (currentSelectedFile) {
      const validationError = await validateImageFile(currentSelectedFile);
      if (validationError) {
        setMessage(validationError, "error");
        return;
      }
    }

    if (!currentSelectedFile && !currentEditId) {
      setMessage("Please choose an image before saving.", "error");
      return;
    }

    if (!currentSelectedFile && currentEditId) {
      const currentItem = portfolioItems.find((entry) => entry.id === currentEditId);
      if (!currentItem || !currentItem.imageUrl) {
        setMessage("Please add or replace the image before saving.", "error");
        return;
      }
    }

    if (currentEditId) {
      const itemIndex = portfolioItems.findIndex((entry) => entry.id === currentEditId);
      if (itemIndex === -1) {
        throw new Error("The selected thumbnail could not be found.");
      }

      const originalItem = portfolioItems[itemIndex];
      const itemUpdate = { ...originalItem, title, category, description, brief, contribution, choices, detailsEdited: true, fitMode };
      let replacementImageId = null;

      if (currentSelectedFile) {
        replacementImageId = await saveBlobToDatabase(currentSelectedFile);
        itemUpdate.imageId = replacementImageId;
        itemUpdate.imagePath = "";
        itemUpdate.imageUrl = selectedPreviewUrl;
      }

      portfolioItems[itemIndex] = itemUpdate;
      try {
        if (!saveStoredItems(getPortfolioMeta())) {
          throw new Error("The portfolio could not be updated because browser storage is unavailable.");
        }
      } catch (error) {
        portfolioItems[itemIndex] = originalItem;
        if (replacementImageId) await deleteBlobFromDatabase(replacementImageId);
        throw error;
      }

      let cleanupWarning = false;
      if (originalItem.imageId && replacementImageId) {
        try {
          await deleteBlobFromDatabase(originalItem.imageId);
        } catch (error) {
          cleanupWarning = true;
          console.error("Thumbnail updated, but the previous image could not be cleaned up.", error);
        }
      }
      if (originalItem.imageUrl && originalItem.imageUrl.startsWith("blob:")) {
        URL.revokeObjectURL(originalItem.imageUrl);
      }
      selectedPreviewUrl = null;
      currentSelectedFile = null;
      currentFilter = "All";
      renderPortfolio();
      closeModal();
      setPortfolioStatus(
        cleanupWarning
          ? "Thumbnail updated, but the previous image could not be cleaned up."
          : "Thumbnail updated successfully.",
        cleanupWarning ? "error" : "success"
      );
      return;
    }

    const imageId = await saveBlobToDatabase(currentSelectedFile);
    const newItem = {
      id: createId(),
      title,
      category,
      description,
      brief,
      contribution,
      choices,
      detailsEdited: true,
      fitMode,
      imageId,
      imagePath: "",
      imageUrl: selectedPreviewUrl,
      source: "custom",
    };

    portfolioItems.unshift(newItem);
    try {
      if (!saveStoredItems(getPortfolioMeta())) {
        throw new Error("The portfolio could not be saved because browser storage is unavailable.");
      }
    } catch (error) {
      portfolioItems.shift();
      await deleteBlobFromDatabase(imageId);
      throw error;
    }
    selectedPreviewUrl = null;
    currentSelectedFile = null;
    currentFilter = "All";
    renderPortfolio();
    closeModal();
    setPortfolioStatus("Thumbnail added to your portfolio.", "success");
  } catch (error) {
    console.error(error);
    setMessage(`Unable to save thumbnail: ${error.message || "browser storage failed."}`, "error");
  } finally {
    isSavingPortfolioItem = false;
    setModalBusy(false);
  }
}

async function deletePortfolioItem(itemId) {
  const item = portfolioItems.find((entry) => entry.id === itemId);
  if (!item) return;

  const confirmed = window.confirm(`Delete "${item.title}" from your portfolio?`);
  if (!confirmed) return;

  const previousItems = portfolioItems;
  portfolioItems = portfolioItems.filter((entry) => entry.id !== itemId);
  try {
    if (!saveStoredItems(getPortfolioMeta())) {
      throw new Error("Unable to delete thumbnail because browser storage could not be updated.");
    }
  } catch (error) {
    portfolioItems = previousItems;
    console.error(error);
    setPortfolioStatus("Unable to delete thumbnail because browser storage could not be updated.", "error");
    return;
  }

  if (item.imageUrl && item.imageUrl.startsWith("blob:")) {
    URL.revokeObjectURL(item.imageUrl);
  }
  if (item.imageId) {
    try {
      await deleteBlobFromDatabase(item.imageId);
    } catch (error) {
      console.error("Thumbnail metadata was deleted, but its stored image could not be cleaned up.", error);
      setPortfolioStatus("Thumbnail deleted, but its stored image could not be cleaned up.", "error");
      renderPortfolio();
      return;
    }
  }
  renderPortfolio();
  setPortfolioStatus("Thumbnail deleted.", "success");
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error("Unable to convert blob to data URL."));
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToValidatedImageBlob(dataUrl, label) {
  const imageMatch = typeof dataUrl === "string"
    ? dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+=*)$/)
    : null;
  if (!imageMatch) throw new Error(`Image data is missing or invalid for "${label}".`);

  const response = await fetch(dataUrl);
  if (!response.ok) throw new Error(`Unable to read the image for "${label}".`);
  const blob = await response.blob();
  if (!ALLOWED_TYPES.includes(blob.type) || !blob.size || blob.size > MAX_SIZE_BYTES) {
    throw new Error(`The image for "${label}" must be JPG, PNG, or WEBP and 10 MB or smaller.`);
  }

  const decodedImage = await createImageBitmap(blob);
  const hasRatioWarning = Math.abs(decodedImage.width / decodedImage.height - 16 / 9) >= 0.12;
  decodedImage.close();
  return { blob, hasRatioWarning };
}

async function exportPortfolioBackup() {
  if (isExportingPortfolio) return;
  isExportingPortfolio = true;
  exportBtn.disabled = true;

  try {
    const itemsToExport = await Promise.all(
      portfolioItems.map(async (item) => {
        let blob;

        if (item.imageId) {
          blob = await readBlobFromDatabase(item.imageId);
        } else if (item.imagePath) {
          const response = await fetch(item.imagePath);
          if (!response.ok) throw new Error(`Unable to load ${item.title}'s image for export.`);
          blob = await response.blob();
        }

        if (!blob) throw new Error(`Image data is missing for "${item.title}".`);
        return {
          title: item.title,
          category: item.category,
          description: item.description || "",
          brief: item.brief || "",
          contribution: item.contribution || "",
          choices: item.choices || "",
          fitMode: VALID_FIT_MODES.has(item.fitMode) ? item.fitMode : "cover",
          imageDataUrl: await blobToDataUrl(blob),
        };
      })
    );

    const heroImagesToExport = {};
    for (const [slot, defaultPath] of Object.entries(HERO_SLOTS)) {
      const savedImageId = heroSlots[slot];
      let blob = savedImageId ? await readBlobFromDatabase(savedImageId) : null;
      if (!blob) {
        const response = await fetch(defaultPath);
        if (!response.ok) throw new Error(`Unable to load the default image for hero ${slot}.`);
        blob = await response.blob();
      }
      heroImagesToExport[slot] = await blobToDataUrl(blob);
    }

    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      items: itemsToExport,
      heroSlots: heroImagesToExport,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "portfolio-backup.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setPortfolioStatus("Portfolio backup exported successfully.", "success");
  } catch (error) {
    console.error("Unable to export the portfolio backup.", error);
    setPortfolioStatus(`Unable to export backup: ${error.message || "browser storage failed."}`, "error");
  } finally {
    isExportingPortfolio = false;
    exportBtn.disabled = false;
  }
}

async function importPortfolioBackup(event) {
  const [file] = event.target.files || [];
  if (!file) return;

  const stagedImageIds = [];
  const stagedObjectUrls = [];
  let importedHeroSlots = null;
  const importedHeroObjectUrls = new Map();
  let hasHeroRatioWarning = false;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.items)) {
      throw new Error("This is not a supported portfolio backup.");
    }
    const incomingItems = parsed.items;

    const importedMeta = [];

    for (const item of incomingItems) {
      if (!item || typeof item !== "object") throw new Error("The backup contains an invalid portfolio item.");
      const title = typeof item.title === "string" ? item.title.trim() : "";
      const category = typeof item.category === "string" ? item.category.trim() : "";
      const description = typeof item.description === "string" ? item.description.trim() : "";
      const brief = typeof item.brief === "string" ? item.brief.trim() : "";
      const contribution = typeof item.contribution === "string" ? item.contribution.trim() : "";
      const choices = typeof item.choices === "string" ? item.choices.trim() : "";

      if (!title || title.length > 90 || !category || category.length > 32 || description.length > 1000 || brief.length > 400 || contribution.length > 400 || choices.length > 400) {
        throw new Error("The backup contains invalid or oversized text fields.");
      }

      const { blob: imageBlob } = await dataUrlToValidatedImageBlob(item.imageDataUrl, title);

      const imageId = await saveBlobToDatabase(imageBlob);
      stagedImageIds.push(imageId);
      const imageUrl = URL.createObjectURL(imageBlob);
      stagedObjectUrls.push(imageUrl);
      importedMeta.push({
        id: createId(),
        title,
        category,
        description,
        brief,
        contribution,
        choices,
        detailsEdited: true,
        fitMode: VALID_FIT_MODES.has(item.fitMode) ? item.fitMode : "cover",
        imageId,
        imagePath: "",
        imageUrl,
        source: "custom",
      });
    }

    if (Object.hasOwn(parsed, "heroSlots")) {
      if (!parsed.heroSlots || typeof parsed.heroSlots !== "object" || Array.isArray(parsed.heroSlots)) {
        throw new Error("The backup contains invalid hero image data.");
      }

      importedHeroSlots = {};
      for (const [slot, dataUrl] of Object.entries(parsed.heroSlots)) {
        if (!Object.hasOwn(HERO_SLOTS, slot)) {
          throw new Error("The backup contains an unsupported hero image slot.");
        }
        const { blob, hasRatioWarning } = await dataUrlToValidatedImageBlob(dataUrl, `hero ${slot}`);
        hasHeroRatioWarning ||= hasRatioWarning;
        const imageId = await saveBlobToDatabase(blob);
        stagedImageIds.push(imageId);
        const imageUrl = URL.createObjectURL(blob);
        stagedObjectUrls.push(imageUrl);
        importedHeroSlots[slot] = imageId;
        importedHeroObjectUrls.set(slot, imageUrl);
      }
    }

    if (!window.confirm(`Replace your current ${portfolioItems.length}-item portfolio${importedHeroSlots === null ? "" : " and hero images"} with ${importedMeta.length} imported items?`)) {
      for (const imageId of stagedImageIds) await deleteBlobFromDatabase(imageId);
      for (const objectUrl of stagedObjectUrls) URL.revokeObjectURL(objectUrl);
      return;
    }

    const previousItems = portfolioItems;
    const previousHeroSlots = heroSlots;
    const previousPortfolioMetadata = JSON.stringify(getPortfolioMeta(previousItems));
    if (!saveStoredItems(getPortfolioMeta(importedMeta))) {
      throw new Error("The imported portfolio could not be stored because browser storage is unavailable.");
    }
    if (importedHeroSlots !== null && !writeStorageValue(HERO_STORAGE_KEY, JSON.stringify(importedHeroSlots))) {
      if (!writeStorageValue(STORAGE_KEY, previousPortfolioMetadata)) {
        console.error("Unable to restore the previous portfolio metadata after a failed hero import.");
      }
      throw new Error("Hero images could not be imported because browser storage is unavailable.");
    }

    portfolioItems = importedMeta;
    currentFilter = "All";
    previousItems.forEach((item) => {
      if (item.imageUrl && item.imageUrl.startsWith("blob:")) URL.revokeObjectURL(item.imageUrl);
    });
    for (const item of previousItems) {
      if (item.imageId) {
        try {
          await deleteBlobFromDatabase(item.imageId);
        } catch (error) {
          console.error("Imported portfolio, but an old image could not be cleaned up.", error);
        }
      }
    }
    if (importedHeroSlots !== null) {
      heroSlots = importedHeroSlots;
      for (const slot of Object.keys(HERO_SLOTS)) {
        const oldImageId = previousHeroSlots[slot];
        const oldImageUrl = heroObjectUrls.get(slot);
        const newImageUrl = importedHeroObjectUrls.get(slot);

        if (oldImageUrl) URL.revokeObjectURL(oldImageUrl);
        if (newImageUrl) {
          heroObjectUrls.set(slot, newImageUrl);
        } else {
          heroObjectUrls.delete(slot);
        }
        heroCards.get(slot).querySelector("img").src = newImageUrl || HERO_SLOTS[slot];

        if (oldImageId) {
          try {
            await deleteBlobFromDatabase(oldImageId);
          } catch (error) {
            console.error(`Imported backup, but the previous hero image for ${slot} could not be cleaned up.`, error);
          }
        }
      }
    }
    stagedObjectUrls.length = 0;
    stagedImageIds.length = 0;
    renderPortfolio();
    setPortfolioStatus(
      hasHeroRatioWarning
        ? "Portfolio backup imported. A hero image is not close to 16:9 and will be cropped."
        : "Portfolio backup imported successfully.",
      hasHeroRatioWarning ? "warning" : "success"
    );
  } catch (error) {
    console.error(error);
    for (const imageId of stagedImageIds) {
      try {
        await deleteBlobFromDatabase(imageId);
      } catch (cleanupError) {
        console.error("Unable to clean up a staged backup image.", cleanupError);
      }
    }
    for (const objectUrl of stagedObjectUrls) URL.revokeObjectURL(objectUrl);
    setPortfolioStatus(`Unable to import backup: ${error.message || "the file is invalid."}`, "error");
  } finally {
    importInput.value = "";
  }
}

function renderLightboxDetails(item) {
  if (!lightboxDetails) return;
  const rows = [
    ["Brief", item.brief],
    ["What I did", item.contribution],
    ["Design choices", item.choices],
  ].filter(([, value]) => value);
  lightboxDetails.replaceChildren();
  rows.forEach(([label, value]) => {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    term.textContent = label;
    const desc = document.createElement("dd");
    desc.textContent = value;
    row.append(term, desc);
    lightboxDetails.appendChild(row);
  });
  lightboxDetails.hidden = rows.length === 0;
}

function openPortfolioLightbox(item) {
  const visibleItems = currentFilter === "All" ? portfolioItems : portfolioItems.filter((entry) => entry.category === currentFilter);
  const items = visibleItems
    .filter((entry) => entry.imageUrl || entry.imagePath)
    .map((entry) => ({
      id: entry.id,
      src: entry.imageUrl || entry.imagePath,
      alt: `${entry.title} thumbnail`,
      title: entry.title,
      category: entry.category,
      description: entry.description || "",
      brief: entry.brief || "",
      contribution: entry.contribution || "",
      choices: entry.choices || "",
    }));
  const index = items.findIndex((entry) => entry.id === item.id);
  if (index === -1) return false;

  const opener = [...portfolioGrid.querySelectorAll(".portfolio-card")].find((card) => card.dataset.id === item.id) || null;
  return openLightbox(items, index, opener);
}

function openPortfolioPreview(item) {
  if (openPortfolioLightbox(item)) return;
  openPortfolioFallbackPreview(item);
}

function openPortfolioFallbackPreview(item) {
  const viewer = document.createElement("div");
  viewer.className = "portfolio-modal is-visible";
  viewer.setAttribute("role", "dialog");
  viewer.setAttribute("aria-modal", "true");
  viewer.setAttribute("aria-label", `${item.title} preview`);
  const imageUrl = item.imageUrl || item.imagePath || "";
  const fitMode = VALID_FIT_MODES.has(item.fitMode) ? item.fitMode : "cover";
  viewer.innerHTML = `
    <div class="portfolio-modal-panel">
      <button type="button" class="portfolio-modal-close" aria-label="Close preview">×</button>
      <div class="portfolio-modal-header">
        <span class="eyebrow">Selected Work</span>
        <h3>${safeText(item.title)}</h3>
      </div>
      <div class="portfolio-modal-body">
        ${imageUrl ? `<div class="image-preview-panel"><div class="image-preview-frame"><img src="${safeText(imageUrl)}" alt="${safeText(item.title)}" style="object-fit: ${fitMode};" /></div></div>` : `<p class="portfolio-image-missing">Image unavailable</p>`}
        <div class="field-group">
          <label>Category</label>
          <div class="portfolio-readout">${safeText(item.category)}</div>
        </div>
        <div class="field-group">
          <label>Description</label>
          <div class="portfolio-readout">${safeText(item.description || "No description provided.")}</div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(viewer);

  const closeButton = viewer.querySelector(".portfolio-modal-close");
  const closeViewer = () => {
    document.removeEventListener("keydown", handleViewerKeydown);
    viewer.remove();
  };
  const handleViewerKeydown = (event) => {
    if (event.key === "Escape") closeViewer();
  };

  closeButton.addEventListener("click", closeViewer);
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) closeViewer();
  });
  document.addEventListener("keydown", handleViewerKeydown);
  closeButton.focus();
}

let filterSwitchTimer = null;

function animatePortfolioSwitch() {
  window.clearTimeout(filterSwitchTimer);
  filterContainer.querySelectorAll(".filter-btn").forEach((filterButton) => {
    filterButton.classList.toggle("active", filterButton.dataset.filter === currentFilter);
  });

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !portfolioGrid.children.length) {
    portfolioGrid.classList.remove("is-switching");
    renderPortfolio();
    return;
  }

  portfolioGrid.classList.add("is-switching");
  filterSwitchTimer = window.setTimeout(() => {
    renderPortfolio();
    portfolioGrid.classList.remove("is-switching");
  }, 160);
}

filterContainer.addEventListener("click", (event) => {
  const button = event.target.closest(".filter-btn");
  if (!button || button.dataset.filter === currentFilter) return;

  currentFilter = button.dataset.filter;
  animatePortfolioSwitch();
});

portfolioGrid.addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-action]");
  if (actionButton) {
    const action = actionButton.dataset.action;
    const itemId = actionButton.dataset.id;

    if (action === "edit") {
      openModal(itemId);
      return;
    }

    if (action === "delete") {
      deletePortfolioItem(itemId);
      return;
    }
  }

  const card = event.target.closest(".portfolio-card");
  if (!card) return;

  const item = portfolioItems.find((entry) => entry.id === card.dataset.id);
  if (!item) return;
  openPortfolioPreview(item);
});

portfolioGrid.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  if (event.target !== event.currentTarget && event.target.closest("button, a, input, textarea, select")) return;
  const card = event.target.closest(".portfolio-card");
  if (!card) return;
  event.preventDefault();

  const item = portfolioItems.find((entry) => entry.id === card.dataset.id);
  if (!item) return;
  openPortfolioPreview(item);
});

ownerToggle.addEventListener("click", () => toggleOwnerMode());
addThumbnailBtn.addEventListener("click", () => openModal());
closeModalBtn.addEventListener("click", closeModal);
modal.addEventListener("click", (event) => {
  if (event.target === modal && !isSavingPortfolioItem) closeModal();
});
fileInput.addEventListener("change", (event) => {
  const [file] = event.target.files || [];
  if (!file) return;
  handleSelectedFile(file).finally(() => {
    fileInput.value = "";
  });
});
replaceImageBtn.addEventListener("click", () => fileInput.click());
removeImageBtn.addEventListener("click", () => {
  setSelectedImage(null);
  setMessage("Selected image removed.", "success");
});

uploadDropzone.addEventListener("click", () => fileInput.click());
uploadDropzone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    fileInput.click();
  }
});
uploadDropzone.addEventListener("dragover", (event) => {
  event.preventDefault();
  uploadDropzone.classList.add("dragging");
});
uploadDropzone.addEventListener("dragleave", () => {
  uploadDropzone.classList.remove("dragging");
});
uploadDropzone.addEventListener("drop", (event) => {
  event.preventDefault();
  uploadDropzone.classList.remove("dragging");
  const [file] = event.dataTransfer.files || [];
  handleSelectedFile(file);
});
window.addEventListener("paste", (event) => {
  const activeTag = document.activeElement && document.activeElement.tagName ? document.activeElement.tagName.toLowerCase() : "";
  if (
    activeTag === "input" ||
    activeTag === "textarea" ||
    document.activeElement?.isContentEditable
  ) return;
  if (document.activeElement === uploadDropzone || uploadDropzone.contains(document.activeElement)) {
    handlePasteImage(event);
  }
});
document.querySelectorAll('input[name="fitMode"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    if (imagePreview.src) {
      imagePreview.style.objectFit = radio.value;
    }
  });
});

saveBtn.addEventListener("click", savePortfolioItem);
exportBtn.addEventListener("click", exportPortfolioBackup);
importBtn.addEventListener("click", () => importInput.click());
importInput.addEventListener("change", importPortfolioBackup);

const heroLightbox = document.getElementById("hero-lightbox");
const heroLightboxImg = document.getElementById("hero-lightbox-img");
const heroLightboxClose = document.getElementById("hero-lightbox-close");
const lightboxPrev = document.getElementById("lightbox-prev");
const lightboxNext = document.getElementById("lightbox-next");
const lightboxYtToggle = document.getElementById("lightbox-yt-toggle");
const lightboxCaption = document.getElementById("lightbox-caption");
const lightboxCategory = document.getElementById("lightbox-category");
const lightboxTitle = document.getElementById("lightbox-title");
const lightboxDesc = document.getElementById("lightbox-desc");
const lightboxDetails = document.getElementById("lightbox-details");
const lightboxCounter = document.getElementById("lightbox-counter");
const ytPreview = document.getElementById("yt-preview");
const ytThemeToggle = document.getElementById("yt-theme-toggle");
const ytThumbImgs = document.querySelectorAll("[data-yt-thumb]");
let heroLightboxOpener = null;
let lightboxItems = [];
let lightboxIndex = 0;
let lightboxTouchStart = null;

function showLightboxItem(index) {
  const total = lightboxItems.length;
  if (!total) return;

  lightboxIndex = (index + total) % total;
  const item = lightboxItems[lightboxIndex];

  heroLightboxImg.src = item.src;
  heroLightboxImg.alt = item.alt || "Thumbnail preview";
  heroLightboxImg.classList.remove("is-swapping");
  void heroLightboxImg.offsetWidth;
  heroLightboxImg.classList.add("is-swapping");
  ytThumbImgs.forEach((thumb) => {
    thumb.src = item.src;
  });

  const hasCaption = Boolean(item.title);
  heroLightbox.classList.toggle("has-caption", hasCaption);
  lightboxCaption.hidden = !hasCaption;
  if (hasCaption) {
    lightboxCategory.textContent = item.category || "";
    lightboxCategory.hidden = !item.category;
    lightboxTitle.textContent = item.title;
    lightboxDesc.textContent = item.description || "";
    lightboxDesc.hidden = !item.description;
    renderLightboxDetails(item);
  }

  const hasMany = total > 1;
  lightboxPrev.hidden = !hasMany;
  lightboxNext.hidden = !hasMany;
  lightboxCounter.hidden = !hasMany;
  lightboxCounter.textContent = `${lightboxIndex + 1} / ${total}`;
}

function setLightboxYoutubeMode(isOn) {
  heroLightbox.classList.toggle("is-yt", isOn);
  lightboxYtToggle.setAttribute("aria-pressed", String(isOn));
  lightboxYtToggle.textContent = isOn ? "Back to full size" : "See it on YouTube";
}

function openLightbox(items, index, opener) {
  if (!heroLightbox || !items.length) return false;

  lightboxItems = items;
  heroLightboxOpener = opener || null;
  setLightboxYoutubeMode(false);
  showLightboxItem(index);
  heroLightbox.classList.add("is-visible");
  heroLightbox.setAttribute("aria-hidden", "false");
  document.body.classList.add("lightbox-open");
  heroLightboxClose.focus();
  return true;
}

function openHeroLightbox(card) {
  const entries = [...heroCards.values()]
    .map((heroCard) => ({ card: heroCard, image: heroCard.querySelector("img") }))
    .filter((entry) => entry.image && entry.image.src);
  const index = entries.findIndex((entry) => entry.card === card);
  if (index === -1) return;

  openLightbox(
    entries.map((entry) => ({ src: entry.image.currentSrc || entry.image.src, alt: entry.image.alt })),
    index,
    card
  );
}

function closeHeroLightbox() {
  if (!heroLightbox || !heroLightbox.classList.contains("is-visible")) return;
  heroLightbox.classList.remove("is-visible");
  heroLightbox.setAttribute("aria-hidden", "true");
  document.body.classList.remove("lightbox-open");

  const opener = heroLightboxOpener;
  heroLightboxOpener = null;
  if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
}

if (heroLightbox) {
  heroLightbox.addEventListener("click", (event) => {
    if (event.target === heroLightbox) closeHeroLightbox();
  });
  heroLightboxClose.addEventListener("click", closeHeroLightbox);
  lightboxPrev.addEventListener("click", () => showLightboxItem(lightboxIndex - 1));
  lightboxNext.addEventListener("click", () => showLightboxItem(lightboxIndex + 1));
  lightboxYtToggle.addEventListener("click", () => {
    setLightboxYoutubeMode(!heroLightbox.classList.contains("is-yt"));
  });
  ytThemeToggle.addEventListener("click", () => {
    const isLight = ytPreview.classList.toggle("is-light");
    ytThemeToggle.textContent = isLight ? "Dark mode" : "Light mode";
  });

  heroLightbox.addEventListener("touchstart", (event) => {
    const touch = event.changedTouches[0];
    lightboxTouchStart = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
  }, { passive: true });
  heroLightbox.addEventListener("touchend", (event) => {
    if (!lightboxTouchStart) return;
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - lightboxTouchStart.x;
    const deltaY = touch.clientY - lightboxTouchStart.y;
    lightboxTouchStart = null;
    if (lightboxItems.length > 1 && Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
      showLightboxItem(lightboxIndex + (deltaX < 0 ? 1 : -1));
    }
  }, { passive: true });

  document.addEventListener("keydown", (event) => {
    if (!heroLightbox.classList.contains("is-visible")) return;

    if (event.key === "Escape") {
      closeHeroLightbox();
    } else if (event.key === "ArrowLeft" && lightboxItems.length > 1) {
      showLightboxItem(lightboxIndex - 1);
    } else if (event.key === "ArrowRight" && lightboxItems.length > 1) {
      showLightboxItem(lightboxIndex + 1);
    } else if (event.key === "Tab") {
      const focusable = [lightboxYtToggle, heroLightboxClose, lightboxPrev, lightboxNext, ytThemeToggle]
        .filter((control) => !control.hidden && control.getClientRects().length > 0);
      if (!focusable.length) return;
      event.preventDefault();
      const current = focusable.indexOf(document.activeElement);
      const step = event.shiftKey ? -1 : 1;
      const next = current === -1 ? 0 : (current + step + focusable.length) % focusable.length;
      focusable[next].focus();
    }
  });
}

// Stop the loading shimmer on a portfolio thumbnail once its image has loaded (or failed).
["load", "error"].forEach((eventName) => {
  portfolioGrid.addEventListener(eventName, (event) => {
    if (!event.target || event.target.tagName !== "IMG") return;
    const wrap = event.target.closest(".thumb-wrap");
    if (wrap) wrap.classList.add("is-loaded");
  }, true);
});

// Mouse parallax on the hero cards (desktop with a mouse only).
(function setupHeroParallax() {
  const visual = document.querySelector(".hero-visual");
  const stack = document.querySelector(".visual-stack");
  if (!visual || !stack) return;

  const canHover = window.matchMedia("(hover: hover) and (min-width: 981px)");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame = null;

  visual.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || !canHover.matches || reduceMotion.matches || frame) return;
    const pointerX = event.clientX;
    const pointerY = event.clientY;
    frame = window.requestAnimationFrame(() => {
      frame = null;
      const rect = visual.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      stack.style.setProperty("--px", String(((pointerX - rect.left) / rect.width) * 2 - 1));
      stack.style.setProperty("--py", String(((pointerY - rect.top) / rect.height) * 2 - 1));
    });
  });
  visual.addEventListener("pointerleave", () => {
    stack.style.setProperty("--px", "0");
    stack.style.setProperty("--py", "0");
  });
})();

// Draw the line between the process steps once, when the section scrolls into view.
(function setupProcessLine() {
  const grid = document.querySelector(".process-grid");
  if (!grid) return;
  if (!("IntersectionObserver" in window)) {
    grid.classList.add("is-drawn");
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    grid.classList.add("is-drawn");
    observer.disconnect();
  }, { threshold: 0.35 });
  observer.observe(grid);
})();

heroCards.forEach((card, slot) => {
  const fileInput = card.querySelector(".hero-image-input");
  card.tabIndex = 0;
  card.setAttribute("aria-label", "View full size image");
  card.addEventListener("keydown", (event) => {
    if (event.target !== card || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    openHeroLightbox(card);
  });

  card.addEventListener("click", (event) => {
    if (!event.target.closest(".hero-card-controls")) {
      openHeroLightbox(card);
      return;
    }
    const actionButton = event.target.closest("[data-hero-action]");
    if (!actionButton || !ownerMode) return;
    event.stopPropagation();

    if (actionButton.dataset.heroAction === "change" && !heroBusySlots.has(slot)) {
      fileInput.click();
    } else if (actionButton.dataset.heroAction === "reset") {
      resetHeroImage(slot);
    }
  });

  fileInput.addEventListener("change", (event) => {
    const [file] = event.target.files || [];
    if (!file) return;
    saveHeroImage(slot, file).finally(() => {
      fileInput.value = "";
    });
  });

  card.addEventListener("dragover", (event) => {
    if (!ownerMode || heroBusySlots.has(slot)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
    card.classList.add("drag-over");
  });
  card.addEventListener("dragleave", (event) => {
    if (!card.contains(event.relatedTarget)) card.classList.remove("drag-over");
  });
  card.addEventListener("drop", (event) => {
    card.classList.remove("drag-over");
    if (!ownerMode || heroBusySlots.has(slot)) return;
    event.preventDefault();
    const [file] = event.dataTransfer.files || [];
    if (!file) {
      setPortfolioStatus("Drop a JPG, PNG, or WEBP image onto a hero card.", "error");
      return;
    }
    saveHeroImage(slot, file);
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modal.classList.contains("is-visible") && !isSavingPortfolioItem) {
    closeModal();
  }

  if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "m") {
    toggleOwnerMode(true);
  }
});

if (sectionHeading) {
  sectionHeading.addEventListener("dblclick", () => {
    if (!ownerMode) {
      toggleOwnerMode(true);
    }
  });
}

navToggle.addEventListener("click", () => {
  const isExpanded = navToggle.getAttribute("aria-expanded") === "true";
  navToggle.setAttribute("aria-expanded", String(!isExpanded));
  mainNav.classList.toggle("is-open", !isExpanded);
});

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    mainNav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  });
});

const sections = sectionIds
  .map((id) => document.querySelector(id))
  .filter(Boolean);

const sectionObserver = new IntersectionObserver(
  (entries) => {
    const visibleEntry = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

    if (!visibleEntry) return;

    const activeId = `#${visibleEntry.target.id}`;

    navLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === activeId;
      link.classList.toggle("active", isActive);
    });
  },
  {
    threshold: [0.2, 0.45, 0.7],
    rootMargin: "-10% 0px -45% 0px",
  }
);

sections.forEach((section) => sectionObserver.observe(section));

(async function init() {
  document.body.classList.toggle("owner-mode", ownerMode);
  updateHeroControls();
  ownerToggle.hidden = !ownerMode;
  ownerToggle.textContent = ownerMode ? "Exit Owner Mode" : "Local Owner Mode";
  addThumbnailBtn.hidden = !ownerMode;
  ownerTools.hidden = !ownerMode;

  try {
    await hydratePortfolio();
  } catch (error) {
    console.error("Unable to initialize the portfolio manager.", error);
    portfolioItems = DEFAULT_PORTFOLIO.map((item) => ({ ...item, imageUrl: item.imagePath }));
    renderPortfolio();
    setPortfolioStatus("Browser storage could not be opened. Existing local edits may not be available.", "error");
  }
  await hydrateHeroImages();
})();

/* ===== Site enhancements: header, reveal, contact form, toast ===== */
const topbar = document.querySelector(".topbar");
const progressBar = document.getElementById("scroll-progress");
const backToTop = document.getElementById("back-to-top");
const toastEl = document.getElementById("toast");
const contactForm = document.getElementById("contact-form");
const contactStatus = document.getElementById("contact-status");
const emailLink = document.getElementById("email-link");
const copyEmailBtn = document.getElementById("copy-email-btn");
const contactMessage = document.getElementById("contact-message");
// The email address is read from the "Email Me" button in index.html (single place to change it).
const CONTACT_EMAIL = ((emailLink && emailLink.getAttribute("href")) || "").replace(/^mailto:/i, "").split("?")[0];
let toastTimer = null;
let scrollTicking = false;

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove("is-visible"), 2600);
}

function onScrollFrame() {
  scrollTicking = false;
  const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

  if (topbar) topbar.classList.toggle("is-scrolled", scrollTop > 12);
  if (progressBar) progressBar.style.transform = `scaleX(${maxScroll > 0 ? Math.min(scrollTop / maxScroll, 1) : 0})`;
  if (backToTop) backToTop.classList.toggle("is-visible", scrollTop > 600);

  // The contact section is short, so the scroll-spy never reaches it; highlight it at page bottom.
  if (maxScroll > 0 && scrollTop >= maxScroll - 4) {
    navLinks.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === "#contact"));
  }
}

function requestScrollFrame() {
  if (scrollTicking) return;
  scrollTicking = true;
  window.requestAnimationFrame(onScrollFrame);
}

window.addEventListener("scroll", requestScrollFrame, { passive: true });
window.addEventListener("resize", requestScrollFrame);
onScrollFrame();

if (backToTop) {
  backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

(function setupRevealOnScroll() {
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const targets = document.querySelectorAll(
    ".section-heading, .service-card, .process-step, .about-copy-block, .info-panel, .faq-item, .portfolio-cta, .contact-panel"
  );
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        revealObserver.unobserve(el);
        el.classList.add("is-visible");
        // Remove the helper classes after the animation so hover effects work normally.
        window.setTimeout(() => el.classList.remove("reveal", "is-visible"), 1100);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
  );

  targets.forEach((el) => {
    const siblingIndex = Array.prototype.indexOf.call(el.parentElement.children, el);
    el.style.setProperty("--d", `${Math.min(siblingIndex, 4) * 0.08}s`);
    el.classList.add("reveal");
    revealObserver.observe(el);
  });
})();

document.addEventListener("pointermove", (event) => {
  const card = event.target.closest ? event.target.closest(".service-card, .process-step") : null;
  if (!card) return;
  const rect = card.getBoundingClientRect();
  card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  card.style.setProperty("--my", `${event.clientY - rect.top}px`);
});

document.addEventListener("click", (event) => {
  if (!mainNav.classList.contains("is-open") || event.target.closest(".topbar-inner")) return;
  mainNav.classList.remove("is-open");
  navToggle.setAttribute("aria-expanded", "false");
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !mainNav.classList.contains("is-open")) return;
  mainNav.classList.remove("is-open");
  navToggle.setAttribute("aria-expanded", "false");
});

document.querySelectorAll("[data-service]").forEach((link) => {
  link.addEventListener("click", () => {
    if (!contactMessage || contactMessage.value.trim()) return;
    contactMessage.value = `Hi Anish, I'm interested in ${link.dataset.service}. `;
  });
});

function setContactStatus(message, type = "") {
  if (!contactStatus) return;
  contactStatus.textContent = message;
  contactStatus.className = "portfolio-message" + (type ? ` ${type}` : "");
}

if (copyEmailBtn) {
  copyEmailBtn.addEventListener("click", async () => {
    if (!CONTACT_EMAIL) return;
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      showToast("Email address copied");
    } catch (error) {
      window.prompt("Copy this email address:", CONTACT_EMAIL);
    }
  });
}

if (contactForm) {
  const getField = (name) => contactForm.querySelector(`[name="${name}"]`);

  contactForm.addEventListener("input", (event) => {
    if (event.target.classList) event.target.classList.remove("invalid");
  });

  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = getField("name").value.trim();
    const email = getField("email").value.trim();
    const channel = getField("channel").value.trim();
    const message = getField("message").value.trim();

    contactForm.querySelectorAll(".invalid").forEach((field) => field.classList.remove("invalid"));
    const invalidFields = [];
    if (!name) invalidFields.push("name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalidFields.push("email");
    if (message.length < 10) invalidFields.push("message");

    if (invalidFields.length) {
      invalidFields.forEach((fieldName) => getField(fieldName).classList.add("invalid"));
      getField(invalidFields[0]).focus();
      setContactStatus("Please add your name, a valid email, and a message of at least 10 characters.", "error");
      return;
    }

    const subject = `Thumbnail project enquiry from ${name}`;
    const details = [`Name: ${name}`, `Reply email: ${email}`];
    if (channel) details.push(`Channel: ${channel}`);
    openMailChooser(subject, `${message}\n\n---\n${details.join("\n")}`);

    setContactStatus("Choose where to send it. Your message is already filled in, so you only press Send.", "success");
  });
}

/* ===== Mail chooser: Gmail first, then Outlook, Yahoo, default app, or copy ===== */
const mailChooser = document.getElementById("mail-chooser");
const mailChooserClose = document.getElementById("mail-chooser-close");
const mailGmail = document.getElementById("mail-gmail");
const mailOutlook = document.getElementById("mail-outlook");
const mailYahoo = document.getElementById("mail-yahoo");
const mailDefault = document.getElementById("mail-default");
const mailCopy = document.getElementById("mail-copy");
const mailChooserNote = document.getElementById("mail-chooser-note");
let pendingMail = { subject: "", body: "" };

function closeMailChooser() {
  if (!mailChooser) return;
  mailChooser.classList.remove("is-visible");
  mailChooser.setAttribute("aria-hidden", "true");
}

function openMailChooser(subject, body) {
  if (!mailChooser) return;
  pendingMail = { subject, body };
  const enc = encodeURIComponent;
  const to = enc(CONTACT_EMAIL);
  mailGmail.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${enc(subject)}&body=${enc(body)}`;
  mailOutlook.href = `https://outlook.live.com/mail/0/deeplink/compose?to=${to}&subject=${enc(subject)}&body=${enc(body)}`;
  mailYahoo.href = `https://compose.mail.yahoo.com/?to=${to}&subject=${enc(subject)}&body=${enc(body)}`;
  mailDefault.href = `mailto:${CONTACT_EMAIL}?subject=${enc(subject)}&body=${enc(body)}`;
  mailChooserNote.hidden = true;
  mailChooser.classList.add("is-visible");
  mailChooser.setAttribute("aria-hidden", "false");
  mailGmail.focus();
}

[mailGmail, mailOutlook, mailYahoo].forEach((link) => {
  link.addEventListener("click", () => {
    window.setTimeout(closeMailChooser, 150);
  });
});
mailDefault.addEventListener("click", closeMailChooser);
mailChooserClose.addEventListener("click", closeMailChooser);
mailChooser.addEventListener("click", (event) => {
  if (event.target === mailChooser) closeMailChooser();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mailChooser.classList.contains("is-visible")) closeMailChooser();
});
mailCopy.addEventListener("click", async () => {
  const text = `To: ${CONTACT_EMAIL}\nSubject: ${pendingMail.subject}\n\n${pendingMail.body}`;
  try {
    await navigator.clipboard.writeText(text);
    mailChooserNote.textContent = `Copied. Paste it into any email app and send it to ${CONTACT_EMAIL}.`;
  } catch (error) {
    mailChooserNote.textContent = "Could not copy automatically. Use Copy Email and paste the message manually.";
  }
  mailChooserNote.hidden = false;
});

if (emailLink) {
  emailLink.addEventListener("click", (event) => {
    event.preventDefault();
    openMailChooser("Thumbnail project enquiry", "Hi Anish,\n\nI'd like to talk about a thumbnail for my channel.\n\nChannel link: \nVideo idea: ");
  });
}

const footerYear = document.getElementById("footer-year");
if (footerYear) footerYear.textContent = String(new Date().getFullYear());
