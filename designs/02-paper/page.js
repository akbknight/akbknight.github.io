// The paper: today's date, the ticker, the photograph printed in dots, and charts that draw themselves.
(() => {
  const $ = (id) => document.getElementById(id), root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let halt = calm.matches;

  $("today").textContent = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" });

  // ---- the ticker: the most common titles and their middle offers. A click looks one up.
  const tape = $("tape"), title = $("title");
  const common = PAY.titles.filter((t) => t[0].length < 27 && !/\b(i|ii|iii|iv|v|vi|\d+)\b/.test(t[0])).slice(0, 26);
  tape.append(...common.map((t) => {
    const li = document.createElement("li"), b = document.createElement("button"), pay = document.createElement("b");
    b.type = "button"; pay.textContent = "$" + t[5].toLocaleString("en-US"); b.append(titleName(t[0]) + " ", pay); b.dataset.title = t[0];
    li.append(b); return li;
  }));
  const again = tape.cloneNode(true); // a second copy, so the strip has no end
  again.removeAttribute("id"); again.setAttribute("aria-hidden", "true"); again.querySelectorAll("button").forEach((b) => { b.tabIndex = -1; });
  tape.after(again);
  document.querySelector(".tape").addEventListener("click", (e) => {
    const b = e.target.closest("[data-title]"); if (!b) return;
    title.value = b.dataset.title; title.dispatchEvent(new Event("input")); title.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    $("pay").scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" });
  });
  const roll = () => document.querySelectorAll(".tape ul").forEach((ul) => { ul.style.animationDuration = tape.scrollWidth / 55 + "s"; });
  roll(); document.fonts.ready.then(roll);

  const pause = $("pause"), say = () => { root.toggleAttribute("data-still", halt); pause.textContent = halt ? "Play" : "Pause"; };
  pause.addEventListener("click", () => { halt = !halt; say(); if (!halt) next(); });
  say();

  // ---- the photograph. Two inks, each on its own tilted grid of dots. The reflecting pool moves.
  const board = $("photo"), pen = board.getContext("2d"), photo = new Image();
  const plate = document.createElement("canvas"), press = plate.getContext("2d");
  const POOL = { top: 648, bottom: 799, left: [163, 1.03], right: [277, 1.63] }; // in the photo's own pixels, 1100 wide
  let W = 0, H = 0, dpr = 1, k = 1, cut = null, tone = null, pool = [], inks = [], glass = null, seen = true, last = 0, waiting = false;
  const clamp = (v) => Math.max(0, Math.min(1, v));

  function measure() {
    const box = board.getBoundingClientRect(); if (!box.width) return false;
    [W, H, dpr] = [box.width, box.height, Math.min(2, devicePixelRatio || 1)];
    for (const c of [board, plate]) { c.width = W * dpr; c.height = H * dpr; }
    pen.setTransform(dpr, 0, 0, dpr, 0, 0); press.setTransform(dpr, 0, 0, dpr, 0, 0);
    k = Math.max(W / photo.width, H / photo.height);
    cut = { w: W / k, h: H / k }; cut.x = (photo.width - cut.w) * .1; cut.y = photo.height - cut.h;
    const small = document.createElement("canvas"); small.width = Math.ceil(W / 2); small.height = Math.ceil(H / 2);
    const c = small.getContext("2d", { willReadFrequently: true });
    c.drawImage(photo, cut.x, cut.y, cut.w, cut.h, 0, 0, small.width, small.height);
    tone = c.getImageData(0, 0, small.width, small.height);
    return true;
  }

  // how light a spot is, and how warm: 0 to 1
  function look(x, y) {
    const i = 4 * (Math.min(tone.width - 1, Math.max(0, x / 2 | 0)) + tone.width * Math.min(tone.height - 1, Math.max(0, y / 2 | 0)));
    const [r, g, b] = [tone.data[i], tone.data[i + 1], tone.data[i + 2]];
    return [(r * .3 + g * .59 + b * .11) / 255, clamp((r - b) / 110)];
  }

  function print() {
    const css = getComputedStyle(root), cell = W < 560 ? 4.2 : 5.6, night = root.dataset.sky === "night";
    inks = night ? [
      { color: css.getPropertyValue("--sky-ink"), tilt: .26, cell, much: (l, warm) => clamp(l * 1.5 - .12) * (1 - warm * .85) },
      { color: css.getPropertyValue("--ink"), tilt: .79, cell, much: (l, warm) => clamp((l - .34) * 1.9) * (.12 + warm) },
    ] : [
      { color: css.getPropertyValue("--sky-ink"), tilt: .26, cell, much: (l, warm) => clamp((.86 - l) * 1.45) * (1 - warm * .82) },
      { color: css.getPropertyValue("--ink"), tilt: .79, cell, much: (l) => clamp((.33 - l) * 4.4) },
    ];
    press.clearRect(0, 0, W, H); pool = inks.map(() => []);
    inks.forEach((ink, n) => {
      const cos = Math.cos(ink.tilt), sin = Math.sin(ink.tilt), reach = Math.hypot(W, H) / 2 + ink.cell;
      press.fillStyle = ink.color; press.beginPath();
      for (let v = -reach; v < reach; v += ink.cell) for (let u = -reach; u < reach; u += ink.cell) {
        const x = W / 2 + u * cos - v * sin, y = H / 2 + u * sin + v * cos;
        if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue;
        const px = cut.x + x / k, py = cut.y + y / k, down = py - POOL.top;
        if (down > 0 && py < POOL.bottom && px > POOL.left[0] - down * POOL.left[1] && px < POOL.right[0] + down * POOL.right[1]) pool[n].push([x, y, py]);
        else dot(press, ink, x, y, x);
      }
      press.fill();
    });
  }

  function dot(sheet, ink, x, y, from) {
    const much = ink.much(...look(from, y)); if (much < .02) return;
    const r = ink.cell * .72 * Math.sqrt(much);
    sheet.moveTo(x + r, y); sheet.arc(x, y, r, 0, 6.2832);
  }

  function show(time) {
    pen.clearRect(0, 0, W, H); pen.drawImage(plate, 0, 0, W, H);
    inks.forEach((ink, n) => {
      pen.fillStyle = ink.color; pen.beginPath();
      for (const [x, y, py] of pool[n]) {
        const deep = (py - POOL.top) / 150, sway = (Math.sin(py * .17 - time / 420) + .5 * Math.sin(py * .41 + time / 610)) * (1.5 + deep * 8) * k;
        dot(pen, ink, x, y, x + sway);
      }
      pen.fill();
    });
    if (glass) { // the photo itself, through a round window
      pen.save(); pen.beginPath(); pen.arc(glass[0], glass[1], W < 560 ? 60 : 92, 0, 6.2832); pen.clip();
      pen.drawImage(photo, cut.x, cut.y, cut.w, cut.h, 0, 0, W, H); pen.restore();
      pen.lineWidth = 4; pen.strokeStyle = getComputedStyle(root).getPropertyValue("--ink"); pen.stroke();
    }
  }

  function next() {
    if (waiting || halt || !seen || !tone) return;
    waiting = true;
    requestAnimationFrame((now) => { waiting = false; if (now - last > 70) { last = now; show(now); } next(); });
  }

  const redo = () => { if (!photo.width || !measure()) return; print(); show(last); next(); };
  photo.addEventListener("load", () => { redo(); new ResizeObserver(redo).observe(board); });
  photo.src = board.dataset.src;
  document.addEventListener("sky", () => { if (tone) { print(); show(last); } });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; next(); }).observe(board);
  const lens = (e) => { const b = board.getBoundingClientRect(); glass = [e.clientX - b.left, e.clientY - b.top]; if (tone && (halt || e.type === "pointerdown")) show(last); };
  board.addEventListener("pointermove", lens); board.addEventListener("pointerdown", lens);
  board.addEventListener("pointerleave", () => { glass = null; if (tone) show(last); });

  // ---- bars grow the first time you reach them
  if (!calm.matches) {
    const watch = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove("wait"); watch.unobserve(e.target); } }), { threshold: .35 });
    document.querySelectorAll(".bars").forEach((t) => { if (t.getBoundingClientRect().top > innerHeight * .8) { t.classList.add("wait"); watch.observe(t); } });
  }
})();
