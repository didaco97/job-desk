const STORE = "jobdesk.v1";
const TZ = "Asia/Kolkata";

let data = { tasks: [], updated: null };
let state = { done: {}, steps: {} };

function loadState() {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) {
      const parsed = JSON.parse(raw);
      state.done = parsed.done || {};
      state.steps = parsed.steps || {};
    }
  } catch (e) { /* private mode: run without saving */ }
}

function saveState() {
  try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {}
}

const pad = (n) => String(n).padStart(2, "0");

function parts(iso) {
  const d = new Date(iso);
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true
  });
  return fmt.formatToParts(d).reduce((acc, p) => (acc[p.type] = p.value, acc), {});
}

function dayStart(iso) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
  return new Date(p + "T00:00:00+05:30");
}

function daysUntil(iso) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const a = new Date(today + "T00:00:00+05:30");
  const b = dayStart(iso);
  return Math.round((b - a) / 86400000);
}

function chipFor(task) {
  if (!task.deadline) return { text: "No deadline", cls: "none" };
  const d = daysUntil(task.deadline);
  let cls = "", text = task.deadlineLabel || parts(task.deadline).day + " " + parts(task.deadline).month;
  if (d < 0) { cls = "late"; text = "Overdue"; }
  else if (d === 0) { cls = "today"; }
  else if (d <= 2) { cls = "soon"; }
  return { text, cls };
}

function fmtDone(iso) {
  const p = parts(iso);
  return `${p.day} ${p.month}`;
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function buildRow(task, index, isDone) {
  const row = el("div", "row" + (isDone ? " is-done" : ""));
  row.style.setProperty("--i", String(index));
  row.dataset.id = task.id;

  const main = el("div", "row-main");
  main.setAttribute("role", "button");
  main.setAttribute("tabindex", "0");
  main.setAttribute("aria-expanded", "false");

  const tick = el("button", "tick");
  tick.type = "button";
  tick.setAttribute("aria-label", isDone ? "Mark as not done" : "Mark as done");
  tick.addEventListener("click", (e) => {
    e.stopPropagation();
    if (isDone) { delete state.done[task.id]; }
    else { state.done[task.id] = new Date().toISOString(); }
    saveState();
    render();
  });

  const body = el("div", "row-body");
  body.appendChild(el("h3", "row-title", task.title));

  const meta = el("p", "row-meta");
  const metaLeft = el("span", "meta-left");
  metaLeft.appendChild(el("span", null, task.company));
  if (isDone && state.done[task.id]) {
    metaLeft.appendChild(el("span", "dot", "•"));
    metaLeft.appendChild(el("span", null, "done " + fmtDone(state.done[task.id])));
  }
  meta.appendChild(metaLeft);
  const chip = chipFor(task);
  if (isDone) chip.cls = "none";
  meta.appendChild(el("span", "chip " + chip.cls, chip.text));
  body.appendChild(meta);

  const chev = el("span", "chev");
  main.appendChild(tick);
  main.appendChild(body);
  main.appendChild(chev);
  row.appendChild(main);

  // panel
  const panel = el("div", "panel");
  const wrap = el("div");
  const inner = el("div", "panel-inner");

  if (task.summary) inner.appendChild(el("p", "lead", task.summary));

  if (task.steps && task.steps.length) {
    const block = el("div", "block");
    block.appendChild(el("p", "block-title", "What you have to do"));
    const ul = el("ul", "steps");
    const stepState = state.steps[task.id] || {};
    task.steps.forEach((s, i) => {
      const li = el("li", "step" + (stepState[i] ? " on" : ""));
      li.appendChild(el("span", "box"));
      li.appendChild(el("span", "txt", s));
      li.addEventListener("click", (e) => {
        e.stopPropagation();
        state.steps[task.id] = state.steps[task.id] || {};
        state.steps[task.id][i] = !state.steps[task.id][i];
        saveState();
        li.classList.toggle("on", !!state.steps[task.id][i]);
      });
      ul.appendChild(li);
    });
    block.appendChild(ul);
    inner.appendChild(block);
  }

  if (task.links && task.links.length) {
    const block = el("div", "block");
    block.appendChild(el("p", "block-title", "Where to go"));
    const links = el("div", "links");
    task.links.forEach((l) => {
      const a = el("a", "link", l.label);
      a.href = l.url;
      a.target = "_blank";
      a.rel = "noopener";
      a.addEventListener("click", (e) => e.stopPropagation());
      links.appendChild(a);
    });
    block.appendChild(links);
    inner.appendChild(block);
  }

  const roleBlock = el("div", "block");
  roleBlock.appendChild(el("p", "block-title", "The role"));
  const dl = el("dl", "facts");
  const facts = [
    ["Company", task.company],
    ["Role", task.role],
    ["Pay", task.pay],
    ["Type", task.kind],
    ["Where", task.location],
    ["Submit by", task.deadline ? task.deadlineLabel : "No deadline set"]
  ];
  facts.forEach(([k, v]) => {
    if (!v) return;
    const rowF = el("div", "fact" + (k === "Pay" ? " pay" : ""));
    rowF.appendChild(el("dt", null, k));
    rowF.appendChild(el("dd", null, v));
    dl.appendChild(rowF);
  });
  roleBlock.appendChild(dl);
  inner.appendChild(roleBlock);

  if (isDone) {
    const undo = el("button", "undo", "Put it back in the list");
    undo.type = "button";
    undo.addEventListener("click", (e) => {
      e.stopPropagation();
      delete state.done[task.id];
      saveState();
      render();
    });
    inner.appendChild(undo);
  }

  wrap.appendChild(inner);
  panel.appendChild(wrap);
  row.appendChild(panel);

  const toggle = () => {
    const open = row.classList.toggle("open");
    main.setAttribute("aria-expanded", open ? "true" : "false");
  };
  main.addEventListener("click", toggle);
  main.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
  });

  return row;
}

function sortPending(a, b) {
  if (!a.deadline && !b.deadline) return a.title.localeCompare(b.title);
  if (!a.deadline) return 1;
  if (!b.deadline) return -1;
  return new Date(a.deadline) - new Date(b.deadline);
}

function render() {
  const list = document.getElementById("list");
  const doneList = document.getElementById("doneList");
  list.innerHTML = "";
  doneList.innerHTML = "";

  const pending = data.tasks.filter((t) => !state.done[t.id]).sort(sortPending);
  const done = data.tasks.filter((t) => state.done[t.id])
    .sort((a, b) => new Date(state.done[b.id]) - new Date(state.done[a.id]));

  pending.forEach((t, i) => list.appendChild(buildRow(t, i, false)));
  done.forEach((t, i) => doneList.appendChild(buildRow(t, i, true)));

  document.getElementById("pendingCount").textContent = pending.length
    ? pending.length + (pending.length === 1 ? " task" : " tasks") : "";
  document.getElementById("doneCount").textContent = done.length ? done.length + " done" : "";
  document.getElementById("emptyPending").hidden = pending.length > 0;
  document.getElementById("emptyDone").hidden = done.length > 0;

  const total = data.tasks.length || 1;
  const pct = Math.round((done.length / total) * 100);
  document.getElementById("ring").style.setProperty("--p", String(pct));
  document.getElementById("ringNum").textContent = String(done.length);
  document.getElementById("bar").style.width = pct + "%";

  const week = pending.filter((t) => t.deadline && daysUntil(t.deadline) <= 7).length;
  const sub = document.getElementById("sub");
  if (!pending.length) sub.textContent = "All clear.";
  else if (week) sub.textContent = `${pending.length} waiting · ${week} due within a week`;
  else sub.textContent = `${pending.length} waiting on you`;

  const hash = decodeURIComponent(location.hash.replace("#", ""));
  if (hash) {
    const target = document.querySelector('.row[data-id="' + hash.replace(/"/g, '') + '"]');
    if (target) {
      target.classList.add("open");
      const m = target.querySelector(".row-main");
      if (m) m.setAttribute("aria-expanded", "true");
    }
  }

  const upd = document.getElementById("updated");
  if (data.updated) {
    const p = parts(data.updated);
    upd.textContent = `List updated ${p.day} ${p.month}, ${p.hour}:${p.minute} ${p.dayPeriod.toLowerCase()} IST`;
  }
}

async function boot() {
  loadState();
  try {
    const res = await fetch("data.json", { cache: "no-store" });
    data = await res.json();
  } catch (e) {
    document.getElementById("sub").textContent = "Could not load data.json";
    return;
  }
  render();
}

boot();
