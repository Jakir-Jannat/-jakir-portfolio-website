/* A 3D room. You sit in the chair at the desk; the camera looks over your shoulder.
   Click an object and the camera moves to it; the real page appears on the screen. */
import * as THREE from '/-jakir-portfolio-website/-jakir-portfolio-website/vendor/three.module.js';

(async function main() {
  const canvas = $('#gl'), panel = $('#panel'), frame = $('#frame'), body = document.body, tip = $('#tip');
  const isMobile = () => matchMedia('(max-aspect-ratio: 1/1), (max-width: 760px)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  let current = null, gateOpen = false, mode = 'overview', lampOn = false, hovered = null, ptr = { x: 0, y: 0 };

  const FALLBACK = { projects: '/-jakir-portfolio-website/projects/', research: '/-jakir-portfolio-website/research/', about: '/-jakir-portfolio-website/about/', blog: '/-jakir-portfolio-website/blog/', contact: '/-jakir-portfolio-website/contact/' };
  window.__open = (n) => { location.href = FALLBACK[n] || '/-jakir-portfolio-website/about/'; };
  /* ---------- renderer ---------- */
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { body.classList.add('nogl', 'ready'); body.classList.remove('loading'); return wireChrome(); }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isMobile() ? 1.25 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.45;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07080b); scene.fog = new THREE.FogExp2(0x07080b, 0.1);
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 40);

  /* ---------- data ---------- */
  const safe = (p, d = []) => api(p).catch(() => d);
  const [profile, projects, research, experience, education, posts, wallItems] = await Promise.all([safe('profile', {}), safe('projects'), safe('research'), safe('experience'), safe('education'), safe('posts'), safe('wall')]);
  const typed = String(profile.typed || '').split('|').map((s) => s.trim()).filter(Boolean);
  $('#who').textContent = profile.name || 'Portfolio';
  $('#menuHi').textContent = typed[0] ? `> ${typed[0]}` : '';
  try { await Promise.race([document.fonts.load('20px "IBM Plex Mono"'), wait(900)]); } catch {}

  /* ---------- helpers ---------- */
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.7, metalness: o.m ?? 0, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1 });
  const box = (w, h, d, mat, x = 0, y = 0, z = 0, parent = scene) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); parent.add(m); return m; };
  const cyl = (rt, rb, h, mat, x = 0, y = 0, z = 0, parent = scene, seg = 28) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); parent.add(m); return m; };
  const sph = (r, mat, x = 0, y = 0, z = 0, parent = scene, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m; };
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, g, t }; };
  const MONO = '"IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace', SANS = '"IBM Plex Sans", system-ui, "Segoe UI", sans-serif';
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const fit = (g, text, maxW) => { let t = String(text); if (g.measureText(t).width <= maxW) return t; while (t.length > 1 && g.measureText(t + '…').width > maxW) t = t.slice(0, -1); return t + '…'; };
  const wrap = (g, text, maxW) => { const out = []; let line = ''; for (const w of String(text).split(/\s+/)) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; };
  const glowTex = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }).t;
  const glow = (color, w, h, x, y, z, op = 0.4) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.set(w, h, 1); s.position.set(x, y, z); scene.add(s); return s; };
  const limb = (a, b, r, mat, parent) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, a.distanceTo(b) - 2 * r), 6, 14), mat); m.userData.len = a.distanceTo(b); parent.add(m); setLimb(m, a, b); return m; };
  function setLimb(m, a, b) { m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); m.scale.y = a.distanceTo(b) / m.userData.len; }
  const blob = (x, z, w, d, op = 0.55, y = 0.003) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: glowTex, color: 0x000000, transparent: true, opacity: op, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m); return m; };

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0x4a6078, 0x14161a, 1.5));
  const cyanLight = new THREE.PointLight(0x5fe0e6, 3.2, 6, 2); cyanLight.position.set(0, 1.35, -0.2); scene.add(cyanLight);
  const fill = new THREE.PointLight(0x9db4d8, 9, 10, 2); fill.position.set(1.8, 2.3, 2.6); scene.add(fill);
  const key = new THREE.DirectionalLight(0x9db4d8, 0.9); key.position.set(2, 3, 3); scene.add(key);
  const warmA = new THREE.PointLight(0xffc27a, 2.4, 6, 2); warmA.position.set(1.3, 2.4, -1.0); scene.add(warmA);
  const warmB = new THREE.PointLight(0xffc27a, 1.8, 6, 2); warmB.position.set(-1.0, 2.4, -1.0); scene.add(warmB);
  const moon = new THREE.DirectionalLight(0x6a8cd0, 0.55); moon.position.set(-3, 3, -0.5); scene.add(moon);
  const lampSpot = new THREE.SpotLight(0xffc680, 0, 5, 0.7, 0.5, 1.6); lampSpot.position.set(1.22, 1.5, -0.55); lampSpot.target.position.set(0.7, 0.78, -0.4); scene.add(lampSpot, lampSpot.target);

  /* ---------- room ---------- */
  const wallMat = std(0x232932, { r: 0.95 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), std(0x1a1d23, { r: 0.45, m: 0.1 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(9, 4), wallMat); back.position.set(0, 2, -1.45); scene.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(9, 4), wallMat); left.rotation.y = Math.PI / 2; left.position.set(-3.3, 2, 1.5); scene.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(9, 4), wallMat); right.rotation.y = -Math.PI / 2; right.position.set(3.3, 2, 1.5); scene.add(right);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48), std(0x1d2a35, { r: 1 })); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.3, 1, 1); rug.position.set(0, 0.004, 0.1); scene.add(rug);

  // window with a night sky
  const winTex = canvasTex(512, 600, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#04060c'); sky.addColorStop(0.7, '#0d1624'); sky.addColorStop(1, '#1b2a3e'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(230,238,250,${0.3 + Math.random() * 0.7})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h * 0.62, 0.6 + Math.random() * 1.5, 0, 6.3); g.fill(); }
    const m = g.createRadialGradient(370, 130, 6, 370, 130, 90); m.addColorStop(0, 'rgba(255,252,235,.55)'); m.addColorStop(1, 'rgba(255,252,235,0)'); g.fillStyle = m; g.fillRect(250, 10, 240, 240);
    g.fillStyle = '#f2efe2'; g.beginPath(); g.arc(370, 130, 34, 0, 6.3); g.fill(); g.fillStyle = '#0a111c'; g.globalAlpha = 0.16; g.beginPath(); g.arc(384, 122, 32, 0, 6.3); g.fill(); g.globalAlpha = 1;
    g.fillStyle = '#070b12'; for (let x = 0, bw; x < w; x += bw) { bw = 34 + Math.random() * 50; const bh = 120 + Math.random() * 190; g.fillRect(x, h - bh, bw - 4, bh); g.fillStyle = '#070b12'; }
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,217,138,${0.3 + Math.random() * 0.7})`; g.fillRect(Math.random() * w, h - 20 - Math.random() * 270, 3, 4); }
  }).t;
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.5), new THREE.MeshBasicMaterial({ map: winTex, fog: false })); win.position.set(-1.95, 1.55, -1.43); scene.add(win);
  const frameMat = std(0x0c0e12, { r: 0.6 });
  box(1.42, 0.07, 0.08, frameMat, -1.95, 2.32, -1.4); box(1.42, 0.07, 0.08, frameMat, -1.95, 0.78, -1.4); box(0.07, 1.6, 0.08, frameMat, -2.63, 1.55, -1.4); box(0.07, 1.6, 0.08, frameMat, -1.27, 1.55, -1.4);
  box(0.04, 1.5, 0.05, frameMat, -1.95, 1.55, -1.4); box(1.3, 0.04, 0.05, frameMat, -1.95, 1.55, -1.4); box(1.5, 0.05, 0.2, frameMat, -1.95, 0.75, -1.33);

  // string lights
  const curve = new THREE.CatmullRomCurve3([V(-2.9, 2.72, -1.4), V(-1.6, 2.38, -1.4), V(-0.3, 2.62, -1.4), V(1.0, 2.3, -1.4), V(2.9, 2.55, -1.4)]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.004, 5), std(0x23272d)));
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe3a6, fog: false }), bulbs = [];
  for (let i = 0; i <= 28; i++) { const p = curve.getPoint(i / 28); const b = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), bulbMat); b.position.copy(p).add(V(0, -0.03, 0.01)); scene.add(b); const g = glow(0xffc878, 0.32, 0.32, p.x, p.y - 0.03, p.z + 0.03, 0.35); bulbs.push(g); }

  /* ---------- desk ---------- */
  const deskMat = std(0x1d2128, { r: 0.45, m: 0.15 }), darkMat = std(0x14171c, { r: 0.6, m: 0.3 }), plastic = std(0x1a1d22, { r: 0.5 });
  box(2.2, 0.05, 0.9, deskMat, 0, 0.75, -0.6);
  box(0.05, 0.73, 0.82, darkMat, -1.05, 0.365, -0.6); box(0.05, 0.73, 0.82, darkMat, 1.05, 0.365, -0.6); box(2.05, 0.3, 0.03, darkMat, 0, 0.58, -1.0);
  const deskEdge = box(2.2, 0.006, 0.01, new THREE.MeshBasicMaterial({ color: 0x5fe0e6 }), 0, 0.728, -0.145); // LED under the front edge
  const ledBack = box(1.8, 0.012, 0.02, new THREE.MeshBasicMaterial({ color: 0x5fe0e6 }), 0, 0.79, -1.02);
  glow(0x5fe0e6, 3.2, 1.3, 0, 1.2, -1.2, 0.3); glow(0x5fe0e6, 2.4, 0.5, 0, 0.8, -0.95, 0.35); glow(0x5fe0e6, 2.6, 1.0, 0, 0.02, -0.2, 0.22).rotation.x = 0;
  blob(0, -0.3, 2.6, 1.4, 0.5); blob(0.15, 0.2, 1.1, 1.1, 0.6);

  // PC tower with glowing fans
  const tower = box(0.22, 0.46, 0.46, std(0x111419, { r: 0.4, m: 0.4 }), 0.82, 0.25, -0.62);
  const fans = [0.3, 0.12].map((y, i) => { const f = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 8, 30), new THREE.MeshBasicMaterial({ color: 0x5fe0e6 })); f.position.set(0.82, y + 0.1, -0.385); scene.add(f); for (let k = 0; k < 3; k++) { const bl = box(0.015, 0.11, 0.004, new THREE.MeshBasicMaterial({ color: 0x3aa8ae }), 0, 0, 0, f); bl.rotation.z = k * 2.09; } return f; });
  glow(0x5fe0e6, 0.6, 0.6, 0.82, 0.25, -0.34, 0.5);

  // main monitor
  const scrMainState = { n: 0, blink: true }, mainLines = [['$ ', 'whoami'], ['> ', profile.name || ''], ['$ ', 'ls projects/'], ['  ', projects.slice(0, 3).map((p) => String(p.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 14) + '/').join(' ') || '(empty)'], ['$ ', 'cat focus.txt'], ['> ', typed[0] || profile.title || '']];
  const mainCv = canvasTex(1024, 576, () => {});
  function drawMain() {
    const g = mainCv.g, W = 1024, H = 576; g.fillStyle = '#05080b'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#0b1014'; g.fillRect(0, 0, W, 48); [24, 48, 72].forEach((x) => { g.fillStyle = '#2a323a'; g.beginPath(); g.arc(x, 24, 7, 0, 6.3); g.fill(); });
    g.fillStyle = '#6f7c86'; g.font = `22px ${MONO}`; g.fillText('~/projects — jakir@desk', 104, 31);
    g.font = `25px ${MONO}`; let remaining = scrMainState.n, y = 100, lastX = 34, lastY = 100;
    for (const [p, t] of mainLines) {
      const rows = wrap(g, t, 380 - g.measureText(p).width);
      g.fillStyle = '#6f7c86'; g.fillText(p, 34, y);
      rows.forEach((row, i) => { const show = row.slice(0, Math.max(0, remaining)); g.fillStyle = p.trim() === '$' ? '#cfe3ea' : '#86f0cf'; g.fillText(show, 34 + g.measureText(p).width, y); lastX = 34 + g.measureText(p).width + g.measureText(show).width; lastY = y; remaining -= row.length + 1; y += 38; });
      if (remaining < 0) break;
    }
    if (scrMainState.blink) { g.fillStyle = '#5fe0e6'; g.fillRect(lastX + 3, lastY - 22, 13, 27); }
    if (scrMainState.n > 20) projects.slice(0, 3).forEach((p, i) => {
      const y0 = 84 + i * 152; g.fillStyle = 'rgba(95,224,230,.05)'; rr(g, 470, y0, 530, 132, 12); g.fill(); g.strokeStyle = '#16303a'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#dff7f8'; g.font = `600 27px ${SANS}`; g.fillText(fit(g, p.title, 490), 492, y0 + 52);
      g.fillStyle = '#6f8794'; g.font = `21px ${MONO}`; g.fillText(fit(g, String(p.tech || '').split(',').slice(0, 3).join(' · '), 490), 492, y0 + 94);
    });
    mainCv.t.needsUpdate = true;
  }
  drawMain();
  const glass = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });
  const bezelMat = std(0x0b0c0e, { r: 0.4, m: 0.3 });
  const monitor = new THREE.Group(); scene.add(monitor);
  box(1.0, 0.58, 0.04, bezelMat, 0, 1.37, -0.88, monitor);
  const scrMain = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.5175), glass(mainCv.t)); scrMain.position.set(0, 1.37, -0.858); monitor.add(scrMain);
  box(0.06, 0.28, 0.035, bezelMat, 0, 0.93, -0.9, monitor); box(0.34, 0.016, 0.2, bezelMat, 0, 0.783, -0.88, monitor);
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.07), new THREE.MeshBasicMaterial({ color: 0x5fe0e6, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false })); scan.position.set(0, 1.37, -0.855); monitor.add(scan);

  // side monitor (research and CV)
  const sideCv = canvasTex(512, 880, (g, W, H) => {
    g.fillStyle = '#05080b'; g.fillRect(0, 0, W, H); g.fillStyle = '#0b1014'; g.fillRect(0, 0, W, 48); [24, 48, 72].forEach((x) => { g.fillStyle = '#2a323a'; g.beginPath(); g.arc(x, 24, 7, 0, 6.3); g.fill(); });
    g.fillStyle = '#6f7c86'; g.font = `22px ${MONO}`; g.fillText('cv.pdf', 104, 31);
    let y = 98; const head = (t) => { g.fillStyle = '#5fe0e6'; g.font = `600 21px ${MONO}`; g.fillText(t.toUpperCase(), 30, y); y += 36; };
    const line = (t) => { g.fillStyle = '#cfe3ea'; g.font = `500 25px ${SANS}`; wrap(g, t, 450).slice(0, 2).forEach((l) => { g.fillText(l, 30, y); y += 33; }); y += 8; };
    if (education.length) { head('Education'); education.slice(0, 2).forEach((e) => line(e.degree)); y += 10; }
    const pubs = research.filter((r) => r.kind === 'publication' || r.kind === 'ongoing').slice(0, 2); if (pubs.length) { head('Research'); pubs.forEach((r) => line(stripMd(r.title))); y += 10; }
    if (experience.length) { head('Experience'); experience.slice(0, 3).forEach((x) => line(x.role)); }
  });
  const side = new THREE.Group(); side.position.set(1.0, 0, -0.8); side.rotation.y = -0.22; scene.add(side);
  box(0.36, 0.62, 0.035, bezelMat, 0, 1.22, 0, side);
  const scrSide = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.55), glass(sideCv.t)); scrSide.position.set(0, 1.22, 0.019); side.add(scrSide);
  box(0.05, 0.4, 0.03, bezelMat, 0, 0.98, -0.02, side); box(0.24, 0.014, 0.16, bezelMat, 0, 0.782, 0, side);

  // keyboard, mouse
  const kbTex = canvasTex(512, 160, (g, W, H) => { g.fillStyle = '#12151a'; g.fillRect(0, 0, W, H); g.fillStyle = '#242a32'; for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) { rr(g, 12 + c * 33, 12 + r * 28, 29, 24, 4); g.fill(); } }).t;
  box(0.46, 0.02, 0.15, new THREE.MeshStandardMaterial({ map: kbTex, roughness: 0.5 }), 0, 0.787, -0.28);
  const kbGlow = box(0.48, 0.006, 0.17, new THREE.MeshBasicMaterial({ color: 0x5fe0e6 }), 0, 0.778, -0.28);
  box(0.055, 0.026, 0.09, plastic, 0.4, 0.79, -0.28); glow(0x5fe0e6, 0.9, 0.3, 0, 0.8, -0.28, 0.35);

  // notebook (blog)
  const notebook = new THREE.Group(); notebook.position.set(-0.72, 0.8, -0.36); notebook.rotation.y = 0.18; scene.add(notebook);
  box(0.26, 0.035, 0.19, std(0x232830, { r: 0.6 }), 0, 0, 0, notebook); box(0.015, 0.037, 0.19, new THREE.MeshBasicMaterial({ color: 0x5fe0e6 }), -0.123, 0, 0, notebook);
  box(0.23, 0.02, 0.17, std(0xcfd2cc, { r: 0.9 }), 0.01, 0.0, 0, notebook).scale.set(1, 0.4, 1);
  cyl(0.004, 0.004, 0.16, std(0xd7dde3, { r: 0.3, m: 0.5 }), 0.03, 0.026, 0.03, notebook).rotation.z = Math.PI / 2;
  blob(-0.72, -0.36, 0.36, 0.28, 0.55, 0.776).rotation.x = -Math.PI / 2;

  // mug with steam, plant
  const mug = new THREE.Group(); mug.position.set(-1.0, 0.8, -0.5); scene.add(mug);
  cyl(0.04, 0.036, 0.09, std(0x2a2f37, { r: 0.5 }), 0, 0.03, 0, mug); const handle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 8, 16, Math.PI), std(0x2a2f37)); handle.position.set(0.04, 0.03, 0); handle.rotation.z = -Math.PI / 2; mug.add(handle);
  const steam = [0, 1, 2].map((i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xdde6f0, transparent: true, opacity: 0, depthWrite: false })); s.scale.set(0.06, 0.06, 1); mug.add(s); return s; });
  const pot = cyl(0.05, 0.04, 0.08, std(0x23272e, { r: 0.7 }), -1.0, 0.82, -0.92); 
  [[-0.2, 0.2], [0.25, 0.1], [0, -0.15], [-0.1, 0.35], [0.12, -0.3]].forEach(([rz, rx], i) => { const l = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.22, 6), std(i % 2 ? 0x1f4a2c : 0x17321f, { r: 0.8 })); l.position.set(-1.0 + rz * 0.12, 0.97, -0.92 + rx * 0.12); l.rotation.set(rx, 0, -rz); scene.add(l); });

  // phone (contact)
  const phoneTex = canvasTex(128, 256, (g, W, H) => { const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0f3338'); bg.addColorStop(1, '#071113'); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = '#5fe0e6'; g.lineWidth = 5; g.strokeRect(30, 90, 68, 48); g.beginPath(); g.moveTo(30, 94); g.lineTo(64, 120); g.lineTo(98, 94); g.stroke(); g.fillStyle = '#ff6b6b'; g.beginPath(); g.arc(98, 90, 10, 0, 6.3); g.fill(); }).t;
  const phone = new THREE.Group(); phone.position.set(0.6, 0.795, -0.42); phone.rotation.set(-0.12, -0.3, 0); scene.add(phone);
  box(0.075, 0.01, 0.15, std(0x15181d, { r: 0.4, m: 0.4 }), 0, 0, 0, phone);
  const pscr = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.135), glass(phoneTex)); pscr.rotation.x = -Math.PI / 2; pscr.position.y = 0.0056; phone.add(pscr); glow(0x5fe0e6, 0.22, 0.22, 0.6, 0.83, -0.42, 0.4);

  // sticky note (CV link)
  const stickyTex = canvasTex(128, 128, (g) => { g.fillStyle = '#d8d29a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#2a2a22'; g.font = `700 54px ${MONO}`; g.fillText('CV', 18, 66); g.font = `500 17px ${MONO}`; g.fillText('open pdf', 18, 96); }).t;
  const sticky = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.075), new THREE.MeshBasicMaterial({ map: stickyTex })); sticky.position.set(0.41, 1.6, -0.855); sticky.rotation.z = -0.1; scene.add(sticky);

  // lamp
  const lamp = new THREE.Group(); lamp.position.set(1.5, 0.775, -0.62); scene.add(lamp);
  const lampMat = std(0x2a2f37, { r: 0.4, m: 0.5 });
  cyl(0.07, 0.08, 0.025, lampMat, 0, 0.012, 0, lamp); limb(V(0, 0.02, 0), V(-0.12, 0.42, 0), 0.01, lampMat, lamp); limb(V(-0.12, 0.42, 0), V(-0.3, 0.7, 0.06), 0.01, lampMat, lamp);
  const lampHead = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.12, 20, 1, true), std(0x2d323a, { r: 0.4, m: 0.5 })); lampHead.material.side = THREE.DoubleSide; lampHead.position.set(-0.32, 0.7, 0.07); lampHead.rotation.set(0.5, 0, 0.9); lamp.add(lampHead);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), std(0x3a3f47, { r: 0.4 })); lampBulb.position.set(-0.34, 0.675, 0.075); lamp.add(lampBulb);
  const lampGlow = glow(0xffc680, 0.5, 0.5, 1.16, 1.45, -0.55, 0); lampSpot.position.set(1.16, 1.45, -0.55);

  /* ---------- the wall (about): your photos, videos, projects, posts and notes ---------- */
  const photos = new THREE.Group(); scene.add(photos);
  const KIND = { photo: 'photo', video: 'video', project: 'project', blog: 'blog', link: 'link', note: 'note' };
  const isFile = (u) => /\.(mp4|webm)(\?|#|$)/i.test(u || ''), ytOf = (u) => /youtu/.test(u || '');
  let wall = wallItems.slice(0, 9);
  if (!wall.length) wall = [...typed.slice(0, 4).map((t, i) => ({ id: 'auto' + i, kind: 'note', title: t })), { id: 'autoP', kind: 'photo', title: 'me', image: profile.photo || '' }];
  const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
  const polas = [], itemBoxes = {};
  const noteTex = (text) => canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#0f1519'; c.fillRect(0, 0, W, H); c.fillStyle = '#9fe9ec'; c.font = `500 25px ${MONO}`; c.textAlign = 'center'; const rows = wrap(c, text, 210).slice(0, 6); rows.forEach((l, k) => c.fillText(l, 128, 128 - (rows.length - 1) * 17 + k * 34)); }).t;
  const chipTex = (label) => canvasTex(160, 44, (c, W, H) => { c.fillStyle = 'rgba(8,10,12,.85)'; rr(c, 2, 2, W - 4, H - 4, 20); c.fill(); c.fillStyle = '#cffbfd'; c.font = `500 22px ${MONO}`; c.textAlign = 'center'; c.fillText(label, W / 2, 30); }).t;
  const playTex = canvasTex(128, 128, (c) => { c.fillStyle = 'rgba(8,10,12,.72)'; c.beginPath(); c.arc(64, 64, 56, 0, 6.3); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(50, 36); c.lineTo(50, 92); c.lineTo(94, 64); c.fill(); }).t;
  function posterFromVideo(url, apply) {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    const done = () => { try { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); const s = Math.min(v.videoWidth, v.videoHeight) || 256; g.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; apply(t); } catch {} };
    v.addEventListener('loadeddata', () => { v.currentTime = 0.1; }); v.addEventListener('seeked', done, { once: true });
  }
  const n = wall.length, spacing = Math.min(0.075, 0.44 / Math.max(1, n - 1)), pscale = n > 6 ? 0.88 : 1;
  wall.forEach((w, i) => {
    const u = 0.655 + (i - (n - 1) / 2) * spacing, p = curve.getPoint(Math.max(0.05, Math.min(0.99, u))), g = new THREE.Group();
    g.position.set(p.x, p.y - 0.17 * pscale, -1.385); g.scale.setScalar(pscale); g.rotation.z = [-0.07, 0.05, -0.03, 0.07, -0.05, 0.04, -0.06, 0.03, -0.04][i % 9]; photos.add(g);
    const card = canvasTex(256, 300, (c) => { c.fillStyle = '#d9dbd6'; c.fillRect(0, 0, 256, 300); c.fillStyle = '#2b2f33'; c.font = 'italic 24px Georgia, serif'; c.textAlign = 'center'; c.fillText(fit(c, w.title || '', 226), 128, 284); }).t;
    box(0.2, 0.235, 0.012, new THREE.MeshStandardMaterial({ map: card, roughness: 0.9 }), 0, 0, 0, g);
    const vid = w.video || (isFile(w.link) ? w.link : '');
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), new THREE.MeshBasicMaterial({ map: noteTex(w.title || '·') })); ph.position.set(0, 0.025, 0.0075); g.add(ph);
    const apply = (t) => { ph.material = new THREE.MeshBasicMaterial({ map: t }); };
    if (w.image) loader.load(w.image, (t) => { t.colorSpace = THREE.SRGBColorSpace; apply(t); }, undefined, () => {});
    else if (vid) posterFromVideo(vid, apply);
    const chip = new THREE.Mesh(new THREE.PlaneGeometry(0.056, 0.0154), new THREE.MeshBasicMaterial({ map: chipTex(KIND[w.kind] || 'item'), transparent: true })); chip.position.set(-0.047, 0.095, 0.009); g.add(chip);
    if (vid || ytOf(w.link)) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.06), new THREE.MeshBasicMaterial({ map: playTex, transparent: true })); pl.position.set(0, 0.025, 0.009); g.add(pl); }
    cyl(0.006, 0.006, 0.03, std(0x4a4f57), 0, 0.125, 0.01, g).rotation.x = Math.PI / 2;
    const bb = new THREE.Box3(); g.updateWorldMatrix(true, true); bb.setFromObject(g); bb.expandByScalar(0.01); const helper = new THREE.Box3Helper(bb, 0x5fe0e6); helper.visible = false; scene.add(helper);
    itemBoxes[w.id] = { helper, w }; polas.push({ g, id: w.id, s: pscale, base: pscale });
    g.traverse((m) => { if (m.isMesh) m.userData.item = w.id; });
  });

  /* ---------- chair ---------- */
  const chair = new THREE.Group(); chair.position.set(0, 0, 0.15); scene.add(chair);
  const cm = std(0x1b1e24, { r: 0.55, m: 0.2 }), trim = new THREE.MeshBasicMaterial({ color: 0x2a8f95 });
  cyl(0.04, 0.05, 0.1, cm, 0, 0.14, 0, chair);
  for (let i = 0; i < 5; i++) { const a = i * (Math.PI * 2 / 5), leg = box(0.34, 0.03, 0.05, cm, Math.cos(a) * 0.17, 0.1, Math.sin(a) * 0.17, chair); leg.rotation.y = -a; const w = sph(0.03, std(0x0c0d0f, { r: 0.4 }), Math.cos(a) * 0.33, 0.04, Math.sin(a) * 0.33, chair); }
  cyl(0.03, 0.03, 0.3, std(0x3a3f47, { r: 0.3, m: 0.8 }), 0, 0.3, 0, chair);
  box(0.52, 0.08, 0.5, cm, 0, 0.5, 0, chair); box(0.5, 0.025, 0.48, std(0x23272e, { r: 0.8 }), 0, 0.548, 0, chair);
  const back2 = box(0.5, 0.46, 0.08, cm, 0, 0.8, 0.26, chair); back2.rotation.x = 0.1; const stripe = box(0.06, 0.36, 0.012, trim, 0, 0.8, 0.3, chair); stripe.rotation.x = 0.1;
  [-1, 1].forEach((s) => { box(0.06, 0.04, 0.3, cm, s * 0.3, 0.74, 0.0, chair); box(0.04, 0.2, 0.05, cm, s * 0.3, 0.64, 0.1, chair); });

  /* ---------- you, sitting in the chair ---------- */
  const skin = std(0xb98262, { r: 0.65 }), hair = std(0x1b1612, { r: 0.85 }), jacket = std(0x2c323d, { r: 0.8 }), collar = std(0xaec8e6, { r: 0.8 }), pants = std(0x22262e, { r: 0.9 }), shoe = std(0x0b0b0d, { r: 0.5 });
  const meBody = new THREE.Group(); chair.add(meBody);
  const meArms = new THREE.Group(); chair.add(meArms);
  box(0.36, 0.15, 0.24, pants, 0, 0.6, 0.04, meBody);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.3, 8, 18), jacket); torso.scale.set(1.2, 1, 0.74); torso.position.set(0, 0.86, 0.08); torso.rotation.x = -0.06; meBody.add(torso);
  [-1, 1].forEach((s) => {
    sph(0.085, jacket, s * 0.215, 1.0, 0.07, meBody);
    limb(V(s * 0.1, 0.6, 0.0), V(s * 0.1, 0.6, -0.36), 0.075, pants, meBody); limb(V(s * 0.1, 0.6, -0.36), V(s * 0.1, 0.12, -0.4), 0.06, pants, meBody);
    box(0.1, 0.07, 0.24, shoe, s * 0.1, 0.045, -0.46, meBody);
  });
  cyl(0.05, 0.055, 0.1, skin, 0, 1.115, 0.075, meBody); cyl(0.064, 0.064, 0.03, collar, 0, 1.075, 0.075, meBody);
  const headG = new THREE.Group(); headG.position.set(0, 1.235, 0.075); meBody.add(headG);
  sph(0.112, skin, 0, 0, 0, headG, 1, 1.12, 1.06); sph(0.12, hair, 0, 0.012, 0.014, headG, 1, 1.08, 1.04);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.124, 28, 18, 0, Math.PI * 2, 0, 1.75), hair); hairCap.position.set(0, 0.02, 0.012); hairCap.scale.set(1, 1.1, 1.05); headG.add(hairCap);
  [-1, 1].forEach((s) => sph(0.022, skin, s * 0.115, -0.005, 0, headG, 0.6, 1, 0.8));
  sph(0.1, hair, 0, -0.045, -0.035, headG, 1, 0.65, 0.85); sph(0.016, skin, 0, -0.01, -0.118, headG);
  // arms stay visible even when the body is hidden (first person)
  const upL = [], foreL = [], hands = [];
  [-1, 1].forEach((s, i) => {
    sph(0.085, jacket, s * 0.215, 1.0, 0.07, meArms);
    const sh = V(s * 0.215, 1.0, 0.07), el = V(s * 0.235, 0.78, -0.1), hd = V(s * 0.09, 0.808, -0.41);
    upL.push(limb(sh, el, 0.062, jacket, meArms)); foreL.push({ m: limb(el, hd, 0.052, jacket, meArms), el, hd, s });
    hands.push(sph(0.04, skin, hd.x, hd.y, hd.z, meArms, 1, 0.7, 1.3));
  });
  blob(0, 0.15, 0.9, 0.9, 0.7);

  /* ---------- atmosphere: dust in the screen light ---------- */
  const N = 160, dust = new Float32Array(N * 3); for (let i = 0; i < N; i++) { dust[i * 3] = (Math.random() - 0.5) * 3.2; dust[i * 3 + 1] = 0.9 + Math.random() * 1.4; dust[i * 3 + 2] = -1 + Math.random() * 2.4; }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0x9fe9ec, map: glowTex, size: 0.02, transparent: true, opacity: 0.33, depthWrite: false, blending: THREE.AdditiveBlending })));

  /* ---------- hotspots ---------- */
  const hot = [], boxes = {}, LABEL = { projects: 'Projects', research: 'Research & experience', about: 'About me', blog: 'Notebook (blog)', contact: 'Contact', cv: 'CV (PDF)', lamp: 'Lamp' };
  const reg = (obj, sec) => { const bb = new THREE.Box3(); obj.updateWorldMatrix(true, true); obj.traverse((m) => { if (m.isMesh) { m.userData.sec = sec; if (!hot.includes(m)) hot.push(m); bb.expandByObject(m); } }); bb.expandByScalar(0.012); const h = new THREE.Box3Helper(bb, 0x5fe0e6); h.visible = false; scene.add(h); boxes[sec] = { box: bb, helper: h }; };
  reg(monitor, 'projects'); reg(side, 'research'); reg(photos, 'about'); reg(notebook, 'blog'); reg(phone, 'contact'); reg(sticky, 'cv'); reg(lamp, 'lamp');
  const screens = { projects: scrMain, research: scrSide };

  /* ---------- camera ---------- */
  const mobile0 = isMobile();
  const OVER = () => (isMobile() ? { pos: V(0.4, 1.8, 3.0), target: V(0.05, 1.15, -0.5), fov: 62 } : { pos: V(1.1, 1.75, 2.15), target: V(0.0, 1.25, -0.5), fov: 50 });
  const FP = () => ({ pos: V(0, 1.31, 0.16), target: V(0, 1.15, -0.9), fov: isMobile() ? 70 : 62 });
  const home = () => (mode === 'fp' ? FP() : OVER());
  const cur = { pos: V(0.5, 2.4, 3.6), target: V(0.05, 1.0, -0.5), fov: 50 };
  let tween = null, focusing = false;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function goto(pose, ms = 1100) {
    return new Promise((res) => {
      if (reduced || !ms) { cur.pos.copy(pose.pos); cur.target.copy(pose.target); cur.fov = pose.fov ?? camera.fov; tween = null; return res(); }
      tween = { t0: performance.now(), ms, from: { pos: cur.pos.clone(), target: cur.target.clone(), fov: cur.fov }, to: { pos: pose.pos.clone(), target: pose.target.clone(), fov: pose.fov ?? cur.fov }, res };
    });
  }
  function facing(center, normal, w, h, fill) {
    const fov = THREE.MathUtils.degToRad(50), a = camera.aspect, d = Math.max((h / 2) / Math.tan(fov / 2) / fill, (w / 2) / (Math.tan(fov / 2) * a) / fill);
    return { pos: center.clone().addScaledVector(normal, d), target: center.clone(), fov: 50 };
  }
  const center = (o) => new THREE.Box3().setFromObject(o).getCenter(V(0, 0, 0));
  const POSES = {
    projects: () => facing(center(scrMain), V(0, 0, 1), 0.92, 0.52, 0.9),
    research: () => { const c = center(scrSide), n = V(Math.sin(side.rotation.y), 0, Math.cos(side.rotation.y)); return facing(c, n, 0.4, 0.58, 0.82); },
    about: () => { const bb = boxes.about.box, c = bb.getCenter(V(0, 0, 0)); return facing(c, V(0, 0, 1), bb.max.x - bb.min.x + 0.2, bb.max.y - bb.min.y + 0.1, 0.62); },
    blog: () => { const c = center(notebook); return { pos: c.clone().add(V(0.05, 0.42, 0.5)), target: c, fov: 50 }; },
    contact: () => { const c = center(phone); return { pos: c.clone().add(V(0.0, 0.3, 0.36)), target: c, fov: 50 }; },
  };
  function setFov(f) { if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); } }
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  const screenRect = (sec) => {
    const pts = []; const m = screens[sec];
    if (m) { const g = m.geometry.parameters, w = g.width / 2, h = g.height / 2; [[-w, -h], [w, -h], [w, h], [-w, h]].forEach(([x, y]) => pts.push(m.localToWorld(V(x, y, 0)))); }
    else { const b = boxes[sec].box; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(V(x, y, z)); }
    const xs = [], ys = []; pts.forEach((p) => { p.project(camera); xs.push((p.x * 0.5 + 0.5) * innerWidth); ys.push((-p.y * 0.5 + 0.5) * innerHeight); });
    const l = Math.min(...xs), t = Math.min(...ys); return { left: l, top: t, width: Math.max(...xs) - l, height: Math.max(...ys) - t };
  };

  // test helper, only when the address contains ?probe: where is an object on screen?
  if (location.search.includes('probe')) window.__where = (sec) => { const c = (sec === 'lamp' ? lampHead.getWorldPosition(V(0, 0, 0)) : boxes[sec].box.getCenter(V(0, 0, 0))).project(camera); return { x: (c.x * 0.5 + 0.5) * innerWidth, y: (-c.y * 0.5 + 0.5) * innerHeight }; };

  /* ---------- pointer: hover, click ---------- */
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  const secAt = (x, y) => { mouse.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(mouse, camera); const hit = ray.intersectObjects(hot, false)[0]; return hit ? { sec: hit.object.userData.sec, item: hit.object.userData.item || null } : null; };
  let hoveredItem = null;
  function setHover(hit) {
    const sec = hit ? hit.sec : null, item = hit ? hit.item : null;
    if (sec === hovered && item === hoveredItem) return;
    if (hovered && boxes[hovered]) boxes[hovered].helper.visible = false;
    if (hoveredItem && itemBoxes[hoveredItem]) itemBoxes[hoveredItem].helper.visible = false;
    if (screens[hovered]) screens[hovered].material.color.setScalar(1);
    hovered = sec; hoveredItem = item; canvas.classList.toggle('pointer', !!sec);
    if (sec) {
      if (item && itemBoxes[item]) itemBoxes[item].helper.visible = true; else boxes[sec].helper.visible = true;
      if (screens[sec]) screens[sec].material.color.setScalar(1.25);
      tip.textContent = item && itemBoxes[item] ? `${itemBoxes[item].w.title || 'Open'}` : LABEL[sec]; tip.hidden = false;
    } else tip.hidden = true;
  }
  addEventListener('pointermove', (e) => {
    ptr.x = (e.clientX / innerWidth - 0.5) * 2; ptr.y = (e.clientY / innerHeight - 0.5) * 2;
    if (e.target !== canvas || current || gateOpen || isMobile() || tween) { setHover(null); return; }
    tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px'; setHover(secAt(e.clientX, e.clientY));
  });
  canvas.addEventListener('click', (e) => {
    if (current || gateOpen || isMobile() || tween) return;
    const hit = secAt(e.clientX, e.clientY); if (!hit) return; const sec = hit.sec;
    if (sec === 'lamp') toggleLamp(); else if (sec === 'cv') { hideHint(); tick(); window.open('/cv.pdf', '_blank', 'noopener'); } else openSection(sec, true, hit.item);
  });
  function toggleLamp() { lampOn = !lampOn; lampSpot.intensity = lampOn ? 7 : 0; lampGlow.material.opacity = lampOn ? 0.6 : 0; lampBulb.material.color.set(lampOn ? 0xffe2a8 : 0x3a3f47); lampBulb.material.emissive.set(lampOn ? 0xffb860 : 0x000000); hideHint(); tick(); }

  /* ---------- sound (off until asked) ---------- */
  let ac, master, soundOn = false;
  function startAudio() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const len = ac.sampleRate * 3, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 340;
    master = ac.createGain(); master.gain.value = 0; src.connect(lp).connect(master).connect(ac.destination); src.start();
  }
  function tick() {
    if (!soundOn || !ac) return;
    const n = ac.createBufferSource(), b = ac.createBuffer(1, 2200, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / c.length);
    n.buffer = b; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; const g = ac.createGain(); g.gain.value = 0.18; n.connect(f).connect(g).connect(ac.destination); n.start();
  }
  $('#sound').onclick = (e) => {
    soundOn = !soundOn;
    if (soundOn) { if (!ac) startAudio(); ac.resume(); master.gain.linearRampToValueAtTime(0.2, ac.currentTime + 1.4); } else if (ac) master.gain.linearRampToValueAtTime(0, ac.currentTime + 0.5);
    e.currentTarget.textContent = `Sound · ${soundOn ? 'on' : 'off'}`; e.currentTarget.setAttribute('aria-pressed', soundOn);
  };

  /* ---------- panels ---------- */
  const SECTIONS = {
    projects: { url: '/-jakir-portfolio-website/projects/', title: 'projects — ~/jakir', size: 'screen' },
    research: { url: '/-jakir-portfolio-website/research/', title: 'research & experience', size: 'wide' },
    about: { url: '/-jakir-portfolio-website/about/', title: 'about me', size: 'wide' },
    contact: { url: '/-jakir-portfolio-website/contact/', title: 'contact', size: 'narrow' },
  };
  const setRect = (r) => { panel.style.left = `${r.left}px`; panel.style.top = `${r.top}px`; panel.style.width = `${r.width}px`; panel.style.height = `${r.height}px`; };
  const finalRect = (size, start) => {
    if (size === 'screen') return { left: start.left, top: start.top - 40, width: start.width, height: start.height + 40 };
    const w = Math.min(size === 'wide' ? 980 : 640, innerWidth * 0.92), h = Math.min(innerHeight * 0.88, size === 'wide' ? 820 : 760);
    return { left: (innerWidth - w) / 2, top: (innerHeight - h) / 2, width: w, height: h };
  };
  const hideHint = () => $('#hint').classList.add('gone');

  async function openSection(name, push = true, item = null) {
    if (name === 'blog') return openGate(push);
    const sec = SECTIONS[name]; if (!sec || current === name) return;
    if (current) await closePanel(false);
    current = name; hideHint(); tick(); setHover(null);
    let start = { left: innerWidth / 2 - 150, top: innerHeight / 2 - 100, width: 300, height: 200 };
    if (!isMobile()) { focusing = true; await goto(POSES[name](), 1150); await wait(50); start = screenRect(name); }
    $('#panelTitle').textContent = sec.title;
    const url = sec.url + '?embed=1' + (name === 'about' && item && !String(item).startsWith('auto') ? '&open=' + encodeURIComponent(item) : '');
    if (frame.dataset.url !== url) { frame.classList.remove('ready'); $('#loading').classList.remove('done'); frame.dataset.url = url; frame.src = url; }
    panel.hidden = false; setRect(isMobile() ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : start);
    requestAnimationFrame(() => requestAnimationFrame(() => { panel.classList.add('show'); if (!isMobile()) setRect(finalRect(sec.size, start)); }));
    if (push) history.replaceState(null, '', '#' + name);
    $('#back').focus({ preventScroll: true });
  }
  frame.addEventListener('load', () => { frame.classList.add('ready'); $('#loading').classList.add('done'); });
  async function closePanel(updateHistory = true) {
    if (!current) return;
    panel.classList.remove('show'); if (!reduced) await wait(380);
    panel.hidden = true; current = null; focusing = false;
    if (!isMobile()) goto(home(), 1000);
    if (updateHistory && location.hash) history.replaceState(null, '', location.pathname);
  }
  async function openGate(push = true) {
    if (gateOpen) return; gateOpen = true; hideHint(); tick(); setHover(null);
    if (!isMobile()) { focusing = true; await goto(POSES.blog(), 1100); }
    $('#gate').hidden = false; $('#gateNo').focus();
    if (push) history.replaceState(null, '', '#blog');
  }
  function closeGate(updateHistory = true) {
    if (!gateOpen) return; gateOpen = false; $('#gate').hidden = true; focusing = false; if (!isMobile()) goto(home(), 1000);
    if (updateHistory && location.hash) history.replaceState(null, '', location.pathname);
  }
  $('#gateNo').onclick = () => closeGate();
  $('#gateYes').onclick = () => { tick(); body.style.transition = 'opacity .5s'; body.style.opacity = 0; };
  $('#gate').addEventListener('click', (e) => { if (e.target.id === 'gate') closeGate(); });
  $('#seat').onclick = (e) => {
    if (current || gateOpen) return;
    mode = mode === 'fp' ? 'overview' : 'fp'; e.currentTarget.textContent = mode === 'fp' ? 'See me at the desk' : 'Look through my eyes'; e.currentTarget.setAttribute('aria-pressed', mode === 'fp'); hideHint(); goto(home(), 1300);
  };
  $('#seat').textContent = 'Look through my eyes';
  wireChrome();

  function wireChrome() {
    document.addEventListener('click', (e) => { const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); if (window.__open) window.__open(o.dataset.open); } });
  }
  window.__open = openSection;
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (gateOpen) closeGate(); else if (current) closePanel(); } });
  $('#back').onclick = () => closePanel();
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (!h) { if (gateOpen) closeGate(false); if (current) closePanel(false); } else if (h !== current) openSection(h, false); });

  /* ---------- the loop ---------- */
  const clock = new THREE.Clock(); let typedAt = 1.4, lastBlink = 0, started = false;
  const totalChars = mainLines.reduce((n, [, t]) => n + t.length + 1, 0);
  function frameLoop() {
    const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
    // camera
    if (tween) { const k = Math.min(1, (performance.now() - tween.t0) / tween.ms), e = ease(k); cur.pos.lerpVectors(tween.from.pos, tween.to.pos, e); cur.target.lerpVectors(tween.from.target, tween.to.target, e); cur.fov = tween.from.fov + (tween.to.fov - tween.from.fov) * e; if (k >= 1) { const r = tween.res; tween = null; r(); } }
    const idle = !focusing && !tween ? 1 : 0, sway = reduced ? 0 : idle;
    camera.position.copy(cur.pos).add(V(ptr.x * 0.16 * sway + Math.sin(t * 0.25) * 0.02 * sway, -ptr.y * 0.07 * sway + Math.sin(t * 0.31) * 0.012 * sway, 0));
    setFov(cur.fov); camera.lookAt(cur.target);
    // you
    const headPos = V(0, 1.235, 0.225);
    meBody.visible = camera.position.distanceTo(headPos) > 0.75;
    if (!reduced) {
      chair.rotation.y = Math.sin(t * 0.22) * 0.05 + Math.sin(t * 0.07) * 0.02;
      headG.rotation.y = Math.sin(t * 0.33) * 0.2 + Math.sin(t * 0.9) * 0.02; headG.rotation.x = -0.06 + Math.sin(t * 0.5) * 0.02;
      torso.scale.y = 1 + Math.sin(t * 1.5) * 0.01;
      const typing = Math.sin(t * 0.5) > -0.2;
      foreL.forEach((f, i) => { const hd = f.hd.clone(); if (typing) { hd.y += Math.max(0, Math.sin(t * (14 + i * 3) + i * 2)) * 0.008; hd.x += Math.sin(t * 5 + i) * 0.006; } setLimb(f.m, f.el, hd); hands[i].position.copy(hd); });
      steam.forEach((s, i) => { const p = ((t * 0.25 + i / 3) % 1); s.position.set(Math.sin(t + i * 2) * 0.012, 0.09 + p * 0.16, 0); s.material.opacity = Math.sin(p * Math.PI) * 0.22; s.scale.setScalar(0.04 + p * 0.07); });
      fans.forEach((f, i) => (f.rotation.z += dt * (i ? 2.2 : 3.4)));
      bulbs.forEach((b, i) => (b.material.opacity = 0.3 + 0.12 * Math.sin(t * 1.6 + i * 0.9)));
      scan.position.y = 1.37 + ((t * 0.12) % 1 - 0.5) * 0.55; kbGlow.material.color.setHSL(0.5 + Math.sin(t * 0.3) * 0.12, 0.8, 0.55);
      const p = dustGeo.attributes.position; for (let i = 0; i < N; i++) { p.array[i * 3 + 1] += Math.sin(t * 0.4 + i) * 0.0004; p.array[i * 3] += Math.cos(t * 0.3 + i * 1.7) * 0.0003; } p.needsUpdate = true;
      cyanLight.intensity = 3.2 + Math.sin(t * 0.8) * 0.25;
    }
    polas.forEach((q) => { q.s += ((q.base * (q.id === hoveredItem ? 1.08 : 1)) - q.s) * Math.min(1, dt * 10); q.g.scale.setScalar(q.s); });
    // typing on the screen
    const want = reduced ? totalChars : Math.max(0, Math.floor((t - typedAt) * 22));
    if (want !== scrMainState.n && scrMainState.n < totalChars + 2) { scrMainState.n = Math.min(want, totalChars + 2); drawMain(); }
    if (t - lastBlink > 0.5) { lastBlink = t; scrMainState.blink = !scrMainState.blink; if (scrMainState.n >= totalChars) drawMain(); }
    renderer.render(scene, camera);
    if (!started) { started = true; body.classList.remove('loading'); body.classList.add('ready'); goto(home(), reduced ? 0 : 2600); }
  }
  renderer.setAnimationLoop(() => { if (!document.hidden) frameLoop(); });
  const h = location.hash.slice(1); if (h && (SECTIONS[h] || h === 'blog')) setTimeout(() => openSection(h, false), 3200);
  setTimeout(() => $('#hint').classList.add('gone'), 14000);
})();
