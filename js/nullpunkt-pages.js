import { PLAYLIST_TRACKS, LIBRARY_META, LIBRARY_RECORDS } from "./nullpunkt-data.js?v=1798736400";

const esc = (s) => String(s ?? "").replace(/[&<>\"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PLATFORMS = {
  ytmusic: { name: "YouTube Music", url: (a, t) => `https://music.youtube.com/search?q=${encodeURIComponent(`${a} ${t}`)}` },
  youtube: { name: "YouTube", url: (a, t) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${a} ${t}`)}` },
  spotify: { name: "Spotify", url: (a, t) => `https://open.spotify.com/search/${encodeURIComponent(`${a} ${t}`)}` },
  apple: { name: "Apple Music", url: (a, t) => `https://music.apple.com/kr/search?term=${encodeURIComponent(`${a} ${t}`)}` },
  melon: { name: "Melon", url: (a, t) => `https://www.melon.com/search/total/index.htm?q=${encodeURIComponent(`${a} ${t}`)}` },
};

let playerState = null;

export function stopPlaylist() {
  if (!playerState) return;
  playerState.playing = false;
  clearInterval(playerState.timer);
  try { playerState.yt?.stopVideo?.(); } catch {}
  playerState.root?.querySelector(".np-dock")?.setAttribute("hidden", "");
  playerState.root?.querySelector(".np-bottom")?.setAttribute("hidden", "");
  playerState.sync?.();
}

export function renderPlaylist(el) {
  stopPlaylist();
  const state = {
    root: el, filter: "ALL", mode: "player", platform: "ytmusic",
    tracks: [...PLAYLIST_TRACKS], index: 0, playing: false, elapsed: 0,
    timer: null, yt: null, apiReady: !!window.YT?.Player, minimized: false,
  };
  playerState = state;
  const track = () => state.tracks[state.index] || PLAYLIST_TRACKS[0];
  const platform = () => PLATFORMS[state.platform];
  const fmt = (sec) => `${String(Math.floor(Math.max(0, sec) / 60)).padStart(2, "0")}:${String(Math.floor(Math.max(0, sec) % 60)).padStart(2, "0")}`;

  el.innerHTML = `
    <div class="np-head">
      <p class="eyebrow">PLAYLIST · NULLPUNKT</p>
      <h1 class="scramble" data-text="ARCHIVE STREAM">ARCHIVE STREAM</h1>
      <div class="np-head-meta"><span>ORCA / EINS</span><span>${PLAYLIST_TRACKS.length} TRACKS</span><span>NULLPUNKT ONLY</span></div>
    </div>
    <div class="np-toolbar" aria-label="플레이리스트 도구">
      <div class="np-filters" role="group" aria-label="트랙 필터">
        ${[["ALL", "ALL"], ["ORCA", "SEE / ORCA"], ["EINS", "EINS"], ["SHARED", "SHARED"], ["JPOP", "J-POP"]].map(([v, label]) => `<button type="button" data-filter="${v}" class="${v === "ALL" ? "active" : ""}">${label}</button>`).join("")}
      </div>
      <div class="np-tools">
        <div class="np-segment" role="group" aria-label="보기 방식">
          <button type="button" data-mode="player" class="active">Player</button>
          <button type="button" data-mode="list">List</button>
        </div>
        <label class="np-platform"><span>APP</span><select data-platform aria-label="연결 플랫폼">
          ${Object.entries(PLATFORMS).map(([v, p]) => `<option value="${v}">${p.name}</option>`).join("")}
        </select></label>
      </div>
    </div>

    <div class="np-player-view">
      <section class="np-stage" aria-label="현재 트랙">
        <div class="np-ambient" aria-hidden="true"></div>
        <div class="np-stage-meta"><span data-stage-meta></span><span data-stage-duration></span></div>
        <div class="np-objects">
          <div class="np-ipod" aria-label="iPod 플레이어">
            <div class="np-lcd">
              <div class="np-lcd-top"><span data-lcd-group></span><span class="np-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span data-lcd-num></span></div>
              <div class="np-cover"><span data-cover-code></span><b data-cover-badge></b></div>
              <p class="np-lcd-title" data-lcd-title></p>
              <p class="np-lcd-artist" data-lcd-artist></p>
              <div class="np-lcd-bottom"><span data-lcd-bottom></span><button type="button" data-action="toggle" data-play-label>▶ PLAY</button></div>
            </div>
            <div class="np-wheel">
              <button type="button" class="np-wheel-menu" data-action="drawer">MENU</button>
              <button type="button" class="np-wheel-prev" data-action="prev" aria-label="이전 곡">◀◀</button>
              <button type="button" class="np-wheel-next" data-action="next" aria-label="다음 곡">▶▶</button>
              <button type="button" class="np-wheel-play" data-action="toggle" aria-label="재생 또는 일시정지">▶❚❚</button>
              <button type="button" class="np-wheel-center" data-action="toggle" data-wheel-label>PLAY</button>
            </div>
          </div>

          <div class="np-vinyl-wrap">
            <button type="button" class="np-vinyl" data-action="toggle" aria-label="바이닐 재생 또는 일시정지">
              <span class="np-vinyl-grooves" aria-hidden="true"></span>
              <span class="np-vinyl-label"><b data-vinyl-badge></b><small data-vinyl-code></small><small data-vinyl-no></small></span>
            </button>
            <div class="np-tonearm" aria-hidden="true"><i></i></div>
            <p class="np-vinyl-status"><span class="np-status-dot"></span><span data-vinyl-status>33⅓ RPM · STANDBY</span></p>
            <div class="np-vinyl-controls">
              <button type="button" data-action="prev" aria-label="이전 곡">◀◀</button>
              <button type="button" class="np-primary" data-action="toggle"><span data-vinyl-icon>▶</span> <span data-vinyl-label>PLAY VINYL</span></button>
              <button type="button" data-action="next" aria-label="다음 곡">▶▶</button>
            </div>
            <div class="np-stage-actions">
              <button type="button" data-action="drawer">트랙 목록 <span data-count></span></button>
              <button type="button" data-action="platform" data-platform-open>↗ YouTube Music 열기</button>
              <button type="button" data-action="copy">링크 복사</button>
            </div>
          </div>
        </div>
      </section>

      <section class="np-now">
        <div class="np-now-banner"><span data-now-sub></span><span data-now-time></span></div>
        <h2 data-now-title></h2>
        <div class="np-eq-large" aria-hidden="true">${"<i></i>".repeat(18)}</div>
        <div class="np-note">
          <p class="np-note-tag"><span data-note-tag></span><span data-note-code></span></p>
          <p data-note></p>
          <div class="np-lyrics" data-lyrics></div>
        </div>
        <div class="np-now-actions">
          <button type="button" class="np-primary" data-action="toggle" data-stage-play>현재 화면에서 바로 듣기</button>
          <button type="button" data-action="platform" data-stage-platform>YouTube Music에서 열기 ↗</button>
        </div>
        <div class="np-prevnext">
          <button type="button" data-action="prev"><small>PREVIOUS</small><span data-prev-title></span></button>
          <button type="button" data-action="next"><small>NEXT</small><span data-next-title></span></button>
        </div>
      </section>
    </div>

    <section class="np-list-view" hidden aria-label="전체 트랙 목록"><div class="np-full-list"></div></section>

    <div class="np-dock" hidden aria-label="영상 플레이어">
      <div class="np-dock-head" data-dock-handle>
        <span aria-hidden="true">⋮⋮</span><span class="np-status-dot"></span><strong data-dock-title>Now Playing</strong>
        <button type="button" data-action="minimize" aria-label="접기 또는 펼치기">—</button>
        <button type="button" data-action="close" aria-label="플레이어 닫기">✕</button>
      </div>
      <div class="np-video-wrap"><div class="np-yt"></div></div>
    </div>

    <div class="np-bottom" hidden aria-label="재생 위치">
      <span class="np-mini-cover" data-bar-cover></span>
      <span data-bar-elapsed>00:00</span>
      <input type="range" min="0" max="100" value="0" step="0.1" data-seek aria-label="재생 위치">
      <span data-bar-duration>00:00</span>
      <button type="button" class="np-mini-cover" data-action="next" data-bar-next aria-label="다음 곡"></button>
    </div>

    <div class="np-drawer" hidden role="dialog" aria-modal="true" aria-label="트랙 선택">
      <div class="np-drawer-panel">
        <div class="np-drawer-head"><strong>ARCHIVE TRACKLIST</strong><button type="button" data-action="drawer" aria-label="닫기">✕</button></div>
        <div class="np-drawer-list"></div>
      </div>
    </div>
    <div class="np-toast" role="status" aria-live="polite"></div>`;

  const q = (sel) => el.querySelector(sel);
  const qa = (sel) => [...el.querySelectorAll(sel)];
  let toastTimer = null;
  const toast = (msg) => {
    const t = q(".np-toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
  };

  function syncTimeline() {
    const t = track();
    q("[data-bar-elapsed]").textContent = fmt(state.elapsed);
    q("[data-bar-duration]").textContent = t.time;
    q("[data-seek]").value = Math.min(100, Math.max(0, state.elapsed / (t.sec || 200) * 100));
  }
  function syncPlay() {
    el.classList.toggle("is-playing", state.playing);
    q("[data-play-label]").textContent = state.playing ? "❚❚ PAUSE" : "▶ PLAY";
    q("[data-wheel-label]").textContent = state.playing ? "PAUSE" : "PLAY";
    q("[data-stage-play]").textContent = state.playing ? "재생 일시정지" : "현재 화면에서 바로 듣기";
    q("[data-vinyl-icon]").textContent = state.playing ? "❚❚" : "▶";
    q("[data-vinyl-label]").textContent = state.playing ? "PAUSE VINYL" : "PLAY VINYL";
    q("[data-vinyl-status]").textContent = state.playing ? "33⅓ RPM · SPINNING" : "33⅓ RPM · STANDBY";
  }
  state.sync = syncPlay;

  function renderLists() {
    q(".np-drawer-list").innerHTML = state.tracks.map((t, i) => `
      <button type="button" data-select="${i}" class="${i === state.index ? "active" : ""}">
        <span>${String(i + 1).padStart(2, "0")}</span>
        <span><strong>${esc(t.title)}</strong><small>${esc(t.artist)} · ${esc(t.group)}</small></span>
        <time>${esc(t.time)}</time>
      </button>`).join("");
    q(".np-full-list").innerHTML = state.tracks.map((t, i) => `
      <article class="np-track-row ${i === state.index ? "active" : ""}">
        <div class="np-track-main">
          <span class="np-track-no">${String(i + 1).padStart(2, "0")}</span>
          <span class="np-track-group">${esc(t.group)}</span>
          <div><h3>${esc(t.title)}</h3><p>${esc(t.artist)} · <time>${esc(t.time)}</time></p></div>
        </div>
        <div class="np-track-actions">
          <button type="button" class="np-primary" data-list-play="${i}">▶ 재생</button>
          <button type="button" data-list-platform="${i}">↗ ${esc(platform().name)}</button>
          <button type="button" data-list-copy="${i}">복사</button>
        </div>
        <p class="np-track-desc">${esc(t.desc)}</p>
      </article>`).join("");
  }

  function renderStage() {
    const t = track();
    const prev = state.tracks[(state.index - 1 + state.tracks.length) % state.tracks.length] || t;
    const next = state.tracks[(state.index + 1) % state.tracks.length] || t;
    q(".np-ambient").style.background = t.themeGradient;
    q(".np-now-banner").style.backgroundColor = t.bannerColor;
    q("[data-stage-meta]").textContent = `TRACK ${String(state.index + 1).padStart(2, "0")} / ${String(state.tracks.length).padStart(2, "0")} · ${t.group} ARCHIVE`;
    q("[data-stage-duration]").textContent = t.time;
    q("[data-lcd-group]").textContent = t.group;
    q("[data-lcd-num]").textContent = String(state.index + 1).padStart(3, "0");
    q(".np-cover").style.background = t.themeGradient;
    q("[data-cover-code]").textContent = t.code;
    q("[data-cover-badge]").textContent = t.badge;
    q("[data-lcd-title]").textContent = t.title;
    q("[data-lcd-artist]").textContent = t.artist;
    q("[data-lcd-bottom]").textContent = `${String(state.index + 1).padStart(2, "0")} · ${t.title} - ${t.artist}`;
    q(".np-vinyl-label").style.background = t.themeGradient;
    q("[data-vinyl-badge]").textContent = t.badge;
    q("[data-vinyl-code]").textContent = t.code;
    q("[data-vinyl-no]").textContent = `SIDE A · ${String(state.index + 1).padStart(2, "0")}`;
    q("[data-count]").textContent = `(${state.tracks.length})`;
    q("[data-now-sub]").textContent = t.sub;
    q("[data-now-time]").textContent = t.time;
    q("[data-now-title]").textContent = `${t.title} — ${t.artist}`;
    q("[data-note-tag]").textContent = `ARCHIVE NOTE // ${t.badge}`;
    q("[data-note-code]").textContent = t.code;
    q("[data-note]").textContent = t.desc;
    q("[data-lyrics]").innerHTML = (t.lyrics || []).map((l) => `
      <div><p>${esc(l.orig)}</p><small>${esc(l.pron)}</small><span>${esc(l.ko)}</span></div>`).join("");
    q("[data-prev-title]").textContent = prev.title;
    q("[data-next-title]").textContent = next.title;
    q("[data-dock-title]").textContent = `${t.title} - ${t.artist}`;
    const cover = q("[data-bar-cover]"); cover.style.background = t.themeGradient; cover.textContent = t.badge;
    const nextCover = q("[data-bar-next]"); nextCover.style.background = next.themeGradient; nextCover.textContent = next.badge;
    q("[data-platform-open]").textContent = `↗ ${platform().name} 열기`;
    q("[data-stage-platform]").textContent = `${platform().name}에서 열기 ↗`;
    syncTimeline(); syncPlay(); renderLists();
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
    q(".np-dock").hidden = false;
    q(".np-bottom").hidden = false;
    if (state.yt?.loadVideoById) {
      state.yt.loadVideoById({ videoId: t.ytId, startSeconds: Math.floor(start) });
      return;
    }
    if (state.apiReady && window.YT?.Player) {
      const holder = q(".np-yt");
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
      q(".np-yt").innerHTML = `<iframe title="${esc(t.title)}" src="https://www.youtube.com/embed/${encodeURIComponent(t.ytId)}?autoplay=1&start=${Math.floor(start)}" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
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
    state.playing = true; syncPlay(); startTimer(); loadVideo(state.elapsed);
  }
  function pause() {
    state.playing = false; syncPlay(); clearInterval(state.timer);
    try { state.yt?.pauseVideo?.(); } catch {}
    const iframe = q(".np-yt iframe");
    if (iframe && !state.yt) iframe.remove();
  }
  function select(index, autoplay = true) {
    state.index = (index + state.tracks.length) % state.tracks.length;
    state.elapsed = 0;
    renderStage();
    if (autoplay) play();
  }
  function step(delta, autoplay = state.playing) { select(state.index + delta, autoplay); }
  async function copyUrl(t = track()) {
    const url = platform().url(t.artist, t.title);
    try { await navigator.clipboard.writeText(url); }
    catch {
      const area = document.createElement("textarea");
      area.value = url; area.style.position = "fixed"; area.style.opacity = "0";
      document.body.append(area); area.select(); document.execCommand("copy"); area.remove();
    }
    toast(`${platform().name} 링크가 클립보드에 복사되었습니다.`);
  }
  function openPlatform(t = track()) {
    window.open(platform().url(t.artist, t.title), "_blank", "noopener,noreferrer");
  }

  if (el._npClick) el.removeEventListener("click", el._npClick);
  el._npClick = (e) => {
    const filterBtn = e.target.closest("[data-filter]");
    if (filterBtn) {
      state.filter = filterBtn.dataset.filter;
      state.tracks = state.filter === "ALL" ? [...PLAYLIST_TRACKS] : PLAYLIST_TRACKS.filter((t) => t.group === state.filter);
      state.index = 0; state.elapsed = 0;
      qa("[data-filter]").forEach((b) => b.classList.toggle("active", b === filterBtn));
      renderStage();
      if (state.playing) loadVideo(0);
      return;
    }
    const modeBtn = e.target.closest("[data-mode]");
    if (modeBtn) {
      state.mode = modeBtn.dataset.mode;
      qa("[data-mode]").forEach((b) => b.classList.toggle("active", b === modeBtn));
      q(".np-player-view").hidden = state.mode !== "player";
      q(".np-list-view").hidden = state.mode !== "list";
      renderLists();
      return;
    }
    const selectBtn = e.target.closest("[data-select]");
    if (selectBtn) { q(".np-drawer").hidden = true; select(Number(selectBtn.dataset.select), true); return; }
    const listPlay = e.target.closest("[data-list-play]");
    if (listPlay) {
      state.mode = "player";
      qa("[data-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === "player"));
      q(".np-player-view").hidden = false; q(".np-list-view").hidden = true;
      select(Number(listPlay.dataset.listPlay), true);
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      return;
    }
    const listPlatform = e.target.closest("[data-list-platform]");
    if (listPlatform) { openPlatform(state.tracks[Number(listPlatform.dataset.listPlatform)]); return; }
    const listCopy = e.target.closest("[data-list-copy]");
    if (listCopy) { copyUrl(state.tracks[Number(listCopy.dataset.listCopy)]); return; }

    const action = e.target.closest("[data-action]")?.dataset.action;
    if (!action) return;
    if (action === "toggle") state.playing ? pause() : play();
    else if (action === "prev") step(-1);
    else if (action === "next") step(1);
    else if (action === "drawer") {
      const drawer = q(".np-drawer");
      drawer.hidden = !drawer.hidden;
      if (!drawer.hidden) { renderLists(); drawer.querySelector("[data-action='drawer']")?.focus(); }
    } else if (action === "platform") openPlatform();
    else if (action === "copy") copyUrl();
    else if (action === "minimize") {
      state.minimized = !state.minimized;
      q(".np-video-wrap").classList.toggle("minimized", state.minimized);
      q("[data-action='minimize']").textContent = state.minimized ? "+" : "—";
    } else if (action === "close") stopPlaylist();
  };
  el.addEventListener("click", el._npClick);
  q(".np-drawer").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.hidden = true; });
  if (el._npKey) el.removeEventListener("keydown", el._npKey);
  el._npKey = (e) => { if (e.key === "Escape") q(".np-drawer").hidden = true; };
  el.addEventListener("keydown", el._npKey);
  q("[data-platform]").addEventListener("change", (e) => {
    state.platform = e.target.value;
    renderStage();
    toast(`연결 플랫폼이 ${platform().name}(으)로 설정되었습니다.`);
  });
  q("[data-seek]").addEventListener("input", (e) => {
    const t = track();
    state.elapsed = Math.floor(Number(e.target.value) / 100 * (t.sec || 200));
    syncTimeline();
    try { state.yt?.seekTo?.(state.elapsed, true); } catch {}
    if (!state.yt && state.playing) loadVideo(state.elapsed);
  });

  // 도크 드래그: 원본의 마우스/터치 이동을 Pointer Events로 통합한다.
  const dock = q(".np-dock"), handle = q("[data-dock-handle]");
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

  renderStage();
}

export function renderLibrary(el) {
  const sections = [...new Set(LIBRARY_RECORDS.map((r) => r.section))];
  let filter = "ALL";
  let query = "";
  const sectionLabel = (s) => s.replace(/^\[섹션 [^\]]+\]\s*/, "");
  const sectionId = (s) => s.includes("섹션 I]") ? "eins" : s.includes("섹션 II]") ? "orca" : "shared";

  function draw() {
    const visible = LIBRARY_RECORDS.filter((r) => {
      const inFilter = filter === "ALL" || sectionId(r.section) === filter;
      const haystack = [r.category, r.title, r.call, r.meta, ...r.comments, r.memo].join(" ").toLowerCase();
      return inFilter && (!query || haystack.includes(query));
    });
    el.innerHTML = `
      <div class="lib-head">
        <p class="eyebrow">LIBRARY · NULLPUNKT</p>
        <h1 class="scramble" data-text="대출 원부">대출 원부</h1>
        <p class="lib-system">${esc(LIBRARY_META.system)}</p>
        <h2>${esc(LIBRARY_META.title)}</h2>
        <div class="lib-meta"><span>${esc(LIBRARY_META.target)}</span><span>${esc(LIBRARY_META.printed)}</span></div>
        <p class="lib-classes">${esc(LIBRARY_META.classes)}</p>
      </div>
      <div class="lib-toolbar">
        <div class="lib-filters" role="group" aria-label="도서관 섹션 필터">
          <button type="button" data-lib-filter="ALL" class="${filter === "ALL" ? "active" : ""}">ALL · ${LIBRARY_RECORDS.length}</button>
          ${sections.map((s) => `<button type="button" data-lib-filter="${sectionId(s)}" class="${filter === sectionId(s) ? "active" : ""}">${esc(sectionLabel(s))} · ${LIBRARY_RECORDS.filter((r) => r.section === s).length}</button>`).join("")}
        </div>
        <label class="lib-search"><span>SEARCH</span><input type="search" value="${esc(query)}" placeholder="제목 · 청구기호 · 메모" aria-label="도서관 검색"></label>
      </div>
      <div class="lib-index" aria-label="도서 색인">
        ${visible.map((r) => `<a href="#library" data-lib-jump="${r.no}"><span>${String(r.no).padStart(2, "0")}</span>${esc(r.title.split(" — ")[0])}</a>`).join("") || "<p>—</p>"}
      </div>
      ${sections.map((section) => {
        const rows = visible.filter((r) => r.section === section);
        if (!rows.length) return "";
        return `<section class="lib-section lib-${sectionId(section)}">
          <header><span>${esc(section.match(/\[섹션 [^\]]+\]/)?.[0] || "")}</span><h2>${esc(sectionLabel(section))}</h2><b>${rows.length}</b></header>
          <div class="lib-records">${rows.map((r) => `
            <details class="lib-record" id="lib-record-${r.no}" ${r.no === 1 ? "open" : ""}>
              <summary>
                <span class="lib-no">${String(r.no).padStart(2, "0")}</span>
                <span class="lib-summary-main"><small>${esc(r.category.replace(/^\d+\.\s*/, ""))}</small><strong>${esc(r.title)}</strong></span>
                <span class="lib-call">${esc(r.call)}</span>
                <span class="lib-chevron" aria-hidden="true">⌄</span>
              </summary>
              <div class="lib-record-body">
                <p class="lib-loan">${esc(r.meta)}</p>
                ${r.comments.map((c) => `<blockquote>${esc(c)}</blockquote>`).join("")}
                <p class="lib-memo">${esc(r.memo)}</p>
              </div>
            </details>`).join("")}</div>
        </section>`;
      }).join("")}
      <footer class="lib-footer">${LIBRARY_META.footer.map((line) => `<p>${esc(line)}</p>`).join("")}</footer>`;

    el.querySelectorAll("[data-lib-filter]").forEach((btn) => btn.addEventListener("click", () => {
      filter = btn.dataset.libFilter; draw();
    }));
    const input = el.querySelector(".lib-search input");
    input.addEventListener("input", () => {
      query = input.value.trim().toLowerCase();
      const pos = input.selectionStart;
      draw();
      const next = el.querySelector(".lib-search input");
      next.focus(); next.setSelectionRange(pos, pos);
    });
    el.querySelectorAll("[data-lib-jump]").forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault();
      const record = el.querySelector(`#lib-record-${a.dataset.libJump}`);
      if (record) { record.open = true; record.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" }); }
    }));
  }
  draw();
}
