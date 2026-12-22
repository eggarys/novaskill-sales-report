const SPECTRUM_STOPS = [
  [37, 99, 235],   // Cobalt blue (#2563EB)
  [124, 58, 237],  // Violet (#7C3AED)
  [242, 104, 75],  // Coral (#F2684B)
  [245, 158, 11],  // Warm amber (#F59E0B)
];

export function sampleSpectrum(t) {
  const wrapped = ((t % 1) + 1) % 1;
  const scaled = wrapped * SPECTRUM_STOPS.length;
  const idx = Math.floor(scaled) % SPECTRUM_STOPS.length;
  const next = (idx + 1) % SPECTRUM_STOPS.length;
  const frac = scaled - Math.floor(scaled);
  const a = SPECTRUM_STOPS[idx];
  const b = SPECTRUM_STOPS[next];
  return [
    Math.round(a[0] + (b[0] - a[0]) * frac),
    Math.round(a[1] + (b[1] - a[1]) * frac),
    Math.round(a[2] + (b[2] - a[2]) * frac),
  ];
}

export function computeRingIntensity(dist, radius, innerBand, outerBand) {
  const delta = dist - radius;
  const band = delta < 0 ? innerBand : outerBand;
  const norm = delta / Math.max(1, band);
  return Math.exp(-(norm * norm));
}

export function initAntigravityHeroCanvas(canvas, container, { reducedMotion = false } = {}) {
  if (!canvas || !container) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];
  let cx = 0;
  let cy = 0;
  let targetX = 0;
  let targetY = 0;
  let pointerActive = false;
  let visible = true;
  let rafId = null;

  function buildGrid() {
    particles = [];
    const cell = width < 560 ? 36 : 30;
    const cols = Math.ceil(width / cell) + 1;
    const rows = Math.ceil(height / cell) + 1;
    const offsetX = (width - (cols - 1) * cell) * 0.5;
    const offsetY = (height - (rows - 1) * cell) * 0.5;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Deterministic organic jitter so layout stays balanced across resizes
        const seed = Math.sin(r * 127.1 + c * 311.7) * 43758.5453;
        const jx = (seed - Math.floor(seed) - 0.5) * cell * 0.62;
        const seed2 = Math.sin(r * 269.5 + c * 183.3) * 43758.5453;
        const jy = (seed2 - Math.floor(seed2) - 0.5) * cell * 0.62;
        const bx = offsetX + c * cell + jx;
        const by = offsetY + r * cell + jy;
        const phase = (seed - Math.floor(seed)) * Math.PI * 2;
        particles.push({ bx, by, phase });
      }
    }
  }

  function resize() {
    const rect = container.getBoundingClientRect();
    width = Math.max(300, Math.round(rect.width));
    height = Math.max(340, Math.round(rect.height));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (!pointerActive) {
      cx = width * 0.5;
      cy = height * 0.48;
      targetX = cx;
      targetY = cy;
    }
    buildGrid();
    drawFrame(performance.now());
  }

  function drawFrame(now) {
    const t = now * 0.001;
    ctx.clearRect(0, 0, width, height);

    if (!pointerActive && !reducedMotion) {
      targetX = width * 0.5 + Math.cos(t * 0.38) * Math.min(90, width * 0.11);
      targetY = height * 0.48 + Math.sin(t * 0.52) * Math.min(48, height * 0.08);
    }

    const lerp = reducedMotion ? 1 : 0.065;
    cx += (targetX - cx) * lerp;
    cy += (targetY - cy) * lerp;

    const minDim = Math.min(width, height);
    const baseRadius = Math.max(125, Math.min(275, minDim * 0.43));
    const innerBand = baseRadius * 0.28;
    const outerBand = baseRadius * 0.42;

    ctx.lineCap = 'round';

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const dx = p.bx - cx;
      const dy = p.by - cy;
      const dist = Math.hypot(dx, dy);
      const theta = Math.atan2(dy, dx);

      // Organic breathing contour around the halo (matches antigravity.google)
      const wobble =
        Math.sin(theta * 2 + t * 0.55) * 18 +
        Math.cos(theta * 3 - t * 0.42) * 12 +
        Math.sin(theta * 5 + t * 0.25) * 5;
      const ringR = baseRadius + wobble;
      const k = computeRingIntensity(dist, ringR, innerBand, outerBand);

      const displace = k * 15;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const x = p.bx + cosT * displace + Math.sin(t * 0.9 + p.phase) * 1.4;
      const y = p.by + sinT * displace + Math.cos(t * 0.8 + p.phase) * 1.4;

      if (k < 0.06) {
        // Subtle quiet field dots away from the active ring
        ctx.fillStyle = 'rgba(100, 116, 139, 0.22)';
        ctx.beginPath();
        ctx.arc(x, y, 1.25, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      const colorT =
        (theta / (Math.PI * 2)) +
        Math.sin(p.bx * 0.0028 + t * 0.18) * 0.16 +
        t * 0.035;
      const [r, g, b] = sampleSpectrum(colorT);
      const alpha = 0.22 + k * 0.76;
      const halfLen = 1.2 + k * 5.2;
      const strokeW = 1.4 + k * 1.45;

      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = strokeW;
      ctx.beginPath();
      ctx.moveTo(x - cosT * halfLen, y - sinT * halfLen);
      ctx.lineTo(x + cosT * halfLen, y + sinT * halfLen);
      ctx.stroke();
    }
  }

  function loop(now) {
    if (!visible || reducedMotion) {
      rafId = null;
      return;
    }
    drawFrame(now);
    rafId = window.requestAnimationFrame(loop);
  }

  function start() {
    if (reducedMotion || rafId !== null) return;
    rafId = window.requestAnimationFrame(loop);
  }

  container.addEventListener('pointermove', (event) => {
    const rect = container.getBoundingClientRect();
    targetX = event.clientX - rect.left;
    targetY = event.clientY - rect.top;
    pointerActive = true;
  });

  container.addEventListener('pointerleave', () => {
    pointerActive = false;
  });

  window.addEventListener('resize', resize);

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting);
        if (visible) start();
      },
      { threshold: 0.02 },
    );
    obs.observe(container);
  }

  resize();
  start();
  return { resize };
}

export function initSnowCanvas(canvas, toggleBtn, { reducedMotion = false } = {}) {
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let enabled = !reducedMotion;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let flakes = [];
  let rafId = null;

  function createFlakes() {
    const count = width < 560 ? 28 : 54;
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.4 + Math.random() * 2.5,
      vy: 0.35 + Math.random() * 0.72,
      drift: 0.2 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.42 + Math.random() * 0.46,
      tint: Math.random() > 0.35 ? 'ice' : 'white',
    }));
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    createFlakes();
  }

  function syncToggleUI() {
    canvas.classList.toggle('is-active', enabled);
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      toggleBtn.classList.toggle('is-active', enabled);
    }
  }

  function draw(now) {
    if (!enabled) {
      ctx.clearRect(0, 0, width, height);
      rafId = null;
      return;
    }

    const t = now * 0.001;
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.vy;
      f.x += Math.sin(t * f.drift + f.phase) * 0.42;

      if (f.y > height + 8) {
        f.y = -8;
        f.x = Math.random() * width;
      }
      if (f.x < -8) f.x = width + 8;
      if (f.x > width + 8) f.x = -8;

      // Soft crystalline halo + bright snow core (visible on light studio backdrop)
      ctx.fillStyle =
        f.tint === 'ice'
          ? `rgba(148, 179, 224, ${(f.alpha * 0.42).toFixed(3)})`
          : `rgba(255, 255, 255, ${(f.alpha * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r + 1.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = window.requestAnimationFrame(draw);
  }

  function start() {
    if (!enabled || rafId !== null) return;
    rafId = window.requestAnimationFrame(draw);
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      enabled = !enabled;
      syncToggleUI();
      if (enabled) {
        start();
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    });
  }

  window.addEventListener('resize', resize);
  resize();
  syncToggleUI();
  start();

  return {
    isEnabled: () => enabled,
  };
}
