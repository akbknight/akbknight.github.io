// The board: the U.S. in tiles 80 km across. Height is how many filings, color is the middle offer.
// MAP is in map-data.js, made by tools/build_map.py. The colors come from the page's stylesheet.

// The filings are matched in small letters. This puts back the capitals: "sql bi analyst ii" reads "SQL BI analyst II".
const titleName = (() => {
  const caps = new Set("ai aws bi cad cae cfd cnc crm ehs erp etl fp&a gis hr hvac ic ii iii iv it ml plc qa qc r&d rf rn sap sas sdet soc sql sre ui us ux vi vii vlsi vp".split(" "));
  const proper = new Set("android azure english guidewire java javascript linux microsoft oracle pega python react salesforce servicenow snowflake tableau workday".split(" "));
  return (title, start = true) => {
    const words = title.replace(/[a-z&]+/g, (w) => caps.has(w) ? w.toUpperCase() : proper.has(w) ? w[0].toUpperCase() + w.slice(1) : w);
    return start ? words[0].toUpperCase() + words.slice(1) : words;
  };
})();

(() => {
  const board = document.getElementById("board");
  if (!board) return;
  const $ = (id) => document.getElementById(id), sheet = board.getContext("2d");
  const ground = document.createElement("canvas"), soil = ground.getContext("2d"); // the land, kept between frames
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const lists = new Map([[MAP.row[0], MAP.all], ...PAY.titles.map((t, i) => [t[0], MAP.titles[i]])]);
  const rows = new Map([[MAP.row[0], MAP.row], ...PAY.titles.map((t) => [t[0], t])]);
  const STEPS = [90, 110, 130, 160]; // thousands of dollars
  const TOUR = ["all jobs", "software engineer", "assistant professor", "mechanical engineer", "business analyst", "physician"].filter((t) => lists.has(t));
  const tiles = MAP.tiles.map(([c, r, s, city]) => ({ x: c + ((r + MAP.odd) & 1) / 2, y: r * .866, land: MAP.shade[s], city, n: 0, k: 0, step: 0, h: 0, from: 0, to: 0, wait: 0 }));
  const edge = (f, k) => f(...tiles.map((t) => t[k]));
  const cx = (edge(Math.min, "x") + edge(Math.max, "x")) / 2, cy = (edge(Math.min, "y") + edge(Math.max, "y")) / 2;
  const wide = edge(Math.max, "x") - edge(Math.min, "x") + 2, tall = edge(Math.max, "y") - edge(Math.min, "y") + 2;
  const home = tiles.find((t) => t.city === "Washington, DC");
  tiles.forEach((t) => { t.wait = Math.hypot(t.x - home.x, t.y - home.y) * 11; });
  let W = 0, H = 0, u = 1, tilt = .6, mid = 0, turn = 0, paint = {}, over = null, laid = null, started = 0, frame = 0, name = TOUR[0], tour = 0;

  const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const tint = (hex, by) => "#" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * by)).toString(16).padStart(2, "0")).join("");

  function colors() {
    const css = getComputedStyle(board), get = (k) => css.getPropertyValue(k).trim();
    paint = { land: [0, 1, 2, 3, 4].map((i) => get("--land-" + i)), pay: [0, 1, 2, 3, 4].map((i) => get("--pay-" + i)), slab: get("--slab"), shadow: get("--shadow"), ink: get("--ink"), paper: get("--label") };
  }

  function size() {
    const box = board.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    if (!box.width) return;
    W = box.width; H = box.height;
    for (const c of [board, ground]) { c.width = W * dpr; c.height = H * dpr; }
    for (const p of [sheet, soil]) p.setTransform(dpr, 0, 0, dpr, 0, 0);
    laid = null;
    const phone = W < 560;
    u = (W - (phone ? 6 : 36)) / wide;
    tilt = Math.min(phone ? .84 : .74, (H * (phone ? .8 : .74)) / (tall * u));
    mid = H - (tall / 2) * u * tilt - (phone ? 10 : 22);
    heights(); tiles.forEach((t) => { t.h = t.to; });
    draw();
  }

  function heights() {
    const most = Math.max(...tiles.map((t) => t.n));
    const room = Math.min(H * .3, W * .16);
    tiles.forEach((t) => { t.to = t.n ? Math.max(2, Math.sqrt(t.n / most) * room) : 0; });
  }

  function draw() {
    const cos = Math.cos(turn), sin = Math.sin(turn);
    let pen = soil;
    const six = [0, 1, 2, 3, 4, 5].map((k) => { const a = k * Math.PI / 3 + turn; return [Math.sin(a) * u * .577, -Math.cos(a) * u * .577 * tilt]; });
    const hex = (x, y, s) => { six.forEach(([dx, dy], i) => pen[i ? "lineTo" : "moveTo"](x + dx * s, y + dy * s)); pen.closePath(); };
    if (laid !== turn) {
      pen.clearRect(0, 0, W, H);
      for (const t of tiles) {
        const x = t.x - cx, y = t.y - cy;
        t.sx = W / 2 + (x * cos - y * sin) * u; t.d = x * sin + y * cos; t.sy = mid + t.d * u * tilt;
      }
      pen.fillStyle = paint.slab; pen.beginPath(); tiles.forEach((t) => hex(t.sx, t.sy + u * .42, 1.06)); pen.fill();
      paint.land.forEach((color, i) => { pen.fillStyle = color; pen.beginPath(); tiles.forEach((t) => { if (t.land === i) hex(t.sx, t.sy, .93); }); pen.fill(); });
      laid = turn;
    }
    pen = sheet;
    pen.clearRect(0, 0, W, H);
    pen.drawImage(ground, 0, 0, W, H);

    const up = tiles.filter((t) => t.h > .6).sort((a, b) => a.d - b.d);
    pen.strokeStyle = paint.shadow; pen.lineWidth = u * .62; pen.lineCap = "round"; pen.beginPath();
    for (const t of up) if (t.h > 5) { pen.moveTo(t.sx, t.sy); pen.lineTo(t.sx + t.h * .42, t.sy - t.h * .1); }
    pen.stroke();
    // light comes from the left, so sides facing right are darker
    const sides = [0, 1, 2, 3, 4, 5].map((k) => ({ k, a: (k + .5) * Math.PI / 3 + turn })).filter(({ a }) => Math.cos(a) < -.02);
    const tone = paint.pay.map((p) => sides.map(({ a }) => tint(p, .7 - .17 * Math.sin(a))));
    for (const t of up) {
      if (t.h < 3.5) { pen.fillStyle = tone[t.step][0]; pen.beginPath(); hex(t.sx, t.sy, .93); pen.fill(); }
      else sides.forEach(({ k }, i) => {
        const [ax, ay] = six[k], [bx, by] = six[(k + 1) % 6];
        pen.fillStyle = tone[t.step][i];
        pen.beginPath(); pen.moveTo(t.sx + ax * .93, t.sy + ay * .93); pen.lineTo(t.sx + bx * .93, t.sy + by * .93);
        pen.lineTo(t.sx + bx * .93, t.sy + by * .93 - t.h); pen.lineTo(t.sx + ax * .93, t.sy + ay * .93 - t.h); pen.fill();
      });
      pen.fillStyle = paint.pay[t.step]; pen.beginPath(); hex(t.sx, t.sy - t.h, .93); pen.fill();
    }
    if (over) { pen.strokeStyle = paint.ink; pen.lineWidth = 2; pen.beginPath(); hex(over.sx, over.sy - over.h, 1.05); pen.stroke(); }
    signs(up);
  }

  // Names on the busiest places, and one on Washington
  function signs(up) {
    const pen = sheet;
    const taken = [], big = W > 700, font = getComputedStyle(board).fontFamily;
    const put = (t, text, bold) => {
      pen.font = `${bold ? 800 : 600} ${big ? 14 : 12.5}px ${font}`;
      const w = pen.measureText(text).width + 12, h = big ? 22 : 19, top = t.sy - t.h - (bold ? 40 : 14) - h;
      const x = Math.min(W - w - 4, Math.max(4, t.sx - w / 2)), box = [x, Math.max(2, top), x + w, Math.max(2, top) + h];
      if (taken.some((b) => box[0] < b[2] + 4 && box[2] > b[0] - 4 && box[1] < b[3] + 3 && box[3] > b[1] - 3)) return;
      taken.push(box);
      pen.strokeStyle = paint.ink; pen.lineWidth = 1.5; pen.beginPath(); pen.moveTo(t.sx, t.sy - t.h); pen.lineTo(t.sx, box[3]); pen.stroke();
      pen.fillStyle = bold ? paint.ink : paint.paper; pen.fillRect(box[0], box[1], w, h);
      pen.fillStyle = bold ? paint.paper : paint.ink; pen.textBaseline = "middle"; pen.fillText(text, box[0] + 6, box[1] + h / 2 + 1);
    };
    put(home, "I'm here", true);
    [...up].sort((a, b) => b.n - a.n).slice(0, big ? 9 : 5).forEach((t) => { if (t !== home && t.city) put(t, t.city.split(",")[0], false); });
  }

  function tick(now) {
    let busy = false;
    for (const t of tiles) {
      const p = Math.min(1, Math.max(0, (now - started - t.wait) / 620));
      t.h = t.from + (t.to - t.from) * (1 - (1 - p) ** 3);
      if (p < 1) busy = true;
    }
    draw();
    frame = busy ? requestAnimationFrame(tick) : 0;
  }

  function show(title, still) {
    name = title;
    const flat = lists.get(title), row = rows.get(title);
    tiles.forEach((t) => { t.n = t.k = 0; t.from = t.h; });
    for (let i = 0; i < flat.length; i += 3) { const t = tiles[flat[i]]; t.n = flat[i + 1]; t.k = flat[i + 2]; t.step = STEPS.filter((s) => t.k >= s).length; }
    heights();
    const b = document.createElement("b"); b.textContent = titleName(title);
    $("caption").replaceChildren(b, ` ${row[1].toLocaleString("en-US")} filings, middle offer ${money(row[5])}`);
    const top = [...tiles].sort((a, c) => c.n - a.n).slice(0, 5).filter((t) => t.n).map((t) => `${t.city} with ${t.n.toLocaleString("en-US")}`);
    board.setAttribute("aria-label", `Map of ${row[1].toLocaleString("en-US")} filings for ${titleName(title, false)}. The busiest places are ${top.join(", ")}.`);
    cancelAnimationFrame(frame); frame = 0;
    if (still || calm.matches || document.hidden) { tiles.forEach((t) => { t.h = t.to; }); draw(); }
    else { started = performance.now(); frame = requestAnimationFrame(tick); }
  }

  // Until someone picks a title or touches the map, it moves on to another one every few seconds.
  const pause = $("pause");
  function stop() { clearInterval(tour); tour = 0; if (pause) pause.textContent = "Play"; }
  function play() { tour = setInterval(() => { if (!document.hidden) show(TOUR[(TOUR.indexOf(name) + 1) % TOUR.length]); }, 5200); if (pause) pause.textContent = "Pause"; }
  pause?.addEventListener("click", () => tour ? stop() : play());
  document.addEventListener("title", (e) => { if (e.detail.picked) { stop(); show(e.detail.row[0]); } });

  // ---- point at a place, or drag to turn the board
  const spot = $("spot");
  let grab = null;
  function find(x, y) {
    let best = null, near = u * .75;
    for (const t of tiles) {
      if (Math.abs(x - t.sx) < u * .5 && y > t.sy - t.h - u * .4 && y < t.sy + u * .4 && t.n && (!best || t.d > best.d || !best.n)) best = t;
      else if (!best) { const d = Math.hypot(x - t.sx, (y - t.sy) / tilt); if (d < near) { near = d; best = t.n ? t : best; } }
    }
    return best;
  }
  function point(e) {
    const box = board.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    if (grab) { turn = Math.max(-.4, Math.min(.4, grab.turn + (e.clientX - grab.x) / 700)); over = null; spot.hidden = true; draw(); return; }
    const t = find(x, y);
    if (t !== over) { over = t; if (!frame) draw(); }
    spot.hidden = !t;
    if (!t) return;
    spot.textContent = `${t.city}: ${t.n.toLocaleString("en-US")} ${t.n === 1 ? "filing" : "filings"}, ${t.n === 1 ? "offering" : "middle offer"} about $${t.k},000`;
    spot.style.left = Math.min(W - spot.offsetWidth - 6, Math.max(6, x - spot.offsetWidth / 2)) + "px";
    spot.style.top = Math.max(4, t.sy - t.h - 46) + "px";
  }
  board.addEventListener("pointermove", point);
  board.addEventListener("pointerdown", (e) => { stop(); if (e.pointerType === "mouse") { grab = { x: e.clientX, turn }; board.setPointerCapture(e.pointerId); } else point(e); });
  board.addEventListener("pointerup", () => { grab = null; });
  board.addEventListener("pointerleave", () => { grab = null; over = null; spot.hidden = true; if (!frame) draw(); });
  board.addEventListener("dblclick", () => { turn = 0; draw(); });

  colors();
  show(name, true);
  new ResizeObserver(size).observe(board);
  document.fonts?.ready.then(() => { if (!frame) draw(); });
  document.addEventListener("sky", () => { colors(); laid = null; draw(); });
  const asked = (new URLSearchParams(location.search).get("title") || "").toLowerCase();
  if (lists.has(asked)) show(asked, true);
  if (lists.has(asked) || calm.matches) stop(); else play();
})();
