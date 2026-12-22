/**
 * Carto-inspired hand-painted gouache & watercolor 2D Canvas art engine.
 * Features warm lineless shapes, subtle cold-press paper grain, dappled brushwork,
 * golden-afternoon Kamakura lighting, and expressive storybook character sprites.
 */

export const PALETTE = {
  // Ground & terrain
  meadowBase: '#c6d196',
  meadowSun: '#ddd69d',
  meadowShadow: '#9db178',
  meadowDeep: '#7f9963',
  sandWarm: '#ecd6a7',
  sandSun: '#f5e4be',
  sandWet: '#d4b580',
  pathCream: '#efe2c6',
  pathStoneA: '#e4d3b0',
  pathStoneB: '#f5ecda',
  pathStoneC: '#d8c29c',
  cliffLight: '#c89b6e',
  cliffMid: '#ab7c52',
  cliffDark: '#7d5639',
  cliffMoss: '#8da667',

  // Water
  canalMid: '#68b2be',
  canalShallow: '#8ecbc9',
  canalDeep: '#4b92a3',
  seaDeep: '#4c96aa',
  seaMid: '#62aebc',
  seaShallow: '#86c6c7',
  seaFoam: '#f8f2e4',

  // Architecture & wood
  plasterLight: '#f6ecda',
  plasterMid: '#eadbc0',
  plasterShadow: '#d4c09e',
  woodLight: '#b88557',
  woodMid: '#8f623f',
  woodDark: '#63412b',
  roofIndigo: '#445978',
  roofIndigoLight: '#5a7294',
  roofIndigoDark: '#30415c',
  roofTerracotta: '#c05e44',
  roofTerracottaLight: '#d47459',
  roofTerracottaDark: '#96432e',
  roofMatcha: '#487d5e',
  roofMatchaLight: '#5f9676',
  roofMatchaDark: '#335d45',
  vermilion: '#cf533c',
  vermilionLight: '#e26d55',
  vermilionDark: '#9f3927',
  windowGlow: '#fce29a',
  windowWarm: '#f6c86e',

  // Soft shadows & ink-free accents
  shadowWarm: 'rgba(72, 54, 38, 0.20)',
  shadowSoft: 'rgba(72, 54, 38, 0.12)',
  inkWarm: '#4b382a',
};

export function createSeededRng(seed = 1337) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a tileable cold-press watercolor paper grain canvas for authentic storybook warmth.
 */
export function createPaperGrainCanvas(size = 220) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rng = createSeededRng(4207);

  // Subtle warm speckle tooth
  for (let i = 0; i < 2400; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 0.6 + rng() * 1.5;
    const bright = rng() > 0.48;
    ctx.fillStyle = bright
      ? `rgba(255, 250, 238, ${0.03 + rng() * 0.05})`
      : `rgba(112, 88, 62, ${0.025 + rng() * 0.045})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate horizontal paper fibers
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 110; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 8 + rng() * 24;
    ctx.strokeStyle =
      rng() > 0.5 ? 'rgba(255, 250, 240, 0.05)' : 'rgba(120, 92, 62, 0.035)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rng() - 0.5) * 3);
    ctx.stroke();
  }

  return c;
}

/**
 * Organic soft-edged gouache shape (used for foliage, rocks, clouds, meadow washes).
 */
export function drawGouacheBlob(ctx, cx, cy, rx, ry, color, rng, wobble = 0.14, steps = 14) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const ang = (i / steps) * Math.PI * 2;
    const jitter = 1 + (rng() - 0.5) * 2 * wobble;
    pts.push({
      x: cx + Math.cos(ang) * rx * jitter,
      y: cy + Math.sin(ang) * ry * jitter,
    });
  }
  for (let i = 0; i < steps; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % steps];
    const midX = (curr.x + next.x) * 0.5;
    const midY = (curr.y + next.y) * 0.5;
    if (i === 0) ctx.moveTo(midX, midY);
    else ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
  }
  const first = pts[0];
  const second = pts[1];
  ctx.quadraticCurveTo(first.x, first.y, (first.x + second.x) * 0.5, (first.y + second.y) * 0.5);
  ctx.closePath();
  ctx.fill();
}

export function drawSoftShadow(ctx, x, y, rx, ry, alpha = 0.2) {
  const grad = ctx.createRadialGradient(x, y, rx * 0.15, x, y, rx);
  grad.addColorStop(0, `rgba(68, 49, 34, ${alpha})`);
  grad.addColorStop(0.7, `rgba(68, 49, 34, ${alpha * 0.55})`);
  grad.addColorStop(1, 'rgba(68, 49, 34, 0)');
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / Math.max(1, rx));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Hand-painted mossy sandstone boulder (inspired directly by Carto's sculpted ochre rocks).
 */
export function drawMossBoulder(ctx, x, y, scale = 1, seed = 11) {
  const rng = createSeededRng(seed);
  drawSoftShadow(ctx, x + 5 * scale, y + 6 * scale, 28 * scale, 13 * scale, 0.22);

  // Main warm ochre body
  drawGouacheBlob(ctx, x, y - 6 * scale, 24 * scale, 18 * scale, PALETTE.cliffMid, rng, 0.18, 12);
  // Warm sunlit top-left facet
  drawGouacheBlob(
    ctx,
    x - 5 * scale,
    y - 12 * scale,
    16 * scale,
    10 * scale,
    PALETTE.cliffLight,
    rng,
    0.16,
    10
  );
  // Shaded bottom-right facet
  drawGouacheBlob(
    ctx,
    x + 8 * scale,
    y - 2 * scale,
    13 * scale,
    8 * scale,
    PALETTE.cliffDark,
    rng,
    0.14,
    9
  );
  // Cozy sage moss cap
  drawGouacheBlob(
    ctx,
    x - 4 * scale,
    y - 16 * scale,
    13 * scale,
    6.5 * scale,
    PALETTE.cliffMoss,
    rng,
    0.18,
    10
  );
  drawGouacheBlob(
    ctx,
    x - 7 * scale,
    y - 18 * scale,
    7 * scale,
    3.5 * scale,
    '#b5c982',
    rng,
    0.15,
    8
  );
}

/**
 * Hand-painted Japanese trees: sakura blossom, sunlit coastal pine, and weeping willow.
 */
export function drawPainterlyTree(ctx, x, y, type = 'sakura', scale = 1, seed = 7, sway = 0) {
  const rng = createSeededRng(seed);
  const s = scale;
  const sw = sway * 3.5 * s;

  // Dappled ground shadow
  drawSoftShadow(ctx, x + 8 * s, y + 7 * s, 38 * s, 17 * s, 0.21);

  if (type === 'willow') {
    // Graceful curved trunk
    ctx.strokeStyle = PALETTE.woodMid;
    ctx.lineWidth = 10 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 6 * s, y - 24 * s, x + 3 * s + sw * 0.3, y - 48 * s);
    ctx.stroke();

    // Soft weeping foliage dome
    const cy = y - 54 * s;
    drawGouacheBlob(ctx, x + sw, cy, 34 * s, 22 * s, '#779d66', rng, 0.14, 14);
    drawGouacheBlob(ctx, x - 6 * s + sw, cy - 6 * s, 26 * s, 16 * s, '#96b877', rng, 0.13, 12);
    drawGouacheBlob(ctx, x - 10 * s + sw, cy - 11 * s, 16 * s, 9 * s, '#b8cf8c', rng, 0.12, 10);

    // Drooping willow curtain tendrils
    ctx.lineCap = 'round';
    for (let i = -4; i <= 4; i++) {
      const tx = x + i * 7.5 * s + sw;
      const topY = cy + 4 * s - Math.abs(i) * 1.4 * s;
      const len = (24 + (4 - Math.abs(i)) * 4.5) * s;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(130, 168, 102, 0.88)' : 'rgba(164, 194, 124, 0.85)';
      ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      ctx.moveTo(tx, topY);
      ctx.quadraticCurveTo(tx + sw * 1.2 + i * 0.8 * s, topY + len * 0.55, tx + sw * 1.6, topY + len);
      ctx.stroke();
    }
    return;
  }

  // Sturdy hand-painted wooden trunk + sunlit bark strip
  ctx.fillStyle = PALETTE.woodMid;
  ctx.beginPath();
  ctx.moveTo(x - 6.5 * s, y + 2 * s);
  ctx.quadraticCurveTo(x - 4.5 * s, y - 16 * s, x - 3.5 * s + sw * 0.3, y - 34 * s);
  ctx.lineTo(x + 4.5 * s + sw * 0.3, y - 34 * s);
  ctx.quadraticCurveTo(x + 5.5 * s, y - 16 * s, x + 7.5 * s, y + 2 * s);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.woodLight;
  ctx.beginPath();
  ctx.moveTo(x - 4.2 * s, y);
  ctx.lineTo(x - 2.2 * s + sw * 0.25, y - 32 * s);
  ctx.lineTo(x + 0.5 * s + sw * 0.25, y - 32 * s);
  ctx.lineTo(x - 1 * s, y);
  ctx.closePath();
  ctx.fill();

  const pal =
    type === 'sakura'
      ? { deep: '#d67e95', mid: '#f0a7b9', light: '#fbd0da', dot: '#fff0f3' }
      : type === 'autumn'
        ? { deep: '#b8553b', mid: '#dc794e', light: '#f0a268', dot: '#fbd299' }
        : { deep: '#5f8554', mid: '#80a668', light: '#a6c47e', dot: '#d1df9d' };

  const cy = y - 48 * s;
  // Back shaded puff clusters
  drawGouacheBlob(ctx, x - 14 * s + sw, cy + 6 * s, 21 * s, 17 * s, pal.deep, rng, 0.14, 12);
  drawGouacheBlob(ctx, x + 15 * s + sw, cy + 7 * s, 22 * s, 17 * s, pal.deep, rng, 0.14, 12);
  drawGouacheBlob(ctx, x + sw, cy - 3 * s, 27 * s, 22 * s, pal.mid, rng, 0.14, 14);
  // Mid sunlit tufts
  drawGouacheBlob(ctx, x - 11 * s + sw, cy - 5 * s, 18 * s, 14 * s, pal.light, rng, 0.14, 11);
  drawGouacheBlob(ctx, x + 8 * s + sw, cy - 11 * s, 16 * s, 13 * s, pal.light, rng, 0.14, 11);
  // Painterly sunlit stipple dabs
  ctx.fillStyle = pal.dot;
  for (let i = 0; i < 7; i++) {
    const dx = (rng() - 0.52) * 32 * s;
    const dy = (rng() - 0.62) * 22 * s;
    ctx.beginPath();
    ctx.ellipse(x + dx + sw, cy + dy, (3 + rng() * 3.5) * s, (2 + rng() * 2) * s, rng(), 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Tall swaying Kamakura bamboo cluster.
 */
export function drawBambooCluster(ctx, x, y, scale = 1, seed = 23, sway = 0) {
  const rng = createSeededRng(seed);
  const s = scale;
  drawSoftShadow(ctx, x + 4 * s, y + 3 * s, 22 * s, 9 * s, 0.16);

  const stalks = [
    { ox: -10, h: 78, lean: -5, col: '#699159' },
    { ox: -2, h: 94, lean: 2, col: '#7da868' },
    { ox: 7, h: 84, lean: 6, col: '#5f8751' },
    { ox: 14, h: 68, lean: 10, col: '#8bb474' },
  ];

  for (const st of stalks) {
    const bx = x + st.ox * s;
    const tx = bx + (st.lean + sway * 5.5) * s;
    const ty = y - st.h * s;

    ctx.strokeStyle = st.col;
    ctx.lineWidth = 4.6 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.quadraticCurveTo((bx + tx) * 0.5, y - st.h * 0.52 * s, tx, ty);
    ctx.stroke();

    // Pale bamboo joints
    ctx.strokeStyle = '#c9dc9f';
    ctx.lineWidth = 1.6 * s;
    for (let k = 1; k <= 3; k++) {
      const f = k / 4;
      const jx = bx + (tx - bx) * f;
      const jy = y - st.h * f * s;
      ctx.beginPath();
      ctx.moveTo(jx - 3 * s, jy);
      ctx.lineTo(jx + 3 * s, jy);
      ctx.stroke();
    }

    // Feathery brushed bamboo leaves near crown
    for (let l = 0; l < 5; l++) {
      const ang = -Math.PI * 0.9 + rng() * Math.PI * 0.8;
      const lx = tx + (rng() - 0.5) * 14 * s;
      const ly = ty + rng() * 20 * s;
      ctx.fillStyle = l % 2 === 0 ? '#8eb872' : '#6f9c5d';
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang + sway * 0.12);
      ctx.beginPath();
      ctx.ellipse(7 * s, 0, 9 * s, 2.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

/**
 * Hand-painted Japanese building in soft 3/4 top-down Carto perspective (facing forward!).
 */
export function drawPainterlyBuilding(ctx, opts) {
  const {
    x,
    y, // bottom-center ground anchor
    w = 210,
    h = 110, // wall height
    roofH = 66,
    roofTone = 'indigo', // 'indigo' | 'terracotta' | 'matcha'
    wallTone = 'plaster', // 'plaster' | 'timber'
    norenText = '',
    norenColor = '#3f6e55',
    awningColors = null, // ['#487d5e', '#f5ecda']
    windows = 3,
    lanterns = 0,
    doorOffsetX = 0,
    seed = 101,
    glow = 1,
  } = opts;

  const rng = createSeededRng(seed);
  const roofPal =
    roofTone === 'terracotta'
      ? {
          base: PALETTE.roofTerracotta,
          light: PALETTE.roofTerracottaLight,
          dark: PALETTE.roofTerracottaDark,
        }
      : roofTone === 'matcha'
        ? {
            base: PALETTE.roofMatcha,
            light: PALETTE.roofMatchaLight,
            dark: PALETTE.roofMatchaDark,
          }
        : {
            base: PALETTE.roofIndigo,
            light: PALETTE.roofIndigoLight,
            dark: PALETTE.roofIndigoDark,
          };

  const left = x - w * 0.5;
  const topWall = y - h;

  // 1. Soft painterly ambient ground shadow
  drawSoftShadow(ctx, x + 8, y + 6, w * 0.58, 28, 0.24);

  // 2. Stone plinth / foundation step
  ctx.fillStyle = '#a89a84';
  ctx.beginPath();
  ctx.roundRect(left - 4, y - 12, w + 8, 16, 6);
  ctx.fill();
  ctx.fillStyle = '#c4b69d';
  ctx.beginPath();
  ctx.roundRect(left - 2, y - 12, w + 4, 7, 4);
  ctx.fill();

  // 3. Textured Plaster or Cedar Walls (no black outlines!)
  const wallGrad = ctx.createLinearGradient(left, topWall, left + w, y);
  if (wallTone === 'timber') {
    wallGrad.addColorStop(0, '#c89b6e');
    wallGrad.addColorStop(0.6, '#b18054');
    wallGrad.addColorStop(1, '#986a42');
  } else {
    wallGrad.addColorStop(0, PALETTE.plasterLight);
    wallGrad.addColorStop(0.65, PALETTE.plasterMid);
    wallGrad.addColorStop(1, PALETTE.plasterShadow);
  }
  ctx.fillStyle = wallGrad;
  ctx.beginPath();
  ctx.roundRect(left, topWall, w, h - 8, 5);
  ctx.fill();

  // Subtle horizontal clapboard / plaster brush dabs
  ctx.fillStyle = wallTone === 'timber' ? 'rgba(92, 58, 34, 0.14)' : 'rgba(176, 148, 110, 0.12)';
  for (let i = 0; i < 8; i++) {
    const bx = left + 8 + rng() * (w - 46);
    const by = topWall + 14 + rng() * (h - 32);
    ctx.fillRect(bx, by, 24 + rng() * 30, 3 + rng() * 3);
  }

  // Lower dark-cedar wainscoting along base of wall (classic machiya/kissaten look)
  ctx.fillStyle = PALETTE.woodMid;
  ctx.fillRect(left, y - 34, w, 24);
  ctx.fillStyle = 'rgba(68, 42, 24, 0.25)';
  for (let px = left + 10; px < left + w - 6; px += 12) {
    ctx.fillRect(px, y - 34, 2, 24);
  }

  // Vertical & horizontal cedar timber framing beams
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(left, topWall, 7, h - 8);
  ctx.fillRect(left + w - 7, topWall, 7, h - 8);
  ctx.fillRect(left, topWall + h * 0.42, w, 5);

  // Soft cast shadow from overhanging roof eaves onto upper wall
  const eaveShadow = ctx.createLinearGradient(0, topWall, 0, topWall + 22);
  eaveShadow.addColorStop(0, 'rgba(58, 40, 28, 0.32)');
  eaveShadow.addColorStop(1, 'rgba(58, 40, 28, 0)');
  ctx.fillStyle = eaveShadow;
  ctx.fillRect(left, topWall, w, 22);

  // 4. Warm Glowing Shoji Lattice Windows
  const winY = topWall + 22;
  const winW = 28;
  const winH = 26;
  const doorX = x + doorOffsetX;
  for (let i = 0; i < windows; i++) {
    const frac = (i + 0.5) / windows;
    const wx = left + 16 + frac * (w - 32) - winW * 0.5;
    if (Math.abs(wx + winW * 0.5 - doorX) < 34 && h < 120) continue;

    // Timber frame
    ctx.fillStyle = PALETTE.woodDark;
    ctx.beginPath();
    ctx.roundRect(wx - 3, winY - 3, winW + 6, winH + 6, 3);
    ctx.fill();

    // Warm sunlit paper glow inside
    const wg = ctx.createLinearGradient(wx, winY, wx, winY + winH);
    wg.addColorStop(0, '#fff4cf');
    wg.addColorStop(1, glow > 0.5 ? PALETTE.windowWarm : '#e8d7b2');
    ctx.fillStyle = wg;
    ctx.fillRect(wx, winY, winW, winH);

    // Shoji wooden kumiko crossbars
    ctx.fillStyle = 'rgba(110, 74, 46, 0.55)';
    ctx.fillRect(wx + winW * 0.5 - 1, winY, 2, winH);
    ctx.fillRect(wx, winY + winH * 0.5 - 1, winW, 2);
  }

  // 5. Welcoming Sliding Timber Doorway + Stone Welcome Step
  const doorW = 46;
  const doorH = 54;
  const dx = doorX - doorW * 0.5;
  const dy = y - doorH - 8;

  // Warm stone entrance step
  ctx.fillStyle = '#ddd0b3';
  ctx.beginPath();
  ctx.roundRect(dx - 8, y - 6, doorW + 16, 14, 6);
  ctx.fill();

  // Warm inviting interior glow behind sliding door
  ctx.fillStyle = PALETTE.woodDark;
  ctx.beginPath();
  ctx.roundRect(dx - 3, dy - 3, doorW + 6, doorH + 5, 4);
  ctx.fill();
  const doorGrad = ctx.createLinearGradient(dx, dy, dx, dy + doorH);
  doorGrad.addColorStop(0, '#85583a');
  doorGrad.addColorStop(0.55, '#f6d68c');
  doorGrad.addColorStop(1, '#e8b664');
  ctx.fillStyle = doorGrad;
  ctx.fillRect(dx, dy, doorW, doorH);
  // Sliding shoji panel divider
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(dx + doorW * 0.5 - 1.5, dy, 3, doorH);
  ctx.fillStyle = 'rgba(99, 65, 43, 0.35)';
  ctx.fillRect(dx, dy + 28, doorW, 2.5);

  // Traditional Japanese Noren Curtain over doorway!
  if (norenText) {
    const nw = doorW + 10;
    const nx = doorX - nw * 0.5;
    const ny = dy - 2;
    const panels = 3;
    const pw = (nw - 4) / panels;
    for (let p = 0; p < panels; p++) {
      ctx.fillStyle = norenColor;
      ctx.beginPath();
      ctx.roundRect(nx + p * (pw + 2), ny, pw, 22, [2, 2, 4, 4]);
      ctx.fill();
      // Subtle cloth highlight
      ctx.fillStyle = 'rgba(255, 248, 232, 0.14)';
      ctx.fillRect(nx + p * (pw + 2) + 2, ny + 2, pw - 4, 5);
    }
    // Bamboo hanging rod
    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(nx - 4, ny - 3, nw + 8, 3.5);
    // Painted kanji emblem on center noren flap
    ctx.save();
    ctx.fillStyle = '#fbf4e4';
    ctx.font = '700 13px "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(norenText, doorX, ny + 12);
    ctx.restore();
  }

  // Optional Striped Café / Market Awning (neatly framed left of doorway so it never overlaps noren!)
  if (awningColors) {
    const maxAwW = Math.max(42, dx - left - 18);
    const awW = Math.min(w * 0.34, maxAwW);
    const awX = left + 10;
    const awY = topWall + h * 0.42;
    const stripes = 5;
    const sw = awW / stripes;
    // Soft shadow under awning
    ctx.fillStyle = 'rgba(60, 42, 28, 0.18)';
    ctx.fillRect(awX + 2, awY + 18, awW, 10);
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? awningColors[0] : awningColors[1];
      ctx.beginPath();
      ctx.moveTo(awX + i * sw, awY);
      ctx.lineTo(awX + (i + 1) * sw, awY);
      ctx.lineTo(awX + (i + 1) * sw + 2, awY + 18);
      ctx.lineTo(awX + i * sw + 2, awY + 18);
      ctx.closePath();
      ctx.fill();
      // Scalloped bottom hem
      ctx.beginPath();
      ctx.arc(awX + (i + 0.5) * sw + 2, awY + 18, sw * 0.5, 0, Math.PI);
      ctx.fill();
    }
  }

  // 6. Sculpted Curved Japanese Kawara Tiled Roof (painterly brushwork!)
  const overhang = 18;
  const rLeft = left - overhang;
  const rRight = left + w + overhang;
  const rBaseY = topWall + 8;
  const rPeakY = topWall - roofH;
  const ridgeInset = w * 0.16;

  // Main curved hipped roof silhouette
  const roofGrad = ctx.createLinearGradient(0, rPeakY, 0, rBaseY);
  roofGrad.addColorStop(0, roofPal.light);
  roofGrad.addColorStop(0.65, roofPal.base);
  roofGrad.addColorStop(1, roofPal.dark);
  ctx.fillStyle = roofGrad;
  ctx.beginPath();
  ctx.moveTo(rLeft, rBaseY);
  ctx.quadraticCurveTo(rLeft + 16, rBaseY - roofH * 0.38, left + ridgeInset, rPeakY);
  ctx.lineTo(left + w - ridgeInset, rPeakY);
  ctx.quadraticCurveTo(rRight - 16, rBaseY - roofH * 0.38, rRight, rBaseY);
  ctx.quadraticCurveTo(x, rBaseY + 6, rLeft, rBaseY);
  ctx.closePath();
  ctx.fill();

  // Hand-painted vertical tile ribs (kawara strokes)
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.15)';
  ctx.lineWidth = 2;
  const ribCount = Math.max(7, Math.floor(w / 18));
  for (let i = 1; i < ribCount; i++) {
    const f = i / ribCount;
    const topX = left + ridgeInset + f * (w - ridgeInset * 2);
    const botX = rLeft + 8 + f * (rRight - rLeft - 16);
    ctx.beginPath();
    ctx.moveTo(topX, rPeakY + 6);
    ctx.quadraticCurveTo((topX + botX) * 0.5, (rPeakY + rBaseY) * 0.52, botX, rBaseY - 2);
    ctx.stroke();
  }

  // Sunlit ridge beam + curved end tiles (onigawara)
  ctx.fillStyle = roofPal.dark;
  ctx.beginPath();
  ctx.roundRect(left + ridgeInset - 6, rPeakY - 5, w - ridgeInset * 2 + 12, 10, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 246, 224, 0.28)';
  ctx.fillRect(left + ridgeInset - 2, rPeakY - 3, w - ridgeInset * 2 + 4, 3);

  // Hanging glowing paper lanterns under eaves
  if (lanterns > 0) {
    for (let i = 0; i < lanterns; i++) {
      const f = (i + 1) / (lanterns + 1);
      const lx = left + 18 + f * (w - 36);
      const ly = rBaseY + 11;
      // Warm glow halo
      const halo = ctx.createRadialGradient(lx, ly, 2, lx, ly, 16);
      halo.addColorStop(0, 'rgba(255, 212, 118, 0.45)');
      halo.addColorStop(1, 'rgba(255, 212, 118, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx, ly, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = i % 2 === 0 ? '#e36348' : '#f4cb6e';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 6.5, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(lx - 3.5, ly - 9, 7, 2.5);
      ctx.fillRect(lx - 3, ly + 7, 6, 2);
    }
  }
}

/**
 * Hand-painted Vermilion Torii Gate (land or coastal sea!).
 */
export function drawToriiGate(ctx, x, y, scale = 1, inWater = false) {
  const s = scale;
  if (!inWater) {
    drawSoftShadow(ctx, x + 5 * s, y + 4 * s, 44 * s, 11 * s, 0.22);
  } else {
    // Gentle white water foam rings around submerged pillars
    ctx.strokeStyle = 'rgba(248, 242, 228, 0.75)';
    ctx.lineWidth = 2.2 * s;
    for (const side of [-26 * s, 26 * s]) {
      ctx.beginPath();
      ctx.ellipse(x + side, y + 2 * s, 11 * s, 4.5 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Stone pillar bases (only on land)
  if (!inWater) {
    ctx.fillStyle = '#756b60';
    ctx.beginPath();
    ctx.roundRect(x - 31 * s, y - 9 * s, 14 * s, 11 * s, 3);
    ctx.roundRect(x + 17 * s, y - 9 * s, 14 * s, 11 * s, 3);
    ctx.fill();
  }

  // Twin vermilion pillars with warm highlight
  for (const side of [-24 * s, 24 * s]) {
    ctx.fillStyle = PALETTE.vermilion;
    ctx.beginPath();
    ctx.roundRect(x + side - 5 * s, y - 66 * s, 10 * s, 64 * s, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.vermilionLight;
    ctx.fillRect(x + side - 3 * s, y - 64 * s, 3 * s, 60 * s);
  }

  // Lower crossbeam (nuki)
  ctx.fillStyle = PALETTE.vermilion;
  ctx.beginPath();
  ctx.roundRect(x - 36 * s, y - 53 * s, 72 * s, 7.5 * s, 3);
  ctx.fill();

  // Center name plaque
  ctx.fillStyle = PALETTE.woodDark;
  ctx.beginPath();
  ctx.roundRect(x - 6 * s, y - 64 * s, 12 * s, 15 * s, 2);
  ctx.fill();
  ctx.fillStyle = '#f2cf7e';
  ctx.fillRect(x - 2 * s, y - 60 * s, 4 * s, 7 * s);

  // Curved upper lintel (kasagi) with dark cap
  ctx.fillStyle = PALETTE.vermilion;
  ctx.beginPath();
  ctx.moveTo(x - 45 * s, y - 69 * s);
  ctx.quadraticCurveTo(x, y - 62 * s, x + 45 * s, y - 69 * s);
  ctx.lineTo(x + 41 * s, y - 60 * s);
  ctx.quadraticCurveTo(x, y - 55 * s, x - 41 * s, y - 60 * s);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#3f3632';
  ctx.beginPath();
  ctx.moveTo(x - 47 * s, y - 71 * s);
  ctx.quadraticCurveTo(x, y - 64 * s, x + 47 * s, y - 71 * s);
  ctx.lineTo(x + 45 * s, y - 66 * s);
  ctx.quadraticCurveTo(x, y - 60 * s, x - 45 * s, y - 66 * s);
  ctx.closePath();
  ctx.fill();
}

/**
 * Carved mossy granite stone lantern (石灯籠) with warm inner candle glow.
 */
export function drawStoneLantern(ctx, x, y, scale = 1) {
  const s = scale;
  drawSoftShadow(ctx, x + 3 * s, y + 3 * s, 14 * s, 6 * s, 0.2);

  // Pedestal + column
  ctx.fillStyle = '#a49b8d';
  ctx.beginPath();
  ctx.roundRect(x - 10 * s, y - 6 * s, 20 * s, 7 * s, 3);
  ctx.fill();
  ctx.fillStyle = '#bab1a1';
  ctx.fillRect(x - 4.5 * s, y - 24 * s, 9 * s, 19 * s);

  // Lantern chamber with warm candle glow
  ctx.fillStyle = '#9b9284';
  ctx.beginPath();
  ctx.roundRect(x - 8 * s, y - 35 * s, 16 * s, 12 * s, 2);
  ctx.fill();
  ctx.fillStyle = '#fde094';
  ctx.fillRect(x - 4 * s, y - 32 * s, 8 * s, 6.5 * s);

  // Curved granite roof + finial
  ctx.fillStyle = '#8b8376';
  ctx.beginPath();
  ctx.moveTo(x - 14 * s, y - 34 * s);
  ctx.quadraticCurveTo(x, y - 47 * s, x + 14 * s, y - 34 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.cliffMoss;
  ctx.beginPath();
  ctx.ellipse(x - 3 * s, y - 39 * s, 6 * s, 2.5 * s, -0.2, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Wooden Japanese road signpost (道標) in Central Square!
 */
export function drawWoodenSignpost(ctx, x, y, scale = 1) {
  const s = scale;
  drawSoftShadow(ctx, x + 4 * s, y + 3 * s, 16 * s, 7 * s, 0.22);

  // Post
  ctx.fillStyle = PALETTE.woodMid;
  ctx.beginPath();
  ctx.roundRect(x - 4 * s, y - 44 * s, 8 * s, 46 * s, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.woodLight;
  ctx.fillRect(x - 2.5 * s, y - 42 * s, 2.5 * s, 42 * s);

  // Left arrow plank (Café)
  ctx.fillStyle = '#e8cf9d';
  ctx.beginPath();
  ctx.moveTo(x + 4 * s, y - 36 * s);
  ctx.lineTo(x - 26 * s, y - 36 * s);
  ctx.lineTo(x - 33 * s, y - 30.5 * s);
  ctx.lineTo(x - 26 * s, y - 25 * s);
  ctx.lineTo(x + 4 * s, y - 25 * s);
  ctx.closePath();
  ctx.fill();

  // Right arrow plank (Market)
  ctx.fillStyle = '#dfc18b';
  ctx.beginPath();
  ctx.moveTo(x - 4 * s, y - 24 * s);
  ctx.lineTo(x + 26 * s, y - 24 * s);
  ctx.lineTo(x + 33 * s, y - 18.5 * s);
  ctx.lineTo(x + 26 * s, y - 13 * s);
  ctx.lineTo(x - 4 * s, y - 13 * s);
  ctx.closePath();
  ctx.fill();

  // Tiny painted kanji marks on signs
  ctx.fillStyle = PALETTE.inkWarm;
  ctx.font = `700 ${Math.round(8.5 * s)}px "Noto Sans JP", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('茶', x - 13 * s, y - 30 * s);
  ctx.fillText('市', x + 13 * s, y - 18 * s);
}

/**
 * Outdoor red Japanese tea-garden parasol (野点傘) + low wooden bench!
 */
export function drawTeaUmbrellaSet(ctx, x, y, scale = 1) {
  const s = scale;
  drawSoftShadow(ctx, x + 6 * s, y + 6 * s, 34 * s, 14 * s, 0.22);

  // Low wooden tea bench covered in red cloth
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(x - 24 * s, y - 4 * s, 4 * s, 10 * s);
  ctx.fillRect(x + 20 * s, y - 4 * s, 4 * s, 10 * s);
  ctx.fillStyle = '#c94c38';
  ctx.beginPath();
  ctx.roundRect(x - 27 * s, y - 12 * s, 54 * s, 12 * s, 3);
  ctx.fill();

  // Tiny white tea cups on tray
  ctx.fillStyle = '#704d34';
  ctx.fillRect(x - 10 * s, y - 11 * s, 18 * s, 6 * s);
  ctx.fillStyle = '#f8f2e4';
  ctx.beginPath();
  ctx.arc(x - 4 * s, y - 9 * s, 2.5 * s, 0, Math.PI * 2);
  ctx.arc(x + 3 * s, y - 9 * s, 2.5 * s, 0, Math.PI * 2);
  ctx.fill();

  // Bamboo parasol pole
  ctx.fillStyle = PALETTE.woodMid;
  ctx.fillRect(x - 2 * s, y - 50 * s, 4 * s, 46 * s);

  // Broad crimson Japanese parasol canopy
  ctx.fillStyle = PALETTE.vermilion;
  ctx.beginPath();
  ctx.ellipse(x, y - 48 * s, 34 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.vermilionLight;
  ctx.beginPath();
  ctx.ellipse(x - 6 * s, y - 51 * s, 22 * s, 9 * s, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5e4be';
  ctx.beginPath();
  ctx.ellipse(x, y - 52 * s, 6 * s, 3 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawWoodenBench(ctx, x, y, scale = 1) {
  const s = scale;
  drawSoftShadow(ctx, x + 3 * s, y + 4 * s, 24 * s, 8 * s, 0.18);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(x - 19 * s, y - 6 * s, 4 * s, 10 * s);
  ctx.fillRect(x + 15 * s, y - 6 * s, 4 * s, 10 * s);
  ctx.fillStyle = PALETTE.woodLight;
  ctx.beginPath();
  ctx.roundRect(x - 23 * s, y - 14 * s, 46 * s, 9 * s, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.woodMid;
  ctx.beginPath();
  ctx.roundRect(x - 22 * s, y - 22 * s, 44 * s, 6 * s, 2);
  ctx.fill();
}

export function drawRedPostbox(ctx, x, y, scale = 1) {
  const s = scale;
  drawSoftShadow(ctx, x + 3 * s, y + 2 * s, 11 * s, 5 * s, 0.22);
  ctx.fillStyle = '#5c4b42';
  ctx.fillRect(x - 3 * s, y - 12 * s, 6 * s, 13 * s);
  ctx.fillStyle = '#cf4738';
  ctx.beginPath();
  ctx.roundRect(x - 9 * s, y - 34 * s, 18 * s, 24 * s, 4);
  ctx.fill();
  ctx.fillStyle = '#e56454';
  ctx.beginPath();
  ctx.roundRect(x - 10.5 * s, y - 37 * s, 21 * s, 6 * s, 3);
  ctx.fill();
  ctx.fillStyle = '#f9f2e4';
  ctx.font = `700 ${Math.round(9 * s)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('〒', x, y - 22 * s);
}

export function drawVendingMachine(ctx, x, y, color = '#5e96b8', scale = 1) {
  const s = scale;
  drawSoftShadow(ctx, x + 4 * s, y + 3 * s, 16 * s, 7 * s, 0.22);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x - 13 * s, y - 40 * s, 26 * s, 40 * s, 4);
  ctx.fill();
  ctx.fillStyle = '#fbf6ea';
  ctx.beginPath();
  ctx.roundRect(x - 9.5 * s, y - 35 * s, 19 * s, 17 * s, 2);
  ctx.fill();
  // Tiny pastel drink bottles
  const cols = ['#df6a5c', '#74b384', '#f2c85b', '#6ea2cf'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = cols[i];
    ctx.fillRect(x - 7.5 * s + i * 4.2 * s, y - 31 * s, 2.8 * s, 5.5 * s);
    ctx.fillStyle = cols[(i + 2) % 4];
    ctx.fillRect(x - 7.5 * s + i * 4.2 * s, y - 24 * s, 2.8 * s, 5.5 * s);
  }
  ctx.fillStyle = 'rgba(52, 42, 34, 0.55)';
  ctx.beginPath();
  ctx.roundRect(x - 8 * s, y - 11 * s, 16 * s, 6 * s, 2);
  ctx.fill();
}

export function drawBicycle(ctx, x, y, color = '#5b9b88', scale = 1) {
  const s = scale;
  drawSoftShadow(ctx, x + 2 * s, y + 2 * s, 18 * s, 5 * s, 0.16);
  ctx.strokeStyle = '#5a4e46';
  ctx.lineWidth = 2.2 * s;
  ctx.beginPath();
  ctx.arc(x - 11 * s, y - 6 * s, 6 * s, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 11 * s, y - 6 * s, 6 * s, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.moveTo(x - 11 * s, y - 6 * s);
  ctx.lineTo(x - 2 * s, y - 16 * s);
  ctx.lineTo(x + 9 * s, y - 15 * s);
  ctx.lineTo(x + 11 * s, y - 6 * s);
  ctx.stroke();
  // Woven front basket
  ctx.fillStyle = '#c89b6e';
  ctx.fillRect(x + 8 * s, y - 21 * s, 7 * s, 6 * s);
}

/**
 * Iconic green-and-cream Kamakura Enoden coastal commuter tram!
 */
export function drawEnodenTram(ctx, x, y, scale = 1) {
  const s = scale;
  const w = 172 * s;
  const h = 44 * s;
  drawSoftShadow(ctx, x, y + 6 * s, w * 0.54, 13 * s, 0.26);

  // Cream upper cabin + forest green lower body
  ctx.fillStyle = '#3d7455';
  ctx.beginPath();
  ctx.roundRect(x - w * 0.5, y - h, w, h, 10 * s);
  ctx.fill();
  ctx.fillStyle = '#f6ecd4';
  ctx.beginPath();
  ctx.roundRect(x - w * 0.5 + 2 * s, y - h + 4 * s, w - 4 * s, h * 0.52, [8 * s, 8 * s, 2, 2]);
  ctx.fill();
  // Golden belt stripe
  ctx.fillStyle = '#e5b754';
  ctx.fillRect(x - w * 0.5 + 3 * s, y - h * 0.45, w - 6 * s, 3.5 * s);

  // Curved slate roof + pantograph
  ctx.fillStyle = '#5f686e';
  ctx.beginPath();
  ctx.roundRect(x - w * 0.46, y - h - 5 * s, w * 0.92, 8 * s, 5 * s);
  ctx.fill();
  ctx.strokeStyle = '#6d655c';
  ctx.lineWidth = 1.8 * s;
  ctx.beginPath();
  ctx.moveTo(x - 10 * s, y - h - 5 * s);
  ctx.lineTo(x, y - h - 16 * s);
  ctx.lineTo(x + 10 * s, y - h - 5 * s);
  ctx.stroke();

  // Warm glowing passenger windows
  for (let i = 0; i < 6; i++) {
    const wx = x - w * 0.42 + i * 24.5 * s;
    ctx.fillStyle = '#fce59e';
    ctx.beginPath();
    ctx.roundRect(wx, y - h + 8 * s, 18 * s, 14 * s, 3 * s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.fillRect(wx + 2 * s, y - h + 10 * s, 5 * s, 10 * s);
  }
}

/**
 * Striped Japanese railway crossing gate (踏切) — blocks South Coast until ★4!
 */
export function drawCrossingGate(ctx, x, y, locked = true, scale = 1) {
  const s = scale;
  drawSoftShadow(ctx, x, y + 3 * s, 26 * s, 8 * s, 0.2);

  // Twin yellow/charcoal posts
  for (const ox of [-58 * s, 58 * s]) {
    ctx.fillStyle = '#47423e';
    ctx.beginPath();
    ctx.roundRect(x + ox - 5 * s, y - 44 * s, 10 * s, 46 * s, 3);
    ctx.fill();
    ctx.fillStyle = '#f2c852';
    for (let k = 0; k < 4; k++) {
      ctx.fillRect(x + ox - 5 * s, y - 38 * s + k * 10 * s, 10 * s, 4.5 * s);
    }
    // Red warning lamp cap
    ctx.fillStyle = locked ? '#df4e3b' : '#65a86b';
    ctx.beginPath();
    ctx.arc(x + ox, y - 47 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  if (locked) {
    // Lowered striped crossing bar
    ctx.fillStyle = '#47423e';
    ctx.beginPath();
    ctx.roundRect(x - 56 * s, y - 24 * s, 112 * s, 8 * s, 4);
    ctx.fill();
    ctx.fillStyle = '#f2c852';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(x - 48 * s + i * 17 * s, y - 24 * s, 9 * s, 8 * s);
    }
  }
}

/**
 * Soft, lineless Carto-style painterly storybook chibi character!
 */
export function drawCartoCharacter(ctx, x, y, appearance, opts = {}) {
  const {
    scale = 1,
    walkPhase = 0,
    isMoving = false,
    flip = false,
    label = null,
    badge = null,
    badgeColor = '#c96f32',
  } = opts;

  const s = scale;
  const bob = isMoving ? Math.abs(Math.sin(walkPhase)) * 3.8 * s : Math.sin(walkPhase * 0.45) * 0.8 * s;
  const swing = isMoving ? Math.sin(walkPhase) * 3.5 * s : 0;

  // Soft warm contact shadow
  drawSoftShadow(ctx, x, y + 2 * s, 14 * s, 6.2 * s, 0.24);

  ctx.save();
  ctx.translate(x, y - bob);
  if (flip) ctx.scale(-1, 1);

  // Cozy little boots
  ctx.fillStyle = '#5a4031';
  ctx.beginPath();
  ctx.ellipse(-4.5 * s, -1.5 * s + swing * 0.35, 3.6 * s, 2.5 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(4.5 * s, -1.5 * s - swing * 0.35, 3.6 * s, 2.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm explorer backpack peeking behind shoulder
  ctx.fillStyle = '#9c6844';
  ctx.beginPath();
  ctx.roundRect(-12 * s, -22 * s, 8 * s, 13 * s, 3 * s);
  ctx.fill();
  ctx.fillStyle = '#c49164';
  ctx.fillRect(-11 * s, -20 * s, 6 * s, 4 * s);

  // Soft tapered storybook tunic / haori coat (lineless!)
  ctx.fillStyle = appearance.outfit || '#4a7ea8';
  ctx.beginPath();
  ctx.moveTo(-7 * s, -24 * s);
  ctx.lineTo(7 * s, -24 * s);
  ctx.quadraticCurveTo(11 * s, -12 * s, 10.5 * s, -4 * s);
  ctx.quadraticCurveTo(0, -1.5 * s, -10.5 * s, -4 * s);
  ctx.quadraticCurveTo(-11 * s, -12 * s, -7 * s, -24 * s);
  ctx.closePath();
  ctx.fill();

  // Cream coat trim / hand-stitched hem motif (nod to Carto's poncho detail!)
  ctx.fillStyle = appearance.trim || '#f7eedc';
  ctx.beginPath();
  ctx.roundRect(-9.5 * s, -7.5 * s, 19 * s, 3.2 * s, 1.5 * s);
  ctx.fill();

  // Warm scarf / collar accent
  ctx.fillStyle = appearance.accent || '#ebb654';
  ctx.beginPath();
  ctx.ellipse(0, -22.5 * s, 8.2 * s, 3.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(3 * s, -22 * s, 4.2 * s, 9 * s, 2 * s);
  ctx.fill();

  // Little swinging sleeves/hands
  ctx.fillStyle = appearance.skin || '#f8dbc0';
  ctx.beginPath();
  ctx.arc(-9.5 * s, -13 * s - swing * 0.45, 2.8 * s, 0, Math.PI * 2);
  ctx.arc(9.5 * s, -13 * s + swing * 0.45, 2.8 * s, 0, Math.PI * 2);
  ctx.fill();

  // Back hair layer
  const hairCol = appearance.hair || '#2d3748';
  const hairHi = appearance.hairHighlight || '#50617a';
  ctx.fillStyle = hairCol;
  ctx.beginPath();
  ctx.ellipse(0, -32 * s, 12.2 * s, 10.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Round warm storybook face
  ctx.fillStyle = appearance.skin || '#f8dbc0';
  ctx.beginPath();
  ctx.ellipse(0.6 * s, -31 * s, 9.8 * s, 8.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft rosy Carto cheeks
  ctx.fillStyle = appearance.blush || 'rgba(235, 148, 138, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-4.5 * s, -28.5 * s, 2.6 * s, 1.5 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(5.8 * s, -28.5 * s, 2.6 * s, 1.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive warm-umber eyes
  ctx.fillStyle = '#36271f';
  ctx.beginPath();
  ctx.arc(-2.5 * s, -30.5 * s, 1.55 * s, 0, Math.PI * 2);
  ctx.arc(4.2 * s, -30.5 * s, 1.55 * s, 0, Math.PI * 2);
  ctx.fill();
  // Tiny catchlights
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-2.1 * s, -31 * s, 0.55 * s, 0, Math.PI * 2);
  ctx.arc(4.6 * s, -31 * s, 0.55 * s, 0, Math.PI * 2);
  ctx.fill();

  // Front hair bangs + signature hairstyle silhouette
  ctx.fillStyle = hairCol;
  ctx.beginPath();
  ctx.arc(0, -34 * s, 10.6 * s, Math.PI * 0.98, Math.PI * 2.02);
  ctx.quadraticCurveTo(4 * s, -31 * s, 0, -34.2 * s);
  ctx.quadraticCurveTo(-5 * s, -31 * s, -10.5 * s, -34 * s);
  ctx.fill();

  // Hairstyle flourishes (topknot / twin buns / bob bun)
  if (appearance.style === 'topknot' || appearance.style === 'bob_bun') {
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.arc(-1 * s, -44.5 * s, 4.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = appearance.accent || '#ebb654';
    ctx.fillRect(-3.8 * s, -41.5 * s, 5.6 * s, 2 * s);
  } else if (appearance.style === 'twin_buns') {
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.arc(-9.5 * s, -41 * s, 4 * s, 0, Math.PI * 2);
    ctx.arc(9.5 * s, -41 * s, 4 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft sunlit hair highlight crescent
  ctx.fillStyle = hairHi;
  ctx.beginPath();
  ctx.ellipse(-3 * s, -39.5 * s, 4.5 * s, 1.8 * s, -0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Warm storybook name pill (e.g. Guide Hana)
  if (label) {
    ctx.save();
    ctx.font = '700 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
    const textW = ctx.measureText(label).width;
    const badgeW = badge ? ctx.measureText(badge).width + 12 : 0;
    const padX = 10;
    const totalW = textW + badgeW + padX * 2 + (badge ? 5 : 0);
    const py = y - 62 * s;

    ctx.fillStyle = 'rgba(250, 244, 231, 0.94)';
    ctx.beginPath();
    ctx.roundRect(x - totalW * 0.5, py - 12, totalW, 24, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(102, 78, 54, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    let curX = x - totalW * 0.5 + padX;
    if (badge) {
      ctx.fillStyle = badgeColor;
      ctx.beginPath();
      ctx.roundRect(curX, py - 8, badgeW, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#fff9ee';
      ctx.font = '800 9px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badge, curX + badgeW * 0.5, py + 0.5);
      curX += badgeW + 5;
    }

    ctx.fillStyle = PALETTE.inkWarm;
    ctx.font = '700 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, curX, py + 0.5);
    ctx.restore();
  }
}

/**
 * Adorable lineless painterly Shiba Inu dog!
 */
export function drawShibaInu(ctx, x, y, scale = 1, walkPhase = 0, flip = false) {
  const s = scale;
  const hop = Math.abs(Math.sin(walkPhase)) * 2.2 * s;
  drawSoftShadow(ctx, x, y + 2 * s, 10 * s, 4.5 * s, 0.2);

  ctx.save();
  ctx.translate(x, y - hop);
  if (flip) ctx.scale(-1, 1);

  // Curled fluffy tail
  ctx.fillStyle = '#d98f4a';
  ctx.beginPath();
  ctx.arc(-9.5 * s, -9.5 * s, 4 * s, 0, Math.PI * 2);
  ctx.fill();

  // Warm ginger body + cream belly
  ctx.fillStyle = '#df9750';
  ctx.beginPath();
  ctx.ellipse(0, -6.5 * s, 9.5 * s, 5.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#faf0dc';
  ctx.beginPath();
  ctx.ellipse(1 * s, -4 * s, 6.5 * s, 3 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Little cream paws
  ctx.fillStyle = '#faf0dc';
  ctx.fillRect(-6 * s, -3 * s, 3 * s, 4 * s);
  ctx.fillRect(4 * s, -3 * s, 3 * s, 4 * s);

  // Cute round head + pointy ears + red collar
  ctx.fillStyle = '#cf533c';
  ctx.fillRect(4 * s, -9.5 * s, 5.5 * s, 2.5 * s);
  ctx.fillStyle = '#df9750';
  ctx.beginPath();
  ctx.arc(8.5 * s, -12 * s, 6.2 * s, 0, Math.PI * 2);
  ctx.fill();
  // Ears
  ctx.beginPath();
  ctx.moveTo(4.5 * s, -16 * s);
  ctx.lineTo(6.5 * s, -21 * s);
  ctx.lineTo(9 * s, -16.5 * s);
  ctx.moveTo(9.5 * s, -16.5 * s);
  ctx.lineTo(12.5 * s, -21 * s);
  ctx.lineTo(14 * s, -15 * s);
  ctx.fill();
  // Cream cheeks & snout
  ctx.fillStyle = '#faf0dc';
  ctx.beginPath();
  ctx.ellipse(10 * s, -10.5 * s, 4.5 * s, 3 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3b2b22';
  ctx.beginPath();
  ctx.arc(12.2 * s, -11.2 * s, 1.3 * s, 0, Math.PI * 2);
  ctx.arc(9.8 * s, -13 * s, 1.1 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Cozy curled-up napping Japanese calico/tabby cat!
 */
export function drawNappingCat(ctx, x, y, color = '#d6955a', scale = 1, breathe = 0) {
  const s = scale;
  const br = Math.sin(breathe) * 0.7 * s;
  drawSoftShadow(ctx, x, y + 2 * s, 10 * s, 4.5 * s, 0.18);

  // Curled loaf body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y - 4 * s, 9.5 * s, (5.8 + br * 0.35) * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Soft cream calico patch
  ctx.fillStyle = '#f8f0df';
  ctx.beginPath();
  ctx.ellipse(x - 2 * s, y - 5 * s, 4.5 * s, 3.2 * s, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Sleepy head + tiny ears
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + 6.5 * s, y - 6 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 3.5 * s, y - 9.5 * s);
  ctx.lineTo(x + 5 * s, y - 13.5 * s);
  ctx.lineTo(x + 7.5 * s, y - 10 * s);
  ctx.moveTo(x + 7.5 * s, y - 10 * s);
  ctx.lineTo(x + 10 * s, y - 13 * s);
  ctx.lineTo(x + 10.5 * s, y - 9 * s);
  ctx.fill();
  // Happy closed-eye curve
  ctx.strokeStyle = '#473327';
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.arc(x + 7.5 * s, y - 5.5 * s, 1.8 * s, 0.15, Math.PI - 0.15);
  ctx.stroke();
}

/**
 * Lush Kamakura hydrangea bush (紫陽花) with soft painterly foliage and pastel blossom clusters!
 */
export function drawHydrangeaBush(ctx, x, y, tone = 'blue', scale = 1, seed = 33) {
  const rng = createSeededRng(seed);
  const s = scale;
  drawSoftShadow(ctx, x + 3 * s, y + 3 * s, 20 * s, 8 * s, 0.18);

  // Leafy gouache shrub base
  drawGouacheBlob(ctx, x - 6 * s, y - 7 * s, 13 * s, 9 * s, '#5d8455', rng, 0.16, 10);
  drawGouacheBlob(ctx, x + 7 * s, y - 6 * s, 13 * s, 9 * s, '#6d945f', rng, 0.16, 10);
  drawGouacheBlob(ctx, x, y - 10 * s, 15 * s, 10 * s, '#80a86a', rng, 0.15, 11);

  // Iconic Kamakura pastel hydrangea flower globes
  const flowerPal =
    tone === 'lavender'
      ? ['#b698d4', '#cfb6e8', '#ebe0f7']
      : tone === 'pink'
        ? ['#e392ab', '#f2b2c5', '#fce0e8']
        : ['#7aa8cf', '#9dc4e4', '#d8ebf7'];

  const clusters = [
    { ox: -9, oy: -12, r: 5.5 },
    { ox: 2, oy: -15, r: 6.2 },
    { ox: 10, oy: -10, r: 5.0 },
  ];
  for (const c of clusters) {
    ctx.fillStyle = flowerPal[0];
    ctx.beginPath();
    ctx.arc(x + c.ox * s, y + c.oy * s, c.r * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flowerPal[1];
    ctx.beginPath();
    ctx.arc(x + (c.ox - 1.2) * s, y + (c.oy - 1.2) * s, c.r * 0.72 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flowerPal[2];
    ctx.beginPath();
    ctx.arc(x + (c.ox - 2) * s, y + (c.oy - 2) * s, c.r * 0.32 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

