import { PROFILE, WORLDS, TIMELINE, OOC, GALLERY } from "./data.js";
import { LETTERS_FULL } from "./letters-data.js";
import { initCity } from "./city.js";
import { assetUrl } from "./assets-data.js";

const esc = (s) => String(s).replace(/[&<>\"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;", "'": "&#39;" }[c]));
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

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
// GSAP식 스크롤 리빌 (IntersectionObserver)
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
function reveal(root) { root.querySelectorAll(".reveal").forEach((el) => io.observe(el)); }

function renderAbout(el) {
  el.innerHTML = `
    <p class="eyebrow">ABOUT</p><h1 class="scramble" data-text="${esc(PROFILE.name)}">${esc(PROFILE.name)}</h1>
    <p class="lead">${esc(PROFILE.tagline)}</p><div class="rule"></div>
    ${PROFILE.bio.map((p) => `<p class="lead reveal">${esc(p)}</p>`).join("")}
    <div class="grid">${PROFILE.notes.map((n) => `<div class="panel reveal"><p>${esc(n)}</p></div>`).join("")}</div>`;
}

function renderPair(el) {
  const w = WORLDS[0];
  el.innerHTML = `
    <p class="eyebrow">PAIR · WORLDS</p><h1 class="scramble" data-text="페어와 세계관">페어와 세계관</h1>
    <p class="lead">카드를 누르면 수사 보드 맵시트가 펼쳐집니다. 세계관은 최대 세 개까지 늘어납니다.</p>
    <div class="grid">
      <article class="panel pair-card reveal" id="pair-open" tabindex="0" role="button" aria-expanded="false" aria-label="오르카와 아인스 맵시트 열기">
        <div class="pair-card-img"><img src="${esc(assetUrl("assets/ld-face-favorite-v1.webp"))}" alt="아인스 정본"><span class="pair-pin"></span></div>
        <h2>${esc(w.title)}</h2><p class="sub">${esc(w.subtitle)}</p><p>${esc(w.summary)}</p>
        <p class="cta">맵시트 펼치기 <span aria-hidden="true">▸</span></p>
      </article>
      ${WORLDS.slice(1).map((s) => `<article class="panel soon reveal"><h2>${esc(s.title)}</h2><p class="sub">${esc(s.subtitle)}</p><p>${esc(s.summary)}</p></article>`).join("")}
    </div>
    <section id="pair-sheet" class="pair-sheet" hidden aria-label="오르카와 아인스 페어 맵시트">
      <svg class="red-thread" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
        <path d="M180,140 C420,60 620,300 820,150" /><path d="M220,470 C450,560 640,380 800,500" /><path d="M180,140 L220,470" />
      </svg>
      <div class="sheet-notebook">
        <div class="sheet-left">
          <div class="sheet-seal" aria-hidden="true"><span>✦</span></div>
          <p class="sheet-kicker">CASE FILE · HULD / AZRAN</p>
          <h2>오르카 × 아인스</h2>
          <dl class="sheet-info">
            <div><dt>EINS</dt><dd>마티아스 포스 · HULD 현장 지휘관 · 1</dd></div>
            <div><dt>SEE</dt><dd>오르카 / 단이헌 · 애셔-제로 · 바다</dd></div>
            <div><dt>KEYWORD</dt><dd>부채 · 통제와 자율성 · 귀환 좌표 Nullpunkt</dd></div>
            <div><dt>TEAM</dt><dd>엘프 11 · 젝치히 17 · 훈데르트 100</dd></div>
          </dl>
          <p class="sheet-quote">“누가 누구를 살릴 권리가 있는가.”</p>
          <div class="sheet-silhouettes" aria-hidden="true">
            <span class="sil"><i></i><b>ORCA</b></span><span class="sil tall"><i></i><b>EINS</b></span>
          </div>
        </div>
        <div class="sheet-right">
          <figure class="sheet-photo seoul"><img src="${esc(assetUrl("assets/ld-seated-v1.webp"))}" alt="아인스 정본 — 앉은 자세"><figcaption>SEOUL · 한강의 밤</figcaption><span class="tape"></span></figure>
          <figure class="sheet-photo berlin"><img src="${esc(assetUrl("assets/sd-current-avatar-v1.webp"))}" alt="SD 아인스 정본"><figcaption>BERLIN · 슈프레강</figcaption><span class="tape"></span></figure>
          <p class="sheet-scribble">Der Alte würfelt nicht. ✕ 00°00′00″</p>
          <a class="cta sheet-cta" href="#timeline">타임라인으로 서사 보기 →</a>
        </div>
      </div>
    </section>`;
  const card = el.querySelector("#pair-open"), sheet = el.querySelector("#pair-sheet");
  const toggle = () => {
    const open = sheet.hidden;
    sheet.hidden = !open;
    card.setAttribute("aria-expanded", String(open));
    card.querySelector(".cta").innerHTML = open ? "맵시트 접기 <span aria-hidden=\"true\">▾</span>" : "맵시트 펼치기 <span aria-hidden=\"true\">▸</span>";
    if (open) sheet.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };
  card.addEventListener("click", toggle);
  card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
}

function renderTimeline(el) {
  let side = 0, no = 0;
  const items = TIMELINE.map((item) => {
    if (item.part) { side = 0; return `<div class="tl-part"><span>${esc(item.part)}</span></div>`; }
    no++;
    const cls = side++ % 2 === 0 ? "tl-item" : "tl-item right";
    return `<div class="${cls} reveal"><article class="tl-card">
      <p class="tl-date"><span class="tl-no">CH.${String(no).padStart(2, "0")}</span> ${esc(item.period)}</p>
      <h2 class="tl-title">${esc(item.title)}</h2>
      <p class="tl-body">${esc(item.body)}</p></article></div>`;
  }).join("");
  el.innerHTML = `
    <p class="eyebrow">TIMELINE</p><h1 class="scramble" data-text="오르카와 아인스 — 서사 타임라인">오르카와 아인스 — 서사 타임라인</h1>
    <p class="lead">대화 원문은 공개하지 않습니다. 작중 날짜를 기준으로 한 시간순 요약입니다. 날짜가 확정되지 않은 구간은 추정으로 표기했습니다.</p>
    <div class="timeline">${items}</div>`;
}

function renderLetters(el) {
  el.innerHTML = `
    <p class="eyebrow">LETTERS</p><h1 class="scramble" data-text="편지 모아보기">편지 모아보기</h1>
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
    reader.innerHTML = `
      <div class="letter-paper">
        <p class="letter-head">No.${String(l.no).padStart(2, "0")} · ${esc(l.title)}</p>
        <p class="letter-sub">${esc(l.author)}${l.date ? " · " + esc(l.date) : ""}${l.place ? " · " + esc(l.place) : ""}</p>
        ${l.body.split(/\n\n+/).map((p) => `<p>${esc(p)}</p>`).join("")}
        <button type="button" class="cta" id="letter-close">접기</button>
      </div>`;
    reader.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    reader.querySelector("#letter-close").addEventListener("click", () => { reader.hidden = true; });
  }));
}

// ── OOC: 비밀번호 잠금 + 붙여넣기 추가 (이 기기 localStorage) ──
const OOC_KEY = "nok-ooc-items", OOC_HASH = "nok-ooc-hash";
async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function renderOoc(el) {
  let unlocked = false, editingId = null;
  const load = () => { try { return JSON.parse(localStorage.getItem(OOC_KEY)) || []; } catch { return []; } };
  const save = (items) => localStorage.setItem(OOC_KEY, JSON.stringify(items));
  function draw() {
    const items = load();
    const hasPw = !!localStorage.getItem(OOC_HASH);
    el.innerHTML = `
      <p class="eyebrow">OOC</p><h1 class="scramble" data-text="OOC 로그 백업">OOC 로그 백업</h1>
      <p class="lead">본 서사 밖의 기록들. 아래 기존 항목은 설명만, 직접 추가한 항목은 이 기기에 저장됩니다.</p>
      <div class="notice">잠금 안내: 정적 사이트라 서버 인증이 없습니다. 비밀번호는 이 기기 브라우저에서만 검증되고, 추가한 항목도 이 기기에만 저장됩니다. 다른 기기에서는 보이지 않으며, 브라우저 데이터를 지우면 사라집니다. 내보내기 JSON으로 백업하세요.</div>
      <div class="ooc-lockbar">
        <span class="lock-state">${unlocked ? "🔓 잠금 해제됨 — 추가·편집·삭제 가능" : "🔒 잠금 상태 — 읽기만 가능"}</span>
        ${unlocked
          ? `<button type="button" class="cta" id="ooc-lock">다시 잠그기</button>
             <button type="button" class="cta" id="ooc-export">내보내기 JSON</button>
             <label class="cta file-label">가져오기<input type="file" id="ooc-import" accept="application/json" hidden></label>`
          : `<input type="password" id="ooc-pw" placeholder="${hasPw ? "비밀번호" : "새 비밀번호 설정"}" autocomplete="current-password">
             <button type="button" class="cta" id="ooc-unlock">${hasPw ? "잠금 해제" : "비밀번호 설정하고 열기"}</button>`}
        <span class="ooc-msg" id="ooc-msg" role="status"></span>
      </div>
      ${unlocked ? `
      <form id="ooc-form" class="ooc-form">
        <input id="ooc-title" placeholder="제목" required>
        <textarea id="ooc-body" placeholder="OOC 로그를 붙여넣으세요" rows="7" required></textarea>
        <button type="submit" class="cta">${editingId ? "수정 저장" : "추가하기"}</button>
        ${editingId ? `<button type="button" class="cta" id="ooc-cancel">취소</button>` : ""}
      </form>` : ""}
      <div class="list">
        ${items.map((o) => `<article class="panel reveal in"><div class="period">${esc(o.date || "")}</div>
          <div class="ooc-item"><h3>${esc(o.title)}</h3><pre>${esc(o.body)}</pre>
          ${unlocked ? `<div class="ooc-actions"><button type="button" class="cta" data-edit="${o.id}">편집</button><button type="button" class="cta danger" data-del="${o.id}">삭제</button></div>` : ""}
          </div></article>`).join("")}
        ${OOC.map((o) => `<article class="panel reveal"><div class="period">${esc(o.period)}</div>
          <div><h3>${esc(o.kind)}</h3><p>${esc(o.desc)}</p></div></article>`).join("")}
      </div>`;
    reveal(el);
    const msg = el.querySelector("#ooc-msg");
    el.querySelector("#ooc-unlock")?.addEventListener("click", async () => {
      const pw = el.querySelector("#ooc-pw").value;
      if (!pw) { msg.textContent = "비밀번호를 입력하세요."; return; }
      const hash = await sha256(pw);
      if (!hasPw) { localStorage.setItem(OOC_HASH, hash); unlocked = true; draw(); }
      else if (hash === localStorage.getItem(OOC_HASH)) { unlocked = true; draw(); }
      else msg.textContent = "비밀번호가 다릅니다.";
    });
    el.querySelector("#ooc-lock")?.addEventListener("click", () => { unlocked = false; editingId = null; draw(); });
    el.querySelector("#ooc-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const title = el.querySelector("#ooc-title").value.trim(), body = el.querySelector("#ooc-body").value;
      const items2 = load();
      if (editingId) { const it = items2.find((x) => x.id === editingId); if (it) { it.title = title; it.body = body; } editingId = null; }
      else items2.unshift({ id: Date.now().toString(36), title, body, date: new Date().toISOString().slice(0, 10) });
      save(items2); draw();
    });
    el.querySelector("#ooc-cancel")?.addEventListener("click", () => { editingId = null; draw(); });
    el.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => { save(load().filter((x) => x.id !== b.dataset.del)); draw(); }));
    el.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => {
      const it = load().find((x) => x.id === b.dataset.edit); if (!it) return;
      editingId = it.id; draw();
      el.querySelector("#ooc-title").value = it.title; el.querySelector("#ooc-body").value = it.body;
      el.querySelector("#ooc-form").scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    }));
    el.querySelector("#ooc-export")?.addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(load(), null, 2)], { type: "application/json" }));
      a.download = "ooc-backup.json"; a.click(); URL.revokeObjectURL(a.href);
    });
    el.querySelector("#ooc-import")?.addEventListener("change", async (e) => {
      try { const data = JSON.parse(await e.target.files[0].text()); if (Array.isArray(data)) { save(data); draw(); } }
      catch { msg.textContent = "가져오기 실패: JSON 형식이 아닙니다."; }
    });
  }
  draw();
}

function renderPhoto(el) {
  el.innerHTML = `
    <p class="eyebrow">PHOTO</p><h1 class="scramble" data-text="갤러리">갤러리</h1>
    <p class="lead">승인된 정본 자산만 모았습니다. 아인스는 순수한 흑발과 회청색 눈이 기준입니다.</p>
    <div class="gallery">${GALLERY.map((g) => `
      <figure class="reveal">${g.video
        ? `<video src="${esc(assetUrl(g.file))}" autoplay muted loop playsinline aria-label="${esc(g.caption)}"></video>`
        : `<img src="${esc(assetUrl(g.file))}" alt="${esc(g.caption)}" loading="lazy">`}
      <figcaption><span>${esc(g.caption)}</span><span class="cat">${esc(g.cat)}</span></figcaption></figure>`).join("")}</div>`;
}

const RENDER = { about: renderAbout, pair: renderPair, timeline: renderTimeline, letters: renderLetters, ooc: renderOoc, photo: renderPhoto };
for (const [id, fn] of Object.entries(RENDER)) { const el = document.getElementById("view-" + id); fn(el); reveal(el); }

const city = initCity(document.getElementById("city"), document.getElementById("labels"), (id) => { location.hash = id; });
window.__city = city;
document.getElementById("zoom-in").addEventListener("click", city.zoomIn);
document.getElementById("zoom-out").addEventListener("click", city.zoomOut);
document.getElementById("zoom-reset").addEventListener("click", city.reset);

// HUD 좌표 갱신 (NumberFlow식 숫자 롤링의 바닐라 축소판)
const hud = document.getElementById("hud-coord");
if (hud) setInterval(() => {
  const s = city._state();
  hud.textContent = `LAT ${(37.5665 + s.tz / 1000).toFixed(4)} · LON ${(126.978 + s.tx / 1000).toFixed(4)} · ALT ${Math.round(s.dist * 12)}m · GRID ${s.zoomed ? "DETAIL" : "SECTOR"}`;
}, 180);

function route() {
  const id = (location.hash || "#home").slice(1);
  const isHome = id === "home" || !RENDER[id];
  document.getElementById("view-home").hidden = !isHome;
  for (const key of Object.keys(RENDER)) document.getElementById("view-" + key).hidden = isHome || key !== id;
  document.body.classList.toggle("on-home", isHome);
  document.querySelectorAll(".textmenu a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + id));
  city.setActive(isHome);
  if (!isHome) {
    scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    scramble(document.querySelector(`#view-${id} .scramble`));
  }
}
addEventListener("hashchange", route);
route();
