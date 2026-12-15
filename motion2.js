/* ===== Motion layer v4 (add-on). Plain JavaScript, no libraries. =====
   1. Puts back the aurora light blobs (the CSS for them existed, but the elements were missing).
   2. Adds the morphing lime shape behind the hero thumbnails.
   3. Domino reveal: cards in portfolio, pricing and feedback pop in one after another.
   Delete this file and its <script> tag in index.html to remove all of it. */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var body = document.body;

  function isOwner() {
    return body.classList.contains("owner-mode") || body.classList.contains("site-editing");
  }

  /* ---------- 1. Aurora blobs ---------- */
  var ambient = document.getElementById("ambient");
  if (ambient && !ambient.querySelector(".ambient-blob")) {
    ["b3", "b2", "b1"].forEach(function (name) {
      var blob = document.createElement("div");
      blob.className = "ambient-blob " + name;
      ambient.insertBefore(blob, ambient.firstChild);
    });
  }

  /* ---------- 2. Morphing shape behind the hero cards ---------- */
  var heroVisual = document.querySelector(".hero-visual");
  if (heroVisual && !heroVisual.querySelector(".m2-morph")) {
    var morph = document.createElement("div");
    morph.className = "m2-morph";
    morph.setAttribute("aria-hidden", "true");
    heroVisual.insertBefore(morph, heroVisual.firstChild);
  }

  if (reduce) return;                       // visitors who asked for less motion get the calm version
  document.documentElement.classList.add("m2");

  /* ---------- 3. Domino reveal ---------- */
  if (!("IntersectionObserver" in window) || !document.documentElement.animate) return;

  function pop(el, index) {
    el.animate(
      [
        { opacity: 0, translate: "0 90px", scale: 0.8 },
        { opacity: 1, translate: "0 0", scale: 1 }
      ],
      {
        duration: 850,
        delay: index * 110,
        easing: "cubic-bezier(0.34, 1.56, 0.64, 1)",
        fill: "backwards"
      }
    );
    el.classList.remove("m2-pre");
  }

  function domino(container) {
    if (!container) return;
    var seen = new WeakSet();

    var io = new IntersectionObserver(function (entries) {
      var index = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        pop(entry.target, index++);
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });

    function scan() {
      if (isOwner()) return;                // never hide or move anything while you are editing
      Array.prototype.forEach.call(container.children, function (child) {
        if (seen.has(child)) return;
        seen.add(child);
        child.classList.add("m2-pre");
        io.observe(child);
      });
    }

    scan();
    new MutationObserver(scan).observe(container, { childList: true });
  }

  domino(document.getElementById("portfolio-grid"));
  domino(document.getElementById("pricing-grid"));
  domino(document.getElementById("testimonials-grid"));
})();
