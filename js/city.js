import * as THREE from "three";
import { assetUrl } from "./assets-data.js";

// 전체 화면 와이어프레임 야간 도시. 참고 형태의 아이디어(탐색·확대·지점 라벨)만
// 독창적으로 변형한 절차 생성 도시다. 어떤 사이트의 자산·배치도 복제하지 않았다.

const SPOTS = [
  { id: "about",    tag: "ABOUT",    ko: "녹 소개",     pos: [-46, 0, -30], detail: false },
  { id: "pair",     tag: "PAIR",     ko: "오르카와 아인스", pos: [0, 0, -6], detail: false },
  { id: "timeline", tag: "TIMELINE", ko: "서사 타임라인", pos: [44, 0, -34], detail: false },
  { id: "letters",  tag: "LETTERS",  ko: "편지 모아보기", pos: [-38, 0, 26], detail: false },
  { id: "ooc",      tag: "OOC",      ko: "OOC 기록",    pos: [36, 0, 30],  detail: false },
  { id: "photo",    tag: "PHOTO",    ko: "갤러리",      pos: [4, 0, 44],   detail: false },
  // 확대해야 드러나는 세부 지점
  { id: "pair",     tag: "HULD",     ko: "기지 구역",   pos: [-10, 0, -16], detail: true },
  { id: "timeline", tag: "NULLPUNKT",ko: "영점",        pos: [30, 0, -20],  detail: true },
  { id: "letters",  tag: "POST",     ko: "우체국 골목", pos: [-28, 0, 16],  detail: true },
  { id: "photo",    tag: "STUDIO",   ko: "사진관",      pos: [14, 0, 36],   detail: true },
  { id: "about",    tag: "HOME",     ko: "녹의 방",     pos: [-54, 0, -18], detail: true },
  { id: "ooc",      tag: "NOTE",     ko: "메모장",      pos: [26, 0, 40],   detail: true },
  { id: "about",    tag: "SEOUL",    ko: "한강 · 남산타워", pos: [-66, 0, -44], detail: true },
  { id: "pair",     tag: "BERLIN",   ko: "TV타워 · 브란덴부르크 문", pos: [68, 0, -52], detail: true },
  { id: "timeline", tag: "NADIR",    ko: "FOB 나디르",   pos: [30, 0, 8],    detail: true },
];

function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

export function initCity(canvas, labelsEl, onNavigate) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070d);
  scene.fog = new THREE.Fog(0x05070d, 120, 260);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);

  const rand = seeded(20261231);
  const city = new THREE.Group();
  scene.add(city);

  // 지면 격자 + 도로
  const grid = new THREE.GridHelper(220, 55, 0x2a3350, 0x141c30);
  grid.position.y = -0.02;
  city.add(grid);
  const roadMat = new THREE.LineBasicMaterial({ color: 0xd8c49a, transparent: true, opacity: 0.35 });
  for (const [x1, z1, x2, z2] of [[-80, -6, 80, -6], [0, -70, 0, 70], [-80, 44, 80, 44], [-46, -60, -46, 60], [44, -60, 44, 60]]) {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x1, 0.02, z1), new THREE.Vector3(x2, 0.02, z2)]);
    city.add(new THREE.Line(g, roadMat));
  }

  // ── 서울+독일 구체화: 강·다리·랜드마크·노선 ──
  const riverMat = new THREE.LineBasicMaterial({ color: 0x3f7fbf, transparent: true, opacity: 0.85 });
  const riverBand = new THREE.Mesh(new THREE.PlaneGeometry(230, 13), new THREE.MeshBasicMaterial({ color: 0x0a2440, transparent: true, opacity: 0.85 }));
  riverBand.rotation.x = -Math.PI / 2; riverBand.rotation.z = 0.16; riverBand.position.set(-30, 0.04, 58); city.add(riverBand); // 한강
  const spreeBand = riverBand.clone(); spreeBand.scale.set(0.62, 0.55, 1); spreeBand.rotation.z = -0.5; spreeBand.position.set(58, 0.04, -58); city.add(spreeBand); // 슈프레강
  const bridgeMat = new THREE.LineBasicMaterial({ color: 0xd8c49a, transparent: true, opacity: 0.9 });
  for (const bx of [-78, -52, -26, 2, 28]) { // 한강 다리들
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(bx, 0.3, 50), new THREE.Vector3(bx + 4, 0.3, 67)]);
    city.add(new THREE.Line(g, bridgeMat));
  }
  const goldLine = new THREE.LineBasicMaterial({ color: 0xd8c49a, transparent: true, opacity: 0.85 });
  const wire = (geo, x, y, z, mat = goldLine) => { const o = new THREE.LineSegments(new THREE.EdgesGeometry(geo), mat); o.position.set(x, y, z); city.add(o); return o; };
  // 남산타워 (서울, 서쪽)
  wire(new THREE.CylinderGeometry(0.35, 1.6, 30, 6, 4, true), -66, 15, -44);
  wire(new THREE.CylinderGeometry(2.6, 2.6, 2.2, 8, 1, true), -66, 27, -44);
  // 롯데타워 실루엣 (서울, 남동)
  wire(new THREE.CylinderGeometry(1.2, 4.6, 52, 4, 8, true), 74, 26, 52);
  // 베를린 TV타워 (동쪽)
  wire(new THREE.CylinderGeometry(0.4, 2.0, 40, 6, 5, true), 68, 20, -52);
  wire(new THREE.SphereGeometry(3.4, 8, 6), 68, 34, -52);
  // 브란덴부르크 문 (북쪽)
  for (let i = 0; i < 6; i++) wire(new THREE.BoxGeometry(1.1, 11, 1.1), -8 + i * 3.2, 5.5, -66);
  wire(new THREE.BoxGeometry(19, 2.2, 2.4), 0, 12, -66);
  // U-Bahn / S-Bahn 노선
  const lineCols = [0xd84a4a, 0x4a9ad8, 0x53b06a, 0xd8b04a];
  const routes = [
    [[-85, -44], [-46, -30], [0, -6], [44, -34], [68, -52]],
    [[-66, -44], [-38, 26], [4, 44], [36, 30], [74, 52]],
    [[-85, 58], [-26, 58], [28, 62], [74, 52]],
    [[0, -66], [0, -6], [4, 44]],
  ];
  routes.forEach((pts, i) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0.35, z)));
    const g = new THREE.BufferGeometry().setFromPoints(curve.getPoints(60));
    city.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: lineCols[i], transparent: true, opacity: 0.75 })));
    for (const [x, z] of pts) { const st = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 20), new THREE.MeshBasicMaterial({ color: lineCols[i], side: THREE.DoubleSide, transparent: true, opacity: 0.9 })); st.rotation.x = -Math.PI / 2; st.position.set(x, 0.4, z); city.add(st); }
  });
  // 지점 펄스 링
  const pulses = SPOTS.filter((sp) => !sp.detail).map((sp) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.95, 36), new THREE.MeshBasicMaterial({ color: 0xd84a4a, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(sp.pos[0], 0.45, sp.pos[2]); city.add(ring); return ring;
  });
  city.userData.pulses = pulses;

  // 건물: 어두운 면 + 흰/금 와이어프레임 모서리
  const faceMat = new THREE.MeshBasicMaterial({ color: 0x0a1020 });
  const edgeWhite = new THREE.LineBasicMaterial({ color: 0xe8e6df, transparent: true, opacity: 0.55 });
  const edgeGold = new THREE.LineBasicMaterial({ color: 0xd8c49a, transparent: true, opacity: 0.8 });
  const winPts = [];
  for (let i = 0; i < 340; i++) {
    const x = (rand() - 0.5) * 190, z = (rand() - 0.5) * 150;
    if (z > 50 && x < 45) continue; if (Math.abs(z + 6) < 5 || Math.abs(x) < 5 || Math.abs(z - 44) < 4) continue; // 도로 비우기
    if (SPOTS.some(sp => Math.hypot(x - sp.pos[0], z - sp.pos[2]) < 10)) continue; // 지점 광장 비우기
    const w = 3 + rand() * 6, d = 3 + rand() * 6;
    const centerBoost = Math.max(0, 1 - Math.hypot(x, z) / 90);
    const h = 2.5 + rand() * 7 + centerBoost * rand() * 17;
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, faceMat);
    mesh.position.set(x, h / 2, z);
    city.add(mesh);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), rand() < 0.18 ? edgeGold : edgeWhite);
    edges.position.copy(mesh.position);
    city.add(edges);
    for (let k = 0; k < h * 0.7; k++) {
      if (rand() < 0.55) winPts.push(x + (rand() - 0.5) * w, 1 + rand() * (h - 1.5), z + d / 2 + 0.03);
    }
  }
  // 랜드마크 타워 (영점)
  const towerGeo = new THREE.CylinderGeometry(1.2, 3.2, 46, 6, 6, true);
  const tower = new THREE.LineSegments(new THREE.EdgesGeometry(towerGeo), edgeGold);
  tower.position.set(30, 23, -20);
  city.add(tower);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 12), new THREE.MeshBasicMaterial({ color: 0xd8c49a }));
  beacon.position.set(30, 47, -20);
  city.add(beacon);

  // 창문 불빛 + 별
  const winGeo = new THREE.BufferGeometry();
  winGeo.setAttribute("position", new THREE.Float32BufferAttribute(winPts, 3));
  city.add(new THREE.Points(winGeo, new THREE.PointsMaterial({ color: 0xd8c49a, size: 0.55, transparent: true, opacity: 0.85 })));
  const starPts = [];
  for (let i = 0; i < 500; i++) starPts.push((rand() - 0.5) * 420, 55 + rand() * 90, (rand() - 0.5) * 420);
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPts, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0x9aa3b5, size: 0.7, transparent: true, opacity: 0.7 })));

  // 캐릭터: 확대하면 드러나는 스프라이트 (승인 정본 웹용 복사본)
  const chars = [];
  const fadedTexture = (file) => {
    const c = document.createElement("canvas"); c.width = c.height = 512;
    const tex = new THREE.CanvasTexture(c);
    const img = new Image();
    img.onload = () => {
      const ctx = c.getContext("2d");
      const scale = Math.max(512 / img.width, 512 / img.height);
      ctx.drawImage(img, (512 - img.width * scale) / 2, (512 - img.height * scale) / 2, img.width * scale, img.height * scale);
      ctx.globalCompositeOperation = "destination-in";
      const g = ctx.createRadialGradient(256, 256, 120, 256, 256, 256);
      g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
      tex.needsUpdate = true;
    };
    img.src = assetUrl(file);
    return tex;
  };
  for (const [file, x, z, s] of [
    ["assets/sd-current-avatar-v1.webp", -4, 1, 8],
    ["assets/ld-face-favorite-v1.webp", 4, 0, 10],
    ["assets/sd-source-01.webp", -44, -26, 6],
  ]) {
    const mat = new THREE.SpriteMaterial({ map: fadedTexture(file), transparent: true, opacity: 0 });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, s / 2, z);
    sp.scale.set(s * 0.8, s, 1);
    scene.add(sp);
    chars.push(mat);
  }

  // 라벨 DOM
  const labelEls = SPOTS.map((spot) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "map-label" + (spot.detail ? " detail" : "");
    b.innerHTML = `<span class="tag">${spot.tag}</span><span class="ko">${spot.ko}</span>`;
    b.setAttribute("aria-label", `${spot.ko}로 이동`);
    b.addEventListener("click", () => onNavigate(spot.id));
    labelsEl.appendChild(b);
    return { spot, el: b, v: new THREE.Vector3(spot.pos[0], 6, spot.pos[2]) };
  });

  // 카메라 상태
  const HOME = { tx: 0, tz: 4, dist: innerWidth < innerHeight ? 148 : 105 };
  const state = { ...HOME, azimuth: 0.35, polar: 0.98 };
  const goal = { ...state };
  let active = true, raf = 0, t = 0, dragging = false;

  function applyCamera() {
    const sp = Math.sin(state.polar), cp = Math.cos(state.polar);
    camera.position.set(
      state.tx + state.dist * sp * Math.sin(state.azimuth),
      state.dist * cp,
      state.tz + state.dist * sp * Math.cos(state.azimuth),
    );
    camera.lookAt(state.tx, 2, state.tz);
    document.body.classList.toggle("zoomed", state.dist < 62);
    const charOpacity = THREE.MathUtils.clamp((72 - state.dist) / 34, 0, 0.96);
    for (const m of chars) m.opacity = charOpacity;
  }
  function projectLabels() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    for (const { el, v } of labelEls) {
      const p = v.clone().project(camera);
      const behind = p.z > 1 || p.x < -1.15 || p.x > 1.15 || p.y < -1.15 || p.y > 1.15;
      el.style.display = behind ? "none" : "";
      if (!behind) {
        el.style.left = ((p.x + 1) / 2) * w + "px";
        el.style.top = ((1 - p.y) / 2) * h + "px";
      }
    }
  }
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize);
  resize();

  function frame() {
    if (!active) return;
    raf = requestAnimationFrame(frame);
    t += 0.008;
    if (!reduced && !dragging) goal.azimuth += 0.00035; // 아주 느린 드리프트
    const k = reduced ? 1 : 0.09;
    for (const key of ["tx", "tz", "dist", "azimuth", "polar"]) state[key] += (goal[key] - state[key]) * k;
    beacon.scale.setScalar(reduced ? 1 : 1 + Math.sin(t * 2.2) * 0.18);
    if (!reduced) city.userData.pulses?.forEach((r, i) => { const k = 1 + ((t * 0.55 + i * 0.17) % 1) * 1.6; r.scale.setScalar(k); r.material.opacity = 0.85 * (1 - ((t * 0.55 + i * 0.17) % 1)); });
    applyCamera();
    renderer.render(scene, camera);
    projectLabels();
  }
  frame();

  // 입력: 드래그 이동 / 휠·핀치 확대축소 / 두 손가락 회전은 생략(단순·안정 우선)
  let lastX = 0, lastY = 0;
  const pointers = new Map();
  let pinchDist = 0;
  canvas.addEventListener("pointerdown", (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 0) setDist(goal.dist * (pinchDist / d));
      pinchDist = d;
      return;
    }
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    const scale = goal.dist / 620;
    const sin = Math.sin(goal.azimuth), cos = Math.cos(goal.azimuth);
    goal.tx = THREE.MathUtils.clamp(goal.tx - (dx * cos - dy * sin) * scale, -85, 85);
    goal.tz = THREE.MathUtils.clamp(goal.tz - (-dx * sin - dy * cos) * scale, -70, 75);
  });
  const endPointer = (e) => { pointers.delete(e.pointerId); if (!pointers.size) dragging = false; pinchDist = 0; };
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    setDist(goal.dist * (e.deltaY > 0 ? 1.11 : 0.9));
  }, { passive: false });

  function setDist(d) { goal.dist = THREE.MathUtils.clamp(d, 26, 150); }

  return {
    zoomIn: () => setDist(goal.dist * 0.78),
    zoomOut: () => setDist(goal.dist * 1.28),
    reset: () => Object.assign(goal, { ...HOME, azimuth: 0.35, polar: 0.98 }),
    setActive(v) {
      active = v;
      if (v) { resize(); cancelAnimationFrame(raf); frame(); }
      else cancelAnimationFrame(raf);
    },
    // 검증용 상태 노출
    _state: () => ({ ...state, goalDist: goal.dist, zoomed: document.body.classList.contains("zoomed") }),
  };
}
