import { PLAYLIST_TRACKS, LIBRARY_META, LIBRARY_RECORDS } from "./nullpunkt-data.js?v=1798844400";

const esc = (s) => String(s ?? "").replace(/[&<>\"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PLATFORMS = {
  ytmusic: { name: "YouTube Music", url: (a, t) => `https://music.youtube.com/search?q=${encodeURIComponent(`${a} ${t}`)}` },
  youtube: { name: "YouTube", url: (a, t) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${a} ${t}`)}` },
  spotify: { name: "Spotify", url: (a, t) => `https://open.spotify.com/search/${encodeURIComponent(`${a} ${t}`)}` },
  apple: { name: "Apple Music", url: (a, t) => `https://music.apple.com/kr/search?term=${encodeURIComponent(`${a} ${t}`)}` },
  melon: { name: "Melon", url: (a, t) => `https://www.melon.com/search/total/index.htm?q=${encodeURIComponent(`${a} ${t}`)}` },
};
const FILTERS = [["ALL", "전체"], ["ORCA", "SEE / ORCA"], ["EINS", "EINS"], ["SHARED", "SHARED"], ["JPOP", "J-POP"], ["THEMA", "THEMA"]];

// Lucide 아이콘 (ISC, lucide-icons/lucide) — 필요한 것만 인라인
const ICON_PATHS = {
  play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
  pause: '<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',
  prev: '<path d="M17.971 4.285A2 2 0 0 1 21 6v12a2 2 0 0 1-3.029 1.715l-9.997-5.998a2 2 0 0 1-.003-3.432z"/><path d="M3 20V4"/>',
  next: '<path d="M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z"/><path d="M21 4v16"/>',
  external: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  book: '<path d="M12 5v16"/><path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ""}</svg>`;

let playerState = null;

export function stopPlaylist() {
  if (!playerState) return;
  playerState.playing = false;
  clearInterval(playerState.timer);
  try { playerState.yt?.stopVideo?.(); } catch {}
  playerState.root?.querySelector(".pl-player")?.setAttribute("hidden", "");
  playerState.root?.querySelector(".pl-video")?.setAttribute("hidden", "");
  playerState.sync?.();
}


// ── 에피소드 원고 리더 (지연 로딩) ──
let episodeCache = null;
export async function openEpisode(id) {
  if (!episodeCache) {
    const mod = await import("./episodes-data.js?v=1798777200");
    episodeCache = mod.EPISODES;
  }
  const ep = episodeCache[id];
  if (!ep) return;
  document.querySelector(".ep-reader")?.remove();
  const total = ep.turns.length;
  const toc = ep.turns.map((t, i) => i % 8 === 0
    ? `<button type="button" data-ep-jump="${i}">${String(i + 1).padStart(2, "0")} · ${esc(t.paras[0].slice(0, 26))}…</button>` : "").join("");
  const wrap = document.createElement("div");
  wrap.className = "ep-reader";
  wrap.setAttribute("role", "dialog");
  wrap.setAttribute("aria-modal", "true");
  wrap.setAttribute("aria-label", ep.title);
  wrap.innerHTML = `
    <div class="ep-backdrop" data-ep-close></div>
    <article class="ep-sheet">
      <header class="ep-head">
        <div class="ep-head-text">
          <p class="ep-kicker">EPISODE · NULLPUNKT</p>
          <h2>${esc(ep.title)}</h2>
          <p class="ep-sub">${esc(ep.subtitle)}</p>
        </div>
        <div class="ep-tools">
          <a class="ep-song" href="${esc(ep.songUrl)}" target="_blank" rel="noopener noreferrer">${icon("external")}<span>Suno에서 듣기</span></a>
          <button type="button" data-ep-font="-1" aria-label="글자 작게">A−</button>
          <button type="button" data-ep-font="1" aria-label="글자 크게">A+</button>
          <button type="button" class="ep-close" data-ep-close aria-label="닫기">${icon("x")}</button>
        </div>
        <div class="ep-progress" aria-hidden="true"><i></i></div>
      </header>
      <nav class="ep-toc" aria-label="목차">${toc}</nav>
      <div class="ep-body">
        ${ep.turns.map((t, i) => `
          <section class="ep-turn ep-turn-${t.role}" id="ep-turn-${i}">
            <p class="ep-speaker">${t.role === "user" ? "오르카" : "아인스 · 서술"}<span>${String(i + 1).padStart(2, "0")} / ${total}</span></p>
            ${t.paras.map((para) => `<p>${esc(para).replace(/\n/g, "<br>")}</p>`).join("")}
          </section>`).join("")}
        <p class="ep-end">— 에피소드 끝 —</p>
      </div>
    </article>`;
  document.body.append(wrap);
  document.body.classList.add("ep-open");
  const sheet = wrap.querySelector(".ep-sheet");
  const body = wrap.querySelector(".ep-body");
  const bar = wrap.querySelector(".ep-progress i");
  let fontStep = 0;
  const close = () => { wrap.remove(); document.body.classList.remove("ep-open"); removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  addEventListener("keydown", onKey);
  wrap.addEventListener("click", (e) => {
    if (e.target.closest("[data-ep-close]")) { close(); return; }
    const jump = e.target.closest("[data-ep-jump]");
    if (jump) {
      wrap.querySelector(`#ep-turn-${jump.dataset.epJump}`)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      return;
    }
    const fontBtn = e.target.closest("[data-ep-font]");
    if (fontBtn) {
      fontStep = Math.min(3, Math.max(-2, fontStep + Number(fontBtn.dataset.epFont)));
      body.style.setProperty("--ep-font", `${16 + fontStep * 1.5}px`);
    }
  });
  sheet.addEventListener("scroll", () => {
    const max = Math.max(1, sheet.scrollHeight - sheet.clientHeight);
    bar.style.width = `${Math.min(100, sheet.scrollTop / max * 100)}%`;
  }, { passive: true });
  wrap.querySelector(".ep-close").focus();
}

export function renderPlaylist(el) {
  stopPlaylist();
  const state = {
    root: el, filter: "ALL", platform: "ytmusic",
    tracks: [...PLAYLIST_TRACKS], index: 0, playing: false, elapsed: 0,
    timer: null, yt: null, apiReady: !!window.YT?.Player, minimized: false, started: false,
  };
  playerState = state;
  const track = () => state.tracks[state.index] || PLAYLIST_TRACKS[0];
  const platform = () => PLATFORMS[state.platform];
  const fmt = (sec) => `${String(Math.floor(Math.max(0, sec) / 60)).padStart(2, "0")}:${String(Math.floor(Math.max(0, sec) % 60)).padStart(2, "0")}`;
  const countOf = (g) => g === "ALL" ? PLAYLIST_TRACKS.length : PLAYLIST_TRACKS.filter((t) => t.group === g).length;

  el.innerHTML = `
  <div class="pl">
    <div class="pl-stage">
      <div class="pl-visual">
        <svg class="pl-earbuds" viewBox="0 0 520 640" fill="none" aria-hidden="true">
          <defs>
            <radialGradient id="budG" cx=".32" cy=".24" r="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".38" stop-color="#f4f5f7"/><stop offset=".74" stop-color="#ccd1d8"/><stop offset="1" stop-color="#98a0ab"/></radialGradient>
            <linearGradient id="stemG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a7aeb8"/><stop offset=".3" stop-color="#ffffff"/><stop offset=".62" stop-color="#e3e6ea"/><stop offset="1" stop-color="#8b939f"/></linearGradient>
            <radialGradient id="meshG" cx=".4" cy=".34" r=".85"><stop offset="0" stop-color="#dfe3e8"/><stop offset=".68" stop-color="#aeb5bf"/><stop offset="1" stop-color="#79828e"/></radialGradient>
            <pattern id="meshP" width="4.6" height="4.6" patternUnits="userSpaceOnUse"><circle cx="2.3" cy="2.3" r="1.1" fill="#5d6570"/></pattern>
            <linearGradient id="jackG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7c848f"/><stop offset=".35" stop-color="#f2f4f6"/><stop offset=".65" stop-color="#c3c9d2"/><stop offset="1" stop-color="#6e7681"/></linearGradient>
            <filter id="budShadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="9" dy="16" stdDeviation="11" flood-color="#000" flood-opacity=".5"/></filter>
          </defs>
          <g stroke-linecap="round" fill="none">
            <path d="M126 268 C52 356 74 478 182 518 C300 562 420 486 388 378 C362 290 232 272 168 356 C112 430 176 552 300 576 C396 594 474 524 470 438" stroke="rgba(0,0,0,.55)" stroke-width="7.5" transform="translate(6 11)"/>
            <path d="M126 268 C52 356 74 478 182 518 C300 562 420 486 388 378 C362 290 232 272 168 356 C112 430 176 552 300 576 C396 594 474 524 470 438" stroke="#b9bec7" stroke-width="5.6"/>
            <path d="M126 268 C52 356 74 478 182 518 C300 562 420 486 388 378 C362 290 232 272 168 356 C112 430 176 552 300 576 C396 594 474 524 470 438" stroke="#ffffff" stroke-width="2.6"/>
            <path d="M196 240 C272 128 424 138 456 256 C478 344 398 428 306 392" stroke="rgba(0,0,0,.5)" stroke-width="7" transform="translate(5 9)"/>
            <path d="M196 240 C272 128 424 138 456 256 C478 344 398 428 306 392" stroke="#b9bec7" stroke-width="5.2"/>
            <path d="M196 240 C272 128 424 138 456 256 C478 344 398 428 306 392" stroke="#ffffff" stroke-width="2.4"/>
          </g>
          <g transform="rotate(38 466 420)" filter="url(#budShadow)">
            <rect x="452" y="392" width="27" height="58" rx="13" fill="url(#stemG)" stroke="#8b939f"/>
            <rect x="459" y="446" width="13" height="34" rx="3" fill="url(#jackG)" stroke="#6e7681"/>
            <path d="M459 458h13M459 468h13" stroke="#4c545f" stroke-width="2.4"/>
          </g>
          <g transform="rotate(30 344 486)" filter="url(#budShadow)">
            <rect x="329" y="448" width="30" height="78" rx="15" fill="url(#stemG)" stroke="#8b939f"/>
            <circle cx="344" cy="468" r="4.2" fill="#98a0ab"/><rect x="336" y="486" width="16" height="3.2" rx="1.6" fill="#98a0ab"/><rect x="336" y="498" width="16" height="3.2" rx="1.6" fill="#98a0ab"/>
          </g>
          <g transform="rotate(-18 118 196)" filter="url(#budShadow)">
            <path d="M104 176 L100 262 Q100 274 112 274 L120 274 Q132 274 131 260 L126 174 Z" fill="url(#stemG)" stroke="#8b939f"/>
            <path d="M62 150 C46 100 66 46 112 38 C158 30 192 66 182 116 C174 156 144 184 108 182 C80 180 68 168 62 150Z" fill="url(#budG)" stroke="#98a0ab" stroke-width="1.6"/>
            <path d="M76 92 C86 60 112 46 138 52" stroke="#ffffff" stroke-width="8" stroke-linecap="round" opacity=".9"/>
            <path d="M150 84 C168 96 176 118 170 140" stroke="rgba(120,130,145,.5)" stroke-width="3" stroke-linecap="round"/>
            <g transform="rotate(-14 122 112)"><ellipse cx="122" cy="112" rx="26" ry="40" fill="url(#meshG)" stroke="#79828e"/>
            <ellipse cx="122" cy="112" rx="22" ry="36" fill="url(#meshP)" opacity=".85"/>
            <ellipse cx="122" cy="112" rx="22" ry="36" fill="none" stroke="rgba(255,255,255,.7)"/></g>
            <text x="108" y="208" font-family="ui-monospace,monospace" font-size="13" fill="#7c848f">L</text>
          </g>
          <g transform="rotate(15 198 228)" filter="url(#budShadow)">
            <path d="M184 208 L180 294 Q180 306 192 306 L200 306 Q212 306 211 292 L206 206 Z" fill="url(#stemG)" stroke="#8b939f"/>
            <path d="M142 182 C126 132 146 78 192 70 C238 62 272 98 262 148 C254 188 224 216 188 214 C160 212 148 200 142 182Z" fill="url(#budG)" stroke="#98a0ab" stroke-width="1.6"/>
            <path d="M156 124 C166 92 192 78 218 84" stroke="#ffffff" stroke-width="8" stroke-linecap="round" opacity=".9"/>
            <path d="M230 116 C248 128 256 150 250 172" stroke="rgba(120,130,145,.5)" stroke-width="3" stroke-linecap="round"/>
            <g transform="rotate(-14 202 144)"><ellipse cx="202" cy="144" rx="26" ry="40" fill="url(#meshG)" stroke="#79828e"/>
            <ellipse cx="202" cy="144" rx="22" ry="36" fill="url(#meshP)" opacity=".85"/>
            <ellipse cx="202" cy="144" rx="22" ry="36" fill="none" stroke="rgba(255,255,255,.7)"/></g>
            <text x="188" y="240" font-family="ui-monospace,monospace" font-size="13" fill="#7c848f">R</text>
          </g>
        </svg>
        <div class="pl-phone" data-phone-3d>
          <span class="pl-phone-back" aria-hidden="true"></span><span class="pl-phone-edge pl-phone-edge-l" aria-hidden="true"></span><span class="pl-phone-edge pl-phone-edge-r" aria-hidden="true"></span><span class="pl-phone-edge pl-phone-edge-b" aria-hidden="true"></span>
          <span class="pl-phone-btn pl-phone-btn-vol" aria-hidden="true"></span><span class="pl-phone-btn pl-phone-btn-pow" aria-hidden="true"></span><span class="pl-phone-glass" aria-hidden="true"></span>
          <div class="pl-phone-screen">
            <div class="pl-phone-status"><span data-phone-clock>12:00</span><span class="pl-live-pill"><i></i><i></i><i></i><b data-live-title></b></span><span class="pl-phone-icons" aria-hidden="true">iPod ▭</span></div>
            <div class="pl-cover-art" data-cover-art>
              <span class="pl-cover-code" data-cover-code></span>
              <b class="pl-cover-badge" data-cover-badge></b>
              <span class="pl-cover-sub" data-cover-sub></span>
            </div>
            <div class="pl-phone-meta"><span data-phone-title></span><small data-phone-artist></small>
              <span class="pl-phone-bar"><i data-phone-fill></i><em data-phone-knob></em></span>
              <span class="pl-phone-times"><i data-phone-elapsed>0:00</i><i data-phone-remain>-0:00</i></span>
            </div>
          </div>
        <div class="pl-wheel-wrap">
          <div class="pl-wheel" data-wheel role="slider" tabindex="0" aria-label="아이팟 클릭휠. 드래그로 돌려 곡 선택, 가운데 버튼 재생" aria-valuemin="1" aria-valuemax="43" aria-valuenow="1">
            <span class="pl-wheel-label pl-wheel-menu">MENU</span>
            <span class="pl-wheel-label pl-wheel-prev">⏮</span>
            <span class="pl-wheel-label pl-wheel-next">⏭</span>
            <span class="pl-wheel-label pl-wheel-play">▶❚❚</span>
            <button type="button" class="pl-wheel-center" data-action="toggle" aria-label="재생 또는 일시정지"></button>
          </div>
          <button type="button" class="pl-wheel-mode" data-wheel-mode aria-pressed="false">WHEEL · TRACK</button>
        </div>
        </div>
      </div>
      <section class="pl-right" aria-label="현재 트랙">
        <p class="pl-now-kicker"><span class="pl-eq" aria-hidden="true"><i></i><i></i><i></i></span><span data-now-kicker></span><time data-now-time></time></p>
        <h2 class="pl-now-title" data-now-title></h2>
        <p class="pl-now-artist" data-now-artist></p>
        <div class="pl-seek">
          <span data-elapsed>00:00</span>
          <span class="pl-wave-wrap">
            <span class="pl-wave" aria-hidden="true">${Array.from({ length: 72 }, (_, i) => `<i style="height:${18 + Math.round(78 * Math.abs(Math.sin(i * 1.63) * .6 + Math.sin(i * .47) * .4))}%"></i>`).join("")}</span>
            <span class="pl-wave pl-wave-fill" data-wave-fill aria-hidden="true">${Array.from({ length: 72 }, (_, i) => `<i style="height:${18 + Math.round(78 * Math.abs(Math.sin(i * 1.63) * .6 + Math.sin(i * .47) * .4))}%"></i>`).join("")}</span>
            <i class="pl-playhead" data-playhead aria-hidden="true"></i>
            <input type="range" min="0" max="100" value="0" step="0.1" data-seek aria-label="재생 위치">
          </span>
          <span data-duration>00:00</span>
        </div>
        <div class="pl-deck" role="group" aria-label="재생 컨트롤">
          <button type="button" class="pl-ctl" data-action="prev" aria-label="이전 곡">${icon("prev")}</button>
          <button type="button" class="pl-ctl" data-action="pause" aria-label="일시정지">${icon("pause")}</button>
          <button type="button" class="pl-ctl" data-action="play" aria-label="재생"><span data-play-icon>${icon("play")}</span></button>
          <button type="button" class="pl-ctl" data-action="next" aria-label="다음 곡">${icon("next")}</button>
          <span class="pl-deck-count">TRACK <number-flow data-track-flow></number-flow> / ${PLAYLIST_TRACKS.length}</span>
          <span class="pl-vol"><b>VOL</b><span class="pl-vol-bars" role="group" aria-label="볼륨">${Array.from({length:12},(_,i)=>`<button type="button" data-vol="${Math.round((i+1)*100/12)}" aria-label="볼륨" class="${i<8?'on':''}"></button>`).join("")}</span></span>
        </div>
        <section class="pl-list-wrap" aria-label="트랙 목록">
          <div class="pl-list-head"><h3 data-list-title>전체 트랙</h3><span data-list-count></span></div>
          <ol class="pl-list"></ol>
        </section>
      </section>
    </div>
    <div class="pl-stats" aria-label="플레이리스트 통계"><span><b>${PLAYLIST_TRACKS.length}</b> TRACKS</span><span><b>${countOf("ORCA")}</b> SEE / ORCA</span><span><b>${countOf("EINS")}</b> EINS</span><span><b>${countOf("THEMA")}</b> THEMA</span><span><b>1</b> CLICK WHEEL</span></div>
    <div class="pl-info">
      <div class="pl-filters" role="group" aria-label="트랙 필터">${FILTERS.map(([v,label])=>`<button type="button" data-filter="${v}" class="${v==="ALL"?"active":""}" aria-pressed="${v==="ALL"}">${label}<small>${countOf(v)}</small></button>`).join("")}</div>
      <label class="pl-platform"><span>APP</span><select data-platform aria-label="연결 플랫폼">${Object.entries(PLATFORMS).map(([v,p])=>`<option value="${v}">${p.name}</option>`).join("")}</select></label>
      <p class="pl-now-desc" data-note></p>
      <details class="pl-lyrics"><summary>가사 노트 <span data-note-code></span></summary><div data-lyrics></div></details>
      <div class="pl-now-actions">
        <button type="button" data-action="platform" data-platform-open>${icon("external")}<span>YouTube Music에서 열기</span></button>
        <button type="button" data-action="copy">${icon("copy")}<span>링크 복사</span></button>
        <button type="button" class="pl-episode-btn" data-action="episode" hidden>${icon("book")}<span>에피소드 전체 읽기</span></button>
      </div>
      <div class="pl-prevnext">
        <button type="button" data-action="prev"><small>PREVIOUS</small><span data-prev-title></span></button>
        <button type="button" data-action="next"><small>NEXT</small><span data-next-title></span></button>
      </div>
      <p class="pl-fileline"><span data-file-label></span> · <span data-side-label></span><span data-side-label2 hidden></span></p>
    </div>
    <div class="pl-video" hidden aria-label="영상 플레이어">
      <div class="pl-video-head" data-video-handle>
        <span class="pl-status-dot" aria-hidden="true"></span><strong data-video-title>Now Playing</strong>
        <button type="button" data-action="minimize" aria-label="접기 또는 펼치기">${icon("minus")}</button>
        <button type="button" data-action="close" aria-label="플레이어 닫기">${icon("x")}</button>
      </div>
      <div class="pl-video-frame"><div class="pl-yt"></div></div>
    </div>
    <div class="pl-player" hidden aria-label="재생 바">
      <span class="pl-player-thumb" data-bar-thumb></span>
      <span class="pl-player-text"><strong data-bar-title></strong><small data-bar-artist></small></span>
      <span class="pl-player-time" data-bar-elapsed>00:00</span>
      <input type="range" min="0" max="100" value="0" step="0.1" data-seek-bar aria-label="재생 위치">
      <span class="pl-player-time" data-bar-duration>00:00</span>
      <button type="button" class="pl-player-btn" data-action="prev" aria-label="이전 곡">${icon("prev")}</button>
      <button type="button" class="pl-player-btn pl-player-main" data-action="toggle" aria-label="재생 또는 일시정지"><span data-bar-icon>${icon("play")}</span></button>
      <button type="button" class="pl-player-btn" data-action="next" aria-label="다음 곡">${icon("next")}</button>
    </div>
    <div class="pl-toast" role="status" aria-live="polite"></div>
  </div>`;

  const q = (sel) => el.querySelector(sel);
  const qa = (sel) => [...el.querySelectorAll(sel)];
  let toastTimer = null;
  const toast = (msg) => {
    const t = q(".pl-toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
  };

  function syncTimeline() {
    const t = track();
    const pct = Math.min(100, Math.max(0, state.elapsed / (t.sec || 200) * 100));
    q("[data-elapsed]").textContent = fmt(state.elapsed);
    q("[data-duration]").textContent = t.time;
    q("[data-seek]").value = pct;
    q("[data-seek]").style.setProperty("--fill", pct + "%");
    q("[data-bar-elapsed]").textContent = fmt(state.elapsed);
    q("[data-bar-duration]").textContent = t.time;
    q("[data-seek-bar]").value = pct;
    q("[data-seek-bar]").style.setProperty("--fill", pct + "%");
    const waveFill = q("[data-wave-fill]");
    if (waveFill) waveFill.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
    const ph=q("[data-playhead]"); if(ph) ph.style.left=pct+"%";
    const pf=q("[data-phone-fill]"); if(pf) pf.style.width=pct+"%";
    const pk=q("[data-phone-knob]"); if(pk) pk.style.left=pct+"%";
    const pe=q("[data-phone-elapsed]"); if(pe) pe.textContent=fmt(state.elapsed).replace(/^0/,"");
    const pr=q("[data-phone-remain]"); if(pr) pr.textContent="-"+fmt(Math.max(0,(t.sec||200)-state.elapsed)).replace(/^0/,"");
  }
  function syncPlay() {
    el.classList.toggle("is-playing", state.playing);
    q("[data-play-icon]").innerHTML = icon(state.playing ? "pause" : "play");
    q("[data-bar-icon]").innerHTML = icon(state.playing ? "pause" : "play");
    const pp=q("[data-phone-play]"); if(pp) pp.textContent=state.playing?"❚❚":"▶";
    qa(".pl-row").forEach((row, i) => {
      row.classList.toggle("active", i === state.index);
      row.setAttribute("aria-current", i === state.index ? "true" : "false");
      const rowIcon = row.querySelector("[data-row-icon]");
      if (rowIcon) rowIcon.innerHTML = icon(i === state.index && state.playing ? "pause" : "play");
    });
  }
  state.sync = syncPlay;

  function renderList() {
    q("[data-list-title]").textContent = state.filter === "ALL" ? "전체 트랙" : FILTERS.find(([v]) => v === state.filter)[1];
    q("[data-list-count]").textContent = `${state.tracks.length} TRACKS`;
    q(".pl-list").innerHTML = state.tracks.map((t, i) => `
      <li class="pl-row ${i === state.index ? "active" : ""}" aria-current="${i === state.index}">
        <button type="button" class="pl-row-main" data-select="${i}" aria-label="${esc(t.title)} 재생">
          <span class="pl-row-no">${String(i + 1).padStart(2, "0")}</span>
          <span class="pl-row-thumb" style="background:${esc(t.themeGradient)}"><b>${esc(t.badge)}</b></span>
          <span class="pl-row-text"><strong>${esc(t.title)}</strong><small>${esc(t.artist)}</small></span>
          <span class="pl-row-group">${esc(t.group === "JPOP" ? "J-POP" : t.group)}${t.sunoUrl ? " · SUNO" : ""}</span>
          <time>${esc(t.time)}</time>
          <span class="pl-row-play" data-row-icon aria-hidden="true">${icon(i === state.index && state.playing ? "pause" : "play")}</span>
        </button>
        <span class="pl-row-actions">
          <button type="button" data-row-platform="${i}" aria-label="${esc(t.title)} ${esc(platform().name)}에서 열기">${icon("external")}</button>
          <button type="button" data-row-copy="${i}" aria-label="${esc(t.title)} 링크 복사">${icon("copy")}</button>
          ${t.episode ? `<button type="button" data-row-episode="${i}" aria-label="${esc(t.title)} 에피소드 전체 읽기">${icon("book")}</button>` : ""}
        </span>
      </li>`).join("");
  }

  function renderStage(animate = true) {
    const t = track();
    const prev = state.tracks[(state.index - 1 + state.tracks.length) % state.tracks.length] || t;
    const next = state.tracks[(state.index + 1) % state.tracks.length] || t;
    q("[data-cover-art]").style.background = "linear-gradient(160deg,#101418,#000 70%)";
    q("[data-cover-code]").textContent = t.code;
    q("[data-cover-badge]").textContent = t.badge;
    q("[data-cover-sub]").textContent = t.sub;
    const flow = q("[data-track-flow]"); if (flow && flow.update) flow.update(state.index + 1);
    q("[data-now-kicker]").textContent = `NOW PLAYING · TRACK ${String(state.index + 1).padStart(2, "0")} / ${String(state.tracks.length).padStart(2, "0")} · ${t.group === "JPOP" ? "J-POP" : t.group}${t.sunoUrl ? " · SUNO" : ""}`;
    el.classList.toggle("is-suno", !!t.sunoUrl);
    q("[data-action='episode']").hidden = !t.episode;
    q(".pl-lyrics").hidden = !(t.lyrics || []).length;
    q("[data-now-time]").textContent = t.time;
    q("[data-now-title]").textContent = t.title;
    q("[data-now-artist]").textContent = t.artist;
    q("[data-phone-title]").textContent = t.title; const lt=q("[data-live-title]"); if(lt) lt.textContent=t.title;
    q("[data-phone-artist]").textContent = t.artist;
    q("[data-note]").textContent = t.desc;
    q("[data-note-code]").textContent = `// ${t.code}`;
    q("[data-lyrics]").innerHTML = (t.lyrics || []).map((l) => `
      <div><p>${esc(l.orig)}</p><small>${esc(l.pron)}</small><span>${esc(l.ko)}</span></div>`).join("");
    q("[data-prev-title]").textContent = prev.title;
    q("[data-next-title]").textContent = next.title;
    q("[data-video-title]").textContent = `${t.title} - ${t.artist}`;
    q("[data-bar-thumb]").style.background = t.themeGradient;
    q("[data-bar-thumb]").textContent = t.badge;
    q("[data-bar-title]").textContent = t.title;
    q("[data-bar-artist]").textContent = t.artist;
    q("[data-platform-open]").innerHTML = `${icon("external")}<span>${t.sunoUrl ? "Suno에서 열기" : platform().name + "에서 열기"}</span>`;
    const slug = t.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || t.code.toLowerCase();
    q("[data-file-label]").textContent = `${String(state.index + 1).padStart(2, "0")}_${slug}.mp3`;
    const side = state.index < Math.ceil(state.tracks.length / 2) ? "Side A" : "Side B";
    q("[data-side-label]").textContent = side;
    q("[data-side-label2]").textContent = side;
    syncTimeline(); renderList(); syncPlay();
    if (animate && !reduced && window.gsap) {
      window.gsap.fromTo(".pl-cover-art", { scale: .965, opacity: .55 }, { scale: 1, opacity: 1, duration: .55, ease: "power3.out", clearProps: "transform,opacity" });
      window.gsap.fromTo(".pl-now-title,.pl-now-artist,.pl-now-desc", { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .05, ease: "power3.out", clearProps: "transform,opacity" });
    }
  }

  function ensureApi() {
    if (window.YT?.Player) { state.apiReady = true; return; }
    if (document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) return;
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { state.apiReady = true; prev?.(); };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    document.head.append(script);
  }
  ensureApi();

  function loadVideo(start = 0) {
    const t = track();
    q(".pl-video").hidden = false;
    q(".pl-player").hidden = false;
    if (t.sunoUrl) {
      try { state.yt?.stopVideo?.(); } catch {}
      const id = t.sunoUrl.split("/").filter(Boolean).pop();
      q(".pl-yt").innerHTML = `<iframe title="${esc(t.title)} — Suno" src="https://suno.com/embed/${encodeURIComponent(id)}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
      return;
    }
    if (state.yt?.loadVideoById) {
      state.yt.loadVideoById({ videoId: t.ytId, startSeconds: Math.floor(start) });
      return;
    }
    if (state.apiReady && window.YT?.Player) {
      const holder = q(".pl-yt");
      holder.innerHTML = "";
      const target = document.createElement("div");
      holder.append(target);
      state.yt = new window.YT.Player(target, {
        videoId: t.ytId,
        playerVars: { autoplay: 1, controls: 1, rel: 0, start: Math.floor(start), origin: location.origin },
        events: {
          onReady: (e) => e.target.playVideo(),
          onStateChange: (e) => {
            if (e.data === window.YT.PlayerState.PLAYING) { state.playing = true; syncPlay(); startTimer(); }
            else if (e.data === window.YT.PlayerState.PAUSED) { state.playing = false; syncPlay(); clearInterval(state.timer); }
            else if (e.data === window.YT.PlayerState.ENDED) step(1, true);
          },
          onError: () => toast("임베드 제한 곡입니다. APP 버튼으로 외부 플랫폼에서 여실 수 있습니다."),
        },
      });
    } else {
      q(".pl-yt").innerHTML = `<iframe title="${esc(t.title)}" src="https://www.youtube.com/embed/${encodeURIComponent(t.ytId)}?autoplay=1&start=${Math.floor(start)}" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
      setTimeout(() => { if (state.playing && !state.yt) ensureApi(); }, 1200);
    }
  }
  function startTimer() {
    clearInterval(state.timer);
    state.timer = setInterval(() => {
      if (!state.playing) return;
      try {
        if (state.yt?.getPlayerState?.() === 1) state.elapsed = state.yt.getCurrentTime();
        else state.elapsed += 1;
      } catch { state.elapsed += 1; }
      if (state.elapsed >= (track().sec || 200)) { step(1, true); return; }
      syncTimeline();
    }, 1000);
  }
  function play() {
    const t = track();
    if (t.sunoUrl) {
      state.playing = true; state.started = true; syncPlay(); startTimer(); loadVideo(state.elapsed);
      toast("Suno 플레이어가 열렸습니다. 플레이어의 재생 버튼을 누르세요.");
      return;
    }
    state.playing = true; state.started = true; syncPlay(); startTimer(); loadVideo(state.elapsed);
  }
  function pause() {
    state.playing = false; syncPlay(); clearInterval(state.timer);
    try { state.yt?.pauseVideo?.(); } catch {}
    const iframe = q(".pl-yt iframe");
    if (iframe && (track().sunoUrl || !state.yt)) iframe.remove();
  }
  function select(index, autoplay = true) {
    state.index = (index + state.tracks.length) % state.tracks.length;
    state.elapsed = 0;
    renderStage();
    if (autoplay) play();
  }
  function step(delta, autoplay = state.playing) { select(state.index + delta, autoplay); }
  async function copyUrl(t = track()) {
    const url = t.sunoUrl || platform().url(t.artist, t.title);
    try { await navigator.clipboard.writeText(url); }
    catch {
      const area = document.createElement("textarea");
      area.value = url; area.style.position = "fixed"; area.style.opacity = "0";
      document.body.append(area); area.select(); document.execCommand("copy"); area.remove();
    }
    toast(`${t.sunoUrl ? "Suno" : platform().name} 링크가 클립보드에 복사되었습니다.`);
  }
  function openPlatform(t = track()) {
    window.open(t.sunoUrl || platform().url(t.artist, t.title), "_blank", "noopener,noreferrer");
  }

  if (el._plClick) el.removeEventListener("click", el._plClick);
  el._plClick = (e) => {
    const filterBtn = e.target.closest("[data-filter]");
    if (filterBtn) {
      state.filter = filterBtn.dataset.filter;
      state.tracks = state.filter === "ALL" ? [...PLAYLIST_TRACKS] : PLAYLIST_TRACKS.filter((t) => t.group === state.filter);
      state.index = 0; state.elapsed = 0;
      qa("[data-filter]").forEach((b) => {
        b.classList.toggle("active", b === filterBtn);
        b.setAttribute("aria-pressed", b === filterBtn ? "true" : "false");
      });
      renderStage();
      if (state.playing) loadVideo(0);
      return;
    }
    const selectBtn = e.target.closest("[data-select]");
    if (selectBtn) {
      const i = Number(selectBtn.dataset.select);
      if (i === state.index && state.started) { state.playing ? pause() : play(); }
      else select(i, true);
      return;
    }
    const rowPlatform = e.target.closest("[data-row-platform]");
    if (rowPlatform) { openPlatform(state.tracks[Number(rowPlatform.dataset.rowPlatform)]); return; }
    const rowEpisode = e.target.closest("[data-row-episode]");
    if (rowEpisode) { openEpisode(state.tracks[Number(rowEpisode.dataset.rowEpisode)].episode); return; }
    const rowCopy = e.target.closest("[data-row-copy]");
    if (rowCopy) { copyUrl(state.tracks[Number(rowCopy.dataset.rowCopy)]); return; }

    const volBtn = e.target.closest("[data-vol]");
    if (volBtn) { const v=Number(volBtn.dataset.vol); try{state.yt?.setVolume?.(v);}catch{} qa("[data-vol]").forEach(b=>b.classList.toggle("on",Number(b.dataset.vol)<=v)); return; }
    const action = e.target.closest("[data-action]")?.dataset.action;
    if (!action) return;
    if (action === "toggle") state.playing ? pause() : play();
    else if (action === "play") play();
    else if (action === "pause") pause();
    else if (action === "prev") step(-1);
    else if (action === "next") step(1);
    else if (action === "platform") openPlatform();
    else if (action === "copy") copyUrl();
    else if (action === "episode" && track().episode) openEpisode(track().episode);
    else if (action === "minimize") {
      state.minimized = !state.minimized;
      q(".pl-video-frame").classList.toggle("minimized", state.minimized);
      q("[data-action='minimize']").innerHTML = icon(state.minimized ? "plus" : "minus");
    } else if (action === "close") stopPlaylist();
  };
  el.addEventListener("click", el._plClick);
  q("[data-platform]").addEventListener("change", (e) => {
    state.platform = e.target.value;
    renderStage(false);
    toast(`연결 플랫폼이 ${platform().name}(으)로 설정되었습니다.`);
  });
  const onSeek = (e) => {
    const t = track();
    if (t.sunoUrl) { toast("Suno 곡은 플레이어 안에서 탐색하세요."); syncTimeline(); return; }
    state.elapsed = Math.floor(Number(e.target.value) / 100 * (t.sec || 200));
    syncTimeline();
    try { state.yt?.seekTo?.(state.elapsed, true); } catch {}
    if (!state.yt && state.playing) loadVideo(state.elapsed);
  };
  q("[data-seek]").addEventListener("input", onSeek);
  q("[data-seek-bar]").addEventListener("input", onSeek);

  // 영상 도크 드래그 (Pointer Events)
  const dock = q(".pl-video"), handle = q("[data-video-handle]");
  let drag = null;
  handle.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    const rect = dock.getBoundingClientRect();
    drag = { x: e.clientX, y: e.clientY, left: rect.left, top: rect.top };
    dock.style.right = "auto"; dock.style.bottom = "auto";
    dock.style.left = `${rect.left}px`; dock.style.top = `${rect.top}px`;
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener("pointermove", (e) => {
    if (!drag) return;
    dock.style.left = `${Math.min(innerWidth - dock.offsetWidth, Math.max(0, drag.left + e.clientX - drag.x))}px`;
    dock.style.top = `${Math.min(innerHeight - dock.offsetHeight, Math.max(0, drag.top + e.clientY - drag.y))}px`;
  });
  handle.addEventListener("pointerup", () => { drag = null; });
  handle.addEventListener("pointercancel", () => { drag = null; });

  // 폰 3D 패럴랙스: 포인터 따라 미세 회전 (스프링 보간)
  const phone3d=q("[data-phone-3d]"), visual=q(".pl-visual");
  if(phone3d&&visual&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
    let tx=0,ty=0,cx=0,cy=0,raf=0;
    const loop=()=>{cx+=(tx-cx)*.08;cy+=(ty-cy)*.08;phone3d.style.setProperty("--tilt-x",cx.toFixed(2)+"deg");phone3d.style.setProperty("--tilt-y",cy.toFixed(2)+"deg");if(Math.abs(tx-cx)>.01||Math.abs(ty-cy)>.01)raf=requestAnimationFrame(loop);else raf=0;};
    visual.addEventListener("pointermove",(e)=>{const r=visual.getBoundingClientRect();tx=((e.clientY-r.top)/r.height-.5)*-7;ty=((e.clientX-r.left)/r.width-.5)*10;if(!raf)raf=requestAnimationFrame(loop);});
    visual.addEventListener("pointerleave",()=>{tx=0;ty=0;if(!raf)raf=requestAnimationFrame(loop);});
  }
  const clock=q("[data-phone-clock]");
  const tickClock=()=>{const d=new Date(); if(clock) clock.textContent=`${d.getHours()}:${String(d.getMinutes()).padStart(2,"0")}`;};
  tickClock(); setInterval(tickClock,30000);
  // 아이팟 클릭휠: 원형 드래그로 돌리기
  const wheel=q("[data-wheel]"); let wheelMode="track", wheelVol=67, lastAngle=null, acc=0, wheelRot=0;
  const setVol=(v)=>{wheelVol=Math.min(100,Math.max(0,v)); try{state.yt?.setVolume?.(wheelVol);}catch{} qa("[data-vol]").forEach(b=>b.classList.toggle("on",Number(b.dataset.vol)<=wheelVol)); const pv=q("[data-phone-vol]"); if(pv) pv.style.width=wheelVol+"%";};
  setVol(67);
  q("[data-wheel-mode]").addEventListener("click",(e)=>{wheelMode=wheelMode==="track"?"vol":"track"; e.currentTarget.textContent=wheelMode==="track"?"WHEEL · TRACK":"WHEEL · VOL"; e.currentTarget.setAttribute("aria-pressed",wheelMode==="vol");});
  const angleOf=(e)=>{const r=wheel.getBoundingClientRect(); return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2))*180/Math.PI;};
  wheel.addEventListener("pointerdown",(e)=>{if(e.target.closest(".pl-wheel-center"))return; lastAngle=angleOf(e); wheel.setPointerCapture(e.pointerId);});
  wheel.addEventListener("pointermove",(e)=>{if(lastAngle==null)return; const a=angleOf(e); let d=a-lastAngle; if(d>180)d-=360; if(d<-180)d+=360; lastAngle=a; acc+=d; wheelRot+=d; wheel.style.setProperty("--wheel-rot",wheelRot+"deg");
    const stepDeg=wheelMode==="track"?28:9;
    while(Math.abs(acc)>=stepDeg){const dir=acc>0?1:-1; acc-=dir*stepDeg;
      if(wheelMode==="track"){select(state.index+dir,false); wheel.setAttribute("aria-valuenow",state.index+1);}
      else setVol(wheelVol+dir*5);
    }});
  let downAt=0, downAngle=0, downDist=0;
  wheel.addEventListener("pointerdown",(e)=>{downAt=performance.now(); downAngle=angleOf(e);
    const r=wheel.getBoundingClientRect(); downDist=Math.hypot(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2))/(r.width/2);});
  const endWheel=(e)=>{const wasDrag=Math.abs(acc)>=10; lastAngle=null;acc=0;
    if(!e||e.type!=="pointerup"||wasDrag||performance.now()-downAt>420||downDist<0.34)return;
    const a=((downAngle+360)%360);
    const zone=a>=315||a<45?"right":a<135?"bottom":a<225?"left":"top";
    wheel.classList.add("zone-"+zone); setTimeout(()=>wheel.classList.remove("zone-"+zone),240);
    if(zone==="right")select(state.index+1,true);
    else if(zone==="left")select(state.index-1,true);
    else if(zone==="bottom"){state.playing?pause():play();}
    else q(".pl-list-wrap")?.scrollIntoView({behavior:"smooth",block:"start"});};
  wheel.addEventListener("pointerup",endWheel); wheel.addEventListener("pointercancel",()=>endWheel(null));
  wheel.addEventListener("keydown",(e)=>{if(e.key==="ArrowRight"||e.key==="ArrowDown"){e.preventDefault(); wheelMode==="track"?select(state.index+1,false):setVol(wheelVol+5);} if(e.key==="ArrowLeft"||e.key==="ArrowUp"){e.preventDefault(); wheelMode==="track"?select(state.index-1,false):setVol(wheelVol-5);}});

  renderStage(false);
}

export function renderLibrary(el) {
  const sections = [...new Set(LIBRARY_RECORDS.map((r) => r.section))];
  let filter = "ALL";
  let query = "";
  let openNo = null;
  const sectionLabel = (s) => s.replace(/^\[섹션 [^\]]+\]\s*/, "");
  const sectionId = (s) => s.includes("섹션 I]") ? "eins" : s.includes("섹션 II]") ? "orca" : "shared";
  const sectionShort = { eins: "EINS", orca: "ORCA", shared: "공통 · 교차" };
  const countOf = (id) => id === "ALL" ? LIBRARY_RECORDS.length : LIBRARY_RECORDS.filter((r) => sectionId(r.section) === id).length;

  el.innerHTML = `
  <div class="lb">
    <header class="lb-hero">
      <div class="lb-hero-shade" aria-hidden="true"></div>
      <div class="lb-hero-inner">
        <p class="eyebrow">LIBRARY · NULLPUNKT</p>
        <h1 class="scramble" data-text="대출 원부">대출 원부</h1>
        <p class="lb-hero-title">${esc(LIBRARY_META.title)}</p>
        <p class="lb-hero-sub">${esc(LIBRARY_META.target)} — 두 사람이 빌려 읽고, 여백에 남긴 말들.</p>
        <div class="lb-hero-meta">
          <span><b>${LIBRARY_RECORDS.length}</b> RECORDS</span>
          <span>EINS ${countOf("eins")} · ORCA ${countOf("orca")} · 공통 ${countOf("shared")}</span>
          <span>${esc(LIBRARY_META.printed)}</span>
        </div>
        <p class="lb-hero-system">${esc(LIBRARY_META.system)}</p>
        <p class="lb-hero-classes">${esc(LIBRARY_META.classes)}</p>
        <div class="lb-episodes">
          <button type="button" data-open-episode="nereid">${icon("book")}<span>C-09 네레이드-4 — 394일의 구조 전체 읽기</span></button>
          <button type="button" data-open-episode="guten">${icon("book")}<span>전자전 — 구텐 모르겐, 아인스 전체 읽기</span></button>
        </div>
      </div>
    </header>
    <div class="lb-toolbar">
      <div class="lb-filters" role="group" aria-label="도서관 섹션 필터">
        ${[["ALL", "전체"], ["eins", "EINS"], ["orca", "ORCA"], ["shared", "공통 · 교차"]].map(([v, label]) =>
          `<button type="button" data-lib-filter="${v}" class="${v === "ALL" ? "active" : ""}" aria-pressed="${v === "ALL"}">${label}<small>${countOf(v)}</small></button>`).join("")}
      </div>
      <label class="lb-search"><span aria-hidden="true">${icon("search")}</span><input type="search" placeholder="제목 · 청구기호 · 메모 검색" aria-label="도서관 검색"></label>
    </div>
    <div class="lb-body"></div>
    <footer class="lb-footer">${LIBRARY_META.footer.map((line) => `<p>${esc(line)}</p>`).join("")}</footer>
  </div>`;

  const body = el.querySelector(".lb-body");
  const input = el.querySelector(".lb-search input");

  // 책등 색: 섹션별 책천(cloth) 색 계열 안에서 권마다 조금씩 다르게
  const CLOTH = {
    eins: ["#2c4a68", "#1d2c3d", "#46586a", "#243d57", "#33475e", "#1f3550"],
    orca: ["#7d3b2e", "#5d3226", "#8a4a38", "#4c3a30", "#6e4034", "#3f3436"],
    shared: ["#525a42", "#3e4638", "#63573f", "#47523e", "#5c5340", "#424a3a"],
  };
  const TEXTURES = ["leather", "cloth", "paper"];
  const splitTitle = (r) => {
    const [title, ...rest] = r.title.split(" — ");
    return [title, rest.join(" — ")];
  };
  function spine(r) {
    const [title, author] = splitTitle(r);
    const sid = sectionId(r.section);
    const cloth = CLOTH[sid][(r.no - 1) % CLOTH[sid].length];
    const h = 352 + ((r.no * 37) % 5) * 12; // 권마다 책등 높이 차이
    const w = 62 + ((r.no * 29) % 5) * 6; // 권마다 두께 차이 (데스크톱)
    // 책등 제목은 한국어 제목만 한 열 세로쓰기. 원제 괄호는 펼친 면에서 본다.
    const shortTitle = title.replace(/\s*\([^)]*\)\s*$/, "").trim();
    const shortAuthor = author.split(" ").slice(-1)[0] || author;
    const len = [...shortTitle].length;
    const tfs = len <= 6 ? 19 : len <= 9 ? 17 : len <= 12 ? 15.5 : len <= 15 ? 14 : 13;
    const cat = r.category.replace(/^\d+\.\s*/, "").split("/")[0].trim();
    return `
    <button type="button" class="lb-spine lb-spine-${sid} ${openNo === r.no ? "pulled" : ""}"
      id="lib-spine-${r.no}" data-lib-open="${r.no}" style="--cloth:${cloth};--spine-h:${h}px;--spine-w:${w}px;--tfs:${tfs}px"
      aria-label="${esc(title)} 꺼내 펼치기">
      <span class="lb-spine-cat">${esc(cat)}</span>
      <span class="lb-spine-rule" aria-hidden="true"></span>
      <span class="lb-spine-title">${esc(shortTitle)}</span>
      ${author ? `<span class="lb-spine-author">${esc(shortAuthor)}</span>` : ""}
      <span class="lb-spine-call">${esc(r.call)}</span>
    </button>`;
  }
  function spread(r) {
    const [title, author] = splitTitle(r);
    const sid = sectionId(r.section);
    const no = String(r.no).padStart(2, "0");
    return `
    <article class="lb-card lb-card-${sid} open" id="lib-record-${r.no}" aria-label="${esc(title)} 펼친 면">
      <span class="lb-vlabel" aria-hidden="true">${esc(sectionShort[sid])} · ${esc(r.call)}</span>
      <div class="lb-page lb-page-left">
        <p class="lb-runhead"><span>${esc(sectionShort[sid])} ARCHIVE</span><span>${esc(r.call)}</span></p>
        <p class="lb-bignum" aria-hidden="true">${no}</p>
        <p class="lb-card-kicker">${esc(r.category.replace(/^\d+\.\s*/, ""))}</p>
        <h3>${esc(title)}</h3>
        ${author ? `<p class="lb-author">${esc(author)}</p>` : ""}
        <p class="lb-loan">${esc(r.meta)}</p>
        <button type="button" class="lb-toggle" data-lib-close aria-expanded="true">
          ${icon("book")}<span>책장에 꽂아두기</span>
        </button>
        <p class="lb-pageno" aria-hidden="true">— ${no} —</p>
      </div>
      <div class="lb-page lb-page-right">
        <p class="lb-runhead"><span>대출 원부</span><span>No.${no}</span></p>
        <p class="lb-stamp" aria-hidden="true">${esc(r.call)}</p>
        <div class="lb-notes">
          ${r.comments.map((c) => `<blockquote>${esc(c)}</blockquote>`).join("")}
          <p class="lb-memo">${esc(r.memo)}</p>
        </div>
        <p class="lb-pageno" aria-hidden="true">— ${String(r.no + 1).padStart(2, "0")} —</p>
      </div>
    </article>`;
  }

  function draw(keepScroll = false) {
    const visible = LIBRARY_RECORDS.filter((r) => {
      const inFilter = filter === "ALL" || sectionId(r.section) === filter;
      const haystack = [r.category, r.title, r.call, r.meta, ...r.comments, r.memo].join(" ").toLowerCase();
      return inFilter && (!query || haystack.includes(query));
    });
    const openRecord = openNo != null ? visible.find((r) => r.no === openNo) : null;
    if (openNo != null && !openRecord) openNo = null;
    const shelf = visible.length ? sections.map((section) => {
      const rows = visible.filter((r) => r.section === section);
      if (!rows.length) return "";
      return `<section class="lb-section lb-section-${sectionId(section)}">
        <header class="lb-section-head">
          <span class="lb-section-tag">${esc(section.match(/\[섹션 [^\]]+\]/)?.[0] || "")}</span>
          <h2>${esc(sectionLabel(section))}</h2>
          <b>${rows.length}</b>
        </header>
        <div class="lb-shelf" role="list" aria-label="${esc(sectionLabel(section))} 책장">${rows.map(spine).join("")}</div>
      </section>`;
    }).join("") : `<div class="lb-empty"><p>검색 결과가 없습니다.</p><button type="button" data-lib-reset>전체 원부로 돌아가기</button></div>`;
    body.innerHTML = (openRecord ? `<div class="lb-spread-wrap">${spread(openRecord)}</div>` : "") + shelf;
    if (!reduced && window.gsap && !keepScroll) {
      window.gsap.fromTo(".lb-spine", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .45, stagger: .03, ease: "power3.out", clearProps: "transform,opacity" });
    }
    if (openRecord && !reduced && window.gsap) {
      window.gsap.fromTo(".lb-spread-wrap .lb-card", { opacity: 0, y: 18, scale: .985 }, { opacity: 1, y: 0, scale: 1, duration: .5, ease: "power3.out", clearProps: "transform,opacity" });
    }
  }

  if (el._lbClick) el.removeEventListener("click", el._lbClick);
  el._lbClick = (e) => {
    const epBtn = e.target.closest("[data-open-episode]");
    if (epBtn) { openEpisode(epBtn.dataset.openEpisode); return; }
    const filterBtn = e.target.closest("[data-lib-filter]");
    if (filterBtn) {
      filter = filterBtn.dataset.libFilter;
      el.querySelectorAll("[data-lib-filter]").forEach((b) => {
        b.classList.toggle("active", b === filterBtn);
        b.setAttribute("aria-pressed", b === filterBtn ? "true" : "false");
      });
      draw();
      return;
    }
    if (e.target.closest("[data-lib-reset]")) {
      filter = "ALL"; query = ""; input.value = "";
      el.querySelectorAll("[data-lib-filter]").forEach((b) => b.classList.toggle("active", b.dataset.libFilter === "ALL"));
      draw();
      return;
    }
    const spineBtn = e.target.closest("[data-lib-open]");
    if (spineBtn) {
      openNo = Number(spineBtn.dataset.libOpen);
      draw(true);
      el.querySelector(".lb-spread-wrap")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      return;
    }
    if (e.target.closest("[data-lib-close]")) {
      const backNo = openNo;
      openNo = null;
      draw(true);
      const back = el.querySelector(`#lib-spine-${backNo}`);
      back?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      back?.focus({ preventScroll: true });
      return;
    }
  };
  el.addEventListener("click", el._lbClick);
  input.addEventListener("input", () => {
    query = input.value.trim().toLowerCase();
    draw();
  });
  draw();
}
