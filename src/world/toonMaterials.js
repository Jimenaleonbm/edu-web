import * as THREE from 'three';

let cachedGradientMap = null;
const textureCache = new Map();

/**
 * Shared 3-band warm cel-shading gradient map (Wind Waker / Ghibli storybook look).
 */
export function getToonGradientMap() {
  if (cachedGradientMap) return cachedGradientMap;
  const data = new Uint8Array([
    158, 158, 158, 255, // warm soft shadow
    218, 218, 218, 255, // rich midtone
    255, 255, 255, 255, // sunlit highlight
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedGradientMap = tex;
  return tex;
}

/**
 * Helper to create lightweight cel-shaded MeshToonMaterial.
 */
export function createToonMaterial(params = {}) {
  return new THREE.MeshToonMaterial({
    gradientMap: getToonGradientMap(),
    ...params,
  });
}

function getCachedTexture(key, drawFn, { repeatX = 1, repeatY = 1 } = {}) {
  if (textureCache.has(key)) return textureCache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  textureCache.set(key, tex);
  return tex;
}

export function getFlagstoneTexture() {
  return getCachedTexture(
    'flagstone',
    (ctx, w, h) => {
      ctx.fillStyle = '#e8cb94';
      ctx.fillRect(0, 0, w, h);

      // Painted golden-stone tiles
      const rows = 4;
      const tileH = h / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * 32;
        for (let c = -1; c < 5; c++) {
          const x = c * 64 + offset;
          const y = r * tileH;
          const shades = ['#edd5a3', '#e4c287', '#f0dbb0', '#dfc084'];
          ctx.fillStyle = shades[(r * 3 + c + 4) % shades.length];
          ctx.beginPath();
          ctx.roundRect(x + 3, y + 3, 58, tileH - 6, 8);
          ctx.fill();
          ctx.strokeStyle = 'rgba(145, 102, 54, 0.28)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    },
    { repeatX: 3, repeatY: 3 }
  );
}

export function getWoodPlankTexture() {
  return getCachedTexture(
    'wood_plank',
    (ctx, w, h) => {
      ctx.fillStyle = '#b98149';
      ctx.fillRect(0, 0, w, h);
      const planks = 6;
      const ph = h / planks;
      const tones = ['#c48c52', '#b37a43', '#bf864c', '#aa723c'];
      for (let i = 0; i < planks; i++) {
        ctx.fillStyle = tones[i % tones.length];
        ctx.fillRect(0, i * ph + 2, w, ph - 3);
        ctx.fillStyle = 'rgba(92, 56, 26, 0.25)';
        ctx.fillRect(0, i * ph, w, 2);
        // Subtle painterly grain lines
        ctx.strokeStyle = 'rgba(110, 68, 30, 0.18)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, i * ph + ph * 0.45);
        ctx.bezierCurveTo(80, i * ph + ph * 0.35, 170, i * ph + ph * 0.6, w, i * ph + ph * 0.45);
        ctx.stroke();
      }
    },
    { repeatX: 2, repeatY: 2 }
  );
}

export function getPainterlyGrassTexture() {
  return getCachedTexture(
    'grass',
    (ctx, w, h) => {
      ctx.fillStyle = '#6dbb5f';
      ctx.fillRect(0, 0, w, h);
      // Soft meadow patches
      for (let i = 0; i < 42; i++) {
        const x = (i * 53) % w;
        const y = (i * 97) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(138, 212, 108, 0.48)' : 'rgba(72, 152, 74, 0.28)';
        ctx.beginPath();
        ctx.ellipse(x, y, 18, 9, (i % 5) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      // Tiny sunlit blossoms
      for (let i = 0; i < 14; i++) {
        const x = (i * 71 + 19) % w;
        const y = (i * 113 + 31) % h;
        ctx.fillStyle = i % 3 === 0 ? '#fff6cf' : '#ffd0df';
        ctx.beginPath();
        ctx.arc(x, y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { repeatX: 3, repeatY: 3 }
  );
}

export function getShojiTexture() {
  return getCachedTexture('shoji', (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#fff7d6');
    grad.addColorStop(1, '#f7d58b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#6b422a';
    ctx.lineWidth = 8;
    for (let x = 0; x <= w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });
}

export function getRoofTileTexture(baseColor = '#2c4f73', ridgeColor = '#1e3954') {
  return getCachedTexture(
    `roof_${baseColor}`,
    (ctx, w, h) => {
      ctx.fillStyle = baseColor;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = ridgeColor;
      ctx.lineWidth = 4;
      for (let y = 0; y < h; y += 32) {
        for (let x = 0; x < w; x += 32) {
          ctx.beginPath();
          ctx.arc(x + 16, y + 16, 15, 0, Math.PI);
          ctx.stroke();
        }
      }
    },
    { repeatX: 3, repeatY: 3 }
  );
}

export function getWaterfallTexture() {
  return getCachedTexture(
    'waterfall',
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#6bd0f7');
      grad.addColorStop(0.5, '#4bb9eb');
      grad.addColorStop(1, '#6bd0f7');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Sparkling stylized foam streaks
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      for (let i = 0; i < 14; i++) {
        const x = ((i * 39) % (w - 18)) + 6;
        const y = (i * 57) % h;
        ctx.beginPath();
        ctx.roundRect(x, y, 8 + (i % 3) * 4, 48 + (i % 4) * 18, 6);
        ctx.fill();
      }
    },
    { repeatX: 1, repeatY: 2 }
  );
}

export function getSoftShadowTexture() {
  return getCachedTexture('soft_shadow', (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(22, 34, 52, 0.34)');
    grad.addColorStop(0.55, 'rgba(22, 34, 52, 0.16)');
    grad.addColorStop(1, 'rgba(22, 34, 52, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}

/**
 * Lightweight baked ground shadow disc (replaces expensive real-time shadow maps!).
 */
export function createBakedShadow(radius = 0.85) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: getSoftShadowTexture(),
      transparent: true,
      depthWrite: false,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.04;
  return mesh;
}
