/* =====================================================================
   EDIT PAGE (Owner Mode only)

   Turn on Owner Mode first (Ctrl+Shift+M). A floating "Edit page" button
   appears at the bottom-left. Click it, and then:
     - click any text and type to change it
     - click a button or link to change its text and its address
   Things that already have their own editor are left alone:
     Portfolio items, hero images, thumbnail rows, pricing plans, client feedback.

   Edits are saved in THIS browser only (like the other editors). Visitors always
   see the text written in index.html. Use "Export edits" to save a file with
   your changes, so they can be written into index.html later.

   This file follows the body class "owner-mode" set by script.js. It does not
   have its own Owner Mode switch.
   ===================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "anish-site-edits-v1";
  const MAX_TEXT = 600;
  const MAX_HREF = 400;
  const MAX_ENTRIES = 600;
  const KEY_PATTERN = /^[a-z0-9_-]+:[tl]:\d+$/i;

  // Parts of the page that have their own editor, or that the code rewrites by itself.
  const EXCLUDE = [
    "#portfolio-grid", "#filters", "#portfolio-owner-tools", ".portfolio-top-actions", ".portfolio-modal",
    "#portfolio-status", ".hero-card-controls", "#pricing-grid", ".price-owner-tools", "#showcase-rows",
    "#showcase-editor", "#showcase-pause-btn", "#testimonials-grid", "#t-owner-tools", ".mail-chooser",
    ".hero-lightbox", ".toast", "#contact-status", ".skip-link", ".back-to-top",
    ".nav-toggle", "#footer-year", ".scroll-progress", ".se-bar", ".se-pop", "script", "style", "svg",
    "noscript", "template",
  ].join(",");
  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "SVG", "NOSCRIPT", "TEMPLATE", "INPUT", "TEXTAREA", "SELECT", "OPTION", "IMG"]);

  let owner = document.body.classList.contains("owner-mode");
  let editing = false;
  let units = []; // { key, kind: "t" | "l", el, defaultText, defaultHref, textEditable, mirror }
  const unitByEl = new Map();
  const detailsBefore = new Map();
  let activePop = null;
  let staleCount = 0;

  /* ---------- small helpers ---------- */
  function h(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function normalize(text) {
    return String(text || "").replace(/\s+/g, " ").trim();
  }

  function safeHref(value) {
    let href = String(value || "").trim().slice(0, MAX_HREF);
    if (!href) return null;
    if (/^\s*(javascript|data|vbscript|file):/i.test(href)) return null;
    if (/^(https?:\/\/|mailto:|tel:|#|\/|\.\/|\.\.\/)/i.test(href)) return href;
    if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(href)) return `https://${href}`; // "instagram.com/name" -> https://...
    if (/^[\w\-./]+$/.test(href) && !/^[a-z][a-z0-9+.-]*:/i.test(href)) return href; // a relative file path
    return null;
  }

  function readSaved() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (parsed && typeof parsed === "object") {
        return {
          texts: parsed.texts && typeof parsed.texts === "object" ? parsed.texts : {},
          links: parsed.links && typeof parsed.links === "object" ? parsed.links : {},
        };
      }
    } catch (error) {
      /* fall through */
    }
    return { texts: {}, links: {} };
  }

  function writeSaved(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (error) {
      setStatus("Could not save in this browser (storage is blocked or full).", true);
      return false;
    }
  }

  /* ---------- find what can be edited (once, before any edit is applied) ---------- */
  function inScope(node) {
    return !node.closest(EXCLUDE);
  }

  // A line like <div class="badge"><span class="dot"></span> Available</div> mixes an element and loose text.
  // Wrap the loose text in its own span so it can be edited on its own.
  function wrapLooseText(root) {
    root.querySelectorAll("*").forEach((node) => {
      if (SKIP_TAGS.has(node.tagName.toUpperCase()) || !inScope(node) || node.closest("a, button, summary")) return;
      if (!node.children.length) return;
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE && child.nodeValue.trim()) {
          const span = document.createElement("span");
          span.className = "se-wrap";
          child.replaceWith(span);
          span.appendChild(child);
        }
      });
    });
  }

  function collectUnits() {
    const counters = {};
    const nextKey = (region, kind) => {
      const id = `${region}:${kind}`;
      counters[id] = (counters[id] || 0) + 1;
      return `${region}:${kind}:${counters[id]}`;
    };
    const regionOf = (node) => {
      const section = node.closest("section[id]");
      if (section) return section.id;
      if (node.closest("header")) return "header";
      if (node.closest("footer")) return "footer";
      return "page";
    };

    const roots = [document.querySelector("header.topbar"), document.querySelector("main"), document.querySelector("footer.site-footer")].filter(Boolean);
    roots.forEach(wrapLooseText);

    roots.forEach((root) => {
      root.querySelectorAll("*").forEach((node) => {
        if (SKIP_TAGS.has(node.tagName.toUpperCase()) || !inScope(node)) return;
        const rawText = node.textContent;
        const text = normalize(rawText);
        if (!text) return;
        const lead = rawText.match(/^\s*/)[0];
        const trail = rawText.match(/\s*$/)[0];
        const tag = node.tagName.toUpperCase();
        const interactive = tag === "A" || tag === "BUTTON";
        if (node.parentElement && node.parentElement.closest("a, button") && !interactive) return; // part of a link or button
        if (interactive) {
          const region = regionOf(node);
          units.push({
            key: nextKey(region, "l"),
            kind: "l",
            el: node,
            defaultText: text,
            lead,
            trail,
            defaultHref: tag === "A" ? node.getAttribute("href") || "" : "",
            textEditable: !node.children.length,
            isLink: tag === "A",
          });
        } else if (!node.children.length) {
          units.push({ key: nextKey(regionOf(node), "t"), kind: "t", el: node, defaultText: text, lead, trail, textEditable: true });
        }
      });
    });

    // The scrolling word strip repeats its words in a hidden copy. Keep the copy in step with the first set.
    const strip = units.filter((u) => u.kind === "t" && u.el.closest(".strip-track"));
    const originals = strip.filter((u) => u.el.getAttribute("aria-hidden") !== "true");
    const copies = strip.filter((u) => u.el.getAttribute("aria-hidden") === "true");
    copies.forEach((copy, i) => {
      if (originals[i] && originals[i].defaultText === copy.defaultText) {
        originals[i].mirror = copy.el;
        copy.skip = true;
      }
    });
    units = units.filter((u) => !u.skip);
    units.forEach((u) => unitByEl.set(u.el, u));
  }

  /* ---------- show saved edits (or the defaults) ---------- */
  function setUnitText(u, text) {
    if (u.kind === "l" && !u.textEditable) return;
    // Keep the spaces that were around the text in index.html (for example the ones around the year in the footer).
    const full = u.lead + text + u.trail;
    u.el.textContent = full;
    if (u.mirror) u.mirror.textContent = full;
    // The service cards remember their title for the contact form ("I'm interested in ...").
    const serviceCard = u.el.closest(".service-card");
    if (serviceCard && u.el.matches("h3")) {
      const link = serviceCard.querySelector("[data-service]");
      if (link) link.dataset.service = text;
    }
  }

  function setUnitHref(u, href) {
    if (u.isLink && href !== null && href !== undefined) u.el.setAttribute("href", href);
  }

  function applyAll() {
    const data = owner ? readSaved() : { texts: {}, links: {} };
    staleCount = 0;
    units.forEach((u) => {
      setUnitText(u, u.defaultText);
      if (u.kind === "l") setUnitHref(u, u.defaultHref);
      const saved = (u.kind === "t" ? data.texts : data.links)[u.key];
      if (!saved) return;
      // Only use a saved edit when the page text it was made from has not changed since.
      if (saved.o !== u.defaultText) {
        staleCount += 1;
        return;
      }
      if (typeof saved.t === "string" && saved.t) setUnitText(u, saved.t);
      if (u.kind === "l" && typeof saved.h === "string" && safeHref(saved.h)) setUnitHref(u, safeHref(saved.h));
    });
    updateCount();
  }

  function savedCount() {
    const data = readSaved();
    return Object.keys(data.texts).length + Object.keys(data.links).length;
  }

  /* ---------- editing text in place ---------- */
  function commitText(u) {
    let text = normalize(u.el.textContent).slice(0, MAX_TEXT);
    const data = readSaved();
    const previous = data.texts[u.key] ? data.texts[u.key].t : u.defaultText;
    if (!text) {
      setUnitText(u, previous); // an empty element would disappear, so put the old text back
      setStatus("A text cannot be empty. The old text was put back.", true);
      return;
    }
    if (text === u.defaultText) delete data.texts[u.key];
    else data.texts[u.key] = { o: u.defaultText, t: text };
    setUnitText(u, text);
    if (text === previous) return;
    if (Object.keys(data.texts).length + Object.keys(data.links).length > MAX_ENTRIES) {
      setStatus("Too many edits saved. Reset some first.", true);
      return;
    }
    if (writeSaved(data)) {
      setStatus("Saved in this browser.");
      updateCount();
    }
  }

  function bindTextUnit(u) {
    u.el.addEventListener("keydown", (event) => {
      if (!editing) return;
      if (event.key === "Enter") {
        event.preventDefault();
        u.el.blur();
      } else if (event.key === "Escape") {
        setUnitText(u, (readSaved().texts[u.key] || { t: u.defaultText }).t);
        u.el.blur();
      } else if (event.key === " " && u.el.closest("summary")) {
        event.preventDefault(); // a space would open or close the FAQ answer
        document.execCommand("insertText", false, " ");
      }
    });
    u.el.addEventListener("keyup", (event) => {
      if (editing && event.key === " " && u.el.closest("summary")) event.preventDefault();
    });
    u.el.addEventListener("paste", (event) => {
      if (!editing) return;
      event.preventDefault();
      const text = (event.clipboardData || window.clipboardData).getData("text").replace(/\s+/g, " ");
      document.execCommand("insertText", false, text);
    });
    u.el.addEventListener("blur", () => {
      if (editing) commitText(u);
    });
  }

  /* ---------- editing a button or link (small popup) ---------- */
  function closePop() {
    if (activePop) {
      activePop.node.remove();
      activePop = null;
    }
  }

  function openPop(u) {
    closePop();
    const data = readSaved();
    const saved = data.links[u.key];
    const currentText = saved && saved.t ? saved.t : u.defaultText;
    const currentHref = u.isLink ? (saved && saved.h ? saved.h : u.defaultHref) : "";
    const isMail = u.isLink && /^mailto:/i.test(u.defaultHref);

    const node = h("div", "se-pop");
    node.setAttribute("role", "dialog");
    node.setAttribute("aria-label", "Edit button or link");

    const textInput = document.createElement("input");
    textInput.type = "text";
    textInput.maxLength = 80;
    textInput.value = currentText;
    textInput.disabled = !u.textEditable;
    const textLabel = h("label", "", "Text on the button or link");
    textInput.id = "se-pop-text";
    textLabel.setAttribute("for", textInput.id);
    node.append(textLabel, textInput);

    let hrefInput = null;
    if (u.isLink) {
      hrefInput = document.createElement("input");
      hrefInput.type = "text";
      hrefInput.maxLength = MAX_HREF;
      hrefInput.value = currentHref;
      hrefInput.disabled = isMail;
      hrefInput.id = "se-pop-href";
      const hrefLabel = h("label", "", "Where it goes (link address)");
      hrefLabel.setAttribute("for", hrefInput.id);
      node.append(hrefLabel, hrefInput);
      if (isMail) {
        node.appendChild(h("p", "se-pop-note", "The email address is set in index.html. The contact form and the Copy Email button use it too, so it is locked here to keep them matching."));
      } else {
        node.appendChild(h("p", "se-pop-note", "Use #contact to jump to a section, or a full address like https://..."));
      }
    } else {
      node.appendChild(h("p", "se-pop-note", "This button does an action, so only its text can be changed."));
    }

    const msg = h("p", "se-pop-msg");
    msg.setAttribute("aria-live", "polite");
    const actions = h("div", "se-pop-actions");
    const saveBtn = h("button", "primary-btn t-small-btn", "Save");
    saveBtn.type = "button";
    const resetBtn = h("button", "secondary-btn t-small-btn", "Back to original");
    resetBtn.type = "button";
    const cancelBtn = h("button", "secondary-btn t-small-btn", "Cancel");
    cancelBtn.type = "button";
    actions.append(saveBtn, resetBtn, cancelBtn);
    node.append(msg, actions);

    saveBtn.addEventListener("click", () => {
      const text = normalize(textInput.value).slice(0, 80);
      if (u.textEditable && !text) {
        msg.textContent = "The text cannot be empty.";
        textInput.focus();
        return;
      }
      let href = null;
      if (hrefInput && !hrefInput.disabled) {
        href = safeHref(hrefInput.value);
        if (!href) {
          msg.textContent = "That link address does not look right. Try #contact or https://...";
          hrefInput.focus();
          return;
        }
      }
      const fresh = readSaved();
      const newText = u.textEditable ? text : u.defaultText;
      const newHref = hrefInput && !hrefInput.disabled ? href : u.defaultHref;
      if (newText === u.defaultText && (!u.isLink || newHref === u.defaultHref)) delete fresh.links[u.key];
      else fresh.links[u.key] = { o: u.defaultText, oh: u.defaultHref, t: newText, h: newHref };
      if (writeSaved(fresh)) {
        applyAll();
        setStatus("Saved in this browser.");
        closePop();
      }
    });
    resetBtn.addEventListener("click", () => {
      const fresh = readSaved();
      delete fresh.links[u.key];
      if (writeSaved(fresh)) {
        applyAll();
        setStatus("Back to the original.");
        closePop();
      }
    });
    cancelBtn.addEventListener("click", closePop);
    node.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closePop();
      if (event.key === "Enter" && event.target.tagName === "INPUT") {
        event.preventDefault();
        saveBtn.click();
      }
    });

    document.body.appendChild(node);
    const rect = u.el.getBoundingClientRect();
    const width = Math.min(340, window.innerWidth - 24);
    node.style.width = `${width}px`;
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
    let top = rect.bottom + 10;
    const popHeight = node.offsetHeight;
    if (top + popHeight > window.innerHeight - 12) top = Math.max(12, rect.top - popHeight - 10);
    node.style.left = `${left}px`;
    node.style.top = `${top}px`;
    activePop = { node, unit: u };
    (textInput.disabled && hrefInput && !hrefInput.disabled ? hrefInput : textInput).focus();
  }

  /* ---------- the Edit page bar ---------- */
  const bar = h("div", "se-bar");
  const toggleBtn = h("button", "primary-btn se-toggle", "\u270E Edit page");
  toggleBtn.type = "button";
  toggleBtn.setAttribute("aria-pressed", "false");
  const moreBtn = h("button", "secondary-btn se-more", "Tools");
  moreBtn.type = "button";
  moreBtn.hidden = true;
  moreBtn.setAttribute("aria-expanded", "false");
  const row = h("div", "se-row");
  row.append(toggleBtn, moreBtn);
  const tools = h("div", "se-tools");
  tools.hidden = true;
  tools.appendChild(h("p", "se-hint", "Click any text to type. Click a button or link to change its text and address. Esc undoes the text you are typing."));
  const toolRow = h("div", "se-tool-row");
  const exportBtn = h("button", "secondary-btn t-small-btn", "Export edits");
  const importBtn = h("button", "secondary-btn t-small-btn", "Import edits");
  const resetAllBtn = h("button", "secondary-btn t-small-btn", "Reset text edits");
  [exportBtn, importBtn, resetAllBtn].forEach((b) => { b.type = "button"; });
  const importInput = document.createElement("input");
  importInput.type = "file";
  importInput.accept = "application/json,.json";
  importInput.hidden = true;
  toolRow.append(exportBtn, importBtn, resetAllBtn, importInput);
  const countEl = h("p", "se-count");
  const statusEl = h("p", "se-status");
  statusEl.setAttribute("aria-live", "polite");
  tools.append(toolRow, countEl);
  bar.append(row, statusEl, tools);
  document.body.appendChild(bar);

  let statusTimer = null;
  function setStatus(message, isError) {
    statusEl.textContent = message || "";
    statusEl.classList.toggle("error", Boolean(isError));
    clearTimeout(statusTimer);
    if (message) statusTimer = setTimeout(() => { statusEl.textContent = ""; }, isError ? 7000 : 3500);
  }

  function updateCount() {
    const n = savedCount();
    let text = n ? `${n} saved edit${n === 1 ? "" : "s"} in this browser.` : "No saved text edits yet.";
    if (staleCount) text += ` ${staleCount} saved edit${staleCount === 1 ? " was" : "s were"} skipped because that text changed in index.html.`;
    countEl.textContent = text;
  }

  function setEditing(on) {
    if (on === editing) return;
    editing = on;
    document.body.classList.toggle("site-editing", on);
    toggleBtn.textContent = on ? "\u2713 Done editing" : "\u270E Edit page";
    toggleBtn.setAttribute("aria-pressed", String(on));
    toggleBtn.classList.toggle("secondary-btn", on);
    toggleBtn.classList.toggle("primary-btn", !on);
    moreBtn.hidden = !on;
    if (!on) {
      tools.hidden = true;
      moreBtn.setAttribute("aria-expanded", "false");
    }
    closePop();
    document.querySelectorAll(".faq-item").forEach((d) => {
      if (on) {
        detailsBefore.set(d, d.open);
        d.open = true; // show every answer so it can be edited
      } else if (detailsBefore.has(d)) {
        d.open = detailsBefore.get(d);
      }
    });
    if (!on) detailsBefore.clear();
    units.forEach((u) => {
      if (u.kind === "t") {
        if (on) {
          u.el.setAttribute("contenteditable", "true");
          u.el.setAttribute("spellcheck", "true");
          u.el.dataset.seEdit = "1";
        } else {
          u.el.removeAttribute("contenteditable");
          u.el.removeAttribute("spellcheck");
          delete u.el.dataset.seEdit;
        }
      } else if (on) {
        u.el.dataset.seLink = "1";
      } else {
        delete u.el.dataset.seLink;
      }
    });
    if (on) {
      updateCount();
      setStatus("");
    }
  }

  toggleBtn.addEventListener("click", () => setEditing(!editing));
  moreBtn.addEventListener("click", () => {
    tools.hidden = !tools.hidden;
    moreBtn.setAttribute("aria-expanded", String(!tools.hidden));
    if (!tools.hidden) updateCount();
  });

  exportBtn.addEventListener("click", () => {
    const data = readSaved();
    const payload = { format: "anish-site-edits", version: 1, exportedAt: new Date().toISOString(), texts: data.texts, links: data.links };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "site-text-edits.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Exported site-text-edits.json.");
  });

  importBtn.addEventListener("click", () => importInput.click());
  importInput.addEventListener("change", async () => {
    const [file] = importInput.files || [];
    importInput.value = "";
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error("That file is too big.");
      const parsed = JSON.parse(await file.text());
      if (!parsed || parsed.format !== "anish-site-edits" || typeof parsed.texts !== "object" || typeof parsed.links !== "object") {
        throw new Error("This is not a site edits file.");
      }
      const clean = { texts: {}, links: {} };
      Object.entries(parsed.texts || {}).slice(0, MAX_ENTRIES).forEach(([key, v]) => {
        if (KEY_PATTERN.test(key) && v && typeof v.o === "string" && typeof v.t === "string" && v.t.trim()) {
          clean.texts[key] = { o: v.o.slice(0, MAX_TEXT), t: v.t.slice(0, MAX_TEXT) };
        }
      });
      Object.entries(parsed.links || {}).slice(0, MAX_ENTRIES).forEach(([key, v]) => {
        if (KEY_PATTERN.test(key) && v && typeof v.o === "string" && typeof v.t === "string") {
          const href = typeof v.h === "string" && v.h ? safeHref(v.h) : "";
          if (href === null) return;
          clean.links[key] = { o: v.o.slice(0, MAX_TEXT), oh: String(v.oh || "").slice(0, MAX_HREF), t: v.t.slice(0, 80), h: href };
        }
      });
      if (!window.confirm("Replace the text edits saved in this browser with the ones in this file?")) return;
      if (writeSaved(clean)) {
        applyAll();
        setStatus("Imported.");
      }
    } catch (error) {
      setStatus(error.message || "Could not read that file.", true);
    }
  });

  resetAllBtn.addEventListener("click", () => {
    if (!window.confirm("Reset all text, button and link edits to what is written in index.html? Your edits in this browser will be removed.")) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      /* ignore */
    }
    applyAll();
    setStatus("All text edits were reset.");
  });

  /* ---------- clicks while editing ---------- */
  // Capture phase: stop buttons and links from doing their normal job while the owner is editing.
  document.addEventListener(
    "click",
    (event) => {
      if (!editing) return;
      if (!tools.hidden && !bar.contains(event.target)) {
        tools.hidden = true; // clicking the page closes the Tools box so it never covers what you are editing
        moreBtn.setAttribute("aria-expanded", "false");
      }
      if (activePop && activePop.node.contains(event.target)) return;
      const target = event.target.closest("[data-se-link]");
      if (target) {
        event.preventDefault();
        event.stopPropagation();
        openPop(unitByEl.get(target));
        return;
      }
      // A form label would jump into its input, and a summary would fold the FAQ. Neither should happen while editing.
      if (event.target.closest("summary[contenteditable], label[contenteditable]")) event.preventDefault();
      if (activePop && !event.target.closest(".se-pop")) closePop();
    },
    true
  );

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && activePop) closePop();
  });

  /* ---------- follow Owner Mode (controlled by script.js) ---------- */
  new MutationObserver(() => {
    const now = document.body.classList.contains("owner-mode");
    if (now === owner) return;
    owner = now;
    if (!owner) setEditing(false);
    applyAll();
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  /* ---------- start ---------- */
  collectUnits();
  units.forEach((u) => {
    if (u.kind === "t") bindTextUnit(u);
  });
  applyAll();
})();
