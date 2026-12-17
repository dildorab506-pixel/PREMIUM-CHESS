import * as THREE from 'three';

function makePrng(seed: number) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function createMarbleCanvas(
  baseHex: string,
  veinHex: string,
  accentHex: string,
  size = 512,
  seed = 1,
  grainStrength = 9,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = makePrng(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 320; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 12 + rand() * 58;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, accentHex);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  for (let v = 0; v < 22; v++) {
    ctx.beginPath();
    let vx = rand() * size;
    let vy = rand() * size;
    ctx.moveTo(vx, vy);
    const steps = 18;
    const angleBase = rand() * Math.PI * 2;
    for (let st = 0; st < steps; st++) {
      const a = angleBase + (rand() - 0.5) * 1.25;
      vx += Math.cos(a) * (size / 16);
      vy += Math.sin(a) * (size / 16);
      ctx.lineTo(vx, vy);
    }
    ctx.strokeStyle = veinHex;
    ctx.lineWidth = 0.6 + rand() * 2.2;
    ctx.stroke();
  }

  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const grain = (rand() - 0.5) * grainStrength;
    d[i] = Math.max(0, Math.min(255, d[i] + grain));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + grain));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + grain));
  }
  ctx.putImageData(imgData, 0, 0);

  return canvas;
}

function createFiligreeNormalCanvas(size = 512): HTMLCanvasElement {
  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const ctx = heightCanvas.getContext('2d')!;

  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, size, size);

  const drawScroll = (cx: number, cy: number, r: number, flip = 1) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(flip, 1);
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineCap = 'round';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    for (let t = 0; t < Math.PI * 2.35; t += 0.12) {
      const rad = r * (1 - t / (Math.PI * 3.1));
      const px = Math.cos(t) * rad;
      const py = Math.sin(t) * rad;
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  const step = size / 4;
  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      const cx = gx * step + step * 0.5;
      const cy = gy * step + step * 0.5;
      drawScroll(cx - step * 0.18, cy, step * 0.28, 1);
      drawScroll(cx + step * 0.18, cy, step * 0.28, -1);

      ctx.fillStyle = '#d8d8d8';
      ctx.beginPath();
      ctx.moveTo(cx, cy - step * 0.22);
      ctx.lineTo(cx + step * 0.14, cy);
      ctx.lineTo(cx, cy + step * 0.22);
      ctx.lineTo(cx - step * 0.14, cy);
      ctx.closePath();
      ctx.fill();
    }
  }

  const src = ctx.getImageData(0, 0, size, size).data;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = size;
  outCanvas.height = size;
  const octx = outCanvas.getContext('2d')!;
  const outImg = octx.createImageData(size, size);
  const dst = outImg.data;
  const strength = 2.4;

  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return src[(wy * size + wx) * 4] / 255;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * size + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  octx.putImageData(outImg, 0, 0);
  return outCanvas;
}

function createEmbroideredRobeCanvas(isWhite: boolean, size = 512): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const base = isWhite ? '#e2d8c8' : '#161822';
  const foldDark = isWhite ? 'rgba(150, 136, 115, 0.28)' : 'rgba(6, 7, 10, 0.52)';
  const foldLight = isWhite ? 'rgba(246, 240, 228, 0.3)' : 'rgba(46, 50, 68, 0.25)';
  const gold = isWhite ? '#c69836' : '#b28232';
  const goldBright = isWhite ? '#e3c067' : '#d6a64c';

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  const pleats = 14;
  for (let i = 0; i < pleats; i++) {
    const x0 = (i / pleats) * size;
    const w = size / pleats;
    const grad = ctx.createLinearGradient(x0, 0, x0 + w, 0);
    grad.addColorStop(0, foldDark);
    grad.addColorStop(0.35, foldLight);
    grad.addColorStop(0.65, 'rgba(0,0,0,0)');
    grad.addColorStop(1, foldDark);
    ctx.fillStyle = grad;
    ctx.fillRect(x0, 0, w, size);
  }

  const hemY = size * 0.86;
  ctx.strokeStyle = gold;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, hemY);
  ctx.lineTo(size, hemY);
  ctx.stroke();

  ctx.strokeStyle = goldBright;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, hemY + 12);
  ctx.lineTo(size, hemY + 12);
  ctx.stroke();

  const motifs = 8;
  for (let m = 0; m < motifs; m++) {
    const mx = ((m + 0.5) / motifs) * size;
    const my = hemY - 22;
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(mx - 12, my + 8, 10, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mx + 12, my + 8, 10, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();

    ctx.fillStyle = goldBright;
    ctx.beginPath();
    ctx.moveTo(mx, my - 14);
    ctx.quadraticCurveTo(mx + 8, my, mx, my + 10);
    ctx.quadraticCurveTo(mx - 8, my, mx, my - 14);
    ctx.fill();
  }

  return canvas;
}

function createGlowingEyeCanvas(isWhite: boolean): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isWhite ? '#06334a' : '#3a0b05';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size * 0.48);
  if (isWhite) {
    grad.addColorStop(0, '#e8fcff');
    grad.addColorStop(0.28, '#7ef4ff');
    grad.addColorStop(0.62, '#0ea5e9');
    grad.addColorStop(1, '#032b42');
  } else {
    grad.addColorStop(0, '#fff4e0');
    grad.addColorStop(0.28, '#fb923c');
    grad.addColorStop(0.62, '#dc2626');
    grad.addColorStop(1, '#3b0704');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return canvas;
}

function createSelectionRuneTexture(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(c, c, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, 90, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r1 = i % 2 === 0 ? 90 : 96;
    const r2 = 108;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    ctx.lineTo(c + Math.cos(a) * r2, c + Math.sin(a) * r2);
    ctx.lineWidth = i % 2 === 0 ? 3 : 1.5;
    ctx.stroke();
  }

  const grad = ctx.createRadialGradient(c, c, 35, c, c, 120);
  grad.addColorStop(0, 'rgba(255,255,255,0.14)');
  grad.addColorStop(0.7, 'rgba(255,255,255,0.05)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return canvas;
}

function createRadialGlowTexture(): HTMLCanvasElement {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
  grad.addColorStop(0.28, 'rgba(220, 248, 255, 0.55)');
  grad.addColorStop(0.62, 'rgba(130, 210, 255, 0.16)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function createContactShadowTexture(): HTMLCanvasElement {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.58, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export interface ProceduralTextureSet {
  whiteStoneMap: THREE.CanvasTexture;
  blackStoneMap: THREE.CanvasTexture;
  whiteRobeMap: THREE.CanvasTexture;
  blackRobeMap: THREE.CanvasTexture;
  filigreeNormalMap: THREE.CanvasTexture;
  whiteEyeMap: THREE.CanvasTexture;
  blackEyeMap: THREE.CanvasTexture;
  lightTileMap: THREE.CanvasTexture;
  darkTileMap: THREE.CanvasTexture;
  hallFloorMap: THREE.CanvasTexture;
  runeRingMap: THREE.CanvasTexture;
  sparkMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const makeTex = (canvas: HTMLCanvasElement, repeat = 1, srgb = true) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  };

  // Rich muted porcelain-ivory & deep obsidian-porcelain maps (zero blinding glare!)
  const whiteStoneMap = makeTex(
    createMarbleCanvas('#e0d7c7', 'rgba(170, 156, 134, 0.2)', 'rgba(246, 240, 228, 0.14)', 512, 11, 5),
    1,
    true,
  );
  const blackStoneMap = makeTex(
    createMarbleCanvas('#151720', 'rgba(62, 66, 86, 0.2)', 'rgba(8, 9, 12, 0.28)', 512, 27, 5),
    1,
    true,
  );

  const whiteRobeMap = makeTex(createEmbroideredRobeCanvas(true, 512), 1, true);
  const blackRobeMap = makeTex(createEmbroideredRobeCanvas(false, 512), 1, true);

  const filigreeNormalMap = makeTex(createFiligreeNormalCanvas(512), 2, false);

  const whiteEyeMap = makeTex(createGlowingEyeCanvas(true), 1, true);
  whiteEyeMap.wrapS = THREE.ClampToEdgeWrapping;
  whiteEyeMap.wrapT = THREE.ClampToEdgeWrapping;
  const blackEyeMap = makeTex(createGlowingEyeCanvas(false), 1, true);
  blackEyeMap.wrapS = THREE.ClampToEdgeWrapping;
  blackEyeMap.wrapT = THREE.ClampToEdgeWrapping;

  // Darker, richer, glare-free marble board tiles with clean mineral veining
  const lightTileMap = makeTex(
    createMarbleCanvas('#b8b0a2', 'rgba(104, 100, 94, 0.32)', 'rgba(220, 214, 202, 0.14)', 512, 41, 7),
    1,
    true,
  );
  const darkTileMap = makeTex(
    createMarbleCanvas('#1b1d25', 'rgba(64, 68, 82, 0.26)', 'rgba(10, 11, 15, 0.3)', 512, 73, 7),
    1,
    true,
  );
  const hallFloorMap = makeTex(
    createMarbleCanvas('#101117', 'rgba(42, 44, 54, 0.22)', 'rgba(5, 5, 8, 0.35)', 512, 99, 6),
    6,
    true,
  );

  const runeRingMap = makeTex(createSelectionRuneTexture(), 1, true);
  runeRingMap.wrapS = THREE.ClampToEdgeWrapping;
  runeRingMap.wrapT = THREE.ClampToEdgeWrapping;

  const sparkMap = makeTex(createRadialGlowTexture(), 1, true);
  sparkMap.wrapS = THREE.ClampToEdgeWrapping;
  sparkMap.wrapT = THREE.ClampToEdgeWrapping;

  const contactShadowMap = makeTex(createContactShadowTexture(), 1, true);
  contactShadowMap.wrapS = THREE.ClampToEdgeWrapping;
  contactShadowMap.wrapT = THREE.ClampToEdgeWrapping;

  return {
    whiteStoneMap,
    blackStoneMap,
    whiteRobeMap,
    blackRobeMap,
    filigreeNormalMap,
    whiteEyeMap,
    blackEyeMap,
    lightTileMap,
    darkTileMap,
    hallFloorMap,
    runeRingMap,
    sparkMap,
    contactShadowMap,
    dispose: () => {
      whiteStoneMap.dispose();
      blackStoneMap.dispose();
      whiteRobeMap.dispose();
      blackRobeMap.dispose();
      filigreeNormalMap.dispose();
      whiteEyeMap.dispose();
      blackEyeMap.dispose();
      lightTileMap.dispose();
      darkTileMap.dispose();
      hallFloorMap.dispose();
      runeRingMap.dispose();
      sparkMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
