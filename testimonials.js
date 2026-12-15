/* =====================================================================
   CLIENT FEEDBACK SECTION

   DEFAULT_TESTIMONIALS below is what every visitor sees.
   !! These four are SAMPLE feedback written for practice. Before you use this
   !! site to pitch real clients, replace them with real feedback (with the
   !! client's permission).

   Owner Mode (same switch as the rest of the site: Ctrl+Shift+M):
     - edit text, rating and photo of any card, add new cards, delete cards
     - changes are saved in THIS browser only (like the portfolio editor)

   To publish a real photo for everyone:
     1. put the image in public/images/reviews/ (for example amit.jpg)
     2. set photo: "public/images/reviews/amit.jpg" on that card below
   ===================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "anish-testimonials-v1";
  const AVATAR_SIZE = 192; // photos are cropped to a square and resized to this before saving
  const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
  const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
  const MAX_ITEMS = 12;

  const DEFAULT_TESTIMONIALS = [
    {
      id: "t-default-1",
      name: "Rohan Verma",
      role: "Tech review channel",
      rating: 5,
      quote:
        "I sent a rough idea and one reference video, and the first concept was already close to what I had in mind. When I asked for changes there was no push-back. The final thumbnail is clean and easy to read even on a phone.",
      photo: "",
      sample: true,
    },
    {
      id: "t-default-2",
      name: "Sneha Kapoor",
      role: "AI tutorials channel",
      rating: 5,
      quote:
        "My videos explain hard AI topics, so I needed thumbnails that look sharp but not crowded. Anish kept the text short and the design clear, and he stayed patient through all my small changes until I was happy.",
      photo: "",
      sample: true,
    },
    {
      id: "t-default-3",
      name: "Amit Choudhary",
      role: "Business and finance channel",
      rating: 5,
      quote:
        "Replies were quick and the communication was clear from the brief to the final file. He asked about my audience before starting, and the thumbnails now match the rest of my channel.",
      photo: "",
      sample: true,
    },
    {
      id: "t-default-4",
      name: "Pooja Nair",
      role: "Education channel",
      rating: 5,
      quote:
        "I teach school science online and wanted bright, friendly thumbnails. Anish understood that quickly and adjusted colors and text until it felt right. Unlimited revisions made the whole thing stress-free.",
      photo: "",
      sample: true,
    },
  ];

  const section = document.getElementById("reviews");
  const grid = document.getElementById("testimonials-grid");
  const tools = document.getElementById("t-owner-tools");
  if (!section || !grid) return;

  const addBtn = document.getElementById("t-add-btn");
  const resetBtn = document.getElementById("t-reset-btn");
  const toolsStatus = document.getElementById("t-tools-status");

  let items = [];
  let editingId = null; // id of the card currently shown as a form
  let draftPhoto = ""; // photo chosen in the form but not saved yet
  let newCardIds = new Set(); // cards added but never saved (cancel removes them)

  /* ---------- helpers ---------- */
  function h(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function isOwner() {
    return document.body.classList.contains("owner-mode");
  }

  function initials(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
  }

  function clampRating(value) {
    const n = Math.round(Number(value));
    return Number.isFinite(n) ? Math.min(5, Math.max(1, n)) : 5;
  }

  function cleanItem(raw) {
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : `t-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: String(raw.name || "").slice(0, 60),
      role: String(raw.role || "").slice(0, 80),
      quote: String(raw.quote || "").slice(0, 400),
      rating: clampRating(raw.rating),
      photo: typeof raw.photo === "string" ? raw.photo : "",
      sample: Boolean(raw.sample),
    };
  }

  /* ---------- storage (owner edits stay in this browser) ---------- */
  function readSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(cleanItem) : null;
    } catch (error) {
      return null;
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items.filter((item) => !newCardIds.has(item.id))));
      return true;
    } catch (error) {
      setToolsStatus("Could not save in this browser (storage is full or blocked). Try a smaller photo.", true);
      return false;
    }
  }

  function loadItems() {
    // Visitors always see the published list; only the owner sees edits saved in this browser.
    const saved = isOwner() ? readSaved() : null;
    items = (saved || DEFAULT_TESTIMONIALS).map(cleanItem);
  }

  function setToolsStatus(message, isError) {
    if (!toolsStatus) return;
    toolsStatus.textContent = message || "";
    toolsStatus.classList.toggle("error", Boolean(isError));
  }

  /* ---------- rendering ---------- */
  function buildAvatar(item) {
    const avatar = h("span", "t-avatar");
    if (item.photo) {
      const img = document.createElement("img");
      img.src = item.photo;
      img.alt = `Photo of ${item.name || "client"}`;
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", () => avatar.replaceChildren(document.createTextNode(initials(item.name))));
      avatar.appendChild(img);
    } else {
      avatar.textContent = initials(item.name);
      avatar.setAttribute("aria-hidden", "true");
    }
    return avatar;
  }

  // Owner Mode: the round photo is a button. Click it, pick a photo, and it is saved straight away.
  function buildOwnerAvatar(item) {
    const wrap = h("span", "t-avatar-wrap");
    const btn = h("button", "t-avatar-btn");
    btn.type = "button";
    btn.title = item.photo ? "Change photo" : "Add photo";
    btn.setAttribute("aria-label", `${item.photo ? "Change" : "Add"} photo for ${item.name || "this client"}`);
    btn.appendChild(buildAvatar(item));
    btn.appendChild(h("span", "t-avatar-hint", item.photo ? "Change" : "Add photo"));

    const input = document.createElement("input");
    input.type = "file";
    input.accept = ALLOWED_TYPES.join(",");
    input.hidden = true;
    btn.addEventListener("click", () => input.click());
    input.addEventListener("change", async () => {
      const [file] = input.files || [];
      input.value = "";
      if (!file) return;
      try {
        const photo = await readPhotoFile(file);
        const index = items.findIndex((entry) => entry.id === item.id);
        if (index === -1) return;
        items[index] = cleanItem({ ...items[index], photo }); // "sample" flag stays as it was
        if (save()) {
          setToolsStatus(`Photo saved in this browser for ${items[index].name || "this client"}.`);
          render();
        }
      } catch (error) {
        setToolsStatus(error.message, true);
      }
    });
    wrap.append(btn, input);

    if (item.photo) {
      const rm = h("button", "t-avatar-remove", "\u00d7");
      rm.type = "button";
      rm.title = "Remove photo";
      rm.setAttribute("aria-label", `Remove photo of ${item.name || "this client"}`);
      rm.addEventListener("click", () => {
        const index = items.findIndex((entry) => entry.id === item.id);
        if (index === -1) return;
        items[index] = cleanItem({ ...items[index], photo: "" });
        if (save()) {
          setToolsStatus("Photo removed.");
          render();
        }
      });
      wrap.appendChild(rm);
    }
    return wrap;
  }

  function buildStars(rating) {
    const stars = h("div", "t-stars");
    stars.setAttribute("role", "img");
    stars.setAttribute("aria-label", `${rating} out of 5 stars`);
    for (let i = 1; i <= 5; i += 1) {
      stars.appendChild(h("span", "t-star" + (i <= rating ? " is-on" : ""), "\u2605"));
    }
    return stars;
  }

  function buildCard(item) {
    const card = h("figure", "testimonial-card");
    card.dataset.id = item.id;

    if (isOwner()) {
      const actions = h("div", "t-actions");
      const editBtn = h("button", "portfolio-action-btn", "Edit");
      editBtn.type = "button";
      editBtn.setAttribute("aria-label", `Edit feedback from ${item.name || "client"}`);
      editBtn.addEventListener("click", () => startEdit(item.id));
      const delBtn = h("button", "portfolio-action-btn delete", "Delete");
      delBtn.type = "button";
      delBtn.setAttribute("aria-label", `Delete feedback from ${item.name || "client"}`);
      delBtn.addEventListener("click", () => removeItem(item.id));
      actions.append(editBtn, delBtn);
      card.appendChild(actions);
    }

    if (item.sample) card.appendChild(h("span", "t-sample-flag", "Sample feedback: replace with a real one"));

    card.appendChild(buildStars(item.rating));

    const quote = h("blockquote", "t-quote");
    quote.appendChild(h("p", "", item.quote));
    card.appendChild(quote);

    const person = h("figcaption", "t-person");
    person.appendChild(isOwner() ? buildOwnerAvatar(item) : buildAvatar(item));
    const who = h("span");
    who.appendChild(h("span", "t-name", item.name));
    if (item.role) who.appendChild(h("span", "t-role", item.role));
    person.appendChild(who);
    card.appendChild(person);
    return card;
  }

  function field(labelText, control, id) {
    const group = h("div", "field-group");
    const label = h("label", "", labelText);
    label.setAttribute("for", id);
    control.id = id;
    group.append(label, control);
    return group;
  }

  function buildForm(item) {
    draftPhoto = item.photo || "";
    const card = h("div", "testimonial-card");
    card.dataset.id = item.id;
    const form = h("form", "t-form");
    form.noValidate = true;
    form.setAttribute("aria-label", "Edit client feedback");

    const nameInput = h("input");
    nameInput.type = "text";
    nameInput.maxLength = 60;
    nameInput.value = item.name;
    nameInput.autocomplete = "off";

    const roleInput = h("input");
    roleInput.type = "text";
    roleInput.maxLength = 80;
    roleInput.value = item.role;
    roleInput.placeholder = "For example: Tech review channel";
    roleInput.autocomplete = "off";

    const quoteInput = h("textarea");
    quoteInput.rows = 5;
    quoteInput.maxLength = 400;
    quoteInput.value = item.quote;

    const ratingInput = h("select");
    for (let i = 5; i >= 1; i -= 1) {
      const option = h("option", "", `${i} star${i > 1 ? "s" : ""}`);
      option.value = String(i);
      if (i === item.rating) option.selected = true;
      ratingInput.appendChild(option);
    }

    const row = h("div", "t-form-row");
    row.append(
      field("Client name", nameInput, `t-name-${item.id}`),
      field("Channel or role", roleInput, `t-role-${item.id}`)
    );

    // Photo picker
    const photoGroup = h("div", "field-group");
    photoGroup.appendChild(h("span", "", "Client photo (optional)"));
    const photoRow = h("div", "t-photo-row");
    const preview = h("span", "t-avatar");
    const refreshPreview = () => {
      preview.replaceChildren();
      if (draftPhoto) {
        const img = document.createElement("img");
        img.src = draftPhoto;
        img.alt = "Selected client photo";
        preview.appendChild(img);
      } else {
        preview.textContent = initials(nameInput.value);
      }
    };
    refreshPreview();
    preview.classList.add("is-clickable");
    preview.title = "Click to choose a photo";
    preview.addEventListener("click", () => fileInput.click());
    nameInput.addEventListener("input", () => {
      if (!draftPhoto) refreshPreview();
    });

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = ALLOWED_TYPES.join(",");
    fileInput.hidden = true;
    fileInput.id = `t-file-${item.id}`;
    const chooseBtn = h("button", "secondary-btn t-small-btn", "Upload photo");
    chooseBtn.type = "button";
    chooseBtn.addEventListener("click", () => fileInput.click());
    const removeBtn = h("button", "secondary-btn t-small-btn", "Remove photo");
    removeBtn.type = "button";
    removeBtn.addEventListener("click", () => {
      draftPhoto = "";
      fileInput.value = "";
      refreshPreview();
    });
    const status = h("p", "t-form-status");
    status.setAttribute("aria-live", "polite");

    fileInput.addEventListener("change", async () => {
      const [file] = fileInput.files || [];
      if (!file) return;
      status.textContent = "";
      status.classList.remove("error");
      try {
        draftPhoto = await readPhotoFile(file);
        refreshPreview();
      } catch (error) {
        status.textContent = error.message;
        status.classList.add("error");
      }
    });

    photoRow.append(preview, chooseBtn, removeBtn, fileInput);
    photoGroup.appendChild(photoRow);

    const actions = h("div", "t-form-actions");
    const saveBtn = h("button", "primary-btn t-small-btn", "Save feedback");
    saveBtn.type = "submit";
    const cancelBtn = h("button", "secondary-btn t-small-btn", "Cancel");
    cancelBtn.type = "button";
    cancelBtn.addEventListener("click", () => cancelEdit(item.id));
    actions.append(saveBtn, cancelBtn);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = nameInput.value.trim();
      const quote = quoteInput.value.trim();
      if (!name || quote.length < 20) {
        status.textContent = "Add the client's name and a review of at least 20 characters.";
        status.classList.add("error");
        (name ? quoteInput : nameInput).focus();
        return;
      }
      const index = items.findIndex((entry) => entry.id === item.id);
      if (index === -1) return;
      items[index] = cleanItem({
        ...items[index],
        name,
        role: roleInput.value.trim(),
        quote,
        rating: ratingInput.value,
        photo: draftPhoto,
        sample: false, // edited by the owner, so it is no longer a sample card
      });
      newCardIds.delete(item.id);
      if (save()) {
        editingId = null;
        setToolsStatus("Saved in this browser.");
        render();
      }
    });

    form.append(
      row,
      field("Review", quoteInput, `t-quote-${item.id}`),
      field("Rating", ratingInput, `t-rating-${item.id}`),
      photoGroup,
      status,
      actions
    );
    card.appendChild(form);
    return card;
  }

  function render() {
    grid.replaceChildren();
    items.forEach((item) => {
      grid.appendChild(item.id === editingId && isOwner() ? buildForm(item) : buildCard(item));
    });
    if (!items.length) {
      grid.appendChild(h("p", "portfolio-empty", "No feedback yet. Use \"Add feedback\" in Owner Mode."));
    }
    if (editingId) {
      const first = grid.querySelector(".t-form input, .t-form textarea");
      if (first) first.focus();
    }
  }

  /* ---------- owner actions ---------- */
  function startEdit(id) {
    editingId = id;
    render();
  }

  function cancelEdit(id) {
    if (newCardIds.has(id)) {
      items = items.filter((item) => item.id !== id);
      newCardIds.delete(id);
    }
    editingId = null;
    render();
  }

  function removeItem(id) {
    const item = items.find((entry) => entry.id === id);
    if (!item) return;
    if (!window.confirm(`Delete the feedback from ${item.name || "this client"}?`)) return;
    items = items.filter((entry) => entry.id !== id);
    newCardIds.delete(id);
    if (editingId === id) editingId = null;
    if (save()) setToolsStatus("Deleted. Saved in this browser.");
    render();
  }

  function addItem() {
    if (items.length >= MAX_ITEMS) {
      setToolsStatus(`You can show up to ${MAX_ITEMS} reviews.`, true);
      return;
    }
    const fresh = cleanItem({ id: `t-${Date.now()}`, name: "", role: "", quote: "", rating: 5, photo: "", sample: false });
    items.push(fresh);
    newCardIds.add(fresh.id);
    editingId = fresh.id;
    setToolsStatus("");
    render();
  }

  function resetItems() {
    if (!window.confirm("Reset all feedback cards to the defaults in testimonials.js? Your edits in this browser will be removed.")) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      /* ignore */
    }
    newCardIds = new Set();
    editingId = null;
    items = DEFAULT_TESTIMONIALS.map(cleanItem);
    setToolsStatus("Reset to defaults.");
    render();
  }

  /* ---------- photo: check a chosen file, return a small square data URL ---------- */
  async function readPhotoFile(file) {
    if (!ALLOWED_TYPES.includes(file.type)) throw new Error("Use a JPG, PNG or WebP image.");
    if (file.size > MAX_UPLOAD_BYTES) throw new Error("That image is bigger than 8 MB. Choose a smaller one.");
    try {
      return await squarePhotoDataUrl(file);
    } catch (error) {
      throw new Error("This image could not be read. Try another file.");
    }
  }

  /* ---------- photo: crop to a square, resize, store as small JPEG ---------- */
  async function squarePhotoDataUrl(file) {
    const bitmap = await createImageBitmap(file);
    try {
      const side = Math.min(bitmap.width, bitmap.height);
      const sx = (bitmap.width - side) / 2;
      // For tall (portrait) photos, crop a little higher than the middle so the face stays inside.
      const sy = (bitmap.height - side) * (bitmap.height > bitmap.width ? 0.2 : 0.5);
      const canvas = document.createElement("canvas");
      canvas.width = AVATAR_SIZE;
      canvas.height = AVATAR_SIZE;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
      return canvas.toDataURL("image/jpeg", 0.85);
    } finally {
      if (bitmap.close) bitmap.close();
    }
  }

  /* ---------- wiring ---------- */
  if (addBtn) addBtn.addEventListener("click", addItem);
  if (resetBtn) resetBtn.addEventListener("click", resetItems);

  // Owner Mode is controlled by script.js; follow its body class.
  let lastOwner = isOwner();
  new MutationObserver(() => {
    const now = isOwner();
    if (now === lastOwner) return;
    lastOwner = now;
    editingId = null;
    newCardIds = new Set();
    loadItems();
    render();
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  loadItems();
  render();
})();
