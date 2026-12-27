// Job title lookup. The numbers are in pay-data.js, made by tools/build_pay.py and tools/pay.sql.
// Each title is [title, filings, employers, p10, p25, p50, p75, p90, dots, places, topEmployers].
// dots is [first step, count, count, ...]: how many of 100 dots fall in each step of the scale.
(() => {
  const { titles, narrow, wide, wideFrom } = PAY;
  const STEPS = 53; // the last one collects everything above the scale
  const $ = (id) => document.getElementById(id);
  const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const count = (n) => n.toLocaleString("en-US");
  const STATE = Object.fromEntries("AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC Washington DC,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,PR Puerto Rico,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming,GU Guam,VI Virgin Islands,MP Northern Mariana Islands".split(",").map((s) => [s.slice(0, 2), s.slice(3)]));

  const input = $("title"), list = $("matches"), plot = $("plot"), axis = $("axis");
  const ALL = MAP.row; // every filing at once
  const byName = new Map([ALL, ...titles].map((t) => [t[0], t]));
  const shown = () => (now === ALL ? "" : titleName(now[0]));
  const tell = (picked) => document.dispatchEvent(new CustomEvent("title", { detail: { row: now, picked } }));
  let now = ALL, options = [], active = -1;

  // ---- search
  function search(text) {
    const q = text.toLowerCase().trim().replace(/\s+/g, " ");
    if (!q) return [];
    const words = q.split(" ");
    const rank = (name) =>
      name === q ? 0 : name.startsWith(q) ? 1 : (" " + name).includes(" " + q) ? 2 : words.every((w) => name.includes(w)) ? 3 : 9;
    // titles arrive sorted by filings and sort() is stable, so ties stay in that order
    return titles.map((t) => [rank(t[0]), t]).filter((r) => r[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 12).map((r) => r[1]);
  }

  function openList() {
    options = search(input.value);
    active = options.length ? 0 : -1;
    list.replaceChildren(...options.map((t, i) => {
      const li = document.createElement("li");
      li.id = "match-" + i;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", i === active);
      const n = document.createElement("span");
      n.textContent = count(t[1]);
      li.append(titleName(t[0]), n);
      return li;
    }));
    if (!options.length && input.value.trim()) {
      const li = document.createElement("li");
      li.className = "none";
      li.textContent = "No title like that has 20 filings. Try a plainer one, such as data analyst.";
      list.append(li);
    }
    show(list.children.length > 0);
  }

  function show(open) {
    list.hidden = !open;
    input.setAttribute("aria-expanded", open);
    if (open && active >= 0) input.setAttribute("aria-activedescendant", "match-" + active);
    else input.removeAttribute("aria-activedescendant");
  }

  function move(by) {
    if (list.hidden) return openList();
    if (!options.length) return;
    active = (active + by + options.length) % options.length;
    [...list.children].forEach((li, i) => li.setAttribute("aria-selected", i === active));
    list.children[active].scrollIntoView({ block: "nearest" });
    show(true);
  }

  function choose(title) {
    now = title;
    input.value = shown();
    show(false);
    draw();
    tell(true);
    const url = new URL(location);
    if (title === ALL) url.searchParams.delete("title"); else url.searchParams.set("title", title[0]);
    url.hash = "";
    try { history.replaceState(null, "", url); } catch { /* a local file has no address to change */ }
  }

  input.addEventListener("input", openList);
  input.addEventListener("focus", () => input.select());
  input.addEventListener("blur", () => { show(false); input.value = shown(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); move(e.key === "ArrowDown" ? 1 : -1); }
    else if (e.key === "Escape") show(false);
    else if (e.key === "Enter") { e.preventDefault(); if (!list.hidden && options[active]) choose(options[active]); }
  });
  list.addEventListener("pointerdown", (e) => {
    e.preventDefault(); // keep the focus in the box
    const i = [...list.children].indexOf(e.target.closest("li"));
    if (options[i]) choose(options[i]);
  });
  $("finder").addEventListener("submit", (e) => e.preventDefault());
  $("any")?.addEventListener("click", () => choose(titles[Math.floor(Math.random() * titles.length)]));
  document.querySelectorAll(".try button:not(#any)").forEach((b) => b.addEventListener("click", () => choose(byName.get(b.textContent.toLowerCase()))));

  // ---- chart: 100 dots that keep their identity, so they travel when the title changes
  const dots = Array.from({ length: 100 }, (_, i) => {
    const dot = document.createElement("i");
    if (i >= 25 && i < 75) dot.className = "mid";
    return dot;
  });
  const median = document.createElement("div"), label = document.createElement("span"), tip = document.createElement("div");
  median.className = "median";
  median.append(label);
  tip.className = "tip";
  tip.hidden = true;
  plot.append(median, ...dots, tip);

  // Most titles fit between $40,000 and $300,000. Doctors and a few others need a scale that runs to $800,000.
  function scale() {
    const big = now[7] >= wideFrom, phone = innerWidth < 560, [low, step] = big ? wide : narrow;
    const marks = big ? (phone ? [100, 300, 500, 800] : [100, 200, 300, 400, 500, 600, 800])
      : (phone ? [50, 100, 150, 200, 300] : [50, 75, 100, 125, 150, 175, 200, 225, 250, 300]);
    return { big, low, step, marks, end: low + (STEPS - 1) * step };
  }

  function draw() {
    const [name, filings, employers, p10, p25, p50, p75, p90, stacks, places, top] = now;
    const { big, low, step } = scale();
    tip.hidden = true;
    const width = plot.clientWidth, space = plot.clientHeight - 34, col = width / STEPS;
    const tallest = Math.max(...stacks.slice(1)), size = Math.min(19, col - 1.5), rise = Math.min(size + 1.5, space / tallest);

    let i = 0;
    stacks.slice(1).forEach((n, s) => {
      for (let k = 0; k < n; k++, i++) {
        const x = (stacks[0] + s + .5) * col - size / 2;
        dots[i].style.cssText = `width:${size}px;height:${size}px;transform:translate(${x.toFixed(1)}px,${(-k * rise).toFixed(1)}px);transition-delay:${i * 2}ms`;
      }
    });

    const at = Math.min(STEPS - .5, Math.max(0, (p50 - low) / step)) * col;
    median.style.cssText = `left:${at.toFixed(1)}px;height:${Math.min(space + 6, tallest * rise + 14).toFixed(1)}px`;
    label.textContent = money(p50);

    document.querySelector(".answer").replaceChildren(
      now === ALL ? `Half of all ${count(filings)} filings offered between ` : `Half of the ${count(filings)} filings for ${titleName(name, false)} offered between `, bold(money(p25)), " and ", bold(money(p75)), ". The one in the middle offered ", bold(money(p50)), ".");
    document.querySelector(".more").textContent =
      `One in ten offered less than ${money(p10)}, and one in ten offered more than ${money(p90)}. ${count(employers)} employers filed.`;
    plot.setAttribute("aria-label", `Pay offered for ${name}: a tenth below ${money(p10)}, a quarter below ${money(p25)}, half below ${money(p50)}, three quarters below ${money(p75)}, nine tenths below ${money(p90)}.`);

    rows("places", places, (s) => STATE[s] || s, "Fewer than 5 filings in any one state");
    rows("employers", top, (s) => s, "");
    ticks(col);
    $("scale").textContent = big ? "Offers for this title run high, so the scale is wider than usual." : "";
  }

  function bold(text) { const b = document.createElement("b"); b.textContent = text; return b; }

  function rows(id, data, name, empty) {
    $(id).replaceChildren(...(data.length ? data : [[empty, "", ""]]).map(([who, n, mid]) => {
      const tr = document.createElement("tr");
      [data.length ? name(who) : who, n && count(n), mid && money(mid)].forEach((text) => {
        const td = document.createElement("td");
        td.textContent = text;
        tr.append(td);
      });
      return tr;
    }));
  }

  function ticks(col) {
    const { low, step, marks, end } = scale();
    axis.replaceChildren(...marks.map((k) => {
      const s = document.createElement("span");
      const last = k * 1000 === end;
      s.textContent = "$" + k + (last ? "k and up" : "k");
      const left = (last ? STEPS : (k * 1000 - low) / step) * col;
      s.style.left = Math.max(left, 20) + "px"; // keep the first label on the page
      return s;
    }));
  }

  plot.addEventListener("pointermove", (e) => {
    const box = plot.getBoundingClientRect(), col = box.width / STEPS, s = Math.floor((e.clientX - box.left) / col);
    const n = now[8][1 + s - now[8][0]] || 0;
    if (!n || s < now[8][0]) { tip.hidden = true; return; }
    const { low, step, end } = scale(), from = low + s * step;
    tip.textContent = `${n} of 100: ` + (s === 0 ? "under " + money(from + step) : s === STEPS - 1 ? money(end) + " or more" : `${money(from)} to ${money(from + step - 1)}`);
    tip.hidden = false;
    tip.style.left = Math.min(box.width - tip.offsetWidth, Math.max(0, (s + .5) * col - tip.offsetWidth / 2)) + "px";
  });
  plot.addEventListener("pointerleave", () => { tip.hidden = true; });

  const asked = new URLSearchParams(location.search).get("title");
  if (asked && byName.has(asked.toLowerCase())) now = byName.get(asked.toLowerCase());
  input.value = shown();
  draw();
  addEventListener("resize", draw);
})();
