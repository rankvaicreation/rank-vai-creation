/* JUICEVERSE — real interactive 3D bottle (Three.js r160, procedural lathe model).
   Drag to rotate (mouse + touch), inertia, pinch/button zoom, GSAP scroll sync.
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
  const glass = new THREE.Mesh(new THREE.LatheGeometry(profile, 96), glassMat);
  bottle.add(glass);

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
  bottle.add(new THREE.Mesh(new THREE.LatheGeometry(liquidProfile, 80), liquidMat));
  // bubbles suspended in the juice
  {
    const n = 130, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.5;
      pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = -1.4 + Math.random() * 2.6; pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    bottle.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd9a8, size: 0.022, transparent: true, opacity: 0.75 })));
  }

  /* ---- label: canvas texture wrapped fully around ---- */
  const labelCanvas = document.createElement('canvas'); labelCanvas.width = 2048; labelCanvas.height = 760;
  const labelTex = new THREE.CanvasTexture(labelCanvas);
  labelTex.colorSpace = THREE.SRGBColorSpace; labelTex.anisotropy = 8;
  function drawLabel(flavour) {
    const f = FLAVOURS[flavour] || FLAVOURS.Apple, x = labelCanvas.getContext('2d');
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
    labelTex.needsUpdate = true;
  }
  drawLabel('Apple');
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(0.638, 0.638, 1.02, 96, 1, true),
    new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.5, metalness: 0 })
  );
  label.position.y = -0.32; label.rotation.y = -Math.PI / 2; // front face toward camera
  bottle.add(label);

  /* ---- ribbed cap + neck ring ---- */
  const capMat = new THREE.MeshPhysicalMaterial({ color: 0x141114, roughness: 0.32, clearcoat: 0.8, envMapIntensity: 1.2 });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.305, 0.3, 64), capMat);
  cap.position.y = 1.96; bottle.add(cap);
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.05, 64), capMat);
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
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.272, 0.028, 16, 64),
    new THREE.MeshPhysicalMaterial({ color: 0xf7b844, roughness: 0.25, metalness: 0.85, envMapIntensity: 1.6 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 1.78; bottle.add(ring);

  /* ---- condensation droplets on the glass ---- */
  {
    const n = 170;
    const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 10),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.5, thickness: 0.05, ior: 1.33, envMapIntensity: 2.4 }), n);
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
    const skin = new THREE.Mesh(new THREE.LatheGeometry(pts, 56),
      new THREE.MeshPhysicalMaterial({ color: 0xa80d26, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.3,
        sheen: 0.5, sheenColor: new THREE.Color(0xff8a24) }));
    g.add(skin);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.3, 8),
      new THREE.MeshStandardMaterial({ color: 0x5a3418, roughness: 0.8 }));
    stem.position.set(0.04, 0.52, 0); stem.rotation.z = -0.28; g.add(stem);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14),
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
    const geo = new THREE.SphereGeometry(0.045, 16, 16);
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
              dragging: false, lastInteract: 0, scrollRot: 0, scrollTilt: 0, scrollZoom: 0, lightBoost: 1 };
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
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });
    gsap.to(S, { scrollRot: Math.PI * 3, scrollTilt: -0.12, scrollZoom: 0.4, lightBoost: 1.25, ease: 'none',
      scrollTrigger: { trigger: '#experience', start: 'top bottom', end: 'center center', scrub: 0.6 } });
  }

  /* ---- sizing ---- */
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.6 : 2));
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
  function loop() {
    cancelAnimationFrame(raf);
    const tick = now => { if (!visible || document.hidden) return; frame(now); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  }
  stage.classList.add('webgl-on');
  if (_q.get('flavour') && FLAVOURS[_q.get('flavour')]) setTimeout(() => window.__juice3d && window.__juice3d.setFlavour(_q.get('flavour')), 60);
  if (reduced) renderOnce(); else loop();

  /* ---- public hook: flavour sync + test/debug ---- */
  window.__juice3d = {
    ready: true, state: S, camera, world,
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
      if (reduced) renderOnce();
    },
    setRotation(y, x = 0.06) { S.rotY = y; S.rotX = x; S.velY = S.velX = 0; S.lastInteract = performance.now(); renderOnce(); },
    reset: resetView
  };
}
