// Games page: screenshot pages (swipe, mouse drag, arrows), enlarged screenshots, and trailers
// played from the key art. Markup: src/_includes/partials/game-entry.liquid and src/pages/games.liquid.
// The same pager turns the pages of "My games" at the end of blog posts (partials/game-strip.liquid) and
// a post's picture cards (partials/cards.liquid).
// Styles: the "Games page media" section of src/styles/site.css.
(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DURATION = reduceMotion ? 0 : 280;
  const EASING = "cubic-bezier(0.2, 0.8, 0.2, 1)";

  /* ---------- Screenshot pages ---------- */

  let suppressClick = false; // set by a mouse drag so releasing it doesn't open a screenshot

  for (const box of document.querySelectorAll("[data-shots]")) {
    const track = box.querySelector("[data-track]");
    const pages = [...track.children];
    const prev = box.querySelector("[data-prev]");
    const next = box.querySelector("[data-next]");
    const count = box.parentElement.querySelector("[data-page]"); // "3 / 9" under picture cards
    if (pages.length < 2) continue;

    const pageWidth = () => pages[1].offsetLeft - pages[0].offsetLeft;
    const current = () => Math.round(track.scrollLeft / pageWidth());
    let target = null; // page being scrolled to by an arrow or a drag
    // The right arrow is always there: on the last page it goes back to the first.
    const updateArrows = (i = target ?? current()) => {
      prev.hidden = i <= 0;
      if (count) count.textContent = Math.max(0, Math.min(pages.length - 1, i)) + 1;
    };
    const goTo = (i) => {
      target = Math.max(0, Math.min(pages.length - 1, i));
      updateArrows();
      track.scrollTo({ left: target * pageWidth(), behavior: reduceMotion ? "auto" : "smooth" });
    };
    // Repeated arrow clicks during the smooth scroll continue from the page already chosen.
    const from = () => target ?? current();
    let settle;
    const settled = () => {
      target = null;
      updateArrows();
    };

    next.addEventListener("click", () => goTo((from() + 1) % pages.length));
    prev.addEventListener("click", () => goTo(from() - 1));
    track.addEventListener(
      "scroll",
      () => {
        updateArrows();
        clearTimeout(settle);
        settle = setTimeout(settled, 150); // scrolling has stopped (works where "scrollend" doesn't exist)
      },
      { passive: true },
    );
    updateArrows();

    // Touch and trackpads scroll the track natively (with snapping); a mouse needs dragging.
    let drag = null;
    track.addEventListener("dragstart", (e) => e.preventDefault());
    track.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      target = null;
      drag ={ id: e.pointerId, x: e.clientX, left: track.scrollLeft, page: current(), moved: false };
    });
    track.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < 6) return;
        drag.moved = true;
        track.setPointerCapture(e.pointerId);
        track.classList.add("dragging");
      }
      track.scrollLeft = drag.left - dx;
    });
    const endDrag = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { moved, x, page } = drag;
      drag = null;
      if (!moved) return;
      const dx = e.clientX - x;
      track.classList.remove("dragging");
      // A short pull is enough to turn the page; otherwise settle back.
      goTo(Math.abs(dx) > 40 ? page + (dx < 0 ? 1 : -1) : page);
      suppressClick = true;
      setTimeout(() => (suppressClick = false));
    };
    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);
  }

  // Releasing a mouse drag doesn't click what's under the pointer (a screenshot, or a game's link).
  document.addEventListener(
    "click",
    (e) => {
      if (suppressClick && e.target.closest("[data-track]")) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );

  /* ---------- Enlarged view (screenshots and trailers) ---------- */

  const dialog = document.querySelector("[data-lightbox]");
  if (!dialog) return;
  const frame = dialog.querySelector("[data-frame]");
  let source = null; // the key art or screenshot the view grows from and shrinks back to
  let ratio = 16 / 9;
  let busy = false;

  // A "reasonable window size": up to 90% of the width and 85% of the height, keeping the image's shape.
  // Upright pictures use a phone's full width: they already nearly fill it on the page.
  const targetRect = () => {
    let width = Math.min(innerWidth * (ratio < 1 && innerWidth < 640 ? 1 : 0.9), 1600);
    let height = width / ratio;
    if (height > innerHeight * 0.85) {
      height = innerHeight * 0.85;
      width = height * ratio;
    }
    return { left: (innerWidth - width) / 2, top: (innerHeight - height) / 2, width, height };
  };
  const place = (r) => {
    Object.assign(frame.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  };
  // Transform that makes the frame (at rect `to`) cover rect `from`.
  const cover = (from, to) => ({
    transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`,
  });
  const onScreen = (r) => r.width > 0 && r.bottom > 0 && r.top < innerHeight;

  async function open(el, children) {
    if (busy || dialog.open) return false;
    busy = true;
    source = el;
    const img = el.querySelector("img");
    ratio = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 16 / 9;
    const start = img.getBoundingClientRect();
    const end = targetRect();
    frame.replaceChildren(...children(img, end));
    place(end);
    dialog.showModal();
    requestAnimationFrame(() => dialog.classList.add("is-open"));
    await frame.animate([cover(start, end), { transform: "none" }], { duration: DURATION, easing: EASING }).finished;
    busy = false;
    return true;
  }

  async function close() {
    if (busy || !dialog.open) return;
    busy = true;
    frame.querySelector("iframe")?.remove(); // stop the trailer at once
    dialog.classList.remove("is-open");
    const end = frame.getBoundingClientRect();
    const back = source?.querySelector("img")?.getBoundingClientRect();
    const keyframes = back && onScreen(back) ? [{ transform: "none" }, cover(back, end)] : [{ opacity: 1 }, { opacity: 0 }];
    await frame.animate(keyframes, { duration: DURATION, easing: EASING, fill: "forwards" }).finished;
    dialog.close();
    frame.getAnimations().forEach((a) => a.cancel());
    frame.replaceChildren();
    source?.focus({ preventScroll: true });
    source = null;
    busy = false;
  }

  // The image already on the page, shown at once while a sharper copy (or the video) loads.
  const preview = (img) => Object.assign(new Image(), { src: img.currentSrc || img.src, alt: "" });

  function openScreenshot(el) {
    open(el, (img, end) => {
      const sharp = new Image();
      sharp.className = "lightbox-hi";
      sharp.alt = img.alt;
      sharp.sizes = `${Math.round(end.width)}px`; // before srcset, so the right width is picked
      sharp.srcset = img.srcset;
      sharp.src = img.src;
      sharp.decode().then(() => sharp.classList.add("loaded"), () => {});
      return [preview(img), sharp];
    });
  }

  async function openTrailer(el) {
    if (!(await open(el, (img) => [preview(img)]))) return;
    if (source !== el) return;
    const video = document.createElement("iframe");
    video.src = el.dataset.video;
    video.title = el.getAttribute("aria-label");
    video.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
    video.allowFullscreen = true;
    video.referrerPolicy = "strict-origin-when-cross-origin";
    frame.append(video);
  }

  document.addEventListener("click", (e) => {
    if (dialog.open) return;
    const shot = e.target.closest("[data-zoom]");
    if (shot) return openScreenshot(shot);
    const keyArt = e.target.closest("[data-video]");
    if (keyArt) openTrailer(keyArt);
  });

  // Close: the × button, a click anywhere on the overlay or the image, or Esc.
  dialog.addEventListener("click", (e) => {
    if (!e.target.closest("iframe")) close();
  });
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  addEventListener("resize", () => {
    if (dialog.open && !busy) place(targetRect());
  });
})();
