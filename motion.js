/* ===== Motion layer v3 (add-on). Plain JavaScript, no libraries. =====
   1. Cursor light + faint grid follow you (aurora blobs are pure CSS).
   2. Custom cursor: dot + ring.
   3. 3D tilt on cards.
   4. Giant outlined section words slide as you scroll.
   5. Magnetic buttons.
   6. Rolling headline word.
   7. Section headings fade and rise.
   Delete this file and its <script> tag in index.html to remove all of it. */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var raf = window.requestAnimationFrame.bind(window);
  var body = document.body;

  function isOwner() {
    return body.classList.contains("owner-mode") || body.classList.contains("site-editing");
  }

  /* ---------- 1. Cursor light + grid ---------- */
  var ambient = document.getElementById("ambient");
  if (ambient) {
    var lx = window.innerWidth * 0.72, ly = window.innerHeight * 0.22;   // light target
    var lcx = lx, lcy = ly;                                              // light now
    var gy = 0, cgy = 0;                                                 // grid offset
    var lightRunning = false;

    var paintLight = function () {
      ambient.style.setProperty("--sx", lcx.toFixed(1));
      ambient.style.setProperty("--sy", lcy.toFixed(1));
      ambient.style.setProperty("--gy", cgy.toFixed(1));
    };
    var lightFrame = function () {
      lcx += (lx - lcx) * 0.07;
      lcy += (ly - lcy) * 0.07;
      cgy += (gy - cgy) * 0.1;
      paintLight();
      if (Math.abs(lx - lcx) > 0.3 || Math.abs(ly - lcy) > 0.3 || Math.abs(gy - cgy) > 0.3) {
        raf(lightFrame);
      } else {
        lightRunning = false;
      }
    };
    var kickLight = function () {
      if (!lightRunning) { lightRunning = true; raf(lightFrame); }
    };

    paintLight();
    if (!reduce) {
      if (canHover) {
        window.addEventListener("mousemove", function (e) {
          lx = e.clientX;
          ly = e.clientY;
          kickLight();
        }, { passive: true });
      }
      window.addEventListener("scroll", function () {
        var y = window.scrollY || 0;
        gy = y * 0.18;
        if (!canHover) {
          var max = document.documentElement.scrollHeight - window.innerHeight;
          var p = max > 0 ? Math.min(1, y / max) : 0;
          lx = window.innerWidth * 0.7;
          ly = window.innerHeight * (0.2 + 0.55 * p);
        }
        kickLight();
      }, { passive: true });
    }
  }

  /* ---------- 2. Custom cursor ---------- */
  // Turned off: it replaced the normal arrow with a dot and a ring, and showed a big "Zoom" circle on hero cards.
  // Set this to true to bring it back.
  var USE_CUSTOM_CURSOR = false;
  if (USE_CUSTOM_CURSOR && canHover && !reduce) {
    var dot = document.createElement("div");
    dot.className = "cursor-dot";
    var ring = document.createElement("div");
    ring.className = "cursor-ring";
    dot.setAttribute("aria-hidden", "true");
    ring.setAttribute("aria-hidden", "true");
    body.appendChild(dot);
    body.appendChild(ring);
    document.documentElement.classList.add("has-cursor");

    var mx = -100, my = -100, rx = -100, ry = -100;
    var cursorRunning = false;
    var shown = false;

    var cursorFrame = function () {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      ring.style.translate = rx.toFixed(1) + "px " + ry.toFixed(1) + "px";
      if (Math.abs(mx - rx) > 0.2 || Math.abs(my - ry) > 0.2) {
        raf(cursorFrame);
      } else {
        cursorRunning = false;
      }
    };

    var setState = function (state, label) {
      if (state) {
        ring.setAttribute("data-state", state);
      } else {
        ring.removeAttribute("data-state");
      }
      ring.textContent = label || "";
      dot.classList.toggle("is-hidden", state === "view");
    };

    window.addEventListener("mousemove", function (e) {
      mx = e.clientX;
      my = e.clientY;
      dot.style.translate = mx + "px " + my + "px";
      if (!shown) {
        shown = true;
        rx = mx; ry = my;
        dot.classList.add("is-visible");
        ring.classList.add("is-visible");
      }
      if (!cursorRunning) { cursorRunning = true; raf(cursorFrame); }
    }, { passive: true });

    document.addEventListener("mouseover", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest("input, textarea, select")) {
        setState("text");
      } else if (t.closest(".portfolio-card")) {
        setState("view", "View");
      } else if (t.closest(".visual-card")) {
        setState("view", "Zoom");
      } else if (t.closest("a, button, summary, label, [role='button']")) {
        setState("link");
      } else {
        setState(null);
      }
    });

    document.addEventListener("mousedown", function () {
      if (!ring.getAttribute("data-state")) ring.setAttribute("data-state", "down");
    });
    document.addEventListener("mouseup", function () {
      if (ring.getAttribute("data-state") === "down") ring.removeAttribute("data-state");
    });
    document.documentElement.addEventListener("mouseleave", function () {
      dot.classList.remove("is-visible");
      ring.classList.remove("is-visible");
      shown = false;
    });
  }

  /* ---------- 3. 3D tilt on cards ---------- */
  if (canHover && !reduce) {
    var TILT_SELECTOR = ".portfolio-card, .service-card, .process-step, .info-panel:not(.panel-highlight)";
    var tilted = null;
    var backTween = null;

    var applyTilt = function (el, nx, ny, max) {
      var angle = Math.sqrt(nx * nx + ny * ny) * max;
      el.style.rotate = (-ny).toFixed(3) + " " + nx.toFixed(3) + " 0 " + angle.toFixed(2) + "deg";
    };

    var releaseTilt = function (el, nx, ny, max) {
      if (backTween) cancelAnimationFrame(backTween);
      var start = performance.now();
      var step = function (now) {
        var t = Math.min(1, (now - start) / 350);
        var k = 1 - Math.pow(1 - t, 3);
        applyTilt(el, nx * (1 - k), ny * (1 - k), max);
        if (t < 1) {
          backTween = raf(step);
        } else {
          el.style.rotate = "";
          backTween = null;
        }
      };
      backTween = raf(step);
    };

    var last = { nx: 0, ny: 0, max: 6 };

    document.addEventListener("mousemove", function (e) {
      if (isOwner()) return;
      var card = e.target && e.target.closest ? e.target.closest(TILT_SELECTOR) : null;
      if (card !== tilted) {
        if (tilted) releaseTilt(tilted, last.nx, last.ny, last.max);
        tilted = card;
      }
      if (!card) return;
      if (backTween) { cancelAnimationFrame(backTween); backTween = null; }
      var r = card.getBoundingClientRect();
      var nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      var ny = ((e.clientY - r.top) / r.height) * 2 - 1;
      var max = card.classList.contains("portfolio-card") ? 9 : 6;
      last = { nx: nx, ny: ny, max: max };
      applyTilt(card, nx, ny, max);
      if (card.classList.contains("portfolio-card")) {
        card.style.setProperty("--gx", ((nx + 1) * 50).toFixed(1) + "%");
        card.style.setProperty("--gy", ((ny + 1) * 50).toFixed(1) + "%");
      }
    }, { passive: true });

    document.documentElement.addEventListener("mouseleave", function () {
      if (tilted) { releaseTilt(tilted, last.nx, last.ny, last.max); tilted = null; }
    });
  }

  /* ---------- 4. Giant outlined section words ---------- */
  var words = [];
  document.querySelectorAll(".section-heading").forEach(function (heading) {
    var section = heading.closest("section");
    if (!section || section.querySelector(":scope > .bg-word")) return;
    var eyebrow = heading.querySelector(".eyebrow");
    var text = eyebrow ? eyebrow.textContent.trim() : "";
    if (!text) return;
    section.classList.add("bg-host");
    var span = document.createElement("span");
    span.className = "bg-word";
    span.setAttribute("aria-hidden", "true");
    span.textContent = text.toUpperCase();
    section.insertBefore(span, section.firstChild);
    words.push({ section: section, el: span });
  });

  if (words.length && !reduce) {
    var wordTick = false;
    var updateWords = function () {
      wordTick = false;
      var vh = window.innerHeight;
      for (var i = 0; i < words.length; i++) {
        var r = words[i].section.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) continue;
        var p = (vh - r.top) / (vh + r.height);
        p = Math.max(0, Math.min(1, p));
        words[i].el.style.setProperty("--wx", ((p - 0.5) * -420).toFixed(1) + "px");
      }
    };
    var requestWords = function () {
      if (!wordTick) { wordTick = true; raf(updateWords); }
    };
    window.addEventListener("scroll", requestWords, { passive: true });
    window.addEventListener("resize", requestWords);
    updateWords();
  }

  /* ---------- 5. Magnetic buttons ---------- */
  if (canHover && !reduce) {
    var active = null;
    var resetMagnet = function () {
      if (active) { active.style.translate = ""; active = null; }
    };
    document.addEventListener("mousemove", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest(".primary-btn, .nav-cta") : null;
      if (btn !== active) resetMagnet();
      if (!btn) return;
      active = btn;
      var r = btn.getBoundingClientRect();
      var x = (e.clientX - (r.left + r.width / 2)) / r.width;
      var y = (e.clientY - (r.top + r.height / 2)) / r.height;
      btn.style.translate = (x * 12).toFixed(1) + "px " + (y * 9).toFixed(1) + "px";
    }, { passive: true });
    window.addEventListener("blur", resetMagnet);
  }

  /* ---------- 6. Rolling headline word ---------- */
  var highlight = document.querySelector(".hero-copy h1 .highlight");
  var rollTimer = null;
  var rollStart = null;
  var original = null;

  function stopRoll() {
    if (rollTimer) { clearInterval(rollTimer); rollTimer = null; }
    if (rollStart) { clearTimeout(rollStart); rollStart = null; }
    if (original !== null && highlight) {
      highlight.innerHTML = original;
      original = null;
    }
  }

  function startRoll() {
    if (reduce || !highlight || original !== null || isOwner()) return;
    var base = highlight.textContent.trim();
    if (!base) return;

    original = highlight.innerHTML;
    var list = [base, "watching.", "sharing."];
    var roll = document.createElement("span");
    roll.className = "roll";
    var els = list.map(function (text, i) {
      var s = document.createElement("span");
      s.className = "roll-word" + (i === 0 ? " is-active" : "");
      if (i > 0) s.setAttribute("aria-hidden", "true");
      s.textContent = text;
      roll.appendChild(s);
      return s;
    });
    highlight.textContent = "";
    highlight.appendChild(roll);

    var index = 0;
    rollStart = setTimeout(function () {
      rollTimer = setInterval(function () {
        if (document.hidden) return;
        var current = els[index];
        index = (index + 1) % els.length;
        var next = els[index];
        current.classList.remove("is-active");
        current.classList.add("is-out");
        next.classList.add("is-active");
        setTimeout(function () { current.classList.remove("is-out"); }, 900);
      }, 2800);
    }, 3500);
  }

  if (highlight) {
    startRoll();
    // In Owner Mode or while editing the page, show the real text so edits are never affected.
    new MutationObserver(function () {
      if (isOwner()) { stopRoll(); } else { startRoll(); }
    }).observe(body, { attributes: true, attributeFilter: ["class"] });
  }

  /* ---------- 7. Section headings fade and rise ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    var headings = document.querySelectorAll(".section-heading h2, .about-copy-block h2, .contact-copy h2");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("kt-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });

    headings.forEach(function (h) {
      h.classList.add("kt");
      io.observe(h);
    });
  }
})();
