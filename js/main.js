import { PROFILE, WORLDS, TIMELINE, LETTERS, OOC, GALLERY } from "./data.js";
import { initCity } from "./city.js";
import { assetUrl } from "./assets-data.js";

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ── 섹션 렌더 (정적 데이터만 사용, 조회 시 AI 호출 없음) ──
function renderAbout(el) {
  el.innerHTML = `
    <p class="eyebrow">ABOUT</p><h1>${esc(PROFILE.name)}</h1>
    <p class="lead">${esc(PROFILE.tagline)}</p><div class="rule"></div>
    ${PROFILE.bio.map((p) => `<p class="lead">${esc(p)}</p>`).join("")}
    <div class="grid">${PROFILE.notes.map((n) => `<div class="panel"><p>${esc(n)}</p></div>`).join("")}</div>`;
}
function renderPair(el) {
  el.innerHTML = `
    <p class="eyebrow">PAIR · WORLDS</p><h1>페어와 세계관</h1>
    <p class="lead">세계관은 최대 세 개까지 늘어납니다. 서사의 흐름은 타임라인에서, 원문은 비공개로 보관합니다.</p>
    <div class="grid">${WORLDS.map((w) => `
      <article class="panel ${w.status === "soon" ? "soon" : ""}">
        <h2>${esc(w.title)}</h2><p class="sub">${esc(w.subtitle)}</p>
        <p>${esc(w.summary)}</p>
        ${w.people.map((p) => `<div class="person"><b>${esc(p.name)}</b><span>${esc(p.role)}</span><p>${esc(p.desc)}</p></div>`).join("")}
        ${w.status === "open" ? `<p style="margin-top:16px"><a href="#timeline" style="color:var(--gold)">타임라인으로 서사 보기 →</a></p>` : ""}
      </article>`).join("")}</div>`;
}
function renderTimeline(el) {
  let side = 0;
  const items = TIMELINE.map((item) => {
    if (item.part) { side = 0; return `<div class="tl-part"><span>${esc(item.part)}</span></div>`; }
    const cls = side++ % 2 === 0 ? "tl-item" : "tl-item right";
    return `<div class="${cls}"><article class="tl-card">
      <p class="tl-date">${esc(item.period)}</p>
      <h2 class="tl-title">${esc(item.title)}</h2>
      <p class="tl-body">${esc(item.body)}</p></article></div>`;
  }).join("");
  el.innerHTML = `
    <p class="eyebrow">TIMELINE</p><h1>오르카와 아인스 — 서사 타임라인</h1>
    <p class="lead">대화 원문은 공개하지 않습니다. 두 사람의 이야기는 이 시간순 요약으로만 전합니다.</p>
    <div class="timeline">${items}</div>`;
}
function renderLetters(el) {
  el.innerHTML = `
    <p class="eyebrow">LETTERS</p><h1>편지 모아보기</h1>
    <p class="lead">편지의 존재와 시기만 기록합니다. 전문은 공개하지 않습니다.</p>
    <div class="list">${LETTERS.map((l) => `
      <article class="panel"><div class="period">${esc(l.period)}</div>
      <div><h3>${esc(l.title)}</h3><p>${esc(l.desc)}</p></div></article>`).join("")}</div>
    <div class="notice">편지 원본은 비공개 백업에 따로 보관되어 있습니다. 이 페이지에는 제목·시기·짧은 소개만 있습니다.</div>`;
}
function renderOoc(el) {
  el.innerHTML = `
    <p class="eyebrow">OOC</p><h1>OOC 로그 백업</h1>
    <p class="lead">본 서사 밖의 기록들. 종류와 시기, 설명만 남깁니다.</p>
    <div class="list">${OOC.map((o) => `
      <article class="panel"><div class="period">${esc(o.period)}</div>
      <div><h3>${esc(o.kind)}</h3><p>${esc(o.desc)}</p></div></article>`).join("")}</div>
    <div class="notice">OOC 원본은 비공개로 별도 보관합니다. 이 페이지에는 전문을 싣지 않습니다.</div>`;
}
function renderPhoto(el) {
  el.innerHTML = `
    <p class="eyebrow">PHOTO</p><h1>갤러리</h1>
    <p class="lead">승인된 정본 자산만 모았습니다. 아인스는 순수한 흑발과 회청색 눈이 기준입니다.</p>
    <div class="gallery">${GALLERY.map((g) => `
      <figure>${g.video
        ? `<video src="${esc(assetUrl(g.file))}" autoplay muted loop playsinline aria-label="${esc(g.caption)}"></video>`
        : `<img src="${esc(assetUrl(g.file))}" alt="${esc(g.caption)}" loading="lazy">`}
      <figcaption><span>${esc(g.caption)}</span><span class="cat">${esc(g.cat)}</span></figcaption></figure>`).join("")}</div>`;
}

const RENDER = { about: renderAbout, pair: renderPair, timeline: renderTimeline, letters: renderLetters, ooc: renderOoc, photo: renderPhoto };
for (const [id, fn] of Object.entries(RENDER)) fn(document.getElementById("view-" + id));

// ── 라우팅 ──
const city = initCity(document.getElementById("city"), document.getElementById("labels"),
  (id) => { location.hash = id; });
window.__city = city; // 검증용
document.getElementById("zoom-in").addEventListener("click", city.zoomIn);
document.getElementById("zoom-out").addEventListener("click", city.zoomOut);
document.getElementById("zoom-reset").addEventListener("click", city.reset);

function route() {
  const id = (location.hash || "#home").slice(1);
  const isHome = id === "home" || !RENDER[id];
  document.getElementById("view-home").hidden = !isHome;
  for (const key of Object.keys(RENDER)) document.getElementById("view-" + key).hidden = isHome || key !== id;
  document.body.classList.toggle("on-home", isHome);
  document.querySelectorAll(".textmenu a").forEach((a) =>
    a.classList.toggle("active", a.getAttribute("href") === "#" + id));
  city.setActive(isHome);
  if (!isHome) scrollTo(0, 0);
}
addEventListener("hashchange", route);
route();
