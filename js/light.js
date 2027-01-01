// v20 — 재질 반응 빛: 포인터 스페큘러 스프링 + WebGL 오로라 굴절
// 원칙(halfxai/dariosolenne 레퍼런스): 빛은 색을 바꾸지 않고 재질에서 반사된다.
// 프레넬 림, 작은 스페큘러, 유리 굴절, 스프링 물리. reduced-motion이면 정지.
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── 1) 포인터 스페큘러: 스프링 보간으로 따라오는 빛 ── */
const SEL = ".world-card,.lock-notif,.pl-device,.letter-card,.pair-card,.pl-row,.lb-card,.pl-info,.glass-tabbar";
const springs = new Map();
let rafId = 0;
function tick() {
  rafId = 0;
  let active = false;
  for (const [el, s] of springs) {
    s.x += (s.tx - s.x) * 0.16; s.y += (s.ty - s.y) * 0.16;
    s.g += (s.tg - s.g) * 0.12;
    el.style.setProperty("--mx", (s.x * 100).toFixed(2) + "%");
    el.style.setProperty("--my", (s.y * 100).toFixed(2) + "%");
    el.style.setProperty("--glow", s.g.toFixed(3));
    el.style.setProperty("--sheen", (Math.atan2(s.y - .5, s.x - .5) * 180 / Math.PI + 90).toFixed(1) + "deg");
    if (Math.abs(s.tx - s.x) > .001 || Math.abs(s.ty - s.y) > .001 || Math.abs(s.tg - s.g) > .01) active = true;
    else if (s.tg === 0) springs.delete(el);
  }
  if (active && !reduced) rafId = requestAnimationFrame(tick);
}
function wake() { if (!rafId && !reduced) rafId = requestAnimationFrame(tick); }
document.addEventListener("pointermove", (e) => {
  if (reduced) return;
  const el = e.target.closest?.(SEL);
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  let s = springs.get(el);
  if (!s) { s = { x: .5, y: .5, g: 0, tx: .5, ty: .5, tg: 0 }; springs.set(el, s); }
  s.tx = (e.clientX - r.left) / r.width;
  s.ty = (e.clientY - r.top) / r.height;
  s.tg = 1;
  el.classList.add("lit");
  wake();
}, { passive: true });
document.addEventListener("pointerout", (e) => {
  const el = e.target.closest?.(SEL);
  if (!el || el.contains(e.relatedTarget)) return;
  const s = springs.get(el);
  if (s) { s.tg = 0; wake(); }
  setTimeout(() => { if (!springs.get(el)?.tg) el.classList.remove("lit"); }, 450);
}, { passive: true });

/* ── 2) WebGL 셰이더: 잠금·세계관 선택 배경의 오로라 굴절 ──
   기존 그라데이션 색(인디고→새벽 금) 위에서 빛의 띠만 흐른다. 색감 유지. */
function aurora(host) {
  if (!host || reduced) return;
  const canvas = document.createElement("canvas");
  canvas.className = "aurora-gl";
  canvas.setAttribute("aria-hidden", "true");
  host.prepend(canvas);
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) { canvas.remove(); return; }
  const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const fs = `precision mediump float;
    uniform vec2 uRes; uniform float uTime; uniform vec2 uPtr;
    float wave(vec2 uv,float t,float f,float ph){
      return sin(uv.x*f+ph+t*.22+sin(uv.y*3.1-t*.16)*1.4)*.5+.5;
    }
    void main(){
      vec2 uv=gl_FragCoord.xy/uRes;
      float t=uTime;
      vec2 d=uv-uPtr; float pull=exp(-dot(d,d)*6.)*.06;
      vec2 q=uv+vec2(pull,-pull*.6);
      float band1=pow(wave(q,t,4.2,0.),3.)*smoothstep(1.05,.25,uv.y);
      float band2=pow(wave(q,t,2.6,2.4),4.)*smoothstep(-.1,.75,uv.y)*smoothstep(1.15,.55,uv.y);
      float band3=pow(wave(q,t,6.5,4.8),5.)*.6;
      vec3 gold=vec3(.82,.86,.92); vec3 ice=vec3(.42,.56,.71); vec3 deep=vec3(.00,.22,.35);
      vec3 col=gold*band1*.34+ice*band2*.30+deep*band3*.42;
      float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*.028;
      float a=clamp(band1*.34+band2*.30+band3*.36,0.,.62);
      gl_FragColor=vec4(col+grain,a);
    }`;
  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, "uRes");
  const uTime = gl.getUniformLocation(prog, "uTime");
  const uPtr = gl.getUniformLocation(prog, "uPtr");
  let ptr = [.5, .62], tPtr = [.5, .62], running = false, visible = true;
  function resize() {
    const r = host.getBoundingClientRect();
    const scale = Math.min(1, 720 / Math.max(1, r.width)); // 저해상도 렌더, CSS로 확대 = 부드러운 굴절
    canvas.width = Math.max(2, r.width * scale);
    canvas.height = Math.max(2, r.height * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  resize();
  addEventListener("resize", resize, { passive: true });
  host.addEventListener("pointermove", (e) => {
    const r = host.getBoundingClientRect();
    tPtr = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
  }, { passive: true });
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { threshold: 0 }).observe(host);
  const t0 = performance.now();
  function frame(now) {
    if (!visible || document.hidden || host.hidden) { running = false; return; }
    ptr[0] += (tPtr[0] - ptr[0]) * .05; ptr[1] += (tPtr[1] - ptr[1]) * .05;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, (now - t0) / 1000);
    gl.uniform2f(uPtr, ptr[0], ptr[1]);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(frame);
  }
  function start() { if (!running) { running = true; requestAnimationFrame(frame); } }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  new MutationObserver(() => { if (!host.hidden) { resize(); start(); } })
    .observe(host, { attributes: true, attributeFilter: ["hidden"] });
  start();
}
aurora(document.getElementById("lockscreen"));
aurora(document.getElementById("world-select"));
