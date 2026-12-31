import { PROFILE, WORLDS, TIMELINE, OOC } from "./data.js";
import { LETTERS_FULL } from "./letters-data.js";
import { initCity } from "./city.js";
import { assetUrl } from "./assets-data.js";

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
function reveal(root) { root.querySelectorAll(".reveal").forEach((el) => io.observe(el)); }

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
$("lock-avatar").innerHTML = `<img src="${esc(assetUrl("assets/sd-current-avatar-v1.webp"))}" alt="">`;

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
  <button type="button" class="world-card" data-world="${w.id}" style="--w-accent:${esc(w.accent)};--w-accent2:${esc(w.accent2)}">
    <span class="world-no">WORLD 0${i + 1}</span>
    <span class="world-title">${esc(w.title)}</span>
    <span class="world-sub">${esc(w.subtitle)}</span>
    <span class="world-summary">${esc(w.summary)}</span>
    <span class="world-enter">접속하기 →</span>
  </button>`).join("");
$("world-cards").querySelectorAll("[data-world]").forEach((b) =>
  b.addEventListener("click", () => enterWorld(WORLDS.find((w) => w.id === b.dataset.world))));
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
  $("brand-world").textContent = "· " + w.title.toUpperCase();
  $("home-title").textContent = w.homeTitle || w.title;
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
    <span class="lock-state">${unlocked ? "🔓 잠금 해제됨 — 추가·편집·삭제 가능" : "🔒 잠금 상태 — 읽기만 가능"}</span>
    ${unlocked
      ? `<button type="button" class="cta" data-lock>다시 잠그기</button>`
      : `<input type="password" data-pw inputmode="numeric" placeholder="비밀번호" autocomplete="current-password" aria-label="비밀번호">
         <button type="button" class="cta" data-unlock>잠금 해제</button>`}
    <span class="ooc-msg" data-msg role="status"></span>
  </div>
  <div class="notice">비밀번호는 4자리라 약합니다. 서버 인증이 없는 정적 사이트라, 이 잠금은 다른 사람이 함부로 추가·수정하지 못하게 하는 장치입니다. 추가한 항목은 이 기기 브라우저에만 저장되며, 다른 기기에서는 보이지 않습니다.</div>`;
}
function wireLockBar(el, redraw) {
  el.querySelector("[data-unlock]")?.addEventListener("click", async () => {
    const pw = el.querySelector("[data-pw]").value;
    if ((await sha256(pw)) === PW_HASH) { unlocked = true; redraw(); }
    else el.querySelector("[data-msg]").textContent = "비밀번호가 다릅니다.";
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
  const isNull = world.id === "nullpunkt";
  return `<section class="pair-sheet" hidden aria-label="${esc(card.title)} 맵시트">
    <svg class="red-thread" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
      <path d="M180,140 C420,60 620,300 820,150" /><path d="M220,470 C450,560 640,380 800,500" /><path d="M180,140 L220,470" />
    </svg>
    <div class="sheet-notebook">
      <div class="sheet-left">
        <div class="sheet-seal" aria-hidden="true"><span>${esc(card.seal || "✦")}</span></div>
        <p class="sheet-kicker">${esc(card.kicker || "")}</p>
        <h2>${esc(card.title)}</h2>
        <dl class="sheet-info">${(card.info || []).map(([dt, dd]) => `<div><dt>${esc(dt)}</dt><dd>${esc(dd)}</dd></div>`).join("")}</dl>
        ${card.quote ? `<p class="sheet-quote">${esc(card.quote)}</p>` : ""}
        <div class="sheet-silhouettes" aria-hidden="true">
          ${(card.silhouettes || []).map((s) => `<span class="sil${s.tall ? " tall" : ""}"><i></i><b>${esc(s.name)}</b></span>`).join("")}
        </div>
      </div>
      <div class="sheet-right">
        ${isNull ? `
        <figure class="sheet-photo seoul"><img src="${esc(assetUrl("assets/ld-seated-v1.webp"))}" alt="아인스 정본 — 앉은 자세"><figcaption>${esc(card.captions?.[0] || "")}</figcaption><span class="tape"></span></figure>
        <figure class="sheet-photo berlin"><img src="${esc(assetUrl("assets/sd-current-avatar-v1.webp"))}" alt="SD 아인스 정본"><figcaption>${esc(card.captions?.[1] || "")}</figcaption><span class="tape"></span></figure>`
        : `<div class="sheet-collage" aria-hidden="true"><span class="collage-ring"></span><span class="collage-count">${esc(card.collage || "")}</span></div>`}
        <p class="sheet-scribble">${esc(card.scribble || "")}</p>
        <a class="cta sheet-cta" href="#timeline">타임라인으로 서사 보기 →</a>
      </div>
    </div>
  </section>`;
}

function renderPair(el) {
  el.innerHTML = `
    <p class="eyebrow">PAIR · ${esc(world.title.toUpperCase())}</p>
    <h1 class="scramble" data-text="${esc(world.pairName || world.title)}">${esc(world.pairName || world.title)}</h1>
    <p class="lead">${esc(world.summary)} 카드를 누르면 맵시트가 펼쳐집니다.</p>
    <div class="grid">${world.pairCards.map((card, i) => `
      <article class="panel pair-card reveal" data-pair="${i}" tabindex="0" role="button" aria-expanded="false" aria-label="${esc(card.title)} 맵시트 열기">
        ${world.id === "nullpunkt" ? `<div class="pair-card-img"><img src="${esc(assetUrl("assets/ld-face-favorite-v1.webp"))}" alt="아인스 정본"><span class="pair-pin"></span></div>` : `<div class="pair-card-art" aria-hidden="true"><span>${esc(card.seal || "✦")}</span></div>`}
        <h2>${esc(card.title)}</h2><p class="sub">${esc(card.subtitle || "")}</p><p>${esc(card.summary || "")}</p>
        <p class="cta">맵시트 펼치기 <span aria-hidden="true">▸</span></p>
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
    return `<div class="${cls} reveal"><article class="tl-card">
      <p class="tl-date"><span class="tl-no">CH.${String(no).padStart(2, "0")}</span> ${esc(item.period)}</p>
      <h2 class="tl-title">${esc(item.title)}</h2><p class="tl-body">${esc(item.body)}</p></article></div>`;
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
    <p class="lead">대화 원문은 공개하지 않습니다. 작중 날짜를 기준으로 한 시간순 요약입니다.</p>
    ${lockBarHtml()}
    ${unlocked ? `<form id="tl-form" class="ooc-form">
      <input id="tl-period" placeholder="작중 날짜 (예: 2024-10-14, 74화 D-3)" required>
      <input id="tl-title" placeholder="제목" required>
      <textarea id="tl-body" placeholder="요약을 붙여넣으세요" rows="4" required></textarea>
      <button type="submit" class="cta">타임라인에 추가</button>
    </form>` : ""}
    ${empty ? `<div class="empty-state reveal"><p>${esc(world.emptyTimelineText || "아직 기록이 없습니다.")}</p></div>` : `<div class="timeline">${seedHtml}${addedHtml}</div>`}`;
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
      <div class="empty-state reveal"><p>${esc(world.emptyLettersText || "아직 편지가 없습니다.")}</p></div>`;
    return;
  }
  el.innerHTML = `
    <p class="eyebrow">LETTERS · NULLPUNKT</p><h1 class="scramble" data-text="편지 모아보기">편지 모아보기</h1>
    <p class="lead">편지 ${LETTERS_FULL.length}통의 전문을 읽을 수 있습니다. 로그 원문 전체는 공개하지 않습니다.</p>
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
      <p class="lead">본 서사 밖의 기록들. 비밀번호를 넣어야 추가·편집·삭제할 수 있습니다.</p>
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
        ${!items.length && !world.seedOoc ? `<div class="empty-state"><p>${esc(world.emptyOocText || "아직 OOC 기록이 없습니다. 비밀번호를 넣고 첫 기록을 붙여넣으세요.")}</p></div>` : ""}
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
    <div class="empty-state reveal"><p>${esc(world.emptyGalleryText || "사진은 비워 두었습니다. 추가 예정입니다.")}</p></div>`;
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
    scramble(document.querySelector(`#view-${id} .scramble`));
  }
}
addEventListener("hashchange", route);
