import * as THREE from "three";
import { assetUrl } from "./assets-data.js";

// 전체 화면 와이어프레임 야간 도시. 세계관(world) 객체를 받아
// nullpunkt(독일) / shilla(퇴마협회 신라·서울) / ep74(나는 74화에 죽는다·서울)
// 세 지도를 절차 생성으로 재구성한다. 구역 라벨은 world.spots로 받는다.
// 좌표계: x = 동(+), z = 남(+), 북쪽은 -z. 랜드마크 배치는 이 파일이 고정한다.

const DEFAULT_SPOTS = [
  { id: "about",    tag: "ABOUT",    ko: "녹 소개",     pos: [-46, 0, -30], detail: false },
  { id: "pair",     tag: "PAIR",     ko: "오르카와 아인스", pos: [0, 0, -6], detail: false },
  { id: "timeline", tag: "TIMELINE", ko: "서사 타임라인", pos: [44, 0, -34], detail: false },
  { id: "letters",  tag: "LETTERS",  ko: "편지 모아보기", pos: [-38, 0, 26], detail: false },
  { id: "ooc",      tag: "OOC",      ko: "OOC 기록",    pos: [36, 0, 30],  detail: false },
  { id: "photo",    tag: "PHOTO",    ko: "갤러리",      pos: [4, 0, 44],   detail: false },
  { id: "pair",     tag: "HULD",     ko: "기지 구역",   pos: [-10, 0, -16], detail: true },
  { id: "timeline", tag: "NULLPUNKT",ko: "영점",        pos: [30, 0, -20],  detail: true },
  { id: "letters",  tag: "POST",     ko: "우체국 골목", pos: [-28, 0, 16],  detail: true },
  { id: "photo",    tag: "STUDIO",   ko: "사진관",      pos: [14, 0, 36],   detail: true },
  { id: "about",    tag: "HOME",     ko: "녹의 방",     pos: [-54, 0, -18], detail: true },
  { id: "ooc",      tag: "NOTE",     ko: "메모장",      pos: [26, 0, 40],   detail: true },
];

const WORLD_DEFAULTS = {
  nullpunkt: { accent: "#a8c8e0", accent2: "#f2c99a", sky: "#16283e", mapTitle: "NULLPUNKT · 독일" },
  shilla:    { accent: "#d9b36c", accent2: "#33455e", sky: "#101827", mapTitle: "퇴마협회 신라 · 서울" },
  ep74:      { accent: "#f0a35e", accent2: "#4a4d52", sky: "#2a2d33", mapTitle: "나는 74화에 죽는다 · 서울" },
};

function normalizeWorld(world) {
  const id = WORLD_DEFAULTS[world?.id] ? world.id : "nullpunkt";
  const d = WORLD_DEFAULTS[id];
  const hex = (v, fb) => (typeof v === "string" && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? v : fb);
  const spots = Array.isArray(world?.spots) && world.spots.length
    ? world.spots.filter((s) => s && Array.isArray(s.pos) && s.pos.length >= 3 && s.pos.every(Number.isFinite))
        .map((s) => ({
          id: String(s.id ?? ""),
          tag: String(s.tag ?? ""),
          ko: String(s.ko ?? s.tag ?? ""),
          pos: [s.pos[0], s.pos[1] || 0, s.pos[2]],
          detail: !!s.detail,
        }))
    : DEFAULT_SPOTS;
  return {
    id,
    accent: hex(world?.accent, d.accent),
    accent2: hex(world?.accent2, d.accent2),
    sky: Array.isArray(world?.sky) ? world.sky : d.sky,
    mapTitle: typeof world?.mapTitle === "string" && world.mapTitle ? world.mapTitle : d.mapTitle,
    spots: spots.length ? spots : DEFAULT_SPOTS,
    timelineView: world?.timelineView === "personal" ? "personal" : world?.timelineView === "main74" ? "main74" : null,
  };
}

function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);

export function initCity(canvas, labelsEl, onNavigate, world) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070d);
  scene.fog = new THREE.Fog(0x05070d, 130, 280);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 520);

  // 별은 세계관이 바뀌어도 유지하고 색만 물들인다.
  const starRand = seeded(20261231);
  const starPts = [];
  for (let i = 0; i < 520; i++) starPts.push((starRand() - 0.5) * 440, 55 + starRand() * 95, (starRand() - 0.5) * 440);
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPts, 3));
  const starMat = new THREE.PointsMaterial({ color: 0x9aa3b5, size: 0.7, transparent: true, opacity: 0.7 });
  scene.add(new THREE.Points(starGeo, starMat));

  let current = null;      // 정규화된 world
  let city = null;         // 현재 도시 그룹
  let labelEls = [];
  let reportEls = []; // 지도 좌표에 고정되는 민원신고 마커
  let chars = [];          // 캐릭터 스프라이트 머티리얼 (nullpunkt 전용)
  let animators = [];      // (t, reduced) => void

  const HOME = { tx: 0, tz: 2, dist: innerWidth < innerHeight ? 150 : 108, azimuth: 0.35, polar: 0.98 };
  const state = { ...HOME };
  const goal = { ...HOME };
  let active = true, raf = 0, t = 0, dragging = false;

  // ── 세계관 빌드 ──────────────────────────────────────────────────────
  function buildWorld(w) {
    const group = new THREE.Group();
    const rand = seeded({ nullpunkt: 20261231, shilla: 741852, ep74: 740074 }[w.id]);
    const accent = new THREE.Color(w.accent);
    const accent2 = new THREE.Color(w.accent2);
    const ink = mix(w.accent, "#e8e6df", 0.72);
    const bg = new THREE.Color(Array.isArray(w.sky) ? w.sky[1] : (w.sky || "#05070d"));
    scene.background.copy(bg);
    scene.fog.color.copy(bg);
    starMat.color.copy(mix(w.accent2, "#9aa3b5", 0.55));

    const lineMat = (color, opacity = 0.85) =>
      new THREE.LineBasicMaterial({ color, transparent: true, opacity });
    const mats = {
      face: new THREE.MeshBasicMaterial({ color: w.id === "ep74" ? "#22252a" : w.id === "shilla" ? "#0e1624" : mix(w.accent, "#0a1020", 0.9) }),
      edge: lineMat(ink, 0.5),
      edgeAccent: lineMat(accent, 0.85),
      edgeAccent2: lineMat(accent2, 0.85),
      landmark: lineMat(mix(w.accent, "#ffffff", 0.25), 0.95),
      landmark2: lineMat(mix(w.accent2, "#ffffff", 0.2), 0.95),
      dim: lineMat(mix(w.accent, "#141c30", 0.55), 0.55),
      road: lineMat(mix(w.accent2, "#d8c49a", 0.4), 0.32),
      water: new THREE.MeshBasicMaterial({ color: w.id === "ep74" ? "#2b2723" : w.id === "shilla" ? "#0c1a2c" : mix(w.accent, "#0a2440", 0.72), transparent: true, opacity: 0.85 }),
      waterLine: lineMat(w.id === "ep74" ? mix(w.accent, "#f5f1e8", 0.35) : w.id === "shilla" ? "#5f7d96" : mix(w.accent, "#3f7fbf", 0.55), 0.9),
      pulse: new THREE.MeshBasicMaterial({ color: accent, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
      sealRed: lineMat("#c8452c", 0.92), // 신라 결계·도장 레드 (배경이 아닌 선/핀 포인트)
    };
    const localAnimators = [];
    const localChars = [];
    const beacons = [];
    const keepOut = []; // [x, z, r] 건물 금지 구역

    // ── 공용 헬퍼 ──
    const add = (o, parent = group) => { parent.add(o); return o; };
    function line(points, mat = mats.landmark, parent = group, dashed = false) {
      const g = new THREE.BufferGeometry().setFromPoints(points);
      const l = new THREE.Line(g, dashed
        ? new THREE.LineDashedMaterial({ color: mat.color, transparent: true, opacity: mat.opacity, dashSize: 2.2, gapSize: 1.6 })
        : mat);
      if (dashed) l.computeLineDistances();
      return add(l, parent);
    }
    const seg = (x1, y1, z1, x2, y2, z2, mat, parent) =>
      line([new THREE.Vector3(x1, y1, z1), new THREE.Vector3(x2, y2, z2)], mat, parent);
    function curveLine(pts, mat, { y = 0.35, dashed = false, parent = group } = {}) {
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, y, z)));
      return line(curve.getPoints(72), mat, parent, dashed);
    }
    function wire(geo, x, y, z, mat = mats.landmark, parent = group) {
      const o = new THREE.LineSegments(new THREE.EdgesGeometry(geo), mat);
      o.position.set(x, y, z);
      return add(o, parent);
    }
    function solid(geo, x, y, z, mat = mats.face, parent = group) {
      const o = new THREE.Mesh(geo, mat);
      o.position.set(x, y, z);
      return add(o, parent);
    }
    function flatRing(x, z, rIn, rOut, mat, y = 0.45, parent = group) {
      const o = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 48),
        new THREE.MeshBasicMaterial({ color: mat.color ?? mat, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
      o.rotation.x = -Math.PI / 2;
      o.position.set(x, y, z);
      return add(o, parent);
    }
    function circleLine(cx, cy, cz, r, mat, { parent = group, vertical = false, arc = Math.PI * 2, from = 0, segN = 72, dashed = false } = {}) {
      const pts = [];
      for (let i = 0; i <= segN; i++) {
        const a = from + (i / segN) * arc;
        pts.push(vertical
          ? new THREE.Vector3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz)
          : new THREE.Vector3(cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r));
      }
      return line(pts, mat, parent, dashed);
    }
    function ribbon(pts, width, mat = mats.water) { // 강 물길: 구간별 평면 띠
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, z1] = pts[i], [x2, z2] = pts[i + 1];
        const len = Math.hypot(x2 - x1, z2 - z1) + width * 0.6;
        const o = solid(new THREE.PlaneGeometry(len, width), (x1 + x2) / 2, 0.04, (z1 + z2) / 2, mat);
        o.rotation.x = -Math.PI / 2;
        o.rotation.z = -Math.atan2(z2 - z1, x2 - x1);
      }
      curveLine(pts, mats.waterLine, { y: 0.12 });
    }
    function beacon(x, y, z, color = accent2, r = 0.85) {
      const b = solid(new THREE.SphereGeometry(r, 12, 12),
        x, y, z, new THREE.MeshBasicMaterial({ color }));
      beacons.push(b);
      return b;
    }
    function route(pts, mat) { // 노선 + 역 링
      curveLine(pts, mat, { y: 0.35 });
      for (const [x, z] of pts) flatRing(x, z, 0.85, 1.2, mat, 0.4);
    }
    function tower(x, z, h, mat = mats.landmark) { // 범용 첨탑
      wire(new THREE.CylinderGeometry(0.35, 1.7, h, 6, 5, true), x, h / 2, z, mat);
      wire(new THREE.CylinderGeometry(2.5, 2.5, 2.1, 8, 1, true), x, h * 0.86, z, mat);
      seg(x, h, z, x, h + 4.5, z, mat);
      beacon(x, h + 4.8, z);
      keepOut.push([x, z, 9]);
    }

    // 지면 격자 + 도로
    const grid = new THREE.GridHelper(230, 58, mix(w.accent, "#2a3350", 0.45), mix(w.accent, "#141c30", 0.72));
    grid.position.y = -0.02;
    grid.material.transparent = true;
    grid.material.opacity = 0.8;
    add(grid);
    for (const [x1, z1, x2, z2] of [[-95, -6, 95, -6], [0, -80, 0, 80], [-95, 44, 95, 44], [-46, -72, -46, 72], [44, -72, 44, 72]])
      seg(x1, 0.02, z1, x2, 0.02, z2, mats.road);

    // ── 랜드마크: 세계관별 ──
    const HAN = [[-115, 30], [-58, 35], [0, 38], [58, 42], [115, 47]];
    function hanRiver() {
      ribbon(HAN, 13);
      for (const bx of [-76, -50, -24, 4, 30, 58]) { // 한강 다리
        const zc = 38 + bx * 0.07;
        seg(bx, 0.35, zc - 9, bx + 3, 0.35, zc + 9, mats.landmark2);
        seg(bx + 2.2, 0.35, zc - 9, bx + 5.2, 0.35, zc + 9, mats.landmark2);
        const arch = [];
        for (let i = 0; i <= 12; i++) { const k = i / 12; arch.push(new THREE.Vector3(bx + 1 + k * 3, 0.4 + Math.sin(k * Math.PI) * 2.6, zc - 9 + k * 18)); }
        line(arch, mats.edgeAccent);
        wire(new THREE.BoxGeometry(0.7, 5, 0.7), bx + 2.6, 2.5, zc, mats.landmark2);
      }
    }

    function buildNullpunkt() {
      // 물길: 엘베강(남동→북서), 라인강(남→북, 코블렌츠 통과), 모젤강 합류, 킬만
      const elbe = [[86, 30], [52, 2], [22, -24], [-4, -46], [-26, -64]];
      const rhine = [[-34, 82], [-46, 44], [-52, 8], [-52, -2], [-60, -38], [-68, -74]];
      const moselle = [[-96, 30], [-76, 16], [-52, -2]];
      ribbon(elbe, 6); ribbon(rhine, 7); ribbon(moselle, 4.5);
      const bay = solid(new THREE.PlaneGeometry(230, 26), 0, 0.03, -82, mats.water); // 발트해·킬만
      bay.rotation.x = -Math.PI / 2;
      curveLine([[-100, -69], [-50, -66], [0, -70], [55, -67], [100, -71]], mats.waterLine, { y: 0.12 });
      group.userData.rivers = [elbe, rhine, moselle];

      // 킬 항구 크레인 (북쪽) + 정박 화물선
      keepOut.push([-18, -60, 20]);
      for (const cx of [-34, -20, -6]) {
        const g = new THREE.Group(); g.position.set(cx, 0, -60); add(g);
        for (const [lx, lz] of [[-2.4, -2], [2.4, -2], [-2.4, 2], [2.4, 2]])
          seg(lx, 0, lz, lx * 0.55, 15, lz * 0.55, mats.landmark, g);
        seg(-1.3, 15, 0, 1.3, 15, 0, mats.landmark, g);
        seg(0, 15, 0, 0, 19, 0, mats.landmark, g);              // A프레임
        seg(0, 16.5, 2, 0, 18, -13, mats.landmark2, g);        // 붐(바다 쪽)
        seg(0, 19, 0, 0, 18, -13, mats.edgeAccent, g);         // 케이블
        seg(0, 19, 0, 0, 15.5, 6, mats.edgeAccent, g);
        seg(0, 18, -13, 0, 9, -13, mats.edgeAccent2, g);       // 호이스트
        wire(new THREE.BoxGeometry(3.4, 1.6, 2), 0, 8, -13, mats.landmark2, g); // 컨테이너
        wire(new THREE.BoxGeometry(4.6, 2.6, 4.6), 0, 13.4, 0, mats.landmark, g); // 운전실
      }
      const ship = new THREE.Group(); ship.position.set(-20, 0, -76); ship.rotation.y = 0.06; add(ship);
      wire(new THREE.BoxGeometry(34, 3.4, 5.4), 0, 1.7, 0, mats.landmark, ship);
      const bow = wire(new THREE.ConeGeometry(2.7, 7, 4), 20.4, 1.7, 0, mats.landmark, ship);
      bow.rotation.z = -Math.PI / 2; bow.scale.z = 0.62;
      for (let i = 0; i < 5; i++) wire(new THREE.BoxGeometry(4.6, 2.2, 4.4), -11 + i * 5.4, 4.6, 0, i % 2 ? mats.edgeAccent : mats.landmark2, ship);
      wire(new THREE.BoxGeometry(4, 6, 4.6), -15.5, 6.4, 0, mats.landmark, ship); // 브리지

      // 베를린: TV타워 + 브란덴부르크 문 (북동)
      tower(56, -42, 42);
      wire(new THREE.SphereGeometry(3.6, 10, 7), 56, 35, -42, mats.landmark2);
      keepOut.push([40, -32, 15]);
      const gate = new THREE.Group(); gate.position.set(40, 0, -32); gate.rotation.y = -0.35; add(gate);
      for (let i = 0; i < 6; i++) wire(new THREE.CylinderGeometry(0.75, 0.85, 11, 8, 3, true), -8 + i * 3.2, 5.5, 0, mats.landmark, gate);
      wire(new THREE.BoxGeometry(19.5, 2.3, 2.6), 0, 12.2, 0, mats.landmark2, gate);
      wire(new THREE.BoxGeometry(5.5, 1.6, 1.8), 0, 14.2, 0, mats.landmark, gate); // 콰드리가 추상
      seg(-2.4, 15, 0, 2.4, 15, 0, mats.edgeAccent, gate);

      // 코블렌츠: 라인·모젤 합류점 (서쪽 중앙)
      keepOut.push([-52, -2, 13]);
      flatRing(-52, -2, 4.6, 5.1, mats.edgeAccent, 0.3);
      wire(new THREE.CylinderGeometry(1.1, 1.8, 9, 6, 3, true), -52, 4.5, -2, mats.landmark2); // 도이체스 에크 기둥
      beacon(-52, 9.8, -2, accent, 0.6);
      for (const [hx, hz] of [[-64, -14], [-40, 10], [-66, 8]]) // 언덕 요새 실루엣
        wire(new THREE.ConeGeometry(6, 7, 7, 2, true), hx, 3.5, hz, mats.dim);

      // 뮌헨 프라우엔키르헤: 돔 2개 (남쪽)
      keepOut.push([16, 50, 16]);
      const church = new THREE.Group(); church.position.set(16, 0, 50); church.rotation.y = 0.22; add(church);
      wire(new THREE.BoxGeometry(17, 8, 9), 2, 4, 0, mats.landmark, church); // 본당
      const roof = wire(new THREE.CylinderGeometry(0.1, 5.4, 17, 3, 1, true), 2, 10.4, 0, mats.landmark2, church);
      roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI;
      for (const tz of [-3.4, 3.4]) { // 쌍둥이 탑 + 양파 돔
        wire(new THREE.CylinderGeometry(2.1, 2.5, 19, 8, 5, true), -7.5, 9.5, tz, mats.landmark, church);
        const dome = wire(new THREE.SphereGeometry(2.7, 10, 7), -7.5, 21.6, tz, mats.landmark2, church);
        dome.scale.y = 1.35;
        seg(-7.5, 25.2, tz, -7.5, 27.6, tz, mats.edgeAccent, church);
        beacon(-7.5, 27.9, tz, accent2, 0.45);
      }

      // 나디르 활주로 (남동 외곽) + 수송기 실루엣
      keepOut.push([74, 60, 24]);
      const strip = new THREE.Group(); strip.position.set(74, 0, 60); strip.rotation.y = -0.62; add(strip);
      const tarmac = solid(new THREE.PlaneGeometry(46, 8), 0, 0.05, 0,
        new THREE.MeshBasicMaterial({ color: mix(w.accent, "#0d1322", 0.8), transparent: true, opacity: 0.95 }), strip);
      tarmac.rotation.x = -Math.PI / 2;
      for (const e of [-4, 4]) seg(-23, 0.14, e, 23, 0.14, e, mats.landmark2, strip);
      for (let i = 0; i < 9; i++) seg(-20 + i * 5, 0.14, 0, -17.6 + i * 5, 0.14, 0, mats.landmark, strip); // 중심선 대시
      for (const e of [-21.5, 21.5]) for (let i = 0; i < 4; i++)
        seg(e, 0.14, -3 + i * 2, e + (e < 0 ? 2.4 : -2.4), 0.14, -3 + i * 2, mats.landmark, strip); // 스레숄드
      for (let i = 0; i < 7; i++) { beacon(-21 + i * 7, 0.5, -4.8, accent, 0.32); beacon(-21 + i * 7, 0.5, 4.8, accent, 0.32); }
      const plane = new THREE.Group(); plane.position.set(2, 2.6, 0); plane.rotation.y = Math.PI / 2; strip.add(plane);
      const fus = wire(new THREE.CylinderGeometry(1.7, 1.7, 15, 8, 4, true), 0, 0, 0, mats.landmark, plane);
      fus.rotation.x = Math.PI / 2;
      const nose = wire(new THREE.ConeGeometry(1.7, 3.6, 8), 0, 0, 9.2, mats.landmark2, plane);
      nose.rotation.x = Math.PI / 2;
      wire(new THREE.BoxGeometry(17, 0.35, 3.2), 0, 1.1, 1.2, mats.landmark, plane);   // 주익
      wire(new THREE.BoxGeometry(6.4, 0.3, 2), 0, 2.2, -7.2, mats.landmark, plane);    // 수평미익
      wire(new THREE.BoxGeometry(0.3, 3.6, 2.4), 0, 2.6, -7.2, mats.landmark2, plane); // 수직미익
      for (const ex of [-5.6, -2.6, 2.6, 5.6]) {
        const eng = wire(new THREE.CylinderGeometry(0.62, 0.62, 2.2, 6, 1, true), ex, 0.1, 2.2, mats.edgeAccent, plane);
        eng.rotation.x = Math.PI / 2;
      }

      // 나디르 → 킬 점선 항로 + 이동 비행 마커
      const airCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(74, 3, 60), new THREE.Vector3(58, 17, 22),
        new THREE.Vector3(28, 23, -14), new THREE.Vector3(-2, 17, -44),
        new THREE.Vector3(-18, 5, -60),
      ]);
      line(airCurve.getPoints(90), mats.edgeAccent, group, true);
      const marker = new THREE.Group(); add(marker);
      const mBody = wire(new THREE.ConeGeometry(1.15, 4.4, 6), 0, 0, 0, mats.landmark2, marker);
      mBody.rotation.x = Math.PI / 2;
      wire(new THREE.BoxGeometry(6.4, 0.22, 1.5), 0, 0, -0.6, mats.landmark2, marker);
      const mLight = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 10), new THREE.MeshBasicMaterial({ color: accent2 }));
      mLight.position.set(0, 0, -2.4); marker.add(mLight); beacons.push(mLight);
      localAnimators.push((tt, red) => {
        const k = red ? 0.5 : (tt * 0.045) % 1;
        const p = airCurve.getPointAt(k);
        marker.position.copy(p);
        marker.lookAt(airCurve.getPointAt(Math.min(1, k + 0.012)));
      });

      // 아테네 방향 화살표 / 항로선 (뮌헨에서 남동쪽 화면 밖으로)
      curveLine([[24, 58], [38, 70], [50, 82]], mats.edgeAccent2, { y: 0.5, dashed: true });
      const arrow = wire(new THREE.ConeGeometry(2.6, 7, 4), 54, 0.6, 86, mats.landmark2);
      arrow.rotation.x = Math.PI / 2; arrow.rotation.y = -0.72; arrow.scale.y = 1; arrow.scale.z = 0.35;
      for (const [ax, az] of [[34, 67], [43, 76]]) { // 셰브런
        seg(ax - 2.6, 0.5, az - 0.6, ax, 0.5, az + 2.2, mats.edgeAccent2);
        seg(ax, 0.5, az + 2.2, ax + 0.6, 0.5, az - 2.6, mats.edgeAccent2);
      }

      // 도시 연결 노선 (테마 색)
      route([[-18, -58], [14, -52], [40, -34], [56, -42]], mats.edgeAccent);
      route([[-52, -2], [-20, 16], [16, 46]], mats.edgeAccent2);
      route([[56, -42], [40, -2], [16, 46]], mats.edgeAccent);
      route([[-52, -2], [-34, -34], [-18, -58]], mats.edgeAccent2);
    }

    function palace(x, z, rot, scale = 1) { // 기와지붕 궁궐 축
      keepOut.push([x, z, 17 * scale]);
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; g.scale.setScalar(scale); add(g);
      wire(new THREE.BoxGeometry(26, 1.2, 20), 0, 0.6, 0, mats.dim, g); // 기단
      const hall = (hx, hz, w, d, h) => {
        wire(new THREE.BoxGeometry(w, h, d), hx, 1.2 + h / 2, hz, mats.landmark, g);
        const roof = wire(new THREE.ConeGeometry(1, 3.4, 4, 1, true), hx, 1.2 + h + 1.7, hz, mats.landmark2, g);
        roof.rotation.y = Math.PI / 4;
        roof.scale.set(w * 0.78, 1, d * 0.85); // 처마 넓은 기와지붕
        seg(hx - w * 0.34, 1.2 + h + 3.4, hz, hx + w * 0.34, 1.2 + h + 3.4, hz, mats.edgeAccent, g); // 용마루
        for (const sx of [-1, 1]) seg(hx + sx * w * 0.55, 1.2 + h + 0.4, hz - d * 0.55, hx + sx * w * 0.62, 1.2 + h + 1.5, hz - d * 0.62, mats.edgeAccent2, g); // 치켜든 처마 끝
      };
      hall(0, -4, 15, 9, 6.5);   // 정전
      hall(0, 5.5, 10, 6, 4.5);  // 편전
      hall(-9.5, 4, 6, 5, 3.6); hall(9.5, 4, 6, 5, 3.6);
      wire(new THREE.BoxGeometry(7, 5.5, 3), 0, 3.9, 11.5, mats.landmark, g); // 광화문형 문루
      const gr = wire(new THREE.ConeGeometry(1, 2.6, 4, 1, true), 0, 7.9, 11.5, mats.landmark2, g);
      gr.rotation.y = Math.PI / 4; gr.scale.set(5.6, 1, 3.2);
      seg(0, 0.25, 14, 0, 0.25, 30, mats.edgeAccent, g); // 궁궐 축선
    }

    function buildShilla() {
      hanRiver();
      // 북한산 능선 (북쪽 콘 와이어)
      keepOut.push([-10, -64, 46]);
      const peaks = [];
      for (let i = 0; i < 11; i++) {
        const x = -86 + i * 15 + (rand() - 0.5) * 5;
        const z = -66 + (rand() - 0.5) * 8;
        const h = 15 + rand() * 17;
        wire(new THREE.ConeGeometry(9 + rand() * 6, h, 7, 3, true), x, h / 2, z, i % 3 ? mats.dim : mats.edgeAccent2);
        peaks.push(new THREE.Vector3(x, h, z));
      }
      line(peaks, mats.edgeAccent2);
      palace(-30, -30, 0.08, 1.05);       // 경복궁
      palace(4, -38, -0.14, 0.88);        // 창덕궁
      route([[-30, -16], [-14, -8], [4, -24]], mats.edgeAccent2); // 궁궐 축 연결
      tower(10, -4, 34);                   // 남산타워
      wire(new THREE.ConeGeometry(13, 9, 8, 2, true), 10, 4.5, -4, mats.dim); // 남산

      // 협회 본부 타워 (동북)
      keepOut.push([44, -30, 13]);
      const hq = wire(new THREE.CylinderGeometry(4.2, 6.4, 48, 4, 7, true), 44, 24, -30, mats.landmark);
      hq.rotation.y = Math.PI / 4;
      solid(new THREE.CylinderGeometry(4.1, 6.3, 48, 4), 44, 24, -30, mats.face).rotation.y = Math.PI / 4;
      circleLine(44, 40, -30, 7.4, mats.edgeAccent);
      circleLine(44, 44, -30, 6.2, mats.edgeAccent2);
      seg(44, 48, -30, 44, 55, -30, mats.landmark);
      beacon(44, 55.6, -30, accent, 1);

      // 폐건물 (기울어진 건물, 동쪽)
      keepOut.push([58, 10, 13]);
      const ruin = new THREE.Group(); ruin.position.set(58, 0, 10); ruin.rotation.z = 0.085; ruin.rotation.y = 0.4; add(ruin);
      wire(new THREE.BoxGeometry(11, 26, 10), 0, 13, 0, mats.dim, ruin);
      solid(new THREE.BoxGeometry(10.8, 26, 9.8), 0, 13, 0, mats.face, ruin);
      for (let f = 0; f < 6; f++) for (let cxi = 0; cxi < 3; cxi++) {
        if (rand() < 0.45) continue;
        wire(new THREE.BoxGeometry(1.7, 2.2, 0.15), -3.4 + cxi * 3.4, 3.4 + f * 4, 5.05, mats.edgeAccent2, ruin);
      }
      seg(-5.5, 26, 5, 0, 19, 5.1, mats.edgeAccent, ruin);  // 균열
      seg(0, 19, 5.1, 2.6, 13, 5.1, mats.edgeAccent, ruin);
      seg(2.6, 13, 5.1, 1.2, 6, 5.1, mats.edgeAccent, ruin);
      for (let i = 0; i < 6; i++) { // 잔해
        const d = wire(new THREE.BoxGeometry(1.6 + rand() * 2, 0.9, 1.4), 50 + rand() * 16, 0.5, 2 + rand() * 16, mats.dim);
        d.rotation.y = rand() * 3;
      }

      // 신사: 토리이형 문 + 등 (서쪽)
      keepOut.push([-60, 12, 15]);
      const shrine = new THREE.Group(); shrine.position.set(-60, 0, 12); shrine.rotation.y = 0.5; add(shrine);
      for (const px of [-4.6, 4.6]) {
        const p = wire(new THREE.CylinderGeometry(0.72, 0.85, 13, 8, 3, true), px, 6.5, 0, mats.landmark, shrine);
        p.rotation.z = px < 0 ? 0.035 : -0.035;
      }
      seg(-7.6, 14.6, 0, -3.8, 13.7, 0, mats.landmark2, shrine); // 휘어진 상인방
      seg(-3.8, 13.7, 0, 3.8, 13.7, 0, mats.landmark2, shrine);
      seg(3.8, 13.7, 0, 7.6, 14.6, 0, mats.landmark2, shrine);
      seg(-6.2, 11.2, 0, 6.2, 11.2, 0, mats.landmark, shrine);
      seg(0, 11.2, 0, 0, 13.7, 0, mats.landmark, shrine);
      wire(new THREE.BoxGeometry(8, 4.6, 6), 0, 2.3, -9, mats.landmark, shrine); // 본전
      const sroof = wire(new THREE.ConeGeometry(1, 3, 4, 1, true), 0, 6.1, -9, mats.landmark2, shrine);
      sroof.rotation.y = Math.PI / 4; sroof.scale.set(6.4, 1, 5);
      for (const [lx, lz] of [[-6.4, 4.5], [6.4, 4.5], [-6.4, 10], [6.4, 10]]) { // 석등
        seg(lx, 0, lz, lx, 3.2, lz, mats.dim, shrine);
        wire(new THREE.BoxGeometry(1.5, 1.5, 1.5), lx, 4, lz, mats.landmark2, shrine);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), new THREE.MeshBasicMaterial({ color: accent2 }));
        lamp.position.set(lx, 4, lz); shrine.add(lamp); beacons.push(lamp);
      }

      // 부적/결계 원형 문양: 회전 링 + 방사선 + 부적 조각 (중앙)
      const seal = new THREE.Group(); seal.position.set(-6, 0.55, 8); add(seal);
      keepOut.push([-6, 8, 15]);
      circleLine(0, 0, 0, 27, mats.sealRed, { parent: seal });
      circleLine(0, 0, 0, 23.5, mats.edgeAccent2, { parent: seal, dashed: true });
      circleLine(0, 0, 0, 12, mats.sealRed, { parent: seal, dashed: true });
      for (let i = 0; i < 24; i++) { // 방사선
        const a = (i / 24) * Math.PI * 2;
        seg(Math.cos(a) * 12, 0, Math.sin(a) * 12, Math.cos(a) * 23.5, 0, Math.sin(a) * 23.5,
          i % 2 ? mats.dim : mats.edgeAccent2, seal);
      }
      for (let i = 0; i < 16; i++) { // 부적 조각
        const a = (i / 16) * Math.PI * 2;
        const tal = wire(new THREE.BoxGeometry(1.7, 0.14, 4.6), Math.cos(a) * 25.2, 0.15, Math.sin(a) * 25.2, mats.landmark2, seal);
        tal.rotation.y = -a + Math.PI / 2;
        seg(Math.cos(a) * 23.8, 0.25, Math.sin(a) * 23.8, Math.cos(a) * 26.6, 0.25, Math.sin(a) * 26.6, mats.sealRed, seal);
      }
      const sealInner = new THREE.Group(); sealInner.position.set(-6, 0.7, 8); add(sealInner);
      circleLine(0, 0, 0, 17.5, mats.sealRed, { parent: sealInner, arc: Math.PI * 1.55 });
      circleLine(0, 0, 0, 19.5, mats.edgeAccent2, { parent: sealInner, arc: Math.PI * 1.2, from: 2.4 });
      // 붉은 결계 펄스
      const waves = [0, 0.5].map(() => {
        const r = flatRing(-6, 8, 0.96, 1, mats.sealRed, 0.8);
        r.material = r.material.clone();
        return r;
      });
      localAnimators.push((tt, red) => {
        if (!red) { seal.rotation.y = tt * 0.07; sealInner.rotation.y = -tt * 0.11; }
        waves.forEach((r, i) => {
          const k = red ? 0.55 : (tt * 0.16 + i * 0.5) % 1;
          r.scale.setScalar(6 + k * 30);
          r.material.opacity = 0.75 * (1 - k);
        });
      });

      // ── 행정형 퇴마 구체화: 민원창구·전광판·첨성대·결계·경주 봉인·균열·연습장 ──
      // 민원신고 접수창구 건물 + 전광판 (본부 남쪽)
      keepOut.push([20, 18, 14]);
      const deskB = new THREE.Group(); deskB.position.set(20, 0, 18); deskB.rotation.y = -0.18; add(deskB);
      wire(new THREE.BoxGeometry(17, 9, 10), 0, 4.5, 0, mats.landmark, deskB);
      solid(new THREE.BoxGeometry(16.8, 9, 9.8), 0, 4.5, 0, mats.face, deskB);
      for (let i = 0; i < 4; i++) wire(new THREE.BoxGeometry(2.6, 4.6, 0.2), -6 + i * 4, 2.6, 5.05, mats.landmark2, deskB); // 접수 창구
      const board = wire(new THREE.BoxGeometry(15, 3, 0.5), 0, 11.6, 3.4, mats.edgeAccent, deskB); // 전광판
      const boardDots = [];
      for (let i = 0; i < 26; i++) boardDots.push(-6.8 + i * 0.55, 11.6 + (i % 2 ? 0.55 : -0.55), 3.72);
      const dotGeo = new THREE.BufferGeometry();
      dotGeo.setAttribute("position", new THREE.Float32BufferAttribute(boardDots, 3));
      const dotMat = new THREE.PointsMaterial({ color: accent, size: 0.85, transparent: true, opacity: 1 });
      deskB.add(new THREE.Points(dotGeo, dotMat));
      localAnimators.push((tt, red) => { dotMat.opacity = red ? 1 : 0.45 + 0.55 * Math.abs(Math.sin(tt * 3.2)); });

      // 신고 기동대 출동: 본부→민원창구→귀문 경로를 달리는 마커
      const dispatchCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(44, 1.2, -30), new THREE.Vector3(32, 1.2, -6),
        new THREE.Vector3(20, 1.2, 18), new THREE.Vector3(40, 1.2, 22),
        new THREE.Vector3(58, 1.2, 10),
      ]);
      line(dispatchCurve.getPoints(70), mats.sealRed, group, true);
      const van = new THREE.Group(); add(van);
      wire(new THREE.BoxGeometry(3.6, 1.7, 1.8), 0, 0, 0, mats.landmark2, van);
      const vanLight = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), new THREE.MeshBasicMaterial({ color: "#e4573a" }));
      vanLight.position.set(0, 1.25, 0); van.add(vanLight); beacons.push(vanLight);
      localAnimators.push((tt, red) => {
        const k = red ? 0.35 : (tt * 0.07) % 1;
        van.position.copy(dispatchCurve.getPointAt(k));
        van.lookAt(dispatchCurve.getPointAt(Math.min(1, k + 0.015)));
      });

      // 첨성대 관제탑 (동북) + 관제 좌표 핀 라인
      keepOut.push([68, -42, 12]);
      const obs = new THREE.Group(); obs.position.set(68, 0, -42); add(obs);
      wire(new THREE.CylinderGeometry(2.2, 4.6, 30, 8, 6, true), 0, 15, 0, mats.landmark, obs); // 첨성대형 병 모양
      circleLine(0, 30.5, 0, 3.4, mats.edgeAccent, { parent: obs, segN: 4, from: Math.PI / 4 }); // 정자석
      wire(new THREE.BoxGeometry(3, 3.4, 0.3), 0, 19, 3.1, mats.landmark2, obs); // 창
      beacon(68, 33.5, -42, accent2, 0.8);
      for (const [px, pz] of [[58, 10], [20, 18], [-60, 12], [-30, -30]]) { // 좌표 핀
        line([new THREE.Vector3(68, 32, -42), new THREE.Vector3(px, 1, pz)], mats.edgeAccent2, group, true);
        flatRing(px, pz, 1.5, 1.95, mats.edgeAccent2, 0.55);
        seg(px, 0.4, pz, px, 5.5, pz, mats.edgeAccent2);
      }

      // 처용국 결계 격리선: 폐건물 둘레 다각형 + 결계 기둥
      const barrierPts = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        barrierPts.push(new THREE.Vector3(58 + Math.cos(a) * 17, 0.6, 10 + Math.sin(a) * 17));
      }
      barrierPts.push(barrierPts[0].clone());
      line(barrierPts, mats.sealRed);
      line(barrierPts.map((v) => new THREE.Vector3(v.x, 7.5, v.z)), mats.edgeAccent2, group, true);
      for (const v of barrierPts.slice(0, 8)) {
        seg(v.x, 0, v.z, v.x, 7.5, v.z, mats.sealRed);
        const bl = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 10), new THREE.MeshBasicMaterial({ color: "#e4573a" }));
        bl.position.set(v.x, 7.9, v.z); add(bl); beacons.push(bl);
      }

      // 경주 봉인 지점: 남동 화면 밖 방향 점선 항로 + 봉인 링
      curveLine([[44, 30], [64, 52], [82, 74]], mats.edgeAccent, { y: 0.5, dashed: true });
      keepOut.push([84, 78, 14]);
      circleLine(84, 0.6, 78, 10, mats.sealRed, { dashed: true });
      circleLine(84, 0.7, 78, 6.5, mats.edgeAccent2, { dashed: true });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        seg(84 + Math.cos(a) * 6.5, 0.6, 78 + Math.sin(a) * 6.5, 84 + Math.cos(a) * 10, 0.6, 78 + Math.sin(a) * 10, mats.sealRed);
      }
      wire(new THREE.ConeGeometry(4.5, 9, 7, 2, true), 84, 4.5, 78, mats.dim); // 고분 실루엣

      // 중력 균열: 본부 서쪽 지면 균열 + 떠오른 파편
      keepOut.push([-16, -12, 13]);
      const crack = (x, z, ang, len, depth) => {
        if (depth <= 0 || len < 2) return;
        const nx = x + Math.cos(ang) * len, nz = z + Math.sin(ang) * len;
        seg(x, 0.35, z, nx, 0.35, nz, mats.edgeAccent);
        crack(nx, nz, ang + 0.55, len * 0.68, depth - 1);
        crack(nx, nz, ang - 0.5, len * 0.6, depth - 1);
      };
      for (let i = 0; i < 6; i++) crack(-16, -12, (i / 6) * Math.PI * 2, 8.5, 3);
      flatRing(-16, -12, 2.2, 2.7, mats.edgeAccent, 0.4);
      const shards = [];
      for (let i = 0; i < 7; i++) {
        const sh = wire(new THREE.BoxGeometry(1 + rand() * 1.6, 0.7, 1 + rand() * 1.4),
          -16 + (rand() - 0.5) * 15, 2.5 + rand() * 5, -12 + (rand() - 0.5) * 15, mats.landmark2);
        sh.rotation.set(rand(), rand() * 3, rand());
        shards.push([sh, sh.position.y, rand() * 6.28]);
      }
      localAnimators.push((tt, red) => {
        if (red) return;
        for (const [sh, baseY, ph] of shards) { sh.position.y = baseY + Math.sin(tt * 1.4 + ph) * 0.7; sh.rotation.y += 0.004; }
      });

      // 그림자 활 연습장: 과녁 3개 + 그림자 활 호
      keepOut.push([-42, 22, 15]);
      for (let i = 0; i < 3; i++) {
        const tx = -50 + i * 8, tz = 16;
        seg(tx, 0, tz, tx, 3.4, tz, mats.landmark2);
        circleLine(tx, 5.6, tz, 2.3, mats.landmark, { vertical: true });
        circleLine(tx, 5.6, tz, 1.45, mats.edgeAccent, { vertical: true });
        circleLine(tx, 5.6, tz, 0.6, mats.edgeAccent2, { vertical: true });
        seg(tx - 4.5, 5.6, tz + 9, tx, 5.6, tz, mats.dim); // 그림자 화살 궤적
      }
      const bowPts = [];
      for (let i = 0; i <= 24; i++) {
        const a = -1.15 + (i / 24) * 2.3;
        bowPts.push(new THREE.Vector3(-42 + Math.sin(a) * 6.5, 6 + Math.cos(a) * 0 - (Math.abs(a) * 2.2) + 2.6, 30 - Math.cos(a) * 2.2));
      }
      line(bowPts, mats.edgeAccent2);
      seg(bowPts[0].x, bowPts[0].y, bowPts[0].z, bowPts[24].x, bowPts[24].y, bowPts[24].z, mats.dim); // 활시위

      route([[44, -30], [10, -4], [-6, 8], [-60, 12]], mats.edgeAccent);
      route([[44, -30], [58, 10], [30, 30]], mats.edgeAccent2);
    }

    function buildEp74() {
      const personal = w.timelineView === "personal"; // 3년 전 개인챗 / 약 3년 뒤 74죽
      hanRiver();
      tower(-6, -10, 36); // 남산타워
      wire(new THREE.ConeGeometry(14, 9, 8, 2, true), -6, 4.5, -10, mats.dim);

      // 방송국 스튜디오 (서북) + 위성 안테나
      keepOut.push([-56, -32, 17]);
      const studio = new THREE.Group(); studio.position.set(-56, 0, -32); studio.rotation.y = 0.3; add(studio);
      wire(new THREE.BoxGeometry(20, 10, 13), 0, 5, 0, mats.landmark, studio);
      solid(new THREE.BoxGeometry(19.8, 10, 12.8), 0, 5, 0, mats.face, studio);
      wire(new THREE.BoxGeometry(12, 5, 9), -2, 12.5, 0, mats.landmark2, studio);
      for (let i = 0; i < 5; i++) seg(-8 + i * 4, 1.5, 6.55, -8 + i * 4, 8.5, 6.55, mats.edgeAccent, studio);
      const dish = wire(new THREE.SphereGeometry(4.6, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2.6), 6.5, 13.5, -2, mats.landmark2, studio);
      dish.rotation.x = Math.PI / 1.35; dish.rotation.z = 0.5;
      seg(6.5, 10, -2, 6.5, 13.2, -2, mats.landmark, studio);
      seg(-8, 15, 3, -8, 24, 3, mats.landmark, studio); // 안테나 마스트
      for (const ay of [18, 20.5, 23]) seg(-10.4, ay, 3, -5.6, ay, 3, mats.edgeAccent, studio);
      const onAir = circleLine(3.5, 7.5, 6.7, 2.6, mats.edgeAccent2, { parent: studio, vertical: true });
      localAnimators.push((tt, red) => { onAir.material = red || Math.sin(tt * 2.4) > -0.2 ? mats.edgeAccent2 : mats.dim; });

      // 송신탑 (동북, 격자)
      keepOut.push([52, -44, 13]);
      const mast = new THREE.Group(); mast.position.set(52, 0, -44); add(mast);
      const legAt = (h) => 5.2 * (1 - h / 52) + 0.7;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
        seg(sx * legAt(0), 0, sz * legAt(0), sx * legAt(44), 44, sz * legAt(44), mats.landmark, mast);
      for (let lv = 0; lv < 6; lv++) {
        const h1 = lv * 7.4, h2 = h1 + 7.4, a = legAt(h1), b = legAt(h2);
        for (const [sx, sz, tx, tz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
          seg(sx * a, h1, sz * a, tx * b, h2, tz * b, mats.edgeAccent, mast); // X 브레이스 한쪽
          seg(tx * a, h1, tz * a, sx * b, h2, sz * b, mats.dim, mast);
        }
        circleLine(0, h2, 0, b * 1.42, mats.edgeAccent2, { parent: mast, segN: 4, from: Math.PI / 4 });
      }
      seg(0, 44, 0, 0, 56, 0, mats.landmark, mast);
      for (const ay of [48, 51.5]) seg(-3, ay, 0, 3, ay, 0, mats.edgeAccent2, mast);
      beacon(52, 56.8, -44, accent2, 0.95);
      // 송신 전파 링
      const waves = [0, 0.5].map(() => {
        const r = circleLine(52, 52, -44, 1, mats.edgeAccent, { segN: 48 });
        r.material = mats.edgeAccent.clone();
        return r;
      });
      localAnimators.push((tt, red) => {
        waves.forEach((r, i) => {
          const k = red ? 0.5 : (tt * 0.22 + i * 0.5) % 1;
          r.scale.setScalar(3 + k * 22);
          r.material.opacity = 0.8 * (1 - k);
        });
      });

      // 원고·마감 지점: 책상 + 종이 + 스탠드 (남동, 강 북쪽)
      keepOut.push([34, 14, 15]);
      const desk = new THREE.Group(); desk.position.set(34, 0, 14); desk.rotation.y = -0.45; add(desk);
      wire(new THREE.BoxGeometry(15, 0.7, 7), 0, 4.6, 0, mats.landmark, desk); // 상판
      for (const [lx, lz] of [[-6.8, -2.9], [6.8, -2.9], [-6.8, 2.9], [6.8, 2.9]])
        seg(lx, 0, lz, lx, 4.6, lz, mats.landmark2, desk);
      for (let i = 0; i < 6; i++) { // 흩어진 원고지
        const p = wire(new THREE.BoxGeometry(3.6, 0.12, 4.8),
          -4.5 + rand() * 9, 5.05 + i * 0.09, -1.6 + rand() * 3.2,
          i % 2 ? mats.landmark2 : mats.landmark, desk);
        p.rotation.y = (rand() - 0.5) * 0.9;
        for (let ln = 0; ln < 4; ln++)
          seg(-1.3, 0.1, -1.7 + ln * 1.05, 1.3, 0.1, -1.7 + ln * 1.05, mats.dim, p);
      }
      for (let i = 0; i < 4; i++) // 쌓인 책
        wire(new THREE.BoxGeometry(4.2 - i * 0.3, 0.85, 3.1), -6, 5.4 + i * 0.9, -1.8, i % 2 ? mats.edgeAccent : mats.edgeAccent2, desk);
      seg(6.2, 4.9, -2.4, 5.2, 9.4, -1.6, mats.landmark2, desk); // 스탠드 팔
      seg(5.2, 9.4, -1.6, 3.6, 10.4, -0.8, mats.landmark2, desk);
      const shade = wire(new THREE.ConeGeometry(1.7, 2.2, 8, 1, true), 3.2, 10.2, -0.7, mats.landmark, desk);
      shade.rotation.z = 0.7;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), new THREE.MeshBasicMaterial({ color: accent2 }));
      bulb.position.set(3.4, 9.7, -0.7); desk.add(bulb); beacons.push(bulb);
      const pencil = wire(new THREE.CylinderGeometry(0.16, 0.16, 4.6, 6), 1.5, 5.25, 2.4, mats.edgeAccent2, desk);
      pencil.rotation.z = Math.PI / 2; pencil.rotation.y = 0.5;

      // 유예 링: 재심사 D-90 세그먼트 (74죽) / 되감기 링 (3년 전)
      keepOut.push([-8, 12, 20]);
      const cd = new THREE.Group(); cd.position.set(-8, 0.5, 12); add(cd);
      circleLine(0, 0, 0, 21.5, mats.dim, { parent: cd });
      circleLine(0, 0, 0, 26.5, mats.dim, { parent: cd });
      const SEG = personal ? 36 : 90;
      const LIT = personal ? 12 : 90; // 남은 유예 기간만큼 점등
      const segMats = [];
      for (let i = 0; i < SEG; i++) {
        const a = (i / SEG) * Math.PI * 2 - Math.PI / 2;
        const lit = i < LIT;
        const m = lineMat(lit ? accent : mix(w.accent, "#141c30", 0.6), lit ? 0.95 : 0.3);
        segMats.push(m);
        const s = line([new THREE.Vector3(22.4, 0, 0), new THREE.Vector3(25.6, 0, 0)], m, cd);
        s.rotation.y = -a;
      }
      localAnimators.push((tt, red) => {
        const hot = red ? LIT : Math.floor(tt * 2.2) % SEG;
        segMats.forEach((m, i) => { m.opacity = i === hot ? 1 : i < LIT ? 0.95 : 0.3; });
        if (!red) cd.rotation.y = tt * (personal ? -0.05 : 0.012); // 3년 전은 되감기 방향
      });

      // 반복 루프 링: 동심원 회전 (원고 지점 위)
      const loops = [];
      [[9, mats.edgeAccent, 0.16], [13, mats.edgeAccent2, -0.11], [17, mats.edgeAccent, 0.07]].forEach(([r, mat, sp], i) => {
        const g = new THREE.Group(); g.position.set(34, 0.6 + i * 0.25, 14); add(g);
        circleLine(0, 0, 0, r, mat, { parent: g, arc: Math.PI * 1.6, dashed: true });
        circleLine(0, 0, 0, r, mat, { parent: g, arc: Math.PI * 0.28, from: Math.PI * 1.78 });
        loops.push([g, sp]);
      });
      localAnimators.push((tt, red) => { if (!red) for (const [g, sp] of loops) g.rotation.y = tt * sp; });

      // 시계 바늘 와이어 (동쪽, 수직 시계)
      keepOut.push([64, 16, 12]);
      const clock = new THREE.Group(); clock.position.set(64, 0, 16); clock.rotation.y = -0.35; add(clock);
      seg(-3.4, 0, 0, 0, 9, 0, mats.landmark2, clock);
      seg(3.4, 0, 0, 0, 9, 0, mats.landmark2, clock);
      circleLine(0, 17, 0, 8, mats.landmark, { parent: clock, vertical: true });
      circleLine(0, 17, 0, 6.9, mats.dim, { parent: clock, vertical: true });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        seg(Math.cos(a) * 6.1, 17 + Math.sin(a) * 6.1, 0, Math.cos(a) * 6.9, 17 + Math.sin(a) * 6.9, 0,
          i === 0 ? mats.edgeAccent2 : mats.landmark2, clock); // 자정 자리 강조
      }
      const hourHand = line([new THREE.Vector3(0, 0, 0.2), new THREE.Vector3(0, 4.2, 0.2)], mats.landmark, clock);
      hourHand.position.set(0, 17, 0);
      const minHand = line([new THREE.Vector3(0, 0, 0.3), new THREE.Vector3(0, 6.2, 0.3)], mats.edgeAccent2, clock);
      minHand.position.set(0, 17, 0);
      const secHand = line([new THREE.Vector3(0, -1.6, 0.4), new THREE.Vector3(0, 6.6, 0.4)], mats.edgeAccent, clock);
      secHand.position.set(0, 17, 0);
      beacon(64, 17, 16.6, accent, 0.55);
      localAnimators.push((tt, red) => {
        const base = red ? 0 : tt;
        const dir = personal ? 1 : -1; // 3년 전: 시계가 되감아진다
        hourHand.rotation.z = -((11.9 / 12) * Math.PI * 2) + dir * base * 0.02;
        minHand.rotation.z = -((58 / 60) * Math.PI * 2) + dir * base * 0.24;
        secHand.rotation.z = dir * base * 1.4;
      });


      // ── 센티넬·가이드 센터 구체화: 게이트·붕괴 게이트·센터·회복실·출력 바 ──
      // 활성 게이트 마커 다수 (312개 중 지도 표시분)
      const gateRand = seeded(312074);
      const gateRings = [];
      for (let i = 0; i < 64; i++) {
        const gx = (gateRand() - 0.5) * 190, gz = (gateRand() - 0.5) * 160;
        if (Math.abs(gz - (38 + gx * 0.07)) < 10) continue; // 한강 제외
        const r = 1.1 + gateRand() * 1.8;
        const ring = circleLine(gx, 2.2 + gateRand() * 3.5, gz, r,
          gateRand() < 0.22 ? mats.edgeAccent2 : mats.edgeAccent, { vertical: true, segN: 28 });
        ring.rotation.y = gateRand() * Math.PI;
        gateRings.push([ring, gateRand() * 6.28]);
      }
      localAnimators.push((tt, red) => {
        if (red) return;
        for (const [ring, ph] of gateRings) ring.rotation.z = Math.sin(tt * 0.9 + ph) * 0.35;
      });

      // 붕괴 게이트: 뒤틀린 대형 링 + 균열선 (동남, 74죽 시점)
      if (!personal) {
      keepOut.push([56, 22, 17]);
      const collapsed = new THREE.Group(); collapsed.position.set(56, 10, 22); collapsed.rotation.y = -0.5; add(collapsed);
      const cPts = [];
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const rr = 9.5 * (1 + Math.sin(a * 3) * 0.16 + Math.cos(a * 5) * 0.08);
        cPts.push(new THREE.Vector3(Math.cos(a) * rr, Math.sin(a) * rr, Math.sin(a * 2) * 1.4));
      }
      line(cPts, mats.edgeAccent2, collapsed);
      line(cPts.map((v) => v.clone().multiplyScalar(0.72)), mats.edgeAccent, collapsed, true);
      for (let i = 0; i < 7; i++) { // 붕괴 균열 방사선
        const a = (i / 7) * Math.PI * 2 + 0.4;
        seg(Math.cos(a) * 9, Math.sin(a) * 9, 0, Math.cos(a) * 14.5, Math.sin(a) * 14.5, 0, mats.edgeAccent2, collapsed);
      }
      const warn = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 12), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
      warn.position.set(56, 21.5, 22); add(warn);
      localAnimators.push((tt, red) => {
        collapsed.rotation.z = red ? 0.12 : Math.sin(tt * 0.7) * 0.14;
        warn.scale.setScalar(red ? 1 : (Math.sin(tt * 4.2) > 0 ? 1.35 : 0.55)); // 붉은 경고 점멸
      });
      flatRing(56, 22, 13.5, 14.1, mats.edgeAccent2, 0.5); // 격리 구역선
      }

      // 센터 본관 + 회복실 붉은 경고등 (중앙 북쪽)
      keepOut.push([16, -30, 17]);
      const center = new THREE.Group(); center.position.set(16, 0, -30); center.rotation.y = 0.12; add(center);
      wire(new THREE.BoxGeometry(24, 30, 14), 0, 15, 0, mats.landmark, center);
      solid(new THREE.BoxGeometry(23.8, 30, 13.8), 0, 15, 0, mats.face, center);
      wire(new THREE.BoxGeometry(14, 8, 10), 0, 34, 0, mats.landmark2, center);
      for (let f = 0; f < 6; f++) for (let cxi = 0; cxi < 6; cxi++) {
        if (rand() < 0.4) continue;
        wire(new THREE.BoxGeometry(2, 2.6, 0.15), -9.5 + cxi * 3.8, 4 + f * 4.6, 7.05,
          f === 2 && cxi > 3 ? mats.edgeAccent2 : mats.edgeAccent, center); // 회복실 층은 호박색 창
      }
      const recLight = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 12), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
      recLight.position.set(7.6, 13.2, 7.6); center.add(recLight);
      localAnimators.push((tt, red) => { recLight.scale.setScalar(red ? 1 : (Math.sin(tt * 3.4) > 0.2 ? 1.4 : 0.5)); });
      seg(16, 38, -30, 16, 45, -30, mats.landmark);
      beacon(16, 45.8, -30, accent, 0.85);
      circleLine(16, 26, -30, 15.5, mats.edgeAccent, { dashed: true }); // 센터 관제 링

      // 출력 비교 바: 전담 가이드 49 vs S급 한도윤 97 (서남, 74죽 시점)
      if (!personal) {
      keepOut.push([-52, 14, 14]);
      const barBase = new THREE.Group(); barBase.position.set(-52, 0, 14); barBase.rotation.y = 0.35; add(barBase);
      wire(new THREE.BoxGeometry(16, 0.8, 7), 0, 0.4, 0, mats.landmark2, barBase);
      const bar49 = wire(new THREE.BoxGeometry(3.6, 49 * 0.22, 3.6), -4, 0.8 + 49 * 0.11, 0, mats.edgeAccent, barBase);
      solid(new THREE.BoxGeometry(3.5, 49 * 0.22, 3.5), -4, 0.8 + 49 * 0.11, 0, mats.face, barBase);
      const bar97 = wire(new THREE.BoxGeometry(3.6, 97 * 0.22, 3.6), 4, 0.8 + 97 * 0.11, 0, mats.edgeAccent2, barBase);
      solid(new THREE.BoxGeometry(3.5, 97 * 0.22, 3.5), 4, 0.8 + 97 * 0.11, 0, mats.face, barBase);
      beacon(-56, 0.8 + 49 * 0.22 + 1, 14, accent, 0.55);
      beacon(-48, 0.8 + 97 * 0.22 + 1, 14, accent2, 0.7);
      seg(-56, 0.8 + 49 * 0.22, 14, -48, 0.8 + 49 * 0.22, 14, mats.dim); // 49 기준선
      }

      // 새벽 수영장: 레인 풀 (서쪽)
      keepOut.push([-70, -6, 15]);
      const pool = new THREE.Group(); pool.position.set(-70, 0, -6); pool.rotation.y = 0.2; add(pool);
      const poolWater = solid(new THREE.PlaneGeometry(20, 9), 0, 0.25, 0, mats.water, pool);
      poolWater.rotation.x = -Math.PI / 2;
      wire(new THREE.BoxGeometry(21, 0.9, 10), 0, 0.45, 0, mats.landmark, pool);
      for (let i = 0; i < 5; i++) seg(-10, 0.35, -3.6 + i * 1.8, 10, 0.35, -3.6 + i * 1.8, mats.edgeAccent, pool); // 레인
      for (const px of [-9.5, 9.5]) { seg(px, 0.9, -4.5, px, 5.2, -4.5, mats.landmark2, pool); seg(px, 0.9, 4.5, px, 5.2, 4.5, mats.landmark2, pool); }
      seg(-9.5, 5.2, -4.5, 9.5, 5.2, -4.5, mats.edgeAccent2, pool); // 배영 깃발줄
      seg(-9.5, 5.2, 4.5, 9.5, 5.2, 4.5, mats.edgeAccent2, pool);


      if (personal) {
        // 제0팀 사무실 밤: 책상·억제제·그을린 소매의 불꽃 (3년 전)
        keepOut.push([0, -18, 16]);
        const office = new THREE.Group(); office.position.set(0, 0, -18); office.rotation.y = 0.15; add(office);
        wire(new THREE.BoxGeometry(22, 12, 14), 0, 6, 0, mats.landmark, office);
        solid(new THREE.BoxGeometry(21.8, 12, 13.8), 0, 6, 0, mats.face, office);
        for (let f = 0; f < 3; f++) for (let cxi = 0; cxi < 6; cxi++)
          wire(new THREE.BoxGeometry(2.2, 2.4, 0.15), -8.5 + cxi * 3.4, 3 + f * 3.6, 7.05,
            f === 1 && cxi > 2 ? mats.edgeAccent2 : mats.edgeAccent, office); // 밤 사무실 불빛
        wire(new THREE.BoxGeometry(10, 0.7, 4.5), 0, 13.2, 3, mats.landmark2, office); // 책상 상판
        const syringe = wire(new THREE.CylinderGeometry(0.35, 0.35, 5.5, 8), -2.5, 14.2, 3, mats.edgeAccent, office);
        syringe.rotation.z = Math.PI / 2.3; // 억제제 주사기
        seg(-4.6, 15.2, 3, -6.4, 16.4, 3, mats.landmark, office); // 바늘
        const flame = wire(new THREE.ConeGeometry(2.1, 6.5, 9, 3, true), 4.2, 16.8, 3, mats.edgeAccent2, office);
        const flameCore = wire(new THREE.ConeGeometry(1.1, 4.2, 8, 2, true), 4.2, 15.9, 3, mats.edgeAccent, office);
        localAnimators.push((tt, red) => { // 그을린 소매의 잔불
          const k = red ? 1 : 1 + Math.sin(tt * 5.2) * 0.14;
          flame.scale.set(k, 1 + Math.sin(tt * 6.1) * 0.1, k);
          flameCore.rotation.y = red ? 0 : tt * 1.8;
        });
        beacon(0, 21, -18, accent2, 0.8);
      }
      route([[-56, -32], [-6, -10], [34, 14]], mats.edgeAccent);
      route([[52, -44], [20, -16], [-8, 12], [34, 14]], mats.edgeAccent2);
      route([[-56, -32], [-30, 8], [-8, 12]], mats.edgeAccent2);
    }

    ({ nullpunkt: buildNullpunkt, shilla: buildShilla, ep74: buildEp74 })[w.id]();

    // ── 건물 절차 생성 ──
    const distToSeg = (px, pz, [x1, z1], [x2, z2]) => {
      const dx = x2 - x1, dz = z2 - z1;
      const k = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(px - (x1 + k * dx), pz - (z1 + k * dz));
    };
    const inWater = (x, z) => {
      if (w.id === "nullpunkt") {
        if (z < -66) return true;
        return (group.userData.rivers || []).some((path) =>
          path.some((p, i) => i < path.length - 1 && distToSeg(x, z, p, path[i + 1]) < 5.5));
      }
      return Math.abs(z - (38 + x * 0.07)) < 9.5; // 한강
    };
    const winPts = [];
    let placed = 0;
    for (let i = 0; i < 900 && placed < 320; i++) {
      const x = (rand() - 0.5) * 196, z = (rand() - 0.5) * 166;
      if (inWater(x, z)) continue;
      if (Math.abs(z + 6) < 4.5 || Math.abs(x) < 4.5 || Math.abs(z - 44) < 4) continue; // 도로
      if (keepOut.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr)) continue;
      if (w.spots.some((sp) => Math.hypot(x - sp.pos[0], z - sp.pos[2]) < 10)) continue;
      const bw = 3 + rand() * 6, bd = 3 + rand() * 6;
      const centerBoost = Math.max(0, 1 - Math.hypot(x, z) / 95);
      const h = (2.5 + rand() * 7 + centerBoost * rand() * 17) * (w.id === "shilla" ? 0.82 : 1);
      const geo = new THREE.BoxGeometry(bw, h, bd);
      solid(geo, x, h / 2, z);
      const r = rand();
      wire(geo, x, h / 2, z, r < 0.16 ? mats.edgeAccent : r < 0.28 ? mats.edgeAccent2 : mats.edge);
      if (w.id === "shilla" && rand() < 0.24) { // 기와지붕 얹은 저층 건물
        const roof = wire(new THREE.ConeGeometry(1, 2.2, 4, 1, true), x, h + 1.1, z, mats.edgeAccent2);
        roof.rotation.y = Math.PI / 4;
        roof.scale.set(bw * 0.74, 1, bd * 0.74);
      } else if (w.id === "ep74" && rand() < 0.14) { // 옥상 안테나
        seg(x, h, z, x, h + 3.4, z, mats.edgeAccent);
        seg(x - 1.1, h + 2.6, z, x + 1.1, h + 2.6, z, mats.edgeAccent);
      } else if (w.id === "nullpunkt" && rand() < 0.12) { // 박공지붕
        const roof = wire(new THREE.CylinderGeometry(0.1, bw * 0.62, bd, 3, 1, true), x, h + bw * 0.3, z, mats.edgeAccent2);
        roof.rotation.x = Math.PI / 2;
      }
      for (let k = 0; k < h * 0.7; k++)
        if (rand() < 0.55) winPts.push(x + (rand() - 0.5) * bw, 1 + rand() * Math.max(0.5, h - 1.5), z + bd / 2 + 0.03);
      placed++;
    }
    const winGeo = new THREE.BufferGeometry();
    winGeo.setAttribute("position", new THREE.Float32BufferAttribute(winPts, 3));
    add(new THREE.Points(winGeo, new THREE.PointsMaterial({
      color: mix(w.accent2, "#d8c49a", 0.45), size: 0.55, transparent: true, opacity: 0.85,
    })));

    // 지점 펄스 링 (테마 색)
    const pulses = w.spots.filter((sp) => !sp.detail).map((sp) => {
      const ring = flatRing(sp.pos[0], sp.pos[2], 2.6, 2.95, mats.pulse, 0.45);
      ring.material = mats.pulse.clone();
      return ring;
    });
    localAnimators.push((tt, red) => {
      pulses.forEach((r, i) => {
        if (red) { r.scale.setScalar(1); r.material.opacity = 0.65; return; }
        const k = (tt * 0.55 + i * 0.17) % 1;
        r.scale.setScalar(1 + k * 1.6);
        r.material.opacity = 0.85 * (1 - k);
      });
      beacons.forEach((b, i) => b.scale.setScalar(red ? 1 : 1 + Math.sin(tt * 2.2 + i * 1.3) * 0.18));
    });

    // 캐릭터 스프라이트: nullpunkt에서만 기존 정본 자산 표시
    if (w.id === "nullpunkt") {
      const fadedTexture = (file) => {
        const c = document.createElement("canvas"); c.width = c.height = 512;
        const tex = new THREE.CanvasTexture(c);
        const img = new Image();
        img.onload = () => {
          if (group.userData.disposed) { tex.dispose(); return; }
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
        ["assets/sd-current-avatar-v1.webp", -4, -14, 8],
        ["assets/ld-face-favorite-v1.webp", 5, -16, 10],
        ["assets/sd-source-01.webp", -44, -24, 6],
      ]) {
        const mat = new THREE.SpriteMaterial({ map: fadedTexture(file), transparent: true, opacity: 0 });
        const sp = new THREE.Sprite(mat);
        sp.position.set(x, s / 2, z);
        sp.scale.set(s * 0.8, s, 1);
        add(sp);
        localChars.push(mat);
      }
    }

    return { group, chars: localChars, animators: localAnimators };
  }

  function disposeGroup(group) {
    group.userData.disposed = true;
    group.traverse((o) => {
      o.geometry?.dispose?.();
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) { m.map?.dispose?.(); m.dispose?.(); }
    });
  }

  // ── 라벨 DOM ──
  function buildLabels(w) {
    labelsEl.replaceChildren();
    labelEls = w.spots.map((spot) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "map-label" + (spot.detail ? " detail" : "");
      b.dataset.id = spot.id;
      const tag = document.createElement("span"); tag.className = "tag"; tag.textContent = spot.tag;
      const ko = document.createElement("span"); ko.className = "ko"; ko.textContent = spot.ko;
      b.append(tag, ko);
      b.setAttribute("aria-label", `${spot.ko}로 이동`);
      let tapStart = null;
      b.addEventListener("pointerdown", (e) => {
        tapStart = { x: e.clientX, y: e.clientY, id: e.pointerId };
        e.stopPropagation();
      });
      b.addEventListener("pointerup", (e) => {
        e.stopPropagation();
        if (!tapStart || tapStart.id !== e.pointerId) return;
        const moved = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
        tapStart = null;
        if (moved <= 12) onNavigate(spot.id);
      });
      b.addEventListener("pointercancel", () => { tapStart = null; });
      b.addEventListener("click", (e) => { e.stopPropagation(); if (e.detail === 0) onNavigate(spot.id); });
      labelsEl.appendChild(b);
      return { spot, el: b, v: new THREE.Vector3(spot.pos[0], spot.pos[1] > 0 ? spot.pos[1] : spot.detail ? 5 : 7, spot.pos[2]) };
    });
    for (const r of reportEls) labelsEl.appendChild(r.el);
  }

  // 민원신고 핀은 화면 좌표가 아니라 지도 좌표(x,z)에 고정한다.
  // 카메라가 움직여도 라벨과 같은 투영을 거쳐 지점 위에 남는다.
  function setReportMarkers(markers = []) {
    const prev = new Map(reportEls.map((r) => [r.id, r]));
    reportEls = markers.map((m) => {
      const old = prev.get(m.id);
      const el = old?.el || document.createElement("i");
      el.className = `report-pin sev-${m.severity || "normal"} st-${m.status || "received"}`;
      el.title = m.title || "";
      if (!el.parentNode) labelsEl.appendChild(el);
      return { id: m.id, el, v: new THREE.Vector3(m.x, 0.7, m.z) };
    });
    const keep = new Set(reportEls.map((r) => r.el));
    for (const r of prev.values()) if (!keep.has(r.el)) r.el.remove();
    projectLabels();
  }

  function setWorld(nextWorld) {
    current = normalizeWorld(nextWorld);
    if (city) { scene.remove(city); disposeGroup(city); }
    const built = buildWorld(current);
    city = built.group;
    chars = built.chars;
    animators = built.animators;
    scene.add(city);
    reportEls = [];
    buildLabels(current);
    canvas.dataset.world = current.id;
    canvas.setAttribute("aria-label", current.mapTitle);
    Object.assign(state, HOME); // 카메라 홈으로 즉시 리셋
    Object.assign(goal, HOME);
    applyCamera();
    renderer.render(scene, camera);
    projectLabels();
    return { id: current.id, mapTitle: current.mapTitle };
  }

  // ── 카메라 / 렌더 ──
  function applyCamera() {
    const sp = Math.sin(state.polar), cp = Math.cos(state.polar);
    camera.position.set(
      state.tx + state.dist * sp * Math.sin(state.azimuth),
      state.dist * cp,
      state.tz + state.dist * sp * Math.cos(state.azimuth),
    );
    camera.lookAt(state.tx, 2, state.tz);
    document.body.classList.toggle("zoomed", state.dist < 62);
    const charOpacity = current?.id === "nullpunkt"
      ? THREE.MathUtils.clamp((72 - state.dist) / 34, 0, 0.96) : 0;
    for (const m of chars) m.opacity = charOpacity;
  }
  // 라벨은 지도 좌표에 투영한다. 모바일에서도 마찬가지다.
  // 좁은 화면에서는 핵심 라벨을 우선 배치하고, 겹치면 밀어내며,
  // 상세 라벨은 핵심과 겹칠 때만 축소(숨김)한다. 화면 밖 잘림은
  // 좌표를 화면 안으로 클램프해 막는다.
  function projectLabels() {
    const wpx = canvas.clientWidth, hpx = canvas.clientHeight;
    const mobile = innerWidth <= 760;
    const detailFade = mobile
      ? Math.max(0.82, THREE.MathUtils.clamp((68 - state.dist) / 16, 0, 1))
      : THREE.MathUtils.clamp((68 - state.dist) / 16, 0, 1);
    const items = [];
    for (const item of labelEls) {
      const { spot, el, v } = item;
      const p = v.clone().project(camera);
      const outside = p.x < -1.15 || p.x > 1.15 || p.y < -1.15 || p.y > 1.15;
      // 모바일 핵심 라벨은 투영이 화면 밖이어도 숨기지 않고 안으로 클램프한다.
      const behind = p.z > 1 || (outside && (!mobile || spot.detail));
      el.style.display = behind ? "none" : "";
      if (behind) continue;
      if (!item.w) { item.w = el.offsetWidth || 84; item.h = el.offsetHeight || 44; }
      items.push({
        ...item,
        x: ((p.x + 1) / 2) * wpx,
        y: ((1 - p.y) / 2) * hpx,
      });
      if (spot.detail) {
        el.style.opacity = String(detailFade);
        el.style.pointerEvents = detailFade > 0.35 ? "" : "none";
      } else {
        el.style.opacity = "";
        el.style.pointerEvents = "";
      }
    }
    if (mobile && items.length) {
      const top = 66, bottom = hpx - 92;
      const clampItem = (it) => {
        it.x = Math.min(wpx - it.w / 2 - 4, Math.max(it.w / 2 + 4, it.x));
        it.y = Math.min(bottom, Math.max(top + it.h, it.y));
      };
      // 서브창·제목·줌 버튼 영역은 장애물로 취급한다.
      const obstacles = [];
      for (const sel of ["#live-feed", "#digital-clock", ".home-hint", ".zoomctl"]) {
        const node = document.querySelector(sel);
        if (!node || node.hidden) continue;
        const r = node.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) obstacles.push(r);
      }
      const box = (it) => ({ l: it.x - it.w / 2, r: it.x + it.w / 2, t: it.y - it.h, b: it.y });
      const overlap = (a, b, pad = 3) =>
        a.l < b.r + pad && a.r > b.l - pad && a.t < b.b + pad && a.b > b.t - pad;
      const ordered = [...items.filter((i) => !i.spot.detail), ...items.filter((i) => i.spot.detail)];
      const placed = [];
      for (const it of ordered) {
        clampItem(it);
        const hitsAny = (x, y) => {
          const b = box({ ...it, x, y });
          return placed.some((o) => overlap(b, box(o))) ||
            obstacles.some((r) => overlap(b, { l: r.left, r: r.right, t: r.top, b: r.bottom }, 2));
        };
        if (hitsAny(it.x, it.y)) {
          // 원래 위치에서 가까운 순서로 후보를 탐색해 겹치지 않는 곳에 둔다.
          const cands = [];
          for (let dy = -6; dy <= 6; dy++) for (let dx = -4; dx <= 4; dx++) {
            if (!dx && !dy) continue;
            cands.push([dx * (it.w * 0.62 + 6), dy * (it.h + 5)]);
          }
          cands.sort((a, b) => (a[0] * a[0] + a[1] * a[1] * 1.6) - (b[0] * b[0] + b[1] * b[1] * 1.6));
          const ox = it.x, oy = it.y;
          for (const [dx, dy] of cands) {
            it.x = ox + dx; it.y = oy + dy; clampItem(it);
            if (!hitsAny(it.x, it.y)) break;
          }
        }
        const stillHit = placed.some((o) => overlap(box(it), box(o)));
        if (stillHit && it.spot.detail) {
          it.el.style.opacity = "0";
          it.el.style.pointerEvents = "none";
        } else {
          placed.push(it);
        }
      }
    }
    for (const it of items) {
      it.el.style.left = it.x + "px";
      it.el.style.top = it.y + "px";
    }
    for (const { el, v } of reportEls) {
      const p = v.clone().project(camera);
      const behind = p.z > 1 || p.x < -1.08 || p.x > 1.08 || p.y < -1.08 || p.y > 1.08;
      el.style.display = behind ? "none" : "";
      if (behind) continue;
      el.style.left = ((p.x + 1) / 2) * wpx + "px";
      el.style.top = ((1 - p.y) / 2) * hpx + "px";
    }
  }
  function resize() {
    const wpx = canvas.clientWidth || innerWidth, hpx = canvas.clientHeight || innerHeight;
    renderer.setSize(wpx, hpx, false);
    camera.aspect = wpx / hpx;
    camera.updateProjectionMatrix();
    for (const item of labelEls) { item.w = 0; item.h = 0; }
  }
  addEventListener("resize", resize);

  function frame() {
    if (!active) return;
    raf = requestAnimationFrame(frame);
    t += 0.008;
    if (!reduced && !dragging) goal.azimuth += 0.00035; // 아주 느린 드리프트
    const k = reduced ? 1 : 0.09;
    for (const key of ["tx", "tz", "dist", "azimuth", "polar"]) state[key] += (goal[key] - state[key]) * k;
    for (const fn of animators) fn(t, reduced);
    applyCamera();
    renderer.render(scene, camera);
    projectLabels();
  }

  // 입력: 드래그 이동 / 휠·핀치 확대축소
  let lastX = 0, lastY = 0;
  const pointers = new Map();
  let pinchDist = 0;
  function setDist(d) { goal.dist = THREE.MathUtils.clamp(d, 26, 155); }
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
      if (pinchDist > 0 && d > 0) setDist(goal.dist * (pinchDist / d));
      pinchDist = d;
      return;
    }
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    const scale = goal.dist / 620;
    const sin = Math.sin(goal.azimuth), cos = Math.cos(goal.azimuth);
    goal.tx = THREE.MathUtils.clamp(goal.tx - (dx * cos - dy * sin) * scale, -95, 95);
    goal.tz = THREE.MathUtils.clamp(goal.tz - (-dx * sin - dy * cos) * scale, -80, 85);
  });
  const endPointer = (e) => { pointers.delete(e.pointerId); if (!pointers.size) dragging = false; pinchDist = 0; };
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    setDist(goal.dist * (e.deltaY > 0 ? 1.11 : 0.9));
  }, { passive: false });

  resize();
  setWorld(world);
  frame();

  return {
    zoomIn: () => setDist(goal.dist * 0.78),
    zoomOut: () => setDist(goal.dist * 1.28),
    reset: () => Object.assign(goal, HOME),
    setWorld,
    setReportMarkers,
    setActive(v) {
      active = v;
      if (v) { resize(); cancelAnimationFrame(raf); frame(); }
      else cancelAnimationFrame(raf);
    },
    // 검증용 상태 노출
    _state: () => ({
      ...state,
      goalDist: goal.dist,
      zoomed: document.body.classList.contains("zoomed"),
      world: current?.id,
      mapTitle: current?.mapTitle,
      labelCount: labelEls.length,
    }),
  };
}
