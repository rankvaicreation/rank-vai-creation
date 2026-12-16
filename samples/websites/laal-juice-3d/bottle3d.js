/* JUICEVERSE — real interactive 3D bottle (Three.js r160, procedural lathe model).
   Drag to rotate (mouse + touch), inertia, pinch/button zoom, GSAP scroll sync.
   Adaptive quality: FPS monitor steps DPR / glass transmission / particles down
   on weaker GPUs (e.g. Intel integrated) so rotation stays smooth.
   Falls back to the photoreal image if WebGL is unavailable. */
import * as THREE from './three.module.min.js';

const stage = document.getElementById('heroStage');
const canvas = document.getElementById('bottleCanvas');
const fallbackImg = document.getElementById('heroImg');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const FLAVOURS = {
  Apple:        { liquid: 0xa80d26, glow: 0xd71935, label: 'COLD-PRESSED APPLE',  accent: '#D71935' },
  Orange:       { liquid: 0xf07d10, glow: 0xff8a24, label: 'COLD-PRESSED ORANGE', accent: '#FF8A24' },
  Strawberry:   { liquid: 0xe83a63, glow: 0xff4d7a, label: 'STRAWBERRY & MINT',   accent: '#E83A63' },
  'Mixed Fruit':{ liquid: 0x8e2a6e, glow: 0xb03a8c, label: 'MIXED FRUIT SPLASH',  accent: '#8E2A6E' }
};

function webglOK() {
  try { const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}
if (!webglOK()) { stage.classList.add('no-webgl'); }
else { init().catch(() => stage.classList.add('no-webgl')); }

async function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  camera.position.set(0, 0.25, 7.4);

  /* ---- studio environment for glass reflections (PMREM from a lit room) ---- */
  {
    const env = new THREE.Scene();
    env.background = new THREE.Color(0x1a0508);
    const panel = (w, h, color, intensity, x, y, z, ry = 0, rx = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.rotation.set(rx, ry, 0); env.add(m);
    };
    panel(6, 9, 0xffffff, 7, -6, 3, 2, Math.PI / 2.4);          // big softbox left
    panel(3, 9, 0xffe2b8, 5, 6, 2, 1, -Math.PI / 2.4);         // warm strip right
    panel(10, 3, 0xffffff, 4, 0, 7, 0, 0, Math.PI / 2);        // ceiling
    panel(8, 5, 0xd71935, 2.2, 0, 1, -7);                       // red back glow
    panel(8, 4, 0xff8a24, 1.4, -3, -5, 3, 0.5, -Math.PI / 2.5); // floor bounce
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(env, 0.06).texture;
    pmrem.dispose();
  }

  /* ---- lights ---- */
  scene.add(new THREE.HemisphereLight(0xfff1e0, 0x2a050a, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-4, 6, 6); scene.add(key);
  const rimRed = new THREE.PointLight(0xd71935, 90, 30); rimRed.position.set(-5, 1.5, -3.5); scene.add(rimRed);
  const rimGold = new THREE.PointLight(0xf7b844, 70, 30); rimGold.position.set(5, 3, -2.5); scene.add(rimGold);
  const front = new THREE.PointLight(0xffe9d6, 26, 30); front.position.set(0, 0.5, 7); scene.add(front);

  const world = new THREE.Group(); scene.add(world);          // scroll / float motion
  const bottle = new THREE.Group(); world.add(bottle);        // user rotation (true centre)

  /* ---- bottle glass: lathe profile with shoulder, neck, lip, punt ---- */
  const profile = [
    [0.0, -1.58], [0.34, -1.58], [0.5, -1.55], [0.58, -1.47], [0.615, -1.3],
    [0.63, -0.95], [0.63, 0.42], [0.622, 0.68], [0.585, 0.92], [0.5, 1.12],
    [0.39, 1.28], [0.3, 1.4], [0.262, 1.52], [0.255, 1.68], [0.285, 1.72],
    [0.285, 1.8], [0.24, 1.84], [0.0, 1.84]
  ].map(p => new THREE.Vector2(p[0], p[1]));
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.045,
    transmission: 1, thickness: 0.42, ior: 1.5,
    clearcoat: 1, clearcoatRoughness: 0.06,
    attenuationColor: new THREE.Color(0xffe9e2), attenuationDistance: 2.6,
    envMapIntensity: 1.7, specularIntensity: 1.1
  });
  const glass = new THREE.Mesh(new THREE.LatheGeometry(profile, 72), glassMat);
  bottle.add(glass);
  // cheaper glass for weak GPUs: no transmission pass, env reflections + clearcoat carry the look
  const glassMatCheap = new THREE.MeshPhysicalMaterial({
    color: 0xfff4ea, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.2,
    clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 2.1, specularIntensity: 1.2, depthWrite: false
  });

  /* ---- liquid inside (slightly smaller lathe, glossy, meniscus top) ---- */
  const liquidProfile = [
    [0.0, -1.5], [0.36, -1.5], [0.5, -1.44], [0.565, -1.3], [0.585, -0.9],
    [0.585, 0.42], [0.575, 0.66], [0.535, 0.9], [0.45, 1.09], [0.35, 1.24],
    [0.27, 1.35], [0.225, 1.44], [0.22, 1.5], [0.0, 1.5]
  ].map(p => new THREE.Vector2(p[0], p[1]));
  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: FLAVOURS.Apple.liquid, roughness: 0.14, metalness: 0,
    clearcoat: 0.9, clearcoatRoughness: 0.12,
    emissive: new THREE.Color(FLAVOURS.Apple.liquid).multiplyScalar(0.16),
    envMapIntensity: 0.9
  });
  bottle.add(new THREE.Mesh(new THREE.LatheGeometry(liquidProfile, 64), liquidMat));
  // bubbles suspended in the juice
  let bubbles;
  {
    const n = 130, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.5;
      pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = -1.4 + Math.random() * 2.6; pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    bubbles = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd9a8, size: 0.022, transparent: true, opacity: 0.75 }));
    bottle.add(bubbles);
  }

  /* ---- label: canvas texture wrapped fully around ---- */
  const labelCanvas = document.createElement('canvas'); labelCanvas.width = 2048; labelCanvas.height = 760;
  const labelTex = new THREE.CanvasTexture(labelCanvas);
  labelTex.colorSpace = THREE.SRGBColorSpace; labelTex.anisotropy = 4;
  function drawLabel(flavour, cv = labelCanvas) {
    const f = FLAVOURS[flavour] || FLAVOURS.Apple, x = cv.getContext('2d');
    x.fillStyle = '#fff6ec'; x.fillRect(0, 0, 2048, 760);
    x.fillStyle = f.accent; x.fillRect(0, 0, 2048, 26); x.fillRect(0, 734, 2048, 26);
    const face = (cx, title, lines) => {
      x.textAlign = 'center'; x.fillStyle = '#2b0a0e';
      x.font = '600 44px Georgia, serif'; x.fillText('J U I C E V E R S E', cx, 150);
      // apple mark
      x.save(); x.translate(cx, 300); x.fillStyle = f.accent;
      x.beginPath(); x.arc(-34, 12, 52, 0, 7); x.arc(34, 12, 52, 0, 7); x.fill();
      x.strokeStyle = '#5a3418'; x.lineWidth = 9; x.beginPath(); x.moveTo(0, -34); x.quadraticCurveTo(8, -78, 30, -92); x.stroke();
      x.fillStyle = '#3f7d2c'; x.beginPath(); x.ellipse(58, -70, 40, 17, -0.6, 0, 7); x.fill(); x.restore();
      x.fillStyle = '#2b0a0e'; x.font = '500 92px Georgia, serif'; x.fillText(title, cx, 520);
      x.fillStyle = f.accent; x.font = '700 40px system-ui, sans-serif';
      lines.forEach((l, i) => x.fillText(l, cx, 600 + i * 56));
    };
    face(512, flavour.toUpperCase(), [f.label, '350 ml · NO CONCENTRATE']);
    face(1536, 'TASTE IT', ['FRESH · COLD · ALIVE', 'SHAKE GENTLY · SERVE CHILLED']);
    if (cv === labelCanvas) labelTex.needsUpdate = true;
  }
  drawLabel('Apple');
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(0.638, 0.638, 1.02, 72, 1, true),
    new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.5, metalness: 0 })
  );
  label.position.y = -0.32; label.rotation.y = -Math.PI / 2; // front face toward camera
  bottle.add(label);

  /* ---- ribbed cap + neck ring ---- */
  const capMat = new THREE.MeshPhysicalMaterial({ color: 0x141114, roughness: 0.32, clearcoat: 0.8, envMapIntensity: 1.2 });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.305, 0.3, 48), capMat);
  cap.position.y = 1.96; bottle.add(cap);
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.05, 48), capMat);
  capTop.position.y = 2.13; bottle.add(capTop);
  {
    const rib = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.26, 0.03), capMat, 44);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      e.set(0, -a, 0); q.setFromEuler(e);
      m.compose(new THREE.Vector3(Math.sin(a) * 0.305, 1.96, Math.cos(a) * 0.305), q, s);
      rib.setMatrixAt(i, m);
    }
    bottle.add(rib);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.272, 0.028, 12, 48),
    new THREE.MeshPhysicalMaterial({ color: 0xf7b844, roughness: 0.25, metalness: 0.85, envMapIntensity: 1.6 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 1.78; bottle.add(ring);

  /* ---- condensation droplets on the glass ---- */
  const dropMatHigh = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.5, thickness: 0.05, ior: 1.33, envMapIntensity: 2.4 });
  const dropMatCheap = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1, envMapIntensity: 2.4, depthWrite: false });
  let drops;
  {
    const n = 170;
    drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), dropMatHigh, n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, y = -1.35 + Math.random() * 2.15;
      const r = y > 0.55 ? 0.63 - (y - 0.55) * 0.28 : 0.632;
      const size = 0.006 + Math.random() * 0.013;
      v.set(Math.sin(a) * r, y, Math.cos(a) * r); sc.set(size, size * 1.35, size);
      m.compose(v, q, sc); drops.setMatrixAt(i, m);
    }
    bottle.add(drops);
  }

  /* ---- floating apples (lathe profile, glossy skin, stem, leaf) ---- */
  function makeApple(scale) {
    const pts = [[0, -0.42], [0.2, -0.44], [0.36, -0.36], [0.45, -0.16], [0.47, 0.05],
      [0.43, 0.24], [0.33, 0.37], [0.19, 0.42], [0.07, 0.4], [0, 0.36]]
      .map(p => new THREE.Vector2(p[0], p[1]));
    const g = new THREE.Group();
    const skin = new THREE.Mesh(new THREE.LatheGeometry(pts, 44),
      new THREE.MeshPhysicalMaterial({ color: 0xa80d26, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.3,
        sheen: 0.5, sheenColor: new THREE.Color(0xff8a24) }));
    g.add(skin);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.3, 8),
      new THREE.MeshStandardMaterial({ color: 0x5a3418, roughness: 0.8 }));
    stem.position.set(0.04, 0.52, 0); stem.rotation.z = -0.28; g.add(stem);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12),
      new THREE.MeshPhysicalMaterial({ color: 0x3f7d2c, roughness: 0.35, clearcoat: 0.7 }));
    leaf.scale.set(1.5, 0.28, 0.7); leaf.position.set(0.26, 0.56, 0); leaf.rotation.z = 0.5; g.add(leaf);
    g.scale.setScalar(scale);
    return g;
  }
  const apples = [];
  [[-1.55, 0.95, -0.4, 0.95], [1.6, 1.35, -0.7, 0.8], [1.45, -1.05, 0.35, 1.05], [-1.7, -0.75, 0.2, 0.7]]
    .forEach((p, i) => {
      const a = makeApple(p[3]); a.position.set(p[0], p[1], p[2]);
      a.userData = { baseY: p[1], ph: i * 1.7, spin: (i % 2 ? -1 : 1) * 0.12 };
      world.add(a); apples.push(a);
    });
  // golden droplets orbiting
  const orbiters = [];
  {
    const geo = new THREE.SphereGeometry(0.045, 12, 10);
    for (let i = 0; i < 22; i++) {
      const d = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
        color: i % 3 ? 0xf7b844 : 0xd71935, roughness: 0.08, clearcoat: 1,
        transparent: true, opacity: 0.9, envMapIntensity: 1.8 }));
      d.userData = { r: 1.25 + Math.random() * 0.9, h: -1.5 + Math.random() * 3.4, a: Math.random() * 6.28, sp: 0.12 + Math.random() * 0.22 };
      world.add(d); orbiters.push(d);
    }
  }
  // soft contact shadow + red glow disc
  {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'), grad = x.createRadialGradient(128, 128, 8, 128, 128, 128);
    grad.addColorStop(0, 'rgba(0,0,0,0.72)'); grad.addColorStop(0.55, 'rgba(120,8,24,0.35)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = grad; x.fillRect(0, 0, 256, 256);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -1.72; world.add(shadow);
  }

  /* ---- interaction state ---- */
  const _q = new URLSearchParams(location.search);
  const S = { rotY: _q.has('rot') ? parseFloat(_q.get('rot')) : -0.35, freezeAuto: _q.has('rot'), rotX: 0.06, velY: 0, velX: 0, zoom: 7.4, zoomTarget: 7.4,
              dragging: false, lastInteract: 0, lastScroll: 0, scrollRot: 0, scrollTilt: 0, scrollZoom: 0, lightBoost: 1 };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const zoomMax = () => Math.max(9.5, (S.baseZoom || 7.4) + 2.2);
  const pointers = new Map(); let pinchDist = 0;

  canvas.addEventListener('pointerdown', e => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) { const p = [...pointers.values()];
      pinchDist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); }
    S.dragging = true; S.velY = S.velX = 0; S.lastInteract = performance.now();
    canvas.setPointerCapture(e.pointerId); stage.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    S.lastInteract = performance.now();
    if (pointers.size === 2) {
      const p = [...pointers.values()], d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      if (pinchDist) { S.userZoomed = true; S.zoomTarget = clamp(S.zoomTarget * (pinchDist / d), 4.6, zoomMax());
      pinchDist = d; } return;
    }
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    S.rotY += dx * 0.011; S.rotX = clamp(S.rotX + dy * 0.006, -0.55, 0.55);
    S.velY = dx * 0.011; S.velX = dy * 0.006;
  });
  const endPointer = e => {
    pointers.delete(e.pointerId);
    if (!pointers.size) { S.dragging = false; stage.classList.remove('dragging'); }
    S.lastInteract = performance.now();
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('dblclick', () => resetView());
  canvas.addEventListener('wheel', e => { if (e.ctrlKey || e.altKey) { e.preventDefault();
    S.zoomTarget = clamp(S.zoomTarget + e.deltaY * 0.01, 4.6, zoomMax()); S.lastInteract = performance.now(); } }, { passive: false });

  function resetView() {
    const from = { rotY: S.rotY, rotX: S.rotX, zoomTarget: S.zoomTarget };
    const targetY = Math.round((S.rotY + 0.35) / (Math.PI * 2)) * Math.PI * 2 - 0.35;
    if (window.gsap && !reduced) {
      const o = { t: 0 };
      gsap.to(o, { t: 1, duration: 0.9, ease: 'power3.out', onUpdate() {
        S.rotY = from.rotY + (targetY - from.rotY) * o.t;
        S.rotX = from.rotX + (0.06 - from.rotX) * o.t;
        S.zoomTarget = from.zoomTarget + ((S.baseZoom || 7.4) - from.zoomTarget) * o.t;
      }});
    } else { S.rotY = targetY; S.rotX = 0.06; S.zoomTarget = S.baseZoom || 7.4; }
    S.velY = S.velX = 0; S.lastInteract = performance.now();
  }
  document.getElementById('zoomIn').onclick = () => { S.userZoomed = true; S.zoomTarget = clamp(S.zoomTarget - 0.9, 4.6, zoomMax()); S.lastInteract = performance.now(); };
  document.getElementById('zoomOut').onclick = () => { S.userZoomed = true; S.zoomTarget = clamp(S.zoomTarget + 0.9, 4.6, zoomMax()); S.lastInteract = performance.now(); };
  document.getElementById('resetView').onclick = resetView;

  /* ---- GSAP scroll sync: rotate / tilt / dolly / light as hero leaves ---- */
  if (window.gsap && window.ScrollTrigger && !reduced) {
    gsap.to(S, { scrollRot: Math.PI * 1.5, scrollTilt: 0.32, scrollZoom: -1.1, lightBoost: 1.7, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6, onUpdate: () => { S.lastScroll = performance.now(); } } });
    gsap.to(S, { scrollRot: Math.PI * 3, scrollTilt: -0.12, scrollZoom: 0.4, lightBoost: 1.25, ease: 'none',
      scrollTrigger: { trigger: '#experience', start: 'top bottom', end: 'center center', scrub: 0.6, onUpdate: () => { S.lastScroll = performance.now(); } } });
  }

  /* ---- adaptive quality (FPS monitor -> step down on weak GPUs) ---- */
  const isMobile = innerWidth < 700 || matchMedia('(pointer: coarse)').matches;
  const TIERS = [
    { dpr: isMobile ? 1.5 : 1.25, glass: 'high',  drops: 170, orbit: 22, bubbles: 130 },
    { dpr: 1,                     glass: 'high',  drops: 90,  orbit: 12, bubbles: 70 },
    { dpr: 1,                     glass: 'cheap', drops: 60,  orbit: 8,  bubbles: 0 },
    { dpr: 0.85,                  glass: 'cheap', drops: 0,   orbit: 0,  bubbles: 0 }
  ];
  const quality = { tier: 0, dpr: TIERS[0].dpr, fps: 0, frames: 0, acc: 0, since: performance.now(), cooldownUntil: 0 };
  // start one step down on known weak integrated GPUs / low-memory devices
  try {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    if (/intel|uhd|iris|hd graphics/i.test(gpu) || (navigator.deviceMemory && navigator.deviceMemory <= 4)) quality.tier = 1;
  } catch (e) { /* keep tier 0; FPS monitor will adapt */ }
  function applyQuality(tier) {
    quality.tier = tier;
    const t = TIERS[tier]; quality.dpr = t.dpr;
    glass.material = t.glass === 'high' ? glassMat : glassMatCheap;
    if (drops) { drops.count = t.drops; drops.material = t.glass === 'high' ? dropMatHigh : dropMatCheap; drops.visible = t.drops > 0; }
    orbiters.forEach((d, i) => { d.visible = i < t.orbit; });
    if (bubbles) bubbles.visible = t.bubbles > 0;
    const hint = document.getElementById('dragHint');
    if (hint) hint.textContent = tier >= 2 ? 'Drag to rotate · Smooth mode' : 'Drag to rotate';
    resize();
  }
  function monitorFps(now, frameMs, uncapped) {
    if (!uncapped || reduced || frameMs <= 0 || frameMs > 2000) return;               // idle 30fps cap must not trigger downgrade
    if (now - quality.since < 1200) return;         // warm-up: shader compile / texture upload
    if (frameMs > 120 && quality.tier < TIERS.length - 1 && now > quality.cooldownUntil) {
      quality.fps = Math.round(1000 / frameMs);     // one very slow frame = weak GPU, step down now
      quality.cooldownUntil = now + 2500; quality.since = now; quality.frames = 0; quality.acc = 0;
      applyQuality(quality.tier + 1); return;
    }
    quality.frames++; quality.acc += Math.min(frameMs, 250); // cap: very slow frames still count
    if (quality.acc < 1200 || quality.frames < 4) return; // judge on ~1.2s of rendered frames
    quality.fps = 1000 / (quality.acc / quality.frames);
    quality.frames = 0; quality.acc = 0;
    if (quality.fps < 45 && quality.tier < TIERS.length - 1 && now > quality.cooldownUntil) {
      quality.cooldownUntil = now + 2500;           // let the step take effect before judging again
      quality.since = now;
      applyQuality(quality.tier + 1);
    }
  }

  /* ---- sizing ---- */
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality.dpr));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep bottle framed: taller/narrower stage -> pull camera back, lift bottle on mobile
    S.baseZoom = camera.aspect < 0.75 ? 15.2 : camera.aspect < 1.1 ? 8.4 : 7.4;
    if (!S.userZoomed) S.zoomTarget = S.baseZoom;
    world.position.y = innerWidth < 700 ? 1.2 : 0.05;
    camera.updateProjectionMatrix();
    if (reduced) renderOnce();
  }
  S.baseZoom = 7.4;
  new ResizeObserver(resize).observe(stage); resize();
  if (quality.tier > 0) applyQuality(quality.tier);
  S.zoom = S.zoomTarget = S.baseZoom;

  /* ---- render loop (paused offscreen / hidden tab) ---- */
  let visible = true, raf = 0, last = performance.now();
  new IntersectionObserver(en => { visible = en[0].isIntersecting; if (visible) { last = performance.now(); loop(); } },
    { threshold: 0.02 }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) { last = performance.now(); loop(); } });

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    const idle = now - S.lastInteract > 2600;
    if (!S.dragging) {
      S.rotY += S.velY; S.rotX = clamp(S.rotX + S.velX, -0.55, 0.55);
      S.velY *= 0.94; S.velX *= 0.9;                       // inertia
      if (!reduced && idle && !S.freezeAuto) S.rotY += dt * 0.42;           // slow auto 360°
      if (!reduced && idle) S.rotX += (0.06 - S.rotX) * dt * 0.6; // settle tilt
    }
    S.zoom += ((S.zoomTarget + S.scrollZoom) - S.zoom) * Math.min(1, dt * 7);
    bottle.rotation.y = S.rotY + S.scrollRot;
    bottle.rotation.x = S.rotX + S.scrollTilt;
    world.position.y = (innerWidth < 700 ? 1.2 : 0.05) + (reduced ? 0 : Math.sin(now * 0.0011) * 0.07);
    camera.position.z = S.zoom;
    camera.position.y = 0.25 + S.rotX * 0.6;
    camera.lookAt(0, innerWidth < 700 ? 0.5 : world.position.y * 0.55 + 0.1, 0);
    rimRed.intensity = 90 * S.lightBoost; rimGold.intensity = 70 * S.lightBoost;
    if (!reduced) {
      apples.forEach(a => { a.position.y = a.userData.baseY + Math.sin(now * 0.0012 + a.userData.ph) * 0.13;
        a.rotation.y += dt * a.userData.spin; a.rotation.z = Math.sin(now * 0.0009 + a.userData.ph) * 0.12; });
      orbiters.forEach(d => { d.userData.a += dt * d.userData.sp;
        d.position.set(Math.cos(d.userData.a) * d.userData.r,
          d.userData.h + Math.sin(now * 0.001 + d.userData.a * 3) * 0.12,
          Math.sin(d.userData.a) * d.userData.r); });
    }
    renderer.render(scene, camera);
  }
  function renderOnce() { frame(performance.now()); }
  let lastRender = 0;
  function loop() {
    cancelAnimationFrame(raf);
    const tick = now => {
      if (!visible || document.hidden) return;
      raf = requestAnimationFrame(tick);
      // full rate while interacting/scrolling; cap idle auto-rotate at 30fps to spare the GPU
      const active = S.dragging || pointers.size > 0 || Math.abs(S.velY) > 0.002 || Math.abs(S.velX) > 0.002
        || now - S.lastInteract < 1400 || now - S.lastScroll < 350 || quality.fps === 0 || now - quality.since < 9000;
      if (!active && now - lastRender < 33) return;
      monitorFps(now, now - lastRender, active);
      lastRender = now;
      frame(now);
    };
    raf = requestAnimationFrame(tick);
  }
  stage.classList.add('webgl-on');
  if (_q.get('flavour') && FLAVOURS[_q.get('flavour')]) setTimeout(() => window.__juice3d && window.__juice3d.setFlavour(_q.get('flavour')), 60);
  if (reduced) renderOnce(); else loop();

  /* ---- mini 3D bottles: experience stage + collection cards ----
     Each picture bottle gets its own matching 3D bottle (flavour liquid/label/fruit),
     but LIGHT: shared geometries, cheap glass (no transmission pass), lazy renderer
     creation near viewport, one shared 30fps loop rendering only visible minis. */
  const minis = [];
  let currentFlavour = 'Apple';
  {
    const miniGlassGeo = new THREE.LatheGeometry(profile, 48);
    const miniLiquidGeo = new THREE.LatheGeometry(liquidProfile, 44);
    const miniLabelGeo = new THREE.CylinderGeometry(0.638, 0.638, 1.02, 48, 1, true);
    const miniCapGeo = new THREE.CylinderGeometry(0.3, 0.305, 0.3, 32);
    const fruitGeo = new THREE.SphereGeometry(0.34, 20, 16);
    const leafGeo = new THREE.SphereGeometry(0.14, 14, 10);
    const FRUIT = { Apple: [0xa80d26, 0xc21430], Orange: [0xf07d10, 0xff8a24],
                    Strawberry: [0xe83a63, 0xff4d7a], 'Mixed Fruit': [0x8e2a6e, 0xf07d10] };
    const labelTexCache = {};
    const miniLabelTex = name => {
      if (!labelTexCache[name]) {
        const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 380;
        // reuse hero label art at half size via scaled draw
        const full = document.createElement('canvas'); full.width = 2048; full.height = 760;
        drawLabel(name, full);
        cv.getContext('2d').drawImage(full, 0, 0, 1024, 380);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        labelTexCache[name] = t;
      }
      return labelTexCache[name];
    };
    function buildMini(canvasEl) {
      const flavour = (canvasEl.id === 'expCanvas' && currentFlavour) || canvasEl.dataset.miniFlavour || 'Apple';
      const r = new THREE.WebGLRenderer({ canvas: canvasEl, alpha: true, antialias: true, powerPreference: 'low-power' });
      r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
      r.outputColorSpace = THREE.SRGBColorSpace;
      const sc = new THREE.Scene(); sc.environment = scene.environment;
      const cam = new THREE.PerspectiveCamera(36, 1, 0.1, 40); cam.position.set(0, 0.2, 7.6);
      sc.add(new THREE.HemisphereLight(0xfff1e0, 0x2a050a, 0.6));
      const k = new THREE.DirectionalLight(0xffffff, 2.2); k.position.set(-4, 6, 6); sc.add(k);
      const rim = new THREE.PointLight(FLAVOURS[flavour].glow, 60, 30); rim.position.set(-4, 2, -3); sc.add(rim);
      const grp = new THREE.Group(); sc.add(grp);
      const liquidMatM = new THREE.MeshPhysicalMaterial({ color: FLAVOURS[flavour].liquid, roughness: 0.14,
        clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 0.9,
        emissive: new THREE.Color(FLAVOURS[flavour].liquid).multiplyScalar(0.16) });
      grp.add(new THREE.Mesh(miniLiquidGeo, liquidMatM));
      grp.add(new THREE.Mesh(miniGlassGeo, glassMatCheap));
      const lab = new THREE.Mesh(miniLabelGeo, new THREE.MeshStandardMaterial({ map: miniLabelTex(flavour), roughness: 0.5 }));
      lab.position.y = -0.32; lab.rotation.y = -Math.PI / 2; grp.add(lab);
      const capM = new THREE.Mesh(miniCapGeo, capMat); capM.position.y = 1.96; grp.add(capM);
      const fruits = [];
      [[-1.35, 0.8, -0.3], [1.4, -0.7, 0.2]].forEach((pos, i) => {
        const fm = new THREE.MeshPhysicalMaterial({ color: FRUIT[flavour][i], roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.3 });
        const fr = new THREE.Mesh(fruitGeo, fm); fr.position.set(pos[0], pos[1], pos[2]);
        if (flavour === 'Strawberry') fr.scale.set(0.85, 1.15, 0.85);
        const lf = new THREE.Mesh(leafGeo, new THREE.MeshPhysicalMaterial({ color: 0x3f7d2c, roughness: 0.35, clearcoat: 0.7 }));
        lf.scale.set(1.5, 0.28, 0.7); lf.position.set(pos[0] + 0.18, pos[1] + 0.36, pos[2]); lf.rotation.z = 0.5;
        grp.add(fr, lf); fruits.push({ fr, lf, mat: fm, baseY: pos[1], ph: i * 2.1 });
      });
      const mini = { canvas: canvasEl, renderer: r, scene: sc, cam, grp, liquidMatM, lab, rim, fruits,
                     flavour, rotY: -0.35, rotX: 0.06, velY: 0, dragging: false, visible: false, lastInteract: 0 };
      let lastX = 0, lastY = 0;
      canvasEl.addEventListener('pointerdown', e => { mini.dragging = true; mini.velY = 0;
        lastX = e.clientX; lastY = e.clientY; mini.lastInteract = performance.now();
        try { canvasEl.setPointerCapture(e.pointerId); } catch (err) {} });
      canvasEl.addEventListener('pointermove', e => { if (!mini.dragging) return;
        const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
        mini.rotY += dx * 0.012; mini.rotX = clamp(mini.rotX + dy * 0.006, -0.5, 0.5);
        mini.velY = dx * 0.012; mini.lastInteract = performance.now(); });
      const end = () => { mini.dragging = false; mini.lastInteract = performance.now(); };
      canvasEl.addEventListener('pointerup', end); canvasEl.addEventListener('pointercancel', end);
      mini.setFlavour = name => { const f = FLAVOURS[name]; if (!f) return; mini.flavour = name;
        liquidMatM.color.set(f.liquid); liquidMatM.emissive.set(f.liquid).multiplyScalar(0.16);
        lab.material.map = miniLabelTex(name); lab.material.needsUpdate = true;
        rim.color.set(f.glow);
        fruits.forEach((o, i) => o.mat.color.set(FRUIT[name][i]));
      };
      const sizeMini = () => { const w = canvasEl.clientWidth, hgt = canvasEl.clientHeight; if (!w || !hgt) return;
        r.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.25 : 1));
        r.setSize(w, hgt, false); cam.aspect = w / hgt;
        cam.position.z = cam.aspect < 0.8 ? 9.6 : cam.aspect < 1.2 ? 8.2 : 7.4;
        cam.updateProjectionMatrix(); };
      new ResizeObserver(sizeMini).observe(canvasEl); sizeMini();
      canvasEl.parentElement.classList.add('mini-on');
      minis.push(mini);
      return mini;
    }
    const miniIO = new IntersectionObserver(entries => {
      entries.forEach(en => {
        let mini = minis.find(m => m.canvas === en.target);
        if (en.isIntersecting && !mini) mini = buildMini(en.target);
        if (mini) mini.visible = en.isIntersecting;
      });
    }, { rootMargin: '350px', threshold: 0.05 });
    document.querySelectorAll('.mini-canvas').forEach(c => miniIO.observe(c));
    // one shared light loop: 30fps, visible minis only
    let lastMini = 0;
    (function miniLoop(now) {
      requestAnimationFrame(miniLoop);
      if (document.hidden || now - lastMini < 33) return;
      const act = minis.filter(m => m.visible);
      if (!act.length) return;
      lastMini = now;
      act.forEach(m => {
        if (!m.dragging) { m.rotY += m.velY; m.velY *= 0.94;
          if (!reduced && now - m.lastInteract > 2200) m.rotY += 0.014; // slow auto-rotate at 30fps
          m.rotX += (0.06 - m.rotX) * 0.03; }
        m.grp.rotation.y = m.rotY; m.grp.rotation.x = m.rotX;
        m.grp.position.y = reduced ? 0 : Math.sin(now * 0.0011 + m.rotY) * 0.05;
        m.fruits.forEach(o => { const dy = reduced ? 0 : Math.sin(now * 0.0012 + o.ph) * 0.1;
          o.fr.position.y = o.baseY + dy; o.lf.position.y = o.baseY + 0.36 + dy; });
        m.cam.lookAt(0, 0.1, 0);
        m.renderer.render(m.scene, m.cam);
      });
    })(performance.now());
  }

  /* ---- public hook: flavour sync + test/debug ---- */
  window.__juice3d = {
    ready: true, state: S, camera, world, quality, applyQuality, renderer, minis,
    setFlavour(name) {
      const f = FLAVOURS[name]; if (!f) return;
      drawLabel(name);
      const c = new THREE.Color(f.liquid);
      if (window.gsap && !reduced) {
        const from = liquidMat.color.clone(), o = { t: 0 };
        gsap.to(o, { t: 1, duration: 0.7, onUpdate() {
          liquidMat.color.copy(from).lerp(c, o.t);
          liquidMat.emissive.copy(liquidMat.color).multiplyScalar(0.16);
        }});
      } else { liquidMat.color.copy(c); liquidMat.emissive.copy(c).multiplyScalar(0.16); }
      rimRed.color.set(f.glow);
      currentFlavour = name;
      const expMini = minis.find(m => m.canvas.id === 'expCanvas'); if (expMini) expMini.setFlavour(name);
      if (reduced) renderOnce();
    },
    setRotation(y, x = 0.06) { S.rotY = y; S.rotX = x; S.velY = S.velX = 0; S.lastInteract = performance.now(); renderOnce(); },
    reset: resetView
  };
}
