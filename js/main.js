import { PROFILE, WORLDS, TIMELINE, TIMELINE_SCENES, OOC } from "./data.js?v=1798716321";
import { LETTERS_FULL } from "./letters-data.js?v=1798716321";
import { initCity } from "./city.js?v=1798716321";

const esc = (s) => String(s ?? "").replace(/[&<>\"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;", "'": "&#39;" }[c]));
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ── 비밀번호: 고정값. 평문은 코드에 없고 SHA-256 해시만 둔다.
// 4자리 숫자는 경우의 수가 1만 개뿐이라 약하다. 실제 보안이 아니라
// 다른 사람이 함부로 추가·수정하지 못하게 하는 잠금이다.
const PW_HASH = "793a84a351bd364d2f0323b67b39407711e54bc4748c439fb32734538ef8dd15";
let unlocked = false; // 세션 동안만 유지
async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// React Bits식 스크램블 텍스트 (바닐라)
function scramble(el) {
  if (reduced || !el) return;
  const target = el.dataset.text || el.textContent;
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/\\<>*+=-";
  let frame = 0;
  const total = Math.max(14, target.length * 1.4);
  const tick = () => {
    frame++;
    const done = Math.floor((frame / total) * target.length);
    el.textContent = target.slice(0, done) + [...target.slice(done)].map((c) => (c === " " ? " " : chars[Math.random() * chars.length | 0])).join("");
    if (frame < total) requestAnimationFrame(tick); else el.textContent = target;
  };
  tick();
}
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
function reveal(root) {
  root.querySelectorAll(".reveal").forEach((el, i) => { el.style.setProperty("--d", (i % 8) * 70 + "ms"); io.observe(el); });
  root.querySelectorAll(".world-card,.pair-card,.letter-card,.clock-choice").forEach((el) => {
    if (el.dataset.tilt) return; el.dataset.tilt = "1";
    el.addEventListener("pointermove", (e) => {
      if (reduced) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--rx", ((e.clientY - r.top) / r.height - .5) * -5 + "deg");
      el.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 6 + "deg");
      el.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
      el.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%");
    });
    el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
  });
}
function kinetic(el) {
  if (!el) return;
  const text = el.dataset.text || el.textContent;
  if (reduced) { el.textContent = text; return; }
  el.setAttribute("aria-label", text);
  el.innerHTML = [...text].map((c, i) => `<span class="kchar" style="--i:${i}" aria-hidden="true">${c === " " ? "&nbsp;" : esc(c)}</span>`).join("");
}

// ── 상태: 잠금화면 → 세계관 선택 → 세계관 접속 ──
let world = null; // 접속한 세계관 (시간선 적용본)
let baseWorld = null; // 선택한 세계관 원본
let timelineView = "main74"; // 3번 세계관 시간선: personal | main74
const $ = (id) => document.getElementById(id);

// 잠금화면 시계
function tickClock() {
  const now = new Date();
  $("lock-time").textContent = now.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false });
  $("lock-date").textContent = now.toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "long" });
}
tickClock(); setInterval(tickClock, 10000);

function openWorldSelect() {
  $("lockscreen").hidden = true;
  $("world-select").hidden = false;
  scramble($("world-select").querySelector(".scramble"));
}
let lockStartY = null;
$("lockscreen").addEventListener("click", openWorldSelect);
$("lockscreen").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") openWorldSelect(); });
$("lockscreen").addEventListener("pointerdown", (e) => { lockStartY = e.clientY; });
$("lockscreen").addEventListener("pointerup", (e) => { if (lockStartY !== null && lockStartY - e.clientY > 60) openWorldSelect(); lockStartY = null; });

// 세계관 선택 카드
$("world-cards").innerHTML = WORLDS.map((w, i) => `
  <button type="button" class="world-card" data-world="${w.id}" style="--w-accent:${esc(w.accent)};--w-accent2:${esc(w.accent2)};--sky1:${esc(w.sky?.[0]||"#05070d")};--sky2:${esc(w.sky?.[1]||"#101828")};--sky3:${esc(w.sky?.[2]||"#24304a")};--sky4:${esc(w.sky?.[3]||"#3a4a66")}">
    <span class="world-no">WORLD 0${i + 1} · ${esc(w.timeLabel || "")}</span>
    <span class="world-title">${esc(w.title)}</span>
    <span class="world-sub">${esc(w.subtitle)}</span>
    <span class="world-summary">${esc(w.summary)}</span>
    <span class="world-enter">접속하기 →</span>
  </button>`).join("");
$("world-cards").querySelectorAll("[data-world]").forEach((b) =>
  b.addEventListener("click", () => enterWorld(WORLDS.find((w) => w.id === b.dataset.world))));
reveal($("world-cards"));
$("world-about").addEventListener("click", () => {
  if (!world) enterWorld(WORLDS[0], "about"); else { showSelect(false); location.hash = "about"; }
});
$("world-switch").addEventListener("click", () => showSelect(true));
$("brand-home").addEventListener("click", () => { location.hash = "home"; });

function showSelect(show) {
  $("world-select").hidden = !show;
  $("topbar").hidden = show;
  $("footer").hidden = show;
  if (show) { for (const id of ["home", ...Object.keys(RENDER)]) $("view-" + id).hidden = true; city?.setActive(false); }
  else route();
}

let city = null;
// data.js spots(백분율 좌표) → city.js spots(3D 좌표) 변환
function cityWorld(w) {
  const spots = (w.spots || []).map((sp) => ({
    id: sp.target || (sp.kind === "detail" ? "pair" : sp.id),
    tag: sp.code || sp.label,
    ko: sp.kind === "detail" ? (sp.desc || sp.label) : sp.label,
    pos: [(sp.pos[0] - 50) * 1.7, 0, (sp.pos[1] - 50) * 1.35],
    detail: sp.kind === "detail",
  }));
  if (!spots.some((sp) => sp.id === "letters" && !sp.detail))
    spots.push({ id: "letters", tag: "LETTERS", ko: "편지 모아보기", pos: [-38, 0, 26], detail: false });
  return { ...w, spots, timelineView: w.timelineView || null };
}

function applyTimeline(w) {
  if (!w.timelines) return w;
  const view = w.timelines[timelineView] || w.timelines.main74;
  return { ...w, ...view, id: w.id, title: w.title, accent: w.accent, accent2: w.accent2,
           hasLetters: w.hasLetters, seedTimeline: w.seedTimeline, seedOoc: w.seedOoc,
           emptyLettersText: w.emptyLettersText, emptyGalleryText: w.emptyGalleryText,
           timelineView: view.id };
}
function openTimelineClock() {
  const el = $("timeline-clock");
  el.hidden = false;
  const face = $("clock-face");
  face.classList.remove("rewind", "forward");
  void face.offsetWidth;
  face.classList.add(timelineView === "personal" ? "rewind" : "forward");
}
function closeTimelineClock() { $("timeline-clock").hidden = true; }
document.querySelectorAll("[data-timeline]").forEach((b) => b.addEventListener("click", () => {
  const next = b.dataset.timeline;
  const face = $("clock-face");
  face.classList.remove("rewind", "forward");
  void face.offsetWidth;
  face.classList.add(next === "personal" ? "rewind" : "forward");
  timelineView = next;
  setTimeout(() => { closeTimelineClock(); if (baseWorld) enterWorld(baseWorld, (location.hash || "#home").slice(1), true); }, reduced ? 0 : 850);
}));
$("timeline-switch").addEventListener("click", openTimelineClock);
function enterWorld(w, hash = "home", keepTimeline = false) {
  baseWorld = w;
  world = applyTimeline(w);
  w = world;
  $("timeline-switch").hidden = !baseWorld.timelines;
  document.body.dataset.world = w.id;
  document.body.style.setProperty("--accent", w.accent);
  document.body.style.setProperty("--accent2", w.accent2);
  (w.sky || []).forEach((c, i) => document.body.style.setProperty("--sky" + (i + 1), c));
  $("brand-world").textContent = "· " + w.title.toUpperCase();
  $("home-title").dataset.text = w.homeTitle || w.title; kinetic($("home-title"));
  $("home-sub").textContent = w.homeSub || "";
  $("hud-title").textContent = w.mapTitle || "TACTICAL MAP";
  $("hud-panel").innerHTML = w.hud ? `<p class="hud-panel-title">${esc(w.hud.title)}</p>
    ${w.hud.ticker ? `<p class="hud-ticker"><span>${esc(w.hud.ticker)} · ${esc(w.hud.ticker)} · </span></p>` : ""}
    ${w.hud.gauge != null ? `<p class="gauge-label">${esc(w.hud.gaugeLabel || "")}</p><div class="gauge"><i style="width:${w.hud.gauge}%"></i></div><p class="gauge-num">${w.hud.gauge}%</p>` : ""}
    ${(w.hud.bars || []).map((b) => `<p class="gauge-label">${esc(b.label)} <b>${b.value}</b></p><div class="gauge bar"><i style="width:${Math.round((b.value / (b.max || 100)) * 100)}%"></i></div>`).join("")}
    ${(w.hud.lines || []).map((l) => `<p>${esc(l)}</p>`).join("")}` : "";
  if (!city) {
    city = initCity($("city"), $("labels"), (id) => { location.hash = id; }, cityWorld(w));
    window.__city = city;
    $("zoom-in").addEventListener("click", city.zoomIn);
    $("zoom-out").addEventListener("click", city.zoomOut);
    $("zoom-reset").addEventListener("click", city.reset);
    setInterval(() => {
      const hud = $("hud-coord"); if (!hud || !world) return;
      const s = city._state();
      const base = world.id === "nullpunkt" ? [54.3233, 10.1228] : [37.5665, 126.9780];
      hud.textContent = `LAT ${(base[0] + s.tz / 1000).toFixed(4)} · LON ${(base[1] + s.tx / 1000).toFixed(4)} · ALT ${Math.round(s.dist * 12)}m · GRID ${s.zoomed ? "DETAIL" : "SECTOR"}`;
    }, 180);
  } else city.setWorld(cityWorld(w));
  renderAll();
  showSelect(false);
  if (location.hash !== "#" + hash) location.hash = hash; else route();
  if (baseWorld.timelines && !keepTimeline) openTimelineClock();
}

// ── 세계관별 localStorage (OOC·타임라인 추가분) ──
const store = {
  load(key) { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } },
  save(key, v) { localStorage.setItem(key, JSON.stringify(v)); },
};
const viewSuffix = () => world.timelineView ? `-${world.timelineView}` : "";
const oocKey = () => `nok-ooc-${world.id}${viewSuffix()}`;
const tlKey = () => `nok-timeline-${world.id}${viewSuffix()}`;
function loadOoc() {
  const items = store.load(oocKey());
  if (!items.length && world.id === "nullpunkt") return store.load("nok-ooc-items"); // v2 마이그레이션
  if (!items.length && world.id === "ep74" && world.timelineView === "main74") return store.load("nok-ooc-ep74"); // 시간선 분리 전 데이터
  return items;
}

// 비밀번호 잠금 바 (OOC·타임라인 공용)
function lockBarHtml() {
  return `<div class="ooc-lockbar">
    <span class="lock-state">${unlocked ? "🔓" : "🔒"}</span>
    ${unlocked
      ? `<button type="button" class="cta" data-lock>잠그기</button>`
      : `<input type="password" data-pw inputmode="numeric" placeholder="····" autocomplete="current-password" aria-label="비밀번호">
         <button type="button" class="cta" data-unlock>해제</button>`}
    <span class="ooc-msg" data-msg role="status"></span>
  </div>`;
}
function wireLockBar(el, redraw) {
  el.querySelector("[data-unlock]")?.addEventListener("click", async () => {
    const pw = el.querySelector("[data-pw]").value;
    if ((await sha256(pw)) === PW_HASH) { unlocked = true; redraw(); }
    else el.querySelector("[data-msg]").textContent = "✕";
  });
  el.querySelector("[data-pw]")?.addEventListener("keydown", (e) => { if (e.key === "Enter") el.querySelector("[data-unlock]").click(); });
  el.querySelector("[data-lock]")?.addEventListener("click", () => { unlocked = false; redraw(); });
}

// ── 섹션 렌더 ──
function renderAbout(el) {
  el.innerHTML = `
    <p class="eyebrow">ABOUT</p><h1 class="scramble" data-text="${esc(PROFILE.name)}">${esc(PROFILE.name)}</h1>
    <p class="lead">${esc(PROFILE.tagline)}</p><div class="rule"></div>
    ${PROFILE.bio.map((p) => `<p class="lead reveal">${esc(p)}</p>`).join("")}
    <div class="grid">${WORLDS.map((w, i) => `
      <article class="panel reveal" style="border-top:3px solid ${esc(w.accent)}">
        <h2>${esc(w.title)}</h2><p class="sub">WORLD 0${i + 1} · ${esc(w.subtitle)}</p><p>${esc(w.summary)}</p>
      </article>`).join("")}</div>`;
}

function sheetHtml(card) {
  const now = new Date();
  const hhmm = now.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false });
  const notif = (card.info || []).slice(0, 2);
  const rest = (card.info || []).slice(2);
  return `<section class="pair-sheet" hidden aria-label="${esc(card.title)}">
    <div class="phone" role="img" aria-label="${esc(card.title)} 단말기">
      <div class="phone-notch" aria-hidden="true"></div>
      <div class="phone-status" aria-hidden="true"><span>${hhmm}</span><span class="phone-icons">▂▄▆ ▰▰▰▱</span></div>
      <div class="phone-lock">
        <p class="phone-date">${esc(card.kicker || "")}</p>
        <p class="phone-clock">${hhmm}</p>
        <p class="phone-title">${esc(card.title)}</p>
        <p class="phone-sub">${esc(card.subtitle || "")}</p>
      </div>
      <div class="phone-notifs">
        ${notif.map(([dt, dd]) => `<div class="notif"><span class="notif-app">${esc(dt)}</span><p>${esc(dd)}</p></div>`).join("")}
      </div>
      <div class="phone-msgs">
        ${(card.quotes || (card.quote ? [["", card.quote]] : [])).map(([who, line], qi) => `<div class="msg ${qi % 2 ? "out" : "in"}">${who ? `<span class="msg-tag">${esc(who)}</span>` : ""}<p>${esc(line)}</p></div>`).join("")}
        ${rest.map(([dt, dd]) => `<div class="msg out"><span class="msg-tag">${esc(dt)}</span><p>${esc(dd)}</p></div>`).join("")}
        ${card.scribble ? `<div class="msg memo"><p>${esc(card.scribble)}</p></div>` : ""}
      </div>
      <div class="phone-dock" aria-hidden="true"><span>✉</span><span>◷</span><span>✦</span><span>☰</span></div>
      <a class="cta phone-cta" href="#timeline">TIMELINE →</a>
      <div class="phone-home" aria-hidden="true"></div>
    </div>
  </section>`;
}

function renderPair(el) {
  el.innerHTML = `
    <p class="eyebrow">PAIR · ${esc(world.title.toUpperCase())}</p>
    <h1 class="scramble" data-text="${esc(world.pairName || world.title)}">${esc(world.pairName || world.title)}</h1>
    <p class="lead">${esc(world.summary)}</p>
    <div class="grid">${world.pairCards.map((card, i) => `
      <article class="panel pair-card reveal" data-pair="${i}" tabindex="0" role="button" aria-expanded="false" aria-label="${esc(card.title)} 열기">
        <div class="pair-card-art" aria-hidden="true"><span>${esc(card.seal || "✦")}</span></div>
        <h2>${esc(card.title)}</h2><p class="sub">${esc(card.subtitle || "")}</p><p>${esc(card.summary || "")}</p>
        <p class="cta">열기 <span aria-hidden="true">▸</span></p>
      </article>`).join("")}
    </div>
    <div id="pair-sheets">${world.pairCards.map(sheetHtml).join("")}</div>
    <div class="grid">${world.people.map((p) => `
      <article class="panel reveal"><h3>${esc(p.name)}</h3><p class="sub">${esc(p.role)}</p><p>${esc(p.desc)}</p></article>`).join("")}</div>`;
  const sheets = el.querySelectorAll(".pair-sheet");
  el.querySelectorAll("[data-pair]").forEach((cardEl) => {
    const sheet = sheets[Number(cardEl.dataset.pair)];
    const toggle = () => {
      const open = sheet.hidden;
      sheets.forEach((s) => { s.hidden = true; });
      sheet.hidden = !open;
      cardEl.setAttribute("aria-expanded", String(open));
      if (open) sheet.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    };
    cardEl.addEventListener("click", toggle);
    cardEl.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
  });
}

function renderTimeline(el) {
  const seed = world.seedTimeline ? TIMELINE : [];
  const added = store.load(tlKey());
  let side = 0, no = 0;
  const seedHtml = seed.map((item) => {
    if (item.part) { side = 0; return `<div class="tl-part"><span>${esc(item.part)}</span></div>`; }
    no++;
    const cls = side++ % 2 === 0 ? "tl-item" : "tl-item right";
    return `<div class="${cls} reveal"><article class="tl-card" data-scene="${no - 1}" tabindex="0" role="button" aria-haspopup="dialog" aria-label="${esc(item.title)} 대표 장면">
      <p class="tl-date"><span class="tl-no">CH.${String(no).padStart(2, "0")}</span> ${esc(item.period)}</p>
      <h2 class="tl-title">${esc(item.title)}</h2><p class="tl-body">${esc(item.body)}</p>
      <p class="tl-open">대표 장면 ▸</p></article></div>`;
  }).join("");
  const addedHtml = added.map((item, i) => {
    const cls = (side + i) % 2 === 0 ? "tl-item" : "tl-item right";
    return `<div class="${cls} reveal in"><article class="tl-card">
      <p class="tl-date"><span class="tl-no">ADD</span> ${esc(item.period)}</p>
      <h2 class="tl-title">${esc(item.title)}</h2><p class="tl-body">${esc(item.body)}</p>
      ${unlocked ? `<div class="ooc-actions"><button type="button" class="cta danger" data-tl-del="${item.id}">삭제</button></div>` : ""}
      </article></div>`;
  }).join("");
  const empty = !seed.length && !added.length;
  el.innerHTML = `
    <p class="eyebrow">TIMELINE · ${esc(world.title.toUpperCase())}</p>
    <h1 class="scramble" data-text="${esc(world.title)} — 서사 타임라인">${esc(world.title)} — 서사 타임라인</h1>
    ${lockBarHtml()}
    ${unlocked ? `<form id="tl-form" class="ooc-form">
      <input id="tl-period" placeholder="작중 날짜 (예: 2024-10-14, 74화 D-3)" required>
      <input id="tl-title" placeholder="제목" required>
      <textarea id="tl-body" placeholder="요약을 붙여넣으세요" rows="4" required></textarea>
      <button type="submit" class="cta">타임라인에 추가</button>
    </form>` : ""}
    ${empty ? `<div class="empty-state reveal"><p>${esc(world.emptyTimelineText || "—")}</p></div>` : `<div class="timeline">${seedHtml}${addedHtml}</div>`}
    <div class="scene-modal" hidden role="dialog" aria-modal="true" aria-label="대표 장면">
      <div class="scene-backdrop" data-scene-close></div>
      <article class="scene-window">
        <button type="button" class="scene-close" data-scene-close aria-label="닫기">✕</button>
        <p class="scene-period"></p><h2 class="scene-title"></h2>
        <div class="scene-lines"></div>
      </article>
    </div>`;
  const modal = el.querySelector(".scene-modal");
  const closeScene = () => { modal.hidden = true; };
  modal.querySelectorAll("[data-scene-close]").forEach((b) => b.addEventListener("click", closeScene));
  modal.addEventListener("keydown", (e) => { if (e.key === "Escape") closeScene(); });
  el.querySelectorAll("[data-scene]").forEach((card) => {
    const open = () => {
      const scene = TIMELINE_SCENES[Number(card.dataset.scene)]; if (!scene) return;
      const chapters = seed.filter((x) => !x.part);
      modal.querySelector(".scene-period").textContent = chapters[Number(card.dataset.scene)]?.period || "";
      modal.querySelector(".scene-title").textContent = scene.title;
      modal.querySelector(".scene-lines").innerHTML = scene.lines.map(([who, line], i) =>
        `<div class="scene-line ${i % 2 ? "right" : ""}"><span>${esc(who)}</span><p>${esc(line)}</p></div>`).join("");
      modal.hidden = false;
      modal.querySelector(".scene-close").focus();
    };
    card.addEventListener("click", open);
    card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
  wireLockBar(el, () => renderTimeline(el));
  el.querySelector("#tl-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const items = store.load(tlKey());
    items.push({ id: Date.now().toString(36), period: el.querySelector("#tl-period").value.trim(), title: el.querySelector("#tl-title").value.trim(), body: el.querySelector("#tl-body").value.trim() });
    store.save(tlKey(), items); renderTimeline(el);
  });
  el.querySelectorAll("[data-tl-del]").forEach((b) => b.addEventListener("click", () => {
    store.save(tlKey(), store.load(tlKey()).filter((x) => x.id !== b.dataset.tlDel)); renderTimeline(el);
  }));
}

function renderLetters(el) {
  if (!world.hasLetters) {
    el.innerHTML = `
      <p class="eyebrow">LETTERS · ${esc(world.title.toUpperCase())}</p>
      <h1 class="scramble" data-text="편지 모아보기">편지 모아보기</h1>
      <div class="empty-state reveal"><p>${esc(world.emptyLettersText || "—")}</p></div>`;
    return;
  }
  el.innerHTML = `
    <p class="eyebrow">LETTERS · NULLPUNKT</p><h1 class="scramble" data-text="편지 모아보기">편지 모아보기</h1>
    <div class="letter-grid">${LETTERS_FULL.map((l) => `
      <button type="button" class="letter-card reveal" data-letter="${l.id}">
        <span class="letter-no">No.${String(l.no).padStart(2, "0")}</span>
        <span class="letter-title">${esc(l.title)}</span>
        <span class="letter-meta">${esc(l.author)}${l.date ? " · " + esc(l.date) : ""}${l.place ? " · " + esc(l.place) : ""}</span>
        <span class="letter-excerpt">${esc(l.excerpt)}</span>
      </button>`).join("")}</div>
    <article id="letter-reader" class="letter-reader" hidden></article>`;
  const reader = el.querySelector("#letter-reader");
  el.querySelectorAll("[data-letter]").forEach((btn) => btn.addEventListener("click", () => {
    const l = LETTERS_FULL.find((x) => x.id === btn.dataset.letter);
    reader.hidden = false;
    reader.innerHTML = `<div class="letter-paper">
        <p class="letter-head">No.${String(l.no).padStart(2, "0")} · ${esc(l.title)}</p>
        <p class="letter-sub">${esc(l.author)}${l.date ? " · " + esc(l.date) : ""}${l.place ? " · " + esc(l.place) : ""}</p>
        ${l.body.split(/\n\n+/).map((p) => `<p>${esc(p)}</p>`).join("")}
        <button type="button" class="cta" id="letter-close">접기</button></div>`;
    reader.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    reader.querySelector("#letter-close").addEventListener("click", () => { reader.hidden = true; });
  }));
}

function renderOoc(el) {
  let editingId = null;
  function draw() {
    const items = loadOoc();
    el.innerHTML = `
      <p class="eyebrow">OOC · ${esc(world.title.toUpperCase())}</p>
      <h1 class="scramble" data-text="OOC 로그 백업">OOC 로그 백업</h1>
      ${lockBarHtml()}
      ${unlocked ? `<form id="ooc-form" class="ooc-form">
        <input id="ooc-title" placeholder="제목" required>
        <textarea id="ooc-body" placeholder="OOC 로그를 붙여넣으세요" rows="7" required></textarea>
        <button type="submit" class="cta">${editingId ? "수정 저장" : "추가하기"}</button>
        ${editingId ? `<button type="button" class="cta" id="ooc-cancel">취소</button>` : ""}
        <span class="ooc-io">
          <button type="button" class="cta" id="ooc-export">내보내기 JSON</button>
          <label class="cta file-label">가져오기<input type="file" id="ooc-import" accept="application/json" hidden></label>
        </span>
      </form>` : ""}
      <div class="list">
        ${items.map((o) => `<article class="panel reveal in"><div class="period">${esc(o.date || "")}</div>
          <div class="ooc-item"><h3>${esc(o.title)}</h3><pre>${esc(o.body)}</pre>
          ${unlocked ? `<div class="ooc-actions"><button type="button" class="cta" data-edit="${o.id}">편집</button><button type="button" class="cta danger" data-del="${o.id}">삭제</button></div>` : ""}
          </div></article>`).join("")}
        ${world.seedOoc ? OOC.map((o) => `<article class="panel reveal"><div class="period">${esc(o.period)}</div>
          <div><h3>${esc(o.kind)}</h3><p>${esc(o.desc)}</p></div></article>`).join("") : ""}
        ${!items.length && !world.seedOoc ? `<div class="empty-state"><p>${esc(world.emptyOocText || "—")}</p></div>` : ""}
      </div>`;
    reveal(el);
    wireLockBar(el, draw);
    el.querySelector("#ooc-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const title = el.querySelector("#ooc-title").value.trim(), body = el.querySelector("#ooc-body").value;
      const items2 = loadOoc();
      if (editingId) { const it = items2.find((x) => x.id === editingId); if (it) { it.title = title; it.body = body; } editingId = null; }
      else items2.unshift({ id: Date.now().toString(36), title, body, date: new Date().toISOString().slice(0, 10) });
      store.save(oocKey(), items2); draw();
    });
    el.querySelector("#ooc-cancel")?.addEventListener("click", () => { editingId = null; draw(); });
    el.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => { store.save(oocKey(), loadOoc().filter((x) => x.id !== b.dataset.del)); draw(); }));
    el.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => {
      const it = loadOoc().find((x) => x.id === b.dataset.edit); if (!it) return;
      editingId = it.id; draw();
      el.querySelector("#ooc-title").value = it.title; el.querySelector("#ooc-body").value = it.body;
    }));
    el.querySelector("#ooc-export")?.addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(loadOoc(), null, 2)], { type: "application/json" }));
      a.download = `ooc-${world.id}.json`; a.click(); URL.revokeObjectURL(a.href);
    });
    el.querySelector("#ooc-import")?.addEventListener("change", async (e) => {
      try { const data = JSON.parse(await e.target.files[0].text()); if (Array.isArray(data)) { store.save(oocKey(), data); draw(); } } catch { /* 무시 */ }
    });
  }
  draw();
}

function renderPhoto(el) {
  el.innerHTML = `
    <p class="eyebrow">PHOTO · ${esc(world.title.toUpperCase())}</p>
    <h1 class="scramble" data-text="갤러리">갤러리</h1>
    <div class="empty-state reveal"><p>${esc(world.emptyGalleryText || "—")}</p></div>`;
}

const RENDER = { about: renderAbout, pair: renderPair, timeline: renderTimeline, letters: renderLetters, ooc: renderOoc, photo: renderPhoto };
function renderAll() {
  for (const [id, fn] of Object.entries(RENDER)) { const el = $("view-" + id); fn(el); reveal(el); }
}

function route() {
  if (!world) return;
  const id = (location.hash || "#home").slice(1);
  const isHome = id === "home" || !RENDER[id];
  $("view-home").hidden = !isHome;
  for (const key of Object.keys(RENDER)) $("view-" + key).hidden = isHome || key !== id;
  document.body.classList.toggle("on-home", isHome);
  document.querySelectorAll(".textmenu a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + id));
  city?.setActive(isHome);
  if (!isHome) {
    scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    kinetic(document.querySelector(`#view-${id} .scramble`));
  }
}
addEventListener("hashchange", route);
