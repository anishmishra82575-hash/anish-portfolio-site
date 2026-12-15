/* ===== Scroll-led showreel. Plain JavaScript, no libraries. ===== */
(function () {
  "use strict";

  // Each number refers to the matching position in SRC below.
  var SCENE_ORDERS = [
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    [10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
    [1, 3, 5, 7, 9, 2, 4, 6, 8, 10],
    [6, 7, 8, 9, 10, 1, 2, 3, 4, 5]
  ];
  var SCENES = [
    { title: "PORTFOLIO", lines: ["WELCOME", "TO MY"], length: 1300, size: 230 },
    { title: "WORK", lines: ["SELECTED"], length: 760, size: 260 },
    { title: "STYLE", lines: ["MY", "DESIGN"], length: 880, size: 250 },
    { title: "CLIENTS", lines: ["WORKING", "WITH"], length: 1120, size: 235 }
  ];
  var SRC = [
    "public/images/hero/hero-1.jpg",
    "public/images/portfolio/portfolio-01.jpg",
    "public/images/hero/hero-2.jpg",
    "public/images/portfolio/portfolio-02.jpg",
    "public/images/portfolio/portfolio-03.jpg",
    "public/images/hero/hero-3.jpg",
    "public/images/portfolio/portfolio-04.jpg",
    "public/images/portfolio/portfolio-05.jpg",
    "public/images/portfolio/portfolio-06.jpg",
    "public/images/portfolio/portfolio-07.jpg"
  ];
  var TILT = [-3, 2, -2, 3, -1, 2, -3, 1, -2, 3];
  var TAU = Math.PI * 2;
  var BASE_SPEED = 0.15;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var track = document.getElementById("sr-scroll-track");
  var mainScene = document.getElementById("scene");
  var lightbox = document.getElementById("sr-lightbox");
  var lightboxImg = document.getElementById("sr-lightbox-img");
  var lightboxClose = document.getElementById("sr-lightbox-close");
  if (!track || !mainScene || !lightbox || !lightboxImg || !lightboxClose) return;

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function easeOutBack(value) {
    var c1 = 1.25, c3 = c1 + 1;
    return 1 + c3 * Math.pow(value - 1, 3) + c1 * Math.pow(value - 1, 2);
  }
  function easeInOut(value) {
    return value * value * (3 - 2 * value);
  }

  function renameCloneIds(clone, suffix) {
    var replacements = {};
    Array.prototype.forEach.call(clone.querySelectorAll("[id]"), function (node) {
      var previous = node.id;
      node.id = previous + suffix;
      replacements[previous] = node.id;
    });
    Array.prototype.forEach.call(clone.querySelectorAll("*"), function (node) {
      Array.prototype.forEach.call(node.attributes, function (attribute) {
        var value = attribute.value;
        Object.keys(replacements).forEach(function (previous) {
          value = value.replace(new RegExp("url\\(#" + previous + "\\)", "g"), "url(#" + replacements[previous] + ")");
          if (value === "#" + previous) value = "#" + replacements[previous];
        });
        if (value !== attribute.value) node.setAttribute(attribute.name, value);
      });
    });
  }

  var sceneNodes = [mainScene];
  if (reduce) {
    for (var copyIndex = 1; copyIndex < SCENES.length; copyIndex++) {
      var copy = document.createElement("section");
      copy.className = mainScene.className;
      copy.innerHTML = mainScene.innerHTML;
      copy.classList.add("sr-static-scene");
      copy.setAttribute("aria-label", "Showreel scene " + (copyIndex + 1));
      renameCloneIds(copy, "-static-" + copyIndex);
      track.appendChild(copy);
      sceneNodes.push(copy);
    }
  }

  function makePanel(node, sceneIndex) {
    var panel = {
      node: node,
      title: node.querySelector(".sr-title"),
      titleTexts: node.querySelectorAll(".sr-title-text"),
      block: node.querySelector(".sr-block"),
      slice: node.querySelector(".sr-slice"),
      label: node.querySelector(".sr-welcome"),
      orbit: node.querySelector(".sr-orbit"),
      orbitSpin: node.querySelector(".sr-orbit-spin"),
      center: node.querySelector(".sr-center"),
      progressBar: node.querySelector(".sr-bar i"),
      counter: node.querySelector(".sr-counter strong"),
      cards: [],
      width: 0,
      height: 0,
      centerX: 0,
      centerY: 0,
      radiusX: 0,
      radiusY: 0,
      left: 0,
      top: 0,
      currentScene: -1,
      frontIndex: -1,
      order: SCENE_ORDERS[sceneIndex]
    };

    SRC.forEach(function (_, index) {
      var card = document.createElement("button");
      card.type = "button";
      card.className = "sr-card";
      var img = document.createElement("img");
      img.decoding = "async";
      img.draggable = false;
      var tag = document.createElement("span");
      tag.className = "sr-tag";
      card.appendChild(img);
      card.appendChild(tag);
      node.appendChild(card);
      panel.cards.push(card);
    });
    return panel;
  }

  var panels = sceneNodes.map(function (node, index) {
    return makePanel(node, reduce ? index : 0);
  });
  var mainPanel = panels[0];
  var dots = Array.prototype.slice.call(document.querySelectorAll(".sr-scene-dot"));
  var sceneCount = document.getElementById("sr-scene-count");
  var scrollHint = document.getElementById("sr-scroll-hint");
  var hintArrow = scrollHint ? scrollHint.querySelector("i") : null;
  var crosshair = mainScene.querySelector(".sr-cross");
  var plusMarks = Array.prototype.slice.call(mainScene.querySelectorAll(".sr-plus"));

  function setPanelScene(panel, sceneIndex) {
    var scene = SCENES[sceneIndex];
    panel.currentScene = sceneIndex;
    panel.order = SCENE_ORDERS[sceneIndex];
    panel.title.setAttribute("aria-label", scene.title);
    Array.prototype.forEach.call(panel.titleTexts, function (text) {
      text.textContent = scene.title;
      text.setAttribute("textLength", scene.length);
      text.setAttribute("lengthAdjust", "spacingAndGlyphs");
      text.style.fontSize = scene.size + "px";
    });
    panel.label.replaceChildren();
    scene.lines.forEach(function (line, index) {
      if (index) panel.label.appendChild(document.createElement("br"));
      panel.label.appendChild(document.createTextNode(line));
    });
    panel.cards.forEach(function (card, slot) {
      var imageNumber = panel.order[slot];
      var img = card.querySelector("img");
      img.src = SRC[imageNumber - 1];
      img.alt = "Thumbnail design sample " + imageNumber;
      card.setAttribute("aria-label", "Open thumbnail " + imageNumber);
      card.dataset.imageIndex = String(imageNumber - 1);
      card.querySelector(".sr-tag").textContent = "Thumbnail " + pad(imageNumber);
    });
    panel.frontIndex = -1;
  }

  panels.forEach(function (panel, index) {
    setPanelScene(panel, index);
  });

  var viewportWidth = 0, viewportHeight = 0;
  var trackStart = 0, maxScroll = 1, segmentLength = 1;
  var targetScroll = window.scrollY || window.pageYOffset || 0;
  var smoothScroll = targetScroll;
  var angle = Math.PI / 2;
  var velocity = 0;
  var slow = 1;
  var hoverCard = null;
  var dragging = false;
  var pendingDrag = null;
  var dragLastX = 0, dragLastTime = 0;
  var suppressClickUntil = 0;
  var suppressClickCard = null;
  var returnFocus = null;
  var depthX = 0, depthY = 0, targetDepthX = 0, targetDepthY = 0;
  var centerProgress = 0;
  var activeScene = -1;
  var lastFrameTime = 0, elapsed = 0;

  function layout() {
    viewportWidth = window.innerWidth;
    viewportHeight = window.innerHeight;
    var mobile = viewportWidth < 760;
    segmentLength = mobile ? viewportHeight * 0.78 : viewportHeight;
    if (reduce) {
      track.style.height = "auto";
    } else {
      track.style.height = (viewportHeight + segmentLength * (SCENES.length - 1)) + "px";
    }

    panels.forEach(function (panel) {
      var width = panel.node.clientWidth;
      var height = panel.node.clientHeight;
      var small = width < 760;
      var sceneRect = panel.node.getBoundingClientRect();
      var titleRect = panel.title.getBoundingClientRect();
      var titleBottom = titleRect.top - sceneRect.top + titleRect.height * 0.675;
      var bottomSpace = small ? 134 : 84;
      var cardWidth = small ? clamp(width * 0.36, 112, 180) : clamp(width * 0.19, 150, 290);
      if (height < 560) cardWidth = Math.min(cardWidth, clamp((height - titleBottom - bottomSpace - 56) * 0.72, 110, 180));
      var radiusX = small ? width * 0.36 : Math.min(width * 0.4, 600);
      var cardHeight = cardWidth * 9 / 16;
      var backHeight = cardHeight * 0.6;
      var frontHeight = cardHeight * 1.12;
      var available = height - titleBottom - 14 - bottomSpace;
      var radiusY = Math.min(radiusX * 0.42, Math.max(34, (available - (backHeight + frontHeight) / 2) / 2));
      var centerX = width / 2;
      var centerY = titleBottom + 10 + backHeight / 2 + radiusY;

      panel.width = width;
      panel.height = height;
      panel.left = sceneRect.left;
      panel.top = sceneRect.top;
      panel.centerX = centerX;
      panel.centerY = centerY;
      panel.radiusX = radiusX;
      panel.radiusY = radiusY;
      panel.node.style.setProperty("--cw", cardWidth.toFixed(1) + "px");
      panel.node.style.setProperty("--mw", (cardWidth * 0.64).toFixed(1) + "px");
      panel.node.style.setProperty("--cx", centerX.toFixed(1) + "px");
      panel.node.style.setProperty("--cy", centerY.toFixed(1) + "px");
      var orbitSize = (2 * radiusX * 460) / 420;
      panel.orbit.style.width = orbitSize.toFixed(1) + "px";
      panel.orbit.style.height = orbitSize.toFixed(1) + "px";
      panel.orbit.style.scale = "1 " + (radiusY / radiusX).toFixed(4);
    });

    var trackRect = track.getBoundingClientRect();
    trackStart = trackRect.top + (window.scrollY || window.pageYOffset || 0);
    maxScroll = Math.max(1, track.offsetHeight - viewportHeight);
    targetScroll = window.scrollY || window.pageYOffset || 0;
    smoothScroll = targetScroll;
  }

  function updateIndicator(sceneIndex) {
    if (activeScene === sceneIndex) return;
    activeScene = sceneIndex;
    if (sceneCount) sceneCount.textContent = pad(sceneIndex + 1) + " / " + pad(SCENES.length);
    dots.forEach(function (dot, index) {
      dot.classList.toggle("is-active", index === sceneIndex);
      if (index === sceneIndex) dot.setAttribute("aria-current", "step");
      else dot.removeAttribute("aria-current");
    });
    mainScene.classList.toggle("is-last-scene", sceneIndex === SCENES.length - 1);
    centerProgress = 0;
  }

  function drawPanel(panel, drawAngle, intro, transition, time, staticMode) {
    var bestDepth = -2;
    var bestIndex = 0;
    var incoming = transition >= 0.5 ? (transition - 0.5) * 2 : 0;
    var outgoing = transition >= 0 ? Math.min(1, transition * 2) : 0;
    var collapse = transition >= 0 && transition < 0.5 ? easeInOut(outgoing) : 0;
    var flyIn = transition >= 0.5 ? incoming : 1;

    panel.cards.forEach(function (card, index) {
      var imageIndex = Number(card.dataset.imageIndex);
      var cardAngle = drawAngle + index * TAU / SRC.length;
      var sine = Math.sin(cardAngle);
      var depth = (sine + 1) / 2;
      var initial = staticMode ? 1 : clamp((intro - 0.15 - index * 0.055) / 0.8, 0, 1);
      var spread = staticMode ? 1 : easeOutBack(initial);

      if (transition >= 0 && transition < 0.5) {
        spread *= 1 - 0.96 * collapse;
      } else if (transition >= 0.5) {
        var staggered = clamp((flyIn - index * 0.035) / 0.68, 0, 1);
        spread = easeOutBack(staggered);
      }

      var x = Math.cos(cardAngle) * panel.radiusX * spread;
      var y = sine * panel.radiusY * spread;
      var hoverScale = card === hoverCard ? 1.1 : 1;
      var scale = (0.6 + 0.52 * depth) * (0.25 + 0.75 * spread) * hoverScale;
      var rotation = (Math.cos(cardAngle) * 9 + TILT[imageIndex]) * spread;
      var opacity = (staticMode ? 1 : Math.min(1, initial * 3)) * (0.5 + 0.5 * depth);
      if (transition >= 0 && transition < 0.5) opacity *= 1 - collapse * 0.92;
      if (transition >= 0.5) opacity *= Math.min(1, clamp((flyIn - index * 0.035) / 0.2, 0, 1));
      if (spread < 0.01) opacity = 0;

      card.style.transform =
        "translate3d(" + (panel.centerX + (panel === mainPanel ? depthX : 0) + x).toFixed(1) + "px," +
        (panel.centerY + (panel === mainPanel ? depthY : 0) + y).toFixed(1) + "px,0) translate(-50%,-50%) rotate(" +
        rotation.toFixed(2) + "deg) scale(" + scale.toFixed(3) + ")";
      card.style.opacity = opacity.toFixed(3);
      card.style.zIndex = card === hoverCard ? 150 : String(Math.round(depth * 100));

      if (sine > bestDepth) {
        bestDepth = sine;
        bestIndex = index;
      }
    });

    if (bestIndex !== panel.frontIndex) {
      if (panel.frontIndex >= 0) panel.cards[panel.frontIndex].classList.remove("is-front");
      panel.frontIndex = bestIndex;
      panel.cards[bestIndex].classList.add("is-front");
      panel.counter.textContent = pad(Number(panel.cards[bestIndex].dataset.imageIndex) + 1) + " / " + pad(SRC.length);
    }

    if (panel === mainPanel) {
      panel.orbitSpin.style.transform = "rotate(" + (time * 360 / 70 + drawAngle * 10) + "deg)";
      var glitchPhase = (time + 1.8) % 5.5;
      var glitchStrength = Math.max(0, 1 - Math.abs(glitchPhase - 3.05) / 0.85);
      panel.slice.style.transform = "translateX(" + (Math.sin(time * 31) * 30 * glitchStrength).toFixed(1) + "px)";
    }
  }

  function applyTitleTransition(progress) {
    var opacity = 1, y = 0, blockScale = 1, orbitOpacity = 1;
    if (progress >= 0 && progress < 0.5) {
      var out = easeInOut(progress * 2);
      opacity = 1 - out;
      y = -70 * out;
      blockScale = 1 - out;
      orbitOpacity = 1 - out;
    } else if (progress >= 0.5) {
      var inside = clamp((progress - 0.5) * 2, 0, 1);
      opacity = inside;
      y = 70 * (1 - easeOutBack(inside));
      blockScale = easeOutBack(inside);
      orbitOpacity = inside;
    }
    mainPanel.title.style.opacity = opacity.toFixed(3);
    mainPanel.title.style.translate = "calc(-50% + var(--tx)) calc(var(--ty) + " + y.toFixed(1) + "px)";
    mainPanel.block.style.transform = "scaleY(" + clamp(blockScale, 0, 1.12).toFixed(3) + ")";
    mainPanel.orbit.style.opacity = orbitOpacity.toFixed(3);
  }

  function frame(now) {
    if (!lastFrameTime) lastFrameTime = now;
    var dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    elapsed += dt;

    if (!reduce) {
      smoothScroll += (targetScroll - smoothScroll) * Math.min(1, dt * 7);
      if (Math.abs(targetScroll - smoothScroll) < 0.2) smoothScroll = targetScroll;
      slow += ((hoverCard && !dragging ? 0 : 1) - slow) * Math.min(1, dt * 4);
      if (!dragging) {
        angle += (BASE_SPEED * slow + velocity) * dt;
        velocity *= Math.pow(0.05, dt);
      }
      depthX += (targetDepthX - depthX) * Math.min(1, dt * 3);
      depthY += (targetDepthY - depthY) * Math.min(1, dt * 3);

      var progress = clamp((smoothScroll - trackStart) / maxScroll, 0, 1) * (SCENES.length - 1);
      var section = Math.min(SCENES.length - 1, Math.floor(progress));
      var local = progress - section;
      var transition = section < SCENES.length - 1 && local > 0.6 ? clamp((local - 0.6) / 0.4, 0, 1) : -1;
      var visualScene = transition >= 0.5 ? section + 1 : section;
      if (visualScene >= SCENES.length) visualScene = SCENES.length - 1;

      if (mainPanel.currentScene !== visualScene) setPanelScene(mainPanel, visualScene);
      updateIndicator(visualScene);

      if (scrollHint) scrollHint.classList.toggle("is-hidden", targetScroll > trackStart + 8);
      applyTitleTransition(transition);
      var scrollAngle = progress * 0.55;
      var intro = clamp(elapsed / 1.5, 0, 1);
      drawPanel(mainPanel, angle + scrollAngle, intro, transition, elapsed, false);
      centerProgress = (centerProgress + dt / 5) % 1;
      mainPanel.progressBar.style.transform = "scaleX(" + centerProgress.toFixed(3) + ")";

      if (crosshair) crosshair.style.transform = "rotate(" + (elapsed * 22).toFixed(1) + "deg)";
      plusMarks.forEach(function (mark, index) {
        var phase = elapsed * 2 + index * 1.7;
        mark.style.opacity = (0.25 + (Math.sin(phase) + 1) * 0.375).toFixed(2);
        mark.style.transform = "rotate(" + ((Math.sin(phase) + 1) * 45).toFixed(1) + "deg)";
      });
      if (hintArrow) hintArrow.style.translate = "0 " + (Math.sin(elapsed * 5) * 3).toFixed(1) + "px";
    } else {
      panels.forEach(function (panel, index) {
        drawPanel(panel, Math.PI / 2, 1, -1, 0, true);
        panel.progressBar.style.transform = "scaleX(0.35)";
      });
    }
    if (!reduce) requestAnimationFrame(frame);
  }

  panels.forEach(function (panel) {
    panel.cards.forEach(function (card) {
      card.addEventListener("pointerenter", function () { hoverCard = card; });
      card.addEventListener("pointerleave", function () { if (hoverCard === card) hoverCard = null; });
      card.addEventListener("click", function (event) {
        if (card === suppressClickCard && performance.now() < suppressClickUntil) {
          suppressClickCard = null;
          event.preventDefault();
          return;
        }
        openViewer(Number(card.dataset.imageIndex), card);
      });
    });
  });

  function pointerDown(event) {
    if (reduce || (event.pointerType === "mouse" && event.button !== 0)) return;
    if (event.target.closest && event.target.closest("a, .sr-scene-dot")) return;
    pendingDrag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      card: event.target.closest ? event.target.closest(".sr-card") : null
    };
    dragLastX = event.clientX;
    dragLastTime = performance.now();
  }

  function pointerMove(event) {
    if (!reduce && event.pointerType !== "touch") {
      var mx = (event.clientX - mainPanel.left - mainPanel.width / 2) / Math.max(1, mainPanel.width);
      var my = (event.clientY - mainPanel.top - mainPanel.height / 2) / Math.max(1, mainPanel.height);
      targetDepthX = clamp(-mx * 34, -17, 17);
      targetDepthY = clamp(-my * 18, -9, 9);
      mainScene.style.setProperty("--tx", (mx * 14).toFixed(1) + "px");
      mainScene.style.setProperty("--ty", (my * 8).toFixed(1) + "px");
    }
    if (!pendingDrag || pendingDrag.id !== event.pointerId) return;
    var dxFromStart = event.clientX - pendingDrag.x;
    var dyFromStart = event.clientY - pendingDrag.y;
    if (!dragging) {
      if (Math.abs(dyFromStart) > 8 && Math.abs(dyFromStart) > Math.abs(dxFromStart)) {
        pendingDrag = null;
        return;
      }
      if (Math.abs(dxFromStart) < 6 || Math.abs(dxFromStart) <= Math.abs(dyFromStart) * 1.15) return;
      dragging = true;
      angle += dxFromStart * 0.006;
      dragLastX = event.clientX;
      dragLastTime = performance.now();
      velocity = 0;
      mainScene.classList.add("is-dragging");
      if (pendingDrag.card) {
        suppressClickCard = pendingDrag.card;
        suppressClickUntil = performance.now() + 500;
      }
    }
    var now = performance.now();
    var dx = event.clientX - dragLastX;
    var deltaAngle = dx * 0.006;
    angle += deltaAngle;
    velocity = clamp(deltaAngle / Math.max(0.008, (now - dragLastTime) / 1000), -5, 5);
    dragLastX = event.clientX;
    dragLastTime = now;
  }

  function pointerUp(event) {
    if (pendingDrag && pendingDrag.id === event.pointerId) pendingDrag = null;
    if (!dragging) return;
    dragging = false;
    mainScene.classList.remove("is-dragging");
    if (performance.now() - dragLastTime > 90) velocity = 0;
  }

  mainScene.addEventListener("pointerdown", pointerDown);
  window.addEventListener("pointermove", pointerMove, { passive: true });
  window.addEventListener("pointerup", pointerUp);
  window.addEventListener("pointercancel", pointerUp);

  function openViewer(index, sourceCard) {
    lightboxImg.src = SRC[index];
    lightboxImg.alt = "Thumbnail design sample " + (index + 1);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    returnFocus = sourceCard;
    if (sourceCard) sourceCard.focus();
    lightboxClose.focus();
  }
  function closeViewer() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    if (returnFocus) returnFocus.focus();
    returnFocus = null;
  }
  lightboxClose.addEventListener("click", closeViewer);
  lightbox.addEventListener("click", function (event) { if (event.target === lightbox) closeViewer(); });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && lightbox.classList.contains("is-open")) closeViewer();
  });

  dots.forEach(function (dot) {
    dot.addEventListener("click", function () {
      var index = Number(dot.dataset.sceneTarget);
      if (reduce || index < 0 || index >= SCENES.length) return;
      window.scrollTo({ top: trackStart + maxScroll * index / (SCENES.length - 1), behavior: "smooth" });
    });
  });

  window.addEventListener("scroll", function () {
    targetScroll = window.scrollY || window.pageYOffset || 0;
  }, { passive: true });
  window.addEventListener("resize", layout, { passive: true });
  layout();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(layout);
  }
  if (reduce) {
    updateIndicator(0);
  }
  requestAnimationFrame(frame);
})();
