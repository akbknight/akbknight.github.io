// The small things: Washington's clock and weather, day and night, the game, the footprints and the drawing pad.
(() => {
  const $ = (id) => document.getElementById(id), root = document.documentElement;
  const make = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const money = (n) => "$" + n.toLocaleString("en-US");

  // ---- Washington, now
  const clock = $("clock"), days = $("days"), air = $("air"), sky = $("sky");
  if (clock) {
    const tell = () => { clock.textContent = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }); };
    tell(); setInterval(tell, 10000);
  }
  if (days) {
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
    const left = Math.round((Date.parse(days.dataset.start) - Date.parse(today)) / 864e5);
    days.textContent = left > 1 ? `${left} days until I can start` : left === 1 ? "I can start tomorrow" : "I can start now";
  }
  if (air) {
    const words = { 0: "clear", 1: "mostly clear", 2: "partly cloudy", 3: "overcast", 45: "fog", 48: "fog", 51: "drizzle", 53: "drizzle", 55: "drizzle", 61: "light rain", 63: "rain", 65: "heavy rain", 71: "light snow", 73: "snow", 75: "heavy snow", 80: "showers", 81: "showers", 82: "heavy showers", 95: "thunderstorm" };
    fetch("https://api.open-meteo.com/v1/forecast?latitude=38.9&longitude=-77.04&current=temperature_2m,weather_code&temperature_unit=fahrenheit", { signal: AbortSignal.timeout(6000) })
      .then((r) => r.json()).then(({ current: c }) => { air.append(`, ${Math.round(c.temperature_2m)}°F`, make("span", words[c.weather_code] ? ", " + words[c.weather_code] : "")); }).catch(() => {});
  }
  if (sky) {
    const say = () => { sky.textContent = root.dataset.sky === "night" ? "Switch to day" : "Switch to night"; };
    sky.addEventListener("click", () => { root.dataset.sky = root.dataset.sky === "night" ? "day" : "night"; say(); document.dispatchEvent(new Event("sky")); });
    say();
  }

  // ---- the game: two titles, one question
  const game = $("game");
  if (game) {
    const pool = PAY.titles.filter((t) => t[1] >= 60 && t[0].length < 34 && !/\b(i|ii|iii|iv|v|\d+)\b/.test(t[0])), [one, two] = game.querySelectorAll("button"), says = game.querySelector("p");
    let pair = [], right = 0, played = 0, open = true;
    const deal = () => {
      const a = pool[Math.floor(Math.random() * pool.length)];
      let b; do b = pool[Math.floor(Math.random() * pool.length)]; while (Math.abs(b[5] / a[5] - 1) < .12);
      pair = [a, b]; open = true;
      [one, two].forEach((btn, i) => { btn.className = ""; btn.replaceChildren(make("b", titleName(pair[i][0]))); });
    };
    [one, two].forEach((btn, i) => btn.addEventListener("click", () => {
      if (!open) { deal(); says.textContent = `You have ${right} of ${played}.`; return; }
      open = false; played++;
      const win = pair[0][5] > pair[1][5] ? 0 : 1; if (i === win) right++;
      [one, two].forEach((x, j) => { x.className = j === win ? "win" : ""; x.append(make("span", money(pair[j][5]))); });
      says.textContent = `${i === win ? "Right." : "No."} You have ${right} of ${played}. Click either one for the next pair.`;
    }));
    deal();
  }

  // ---- footprints down the work history. They point up, toward now.
  const trail = $("trail");
  if (trail) {
    const print = '<svg viewBox="0 0 12 28" aria-hidden="true"><path d="M6 1c3 0 5 3 5 8s-2 8-5 8-5-3-5-8 2-8 5-8zM2.6 20h6.8c0 5-1 7-3.4 7s-3.4-2-3.4-7z"/></svg>';
    let prints = [];
    const lay = () => {
      prints.forEach((p) => p.remove()); prints = [];
      for (let y = 18, i = 0; y < trail.offsetHeight - 20; y += 44, i++) {
        const p = make("i", "", "print"); p.innerHTML = print;
        p.style.cssText = `top:${y}px;margin-left:${i % 2 ? 15 : 0}px;rotate:${(i % 2 ? 9 : -9) + Math.sin(i * 1.7) * 7}deg`;
        trail.append(p); prints.push(p);
      }
      walk();
    };
    const walk = () => { const line = innerHeight * .78; prints.forEach((p) => p.classList.toggle("on", p.getBoundingClientRect().top < line)); };
    addEventListener("scroll", walk, { passive: true }); new ResizeObserver(lay).observe(trail);
  }

  // ---- the drawing pad. A drawing is kept in the link itself, so nothing is stored anywhere.
  const pad = $("pad");
  if (pad) {
    const pen = pad.getContext("2d"), send = $("send"), note = $("padnote"), MOST = 1100;
    let lines = [], line = null;
    const ink = () => getComputedStyle(pad).color;
    const paint = () => {
      const dpr = Math.min(2, devicePixelRatio || 1), box = pad.getBoundingClientRect();
      pad.width = box.width * dpr; pad.height = box.height * dpr;
      const s = pad.width / 256; pen.lineWidth = 1.5 * s; pen.lineCap = pen.lineJoin = "round"; pen.strokeStyle = ink();
      lines.forEach((l) => { pen.beginPath(); l.forEach(([x, y], i) => pen[i ? "lineTo" : "moveTo"](x * s, y * s)); if (l.length === 1) pen.lineTo(l[0][0] * s + .1, l[0][1] * s); pen.stroke(); });
    };
    const bytes = () => lines.flatMap((l) => [l.length, ...l.flat()]);
    const pack = () => btoa(String.fromCharCode(...bytes())).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
    const link = () => {
      const url = location.protocol.startsWith("http") && location.hostname.endsWith("github.io") ? location.origin + "/" : "https://akbknight.github.io/";
      send.href = `mailto:${send.dataset.to}?subject=${encodeURIComponent("A drawing for you")}&body=${encodeURIComponent(lines.length ? "I drew this on your site: " + url + "#draw=" + pack() : "")}`;
    };
    const at = (e) => { const b = pad.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 255, (e.clientY - b.top) / b.width * 255].map((v) => Math.max(0, Math.min(255, Math.round(v)))); };
    pad.addEventListener("pointerdown", (e) => { if (bytes().length > MOST) return; line = [at(e)]; lines.push(line); pad.setPointerCapture(e.pointerId); paint(); });
    pad.addEventListener("pointermove", (e) => {
      if (!line) return;
      const p = at(e), last = line.at(-1);
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 2.5) return;
      if (line.length > 250) { line = [last]; lines.push(line); }
      line.push(p); paint();
      if (bytes().length > MOST) { line = null; note.textContent = "That's as much as fits in one link."; link(); }
    });
    addEventListener("pointerup", () => { if (line) { line = null; link(); } });
    $("wipe").addEventListener("click", () => { lines = []; note.textContent = ""; paint(); link(); });
    const sent = location.hash.match(/^#draw=([\w-]+)$/);
    if (sent) {
      try {
        const raw = [...atob(sent[1].replaceAll("-", "+").replaceAll("_", "/"))].map((ch) => ch.charCodeAt(0));
        for (let i = 0; i < raw.length;) { const n = raw[i++], l = []; for (let j = 0; j < n && i + 1 < raw.length; j++, i += 2) l.push([raw[i], raw[i + 1]]); if (l.length) lines.push(l); }
        note.textContent = "Somebody sent this one."; pad.scrollIntoView({ block: "center" });
      } catch { lines = []; }
    }
    new ResizeObserver(paint).observe(pad); document.addEventListener("sky", () => setTimeout(paint)); link();
  }

  // ---- "/" jumps to the search box
  addEventListener("keydown", (e) => { if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $("title")?.focus(); } });
})();
