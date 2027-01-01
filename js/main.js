import { PROFILE, WORLDS, TIMELINE, TIMELINE_SCENES, EP74_TIMELINES, EP74_SCENES, OOC, SHILLA_TIMELINE, SHILLA_SCENES } from "./data.js?v=1798777200";
import { LETTERS_FULL } from "./letters-data.js?v=1798777200";
import { initCity } from "./city.js?v=1798880000";
import { renderPlaylist, renderLibrary, stopPlaylist } from "./nullpunkt-pages.js?v=1798880000";
import { animate, stagger, scrambleText } from "../vendor/anime.esm.min.js?v=1798777200";

const esc = (s) => String(s ?? "").replace(/[&<>\"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;", "'": "&#39;" }[c]));
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let lenis = null, lenisRaf = 0;
function setSmoothScroll(enabled) {
  const can = enabled && !reduced && matchMedia("(hover: hover) and (pointer: fine)").matches && window.Lenis;
  if (can && !lenis) {
    lenis = new window.Lenis({ duration: 1.05, smoothWheel: true, anchors: false });
    const raf = (time) => { lenis?.raf(time); lenisRaf = requestAnimationFrame(raf); };
    lenisRaf = requestAnimationFrame(raf);
  } else if (!can && lenis) {
    cancelAnimationFrame(lenisRaf); lenis.destroy(); lenis = null;
  }
}
function animatePage(view) {
  if (reduced || !view) return;
  const title = view.querySelector("h1.scramble");
  if (title) animate(title, { innerHTML: scrambleText({ text: title.dataset.text || title.textContent, chars: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·—", duration: 650 }) });
  const targets = view.querySelectorAll(".pl-hero,.pl-now,.pl-row,.lb-hero,.lb-toolbar,.lb-section");
  if (targets.length && window.gsap) {
    window.gsap.fromTo(targets, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: .72, stagger: .045, ease: "power3.out", clearProps: "transform" });
  } else if (targets.length) animate(targets, { opacity: [0, 1], y: [18, 0], duration: 620, delay: stagger(28, { start: 40 }), ease: "outCubic" });
}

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
  root.querySelectorAll(".world-card,.pair-card,.letter-card").forEach((el) => {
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
  const lock = $("lockscreen");
  if (lock.hidden || lock.classList.contains("unlocking")) return;
  lock.classList.add("unlocking");
  setTimeout(() => { lock.hidden = true; lock.classList.remove("unlocking"); lock.style.transform = ""; }, reduced ? 0 : 520);
  $("world-select").hidden = false;
  scramble($("world-select").querySelector(".scramble"));
  if (!reduced && window.gsap) window.gsap.fromTo(".world-card", { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: .8, stagger: .09, ease: "power3.out", clearProps: "transform" });
}
let lockDrag = null;
const lockEl = $("lockscreen");
lockEl.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openWorldSelect(); } });
addEventListener("keydown", (e) => { if (!lockEl.hidden && !lockEl.classList.contains("unlocked") && (e.key === "Enter" || e.key === " ") && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement?.tagName || "")) { e.preventDefault(); openWorldSelect(); } });
lockEl.addEventListener("pointerdown", (e) => {
  lockDrag = { y: e.clientY, x: e.clientX, id: e.pointerId, t: performance.now() };
  try { lockEl.setPointerCapture?.(e.pointerId); } catch {}
  lockEl.classList.add("dragging");
});
lockEl.addEventListener("pointermove", (e) => {
  if (!lockDrag || lockDrag.id !== e.pointerId) return;
  const dy = Math.min(0, e.clientY - lockDrag.y);
  const dx = (e.clientX - lockDrag.x) * 0.12;
  lockEl.style.transform = `translate(${dx}px, ${dy}px)`;
  lockEl.style.setProperty("--lock-progress", String(Math.min(1, -dy / 220)));
  const bg = lockEl.querySelector(".lock-bg");
  if (bg) bg.style.transform = `scale(1.08) translateY(${dy * -0.18}px)`;
});
const endLockDrag = (e) => {
  if (!lockDrag || lockDrag.id !== e.pointerId) return;
  const dy = lockDrag.y - e.clientY;
  const dt = Math.max(1, performance.now() - lockDrag.t);
  const velocity = dy / dt;
  lockDrag = null;
  lockEl.classList.remove("dragging");
  if (dy > 90 || velocity > 0.55 || (Math.abs(dy) < 14 && dt < 450)) openWorldSelect();
  else { lockEl.style.transform = ""; lockEl.style.setProperty("--lock-progress", "0"); const bg = lockEl.querySelector(".lock-bg"); if (bg) bg.style.transform = ""; }
};
lockEl.addEventListener("pointerup", endLockDrag);
lockEl.addEventListener("pointercancel", endLockDrag);

// 세계관 선택 카드
$("world-cards").innerHTML = WORLDS.map((w, i) => `
  <button type="button" class="world-card" data-world="${w.id}" style="--w-accent:${esc(w.accent)};--w-accent2:${esc(w.accent2)};--sky1:${esc(w.sky?.[0]||"#05070d")};--sky2:${esc(w.sky?.[1]||"#101828")};--sky3:${esc(w.sky?.[2]||"#24304a")};--sky4:${esc(w.sky?.[3]||"#3a4a66")}">
    <span class="world-no">WORLD 0${i + 1}</span>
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
$("menu-toggle").addEventListener("click", () => {
  const open = document.body.classList.toggle("menu-open");
  $("menu-toggle").setAttribute("aria-expanded", String(open));
  $("menu-toggle").setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
});
document.querySelectorAll(".textmenu a").forEach((a) => a.addEventListener("click", () => {
  document.body.classList.remove("menu-open");
  $("menu-toggle").setAttribute("aria-expanded", "false");
}));

function showSelect(show) {
  $("world-select").hidden = !show;
  $("topbar").hidden = show;
  $("footer").hidden = show;
  $("glass-tabbar").hidden = show;
  if (show) { setSmoothScroll(false); stopPlaylist(); document.body.classList.remove("menu-open"); for (const id of ["home", ...Object.keys(RENDER)]) $("view-" + id).hidden = true; city?.setActive(false); }
  else route();
}

let city = null;
// data.js spots(백분율 좌표) → city.js spots(3D 좌표) 변환
function cityWorld(w) {
  const SECTION_POS = { about: [-54, 0, -20], pair: [-24, 0, 22], timeline: [8, 0, -34], letters: [38, 0, -14], ooc: [-44, 0, 34], photo: [54, 0, 26] };
  const spots = (w.spots || []).map((sp) => {
    const id = sp.target || (sp.kind === "detail" ? "pair" : sp.id);
    return {
      id,
      tag: sp.code || sp.label,
      ko: sp.kind === "detail" ? (sp.desc || sp.label) : sp.label,
      pos: sp.kind !== "detail" && SECTION_POS[id] ? SECTION_POS[id] : [(sp.pos[0] - 50) * 1.7, 0, (sp.pos[1] - 50) * 1.35],
      detail: sp.kind === "detail",
    };
  });
  if (w.id !== "ep74" && !spots.some((sp) => sp.id === "letters" && !sp.detail))
    spots.push({ id: "letters", tag: "LETTERS", ko: "편지 모아보기", pos: [-38, 0, 26], detail: false });
  if (w.id === "nullpunkt") {
    if (!spots.some((sp) => sp.id === "playlist")) spots.push({ id: "playlist", tag: "PLAYLIST", ko: "ARCHIVE STREAM", pos: [30, 0, 34], detail: false });
    if (!spots.some((sp) => sp.id === "library")) spots.push({ id: "library", tag: "LIBRARY", ko: "대출 원부", pos: [-14, 0, -38], detail: false });
  }
  return { ...w, spots, timelineView: w.timelineView || null };
}

function applyTimeline(w) {
  if (!w.timelines) return w;
  const view = w.timelines[timelineView] || w.timelines.main74;
  return { ...w, ...view, id: w.id, title: w.title,
           accent: view.accent || w.accent, accent2: view.accent2 || w.accent2, sky: view.sky || w.sky,
           hasLetters: view.hasLetters ?? w.hasLetters, seedTimeline: w.seedTimeline, seedOoc: w.seedOoc,
           timelineData: EP74_TIMELINES[view.id] || null, timelineScenes: EP74_SCENES[view.id] || null,
           emptyLettersText: w.emptyLettersText, emptyGalleryText: w.emptyGalleryText,
           timelineView: view.id };
}

// ── 전자시계: 지도 위에서 숫자가 되감아지며 시간선 전환 ──
const DC = {
  personal: { label: "3년 전", digits: "-3Y 23:47", sub: "나의 영웅", days: -1095 },
  main74: { label: "약 3년 뒤", digits: "D-90 08:13", sub: "석 달의 유예", days: 0 },
};
let dcAnimating = false;
function syncDigitalClock() {
  const el = $("digital-clock");
  const show = !!baseWorld?.timelines;
  el.hidden = !show;
  if (!show) return;
  const d = DC[timelineView];
  $("dc-label").textContent = d.label;
  $("dc-digits").textContent = d.digits;
  $("dc-sub").textContent = d.sub;
}
$("digital-clock").addEventListener("click", () => {
  if (dcAnimating || !baseWorld?.timelines) return;
  const next = timelineView === "personal" ? "main74" : "personal";
  const from = DC[timelineView], to = DC[next];
  const digits = $("dc-digits"), el = $("digital-clock");
  if (reduced) { timelineView = next; enterWorld(baseWorld, (location.hash || "#home").slice(1), true); return; }
  dcAnimating = true;
  el.classList.add(next === "personal" ? "rewind" : "forward");
  const t0 = performance.now(), DUR = 1250;
  let switched = false;
  const tick = (now) => {
    const k = Math.min(1, (now - t0) / DUR);
    const ease = 1 - Math.pow(1 - k, 3);
    const days = Math.round(from.days + (to.days - from.days) * ease);
    const mins = Math.floor((now / 28) % 1440);
    const hh = String(Math.floor(mins / 60)).padStart(2, "0"), mm = String(mins % 60).padStart(2, "0");
    digits.textContent = `${days < 0 ? "-" : "+"}${Math.abs(days)}D ${hh}:${mm}`;
    if (k > 0.58 && !switched) {
      switched = true; timelineView = next;
      enterWorld(baseWorld, (location.hash || "#home").slice(1), true);
      el.classList.add(next === "personal" ? "rewind" : "forward");
    }
    if (k < 1) requestAnimationFrame(tick);
    else { dcAnimating = false; el.classList.remove("rewind", "forward"); syncDigitalClock(); }
  };
  requestAnimationFrame(tick);
});

// ── 지도 실시간 연출: 신라 민원신고 / 74죽 수치 ──
let liveTimer = null;
function setupLiveFeed() {
  clearInterval(liveTimer); liveTimer = null;
  const feed = $("live-feed");
  city?.setReportMarkers([]);
  if (!world || (world.id !== "shilla" && world.id !== "ep74")) { feed.hidden = true; return; }
  feed.hidden = false;
  feed.classList.remove("expanded");
  // 서브창 토글: 모바일 기본은 작게, 누르면 펼쳐진다.
  const addLiveToggle = () => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "live-toggle";
    btn.textContent = "펼치기";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", "지도 서브창 펼치기 또는 접기");
    btn.addEventListener("click", () => {
      const open = feed.classList.toggle("expanded");
      btn.textContent = open ? "접기" : "펼치기";
      btn.setAttribute("aria-expanded", String(open));
    });
    feed.append(btn);
  };
  if (world.id === "shilla") {
    // 신고는 대부분 하찮은 민원이다. 큰 건은 드물게만 섞고,
    // 접수 → 확인/배정 → 출동 → 종결까지 상태가 실제로 움직인다.
    const districts = {
      "도봉구": [58, 12], "성북구": [57, 24], "노원구": [68, 18], "은평구": [34, 25],
      "마포구": [31, 43], "종로구": [45, 36], "중구": [49, 43], "성동구": [61, 45],
      "강서구": [18, 48], "관악구": [38, 68], "서초구": [51, 66], "동대문구": [61, 34],
      "의정부시": [62, 4],
    };
    const trivial = [
      "현관 센서등이 혼자 켜졌다 꺼짐", "냉장고에서 새벽마다 웅웅거리는 소리",
      "엘리베이터 거울에 잔상이 남는 것 같음", "택배함 문이 자꾸 열려 있음",
      "세탁기가 끝나면 누군가 한 번 더 돌림", "부적이 자꾸 떨어지는데 접착제 문제인지 문의",
      "고양이가 빈방 구석만 보고 울음", "자동문이 사람 없이 열림",
      "수도꼭지에서 밤에만 물방울 떨어짐", "꿈에 같은 할머니가 세 번 나옴",
      "사진 배경에 얼굴 같은 얼룩이 찍힘", "보일러 배관에서 두드리는 소리",
      "층간소음인 줄 알았는데 윗집이 비어 있음", "엘리베이터가 없는 층에서 한 번 멈춤",
    ];
    const normal = [
      "지하주차장 구석에서 발소리가 따라옴", "빈 강의실 칠판에 젖은 손자국",
      "골목 가로등 아래 그림자가 하나 더 있음", "폐점한 가게 안에서 전화벨 소리",
      "옥상 물탱크 옆에서 속삭이는 소리", "지하철 환승통로 거울이 한 박자 늦음",
    ];
    const serious = [
      { area: "의정부시", title: "막차에서 노선도에 없는 ‘구 무수원 앞’ 안내방송", grade: "C급 이상 변칙성" },
      { area: "도봉구", title: "도봉산 초입 굴다리에서 승객 수가 계속 늘어남", grade: "C급 추정" },
      { area: "성북구", title: "빈집 창문에 안쪽에서 찍힌 손바닥 자국", grade: "D급 추정" },
    ];
    const emergency = [
      { area: "성북구", title: "베란다 방충망 바깥에 거꾸로 매달린 사람이 유리를 긁음", grade: "D급 추정 · 긴급" },
    ];
    const flows = {
      trivial: ["접수", "전화 확인", "원격 확인", "종결"],
      normal: ["접수", "특무2과 배정", "출동", "현장 확인", "종결"],
      serious: ["접수", "현상조사 배정", "출동", "결계 격리", "처용국 이첩"],
      emergency: ["긴급 접수", "특무2과 긴급 배정", "출동", "결계 격리", "처용국 이첩"],
    };
    const statusClass = (label) =>
      label.includes("종결") || label.includes("이첩") ? "done" :
      label.includes("출동") ? "dispatch" :
      label.includes("배정") ? "assigned" :
      label.includes("확인") || label.includes("격리") ? "checking" : "received";
    let seq = 8836, doneToday = 11;
    const reports = [];
    const pick = (arr) => arr[Math.random() * arr.length | 0];
    const makeReport = (forced) => {
      const roll = Math.random();
      const severity = forced || (roll < 0.68 ? "trivial" : roll < 0.92 ? "normal" : roll < 0.985 ? "serious" : "emergency");
      const area = severity === "serious" || severity === "emergency" ? null : pick(Object.keys(districts).filter((a) => a !== "의정부시"));
      const item = severity === "trivial" ? { area, title: pick(trivial), grade: "영파 미약" }
        : severity === "normal" ? { area, title: pick(normal), grade: "E~D급 추정" }
        : pick(severity === "serious" ? serious : emergency);
      const [px, py] = districts[item.area];
      return {
        id: ++seq, ...item, severity, step: 0,
        x: (px - 50) * 1.7 + (Math.random() - 0.5) * 7,
        z: (py - 50) * 1.35 + (Math.random() - 0.5) * 6,
      };
    };
    feed.innerHTML = `<p class="live-title">민원신고 <b id="live-count"></b></p><ul class="live-list" id="live-list"></ul>`;
    addLiveToggle();
    const list = feed.querySelector("#live-list"), count = feed.querySelector("#live-count");
    const renderReports = () => {
      const active = reports.filter((r) => r.step < flows[r.severity].length - 1).length;
      count.textContent = `처리 중 ${active}건 · 오늘 종결 ${doneToday}건`;
      list.innerHTML = reports.slice(-5).reverse().map((r) => {
        const status = flows[r.severity][r.step];
        return `<li class="sev-${r.severity}"><span>#${r.id}</span><b>${esc(r.area)}</b> ${esc(r.title)}<small>${esc(r.grade)}</small><em class="st-${statusClass(status)}">${esc(status)}</em></li>`;
      }).join("");
      city?.setReportMarkers(reports.map((r) => ({
        id: r.id, x: r.x, z: r.z, severity: r.severity,
        status: statusClass(flows[r.severity][r.step]),
        title: `${r.area} · ${r.title}`,
      })));
    };
    // 초기값은 두 건만. 하나는 하찮은 민원 확인 중, 하나는 출동 중.
    const first = makeReport("trivial"); first.step = 1;
    const second = makeReport("normal"); second.step = 2;
    reports.push(first, second);
    renderReports();
    liveTimer = setInterval(() => {
      if ($("view-home").hidden) return;
      // 종결된 건은 한 번 보여준 뒤 지도와 목록에서 빠진다.
      for (let i = reports.length - 1; i >= 0; i--) {
        if (reports[i].step >= flows[reports[i].severity].length - 1) reports.splice(i, 1);
      }
      const open = reports.filter((r) => r.step < flows[r.severity].length - 1);
      if (open.length) {
        const target = open[Math.random() * open.length | 0];
        target.step++;
        if (target.step >= flows[target.severity].length - 1) doneToday++;
      }
      if (reports.length < 4 && Math.random() < 0.42) reports.push(makeReport());
      renderReports();
    }, 3000);
  } else {
    const personal = world.timelineView === "personal";
    let wave = personal ? 68.4 : 312.0, assim = personal ? 12.0 : 62.0;
    feed.innerHTML = `<p class="live-title">${personal ? "파장 모니터" : "게이트 모니터"}</p>
      <p class="live-num"><span>${personal ? "파장 불안정" : "활성 게이트 파장"}</span><b id="live-wave"></b></p>
      <p class="live-num"><span>${personal ? "억제제 투여 간격" : "동화 게이지"}</span><b id="live-assim"></b></p>
      <div class="live-bar"><i id="live-bar-fill"></i></div>`;
    addLiveToggle();
    const wEl = feed.querySelector("#live-wave"), aEl = feed.querySelector("#live-assim"), fill = feed.querySelector("#live-bar-fill");
    const draw = () => {
      wEl.textContent = wave.toFixed(1);
      aEl.textContent = assim.toFixed(1) + "%";
      fill.style.width = Math.min(100, assim) + "%";
    };
    draw();
    liveTimer = setInterval(() => {
      if ($("view-home").hidden) return;
      wave += Math.random() * (personal ? 0.9 : 2.4);
      assim = Math.min(99.9, assim + Math.random() * 0.35);
      draw();
    }, 700);
  }
}
function enterWorld(w, hash = "home", keepTimeline = false) {
  baseWorld = w;
  world = applyTimeline(w);
  w = world;
  syncDigitalClock();
  document.body.dataset.world = w.id;
  document.body.dataset.timeline = w.timelineView || "";
  document.body.style.setProperty("--accent", w.accent);
  document.body.style.setProperty("--accent2", w.accent2);
  (w.sky || []).forEach((c, i) => document.body.style.setProperty("--sky" + (i + 1), c));
  $("brand-world").textContent = w.title.toUpperCase();
  document.querySelector('.textmenu a[href="#letters"]').hidden = w.id === "ep74";
  document.querySelector('.textmenu a[href="#ooc"]').hidden = w.id === "nullpunkt";
  document.querySelectorAll("[data-nullpunkt-only]").forEach((a) => { a.hidden = w.id !== "nullpunkt"; });
  if (w.id !== "nullpunkt") stopPlaylist();
  $("home-title").dataset.text = w.homeTitle || w.title; kinetic($("home-title"));
  $("home-sub").textContent = w.homeSub || "";
  const ht=$("hud-title"); if(ht) ht.textContent = w.mapTitle || "TACTICAL MAP";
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
  setupLiveFeed();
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
      <div class="phone-status" aria-hidden="true"><span>${hhmm}</span><span class="phone-icons"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="2" y="14" width="3" height="6" rx="1"/><rect x="7" y="11" width="3" height="9" rx="1"/><rect x="12" y="8" width="3" height="12" rx="1"/><rect x="17" y="5" width="3" height="15" rx="1" opacity=".35"/></svg><svg viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="1.5" y="7" width="21" height="10" rx="3"/><rect x="3.5" y="9" width="13" height="6" rx="1.5" fill="currentColor" stroke="none"/><path d="M25 10.5v3" stroke-linecap="round"/></svg></span></div>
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
      <div class="phone-dock" aria-hidden="true"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></span><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg></span><span><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5 14.2 9.8 21.5 12 14.2 14.2 12 21.5 9.8 14.2 2.5 12 9.8 9.8Z"/></svg></span><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></span></div>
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
  const seed = world.timelineData || (world.id === "shilla" ? SHILLA_TIMELINE : world.seedTimeline ? TIMELINE : []);
  const added = store.load(tlKey());
  let side = 0, no = 0;
  const totalCh = Math.max(1, seed.filter((i) => !i.part).length);
  const seedHtml = seed.map((item) => {
    if (item.part) { side = 0; return `<div class="tl-part"><span>${esc(item.part)}</span></div>`; }
    no++;
    const cls = side++ % 2 === 0 ? "tl-item" : "tl-item right";
    const k = totalCh === 1 ? 1 : (no - 1) / (totalCh - 1); // 과거 0 → 최신 1
    return `<div class="${cls} reveal" style="--tl-k:${k.toFixed(3)}"><article class="tl-card" data-scene="${no - 1}" tabindex="0" role="button" aria-haspopup="dialog" aria-label="${esc(item.title)} 대표 장면">
      <p class="tl-date"><span class="tl-no">CH.${String(no).padStart(2, "0")}</span> ${esc(item.period)}</p>
      <h2 class="tl-title">${esc(item.title)}</h2><p class="tl-body">${esc(item.body)}</p>
      <p class="tl-open">대표 장면 ▸</p></article></div>`;
  }).join("");
  const addedHtml = added.map((item, i) => {
    const cls = (side + i) % 2 === 0 ? "tl-item" : "tl-item right";
    return `<div class="${cls} reveal in" style="--tl-k:1"><article class="tl-card">
      <p class="tl-date"><span class="tl-no">ADD</span> ${esc(item.period)}</p>
      <h2 class="tl-title">${esc(item.title)}</h2><p class="tl-body">${esc(item.body)}</p>
      ${unlocked ? `<div class="ooc-actions"><button type="button" class="cta danger" data-tl-del="${item.id}">삭제</button></div>` : ""}
      </article></div>`;
  }).join("");
  const empty = !seed.length && !added.length;
  el.innerHTML = `
    <p class="eyebrow">TIMELINE · ${esc(world.title.toUpperCase())}</p>
    <h1 class="scramble" data-text="${esc(world.title)} — 서사 타임라인">${esc(world.title)} — 서사 타임라인</h1>
    <div class="tl-progress" aria-hidden="true"><i></i></div>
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
        <div class="scene-manuscript"></div>
      </article>
    </div>`;
  const modal = el.querySelector(".scene-modal");
  const closeScene = () => { modal.hidden = true; };
  modal.querySelectorAll("[data-scene-close]").forEach((b) => b.addEventListener("click", closeScene));
  modal.addEventListener("keydown", (e) => { if (e.key === "Escape") closeScene(); });
  el.querySelectorAll("[data-scene]").forEach((card) => {
    const open = () => {
      const scene = (world.timelineScenes || (world.id === "shilla" ? SHILLA_SCENES : TIMELINE_SCENES))[Number(card.dataset.scene)]; if (!scene) return;
      const chapters = seed.filter((x) => !x.part);
      modal.querySelector(".scene-period").textContent = chapters[Number(card.dataset.scene)]?.period || "";
      modal.querySelector(".scene-title").textContent = scene.title;
      modal.querySelector(".scene-manuscript").innerHTML = (scene.excerpt.length ? scene.excerpt : [{ speaker: "", paragraphs: [chapters[Number(card.dataset.scene)]?.body || ""] }]).map((block) => `
        <section class="scene-turn">
          <h3>${esc(block.speaker)}</h3>
          ${block.paragraphs.map((paragraph) => `<p>${esc(paragraph).replace(/\n/g, "<br>")}</p>`).join("")}
        </section>`).join("");
      modal.hidden = false;
      modal.querySelector(".scene-close").focus();
    };
    card.addEventListener("click", open);
    card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
  wireLockBar(el, () => renderTimeline(el));
  // 스크롤 진행(0..1) → 배경·축선·카드 빛이 과거 짙음에서 최신 밝음으로 변한다.
  if (el._tlScroll) removeEventListener("scroll", el._tlScroll);
  let tlTicking = false;
  const syncTlScroll = () => {
    tlTicking = false;
    if (!document.body.classList.contains("timeline-on")) return;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const p = Math.min(1, Math.max(0, scrollY / max));
    el.style.setProperty("--tl-scroll", p.toFixed(4));
    document.body.style.setProperty("--tl-scroll", p.toFixed(4));
  };
  el._tlScroll = () => { if (!tlTicking) { tlTicking = true; requestAnimationFrame(syncTlScroll); } };
  addEventListener("scroll", el._tlScroll, { passive: true });
  syncTlScroll();
  // 화면 중앙 챕터 강조
  el._tlIo?.disconnect();
  el._tlIo = new IntersectionObserver((es) => es.forEach((e) =>
    e.target.classList.toggle("tl-focus", e.isIntersecting)),
    { rootMargin: "-42% 0px -42% 0px", threshold: 0 });
  el.querySelectorAll(".tl-item").forEach((item) => el._tlIo.observe(item));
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
    <div class="letter-desk"><div class="letter-grid">${LETTERS_FULL.map((l) => `
      <button type="button" class="letter-card reveal" data-letter="${l.id}" aria-label="${esc(l.title)} 편지 펼치기">
        <span class="letter-stamp" aria-hidden="true"><i>${String(l.no).padStart(2, "0")}</i></span>
        <span class="letter-postmark" aria-hidden="true">${esc(l.place || "NULLPUNKT")}</span>
        <span class="letter-no">No.${String(l.no).padStart(2, "0")}</span>
        <span class="letter-title">${esc(l.title)}</span>
        <span class="letter-meta">${esc(l.author)}${l.date ? " · " + esc(l.date) : ""}${l.place ? " · " + esc(l.place) : ""}</span>
        <span class="letter-excerpt">${esc(l.excerpt)}</span>
        <span class="letter-open-hint" aria-hidden="true">봉투를 열어 펼치기</span>
      </button>`).join("")}</div></div>
    <article id="letter-reader" class="letter-reader" hidden></article>`;
  const reader = el.querySelector("#letter-reader"); document.body.appendChild(reader);
  let letterFont = 16;
  el.querySelectorAll("[data-letter]").forEach((btn) => btn.addEventListener("click", () => {
    const l = LETTERS_FULL.find((x) => x.id === btn.dataset.letter);
    el.querySelectorAll("[data-letter]").forEach((b) => b.classList.toggle("opened", b === btn));
    reader.hidden = false;
    reader.innerHTML = `<div class="letter-paper" style="--letter-font:${letterFont}px">
        <span class="letter-stamp letter-stamp-reader" aria-hidden="true"><i>${String(l.no).padStart(2, "0")}</i></span>
        <span class="letter-postmark letter-postmark-reader" aria-hidden="true">${esc(l.place || "NULLPUNKT")}</span>
        <p class="letter-head">No.${String(l.no).padStart(2, "0")} · ${esc(l.title)}</p>
        <p class="letter-sub">${esc(l.author)}${l.date ? " · " + esc(l.date) : ""}${l.place ? " · " + esc(l.place) : ""}</p>
        <div class="letter-body">${l.body.split(/\n\n+/).map((p) => `<p>${esc(p)}</p>`).join("")}</div>
        <div class="letter-tools">
          <button type="button" class="cta" id="letter-font-down" aria-label="글자 작게">A−</button>
          <button type="button" class="cta" id="letter-font-up" aria-label="글자 크게">A+</button>
          <button type="button" class="cta" id="letter-close">접어 봉투에 넣기</button>
        </div></div>`;
    if (!reduced && window.gsap) {
      window.gsap.fromTo(reader.querySelector(".letter-paper"),
        { opacity: 0, y: 26, rotateX: 7, transformOrigin: "50% 0%" },
        { opacity: 1, y: 0, rotateX: 0, duration: .65, ease: "power3.out", clearProps: "transform,opacity" });
    }
    document.body.style.overflow = "hidden";
    reader.querySelector("#letter-close").focus({ preventScroll: true });
    reader.onclick = (e) => { if (e.target === reader) reader.querySelector("#letter-close").click(); };
    reader.onkeydown = (e) => { if (e.key === "Escape") reader.querySelector("#letter-close").click(); };
    const applyFont = () => reader.querySelector(".letter-paper")?.style.setProperty("--letter-font", letterFont + "px");
    reader.querySelector("#letter-font-down").addEventListener("click", () => { letterFont = Math.max(14, letterFont - 1); applyFont(); });
    reader.querySelector("#letter-font-up").addEventListener("click", () => { letterFont = Math.min(20, letterFont + 1); applyFont(); });
    reader.querySelector("#letter-close").addEventListener("click", () => {
      reader.hidden = true;
      document.body.style.overflow = "";
      btn.classList.remove("opened");
      btn.focus({ preventScroll: true });
    });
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

const RENDER = { about: renderAbout, pair: renderPair, timeline: renderTimeline, letters: renderLetters, playlist: renderPlaylist, library: renderLibrary, ooc: renderOoc, photo: renderPhoto };
function renderAll() {
  for (const [id, fn] of Object.entries(RENDER)) { const el = $("view-" + id); fn(el); reveal(el); }
}

function route() {
  if (!world) return;
  const rawId = (location.hash || "#home").slice(1);
  const id = (world.id === "nullpunkt" && rawId === "ooc") || (world.id === "ep74" && rawId === "letters") || (world.id !== "nullpunkt" && (rawId === "playlist" || rawId === "library")) ? "home" : rawId;
  if (id !== "playlist") stopPlaylist();
  const isHome = id === "home" || !RENDER[id];
  $("view-home").hidden = !isHome;
  for (const key of Object.keys(RENDER)) $("view-" + key).hidden = isHome || key !== id;
  document.body.classList.toggle("on-home", isHome);
  document.body.classList.toggle("timeline-on", id === "timeline");
  setSmoothScroll(!isHome);
  document.querySelectorAll(".textmenu a,.glass-tabbar a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + id));
  city?.setActive(isHome);
  if (!isHome) {
    scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    if (id === "playlist" || id === "library") animatePage($("view-" + id));
    else kinetic(document.querySelector(`#view-${id} .scramble`));
  }
}
addEventListener("hashchange", route);
