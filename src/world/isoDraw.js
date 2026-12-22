/**
 * Ligne-claire editorial 2.5D isometric drawing toolkit for a real small Japanese town
 * (inspired by Kamakura & Kurashiki: crisp ink outlines, sunlit pastel facades,
 * cobblestone/asphalt streets with crosswalks, canal, Enoden tram, vending machines,
 * red postbox, sakura trees, and distinctive floating pink sakura petals/bubbles).
 */

export const INK = '#262b38';
export const INK_SOFT = 'rgba(38, 43, 56, 0.35)';

export function isoToScreen(u, v, ox, oy, tw, th) {
  return {
    x: ox + (u - v) * tw,
    y: oy + (u + v) * th,
  };
}

export function screenToIso(sx, sy, ox, oy, tw, th) {
  const dx = (sx - ox) / tw;
  const dy = (sy - oy) / th;
  return {
    u: (dx + dy) * 0.5,
    v: (dy - dx) * 0.5,
  };
}

/**
 * Draws a filled + ink-stroked isometric ground polygon from [(u, v), ...].
 */
export function drawIsoQuad(ctx, pts, fill, stroke = null, lineWidth = 1.2) {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

/**
 * Draws an isometric 3D box prism sitting on (u0..u1, v0..v1) with vertical height `h` in pixels.
 * Supports subtle editorial hatch/slat facade detailing on left & right walls!
 */
export function drawIsoBox(ctx, proj, u0, v0, u1, v1, h, colors, opts = {}) {
  const p00 = proj(u0, v0); // back corner
  const p10 = proj(u1, v0); // right corner
  const p11 = proj(u1, v1); // front corner
  const p01 = proj(u0, v1); // left corner

  const t00 = { x: p00.x, y: p00.y - h };
  const t10 = { x: p10.x, y: p10.y - h };
  const t11 = { x: p11.x, y: p11.y - h };
  const t01 = { x: p01.x, y: p01.y - h };

  const lw = opts.lineWidth ?? 1.4;
  const stroke = opts.stroke ?? INK;

  // Soft ground drop shadow
  if (opts.shadow !== false) {
    const sh = h * 0.14;
    drawIsoQuad(
      ctx,
      [
        { x: p01.x + sh, y: p01.y + sh * 0.45 },
        { x: p11.x + sh, y: p11.y + sh * 0.45 },
        { x: p10.x + sh, y: p10.y + sh * 0.45 },
        { x: p00.x + sh, y: p00.y + sh * 0.45 },
      ],
      'rgba(34, 42, 60, 0.13)'
    );
  }

  // Left-front wall (u0..u1 along v1)
  drawIsoQuad(ctx, [p01, p11, t11, t01], colors.left, stroke, lw);
  // Right-front wall (v0..v1 along u1)
  drawIsoQuad(ctx, [p11, p10, t10, t11], colors.right, stroke, lw);
  // Top face
  drawIsoQuad(ctx, [t00, t10, t11, t01], colors.top, stroke, lw);

  // Subtle editorial vertical wooden slats / facade lines (image_2.png detail!)
  if (opts.slats) {
    ctx.save();
    ctx.strokeStyle = 'rgba(38, 43, 56, 0.22)';
    ctx.lineWidth = 1;
    const steps = opts.slats;
    for (let i = 1; i < steps; i++) {
      const f = i / steps;
      const bx = p11.x + (p10.x - p11.x) * f;
      const by = p11.y + (p10.y - p11.y) * f;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by - h);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Warm sunlit Japanese windows on front-left & front-right faces
  if (opts.windows) {
    const cols = opts.winCols || 3;
    const rows = opts.winRows || 1;
    const winFill = opts.winColor || '#fff3bf';
    for (let r = 0; r < rows; r++) {
      const yFrac0 = 0.22 + (r / rows) * 0.62;
      const yFrac1 = yFrac0 + (0.42 / rows);
      for (let c = 0; c < cols; c++) {
        const f0 = 0.14 + (c / cols) * 0.74;
        const f1 = f0 + 0.48 / cols;
        // Left face window
        const lx0 = p01.x + (p11.x - p01.x) * f0;
        const ly0 = p01.y + (p11.y - p01.y) * f0;
        const lx1 = p01.x + (p11.x - p01.x) * f1;
        const ly1 = p01.y + (p11.y - p01.y) * f1;
        drawIsoQuad(
          ctx,
          [
            { x: lx0, y: ly0 - h * yFrac0 },
            { x: lx1, y: ly1 - h * yFrac0 },
            { x: lx1, y: ly1 - h * yFrac1 },
            { x: lx0, y: ly0 - h * yFrac1 },
          ],
          winFill,
          INK,
          1.0
        );
      }
    }
  }

  return { p00, p10, p11, p01, t00, t10, t11, t01 };
}

/**
 * Draws a pitched Japanese kawara-tiled gabled roof over an isometric building footprint.
 */
export function drawJapaneseRoof(ctx, proj, u0, v0, u1, v1, baseH, ridgeH, roofColors, ridgeAxis = 'u') {
  const pad = 0.16;
  const a0 = u0 - pad;
  const b0 = v0 - pad;
  const a1 = u1 + pad;
  const b1 = v1 + pad;

  const p00 = proj(a0, b0);
  const p10 = proj(a1, b0);
  const p11 = proj(a1, b1);
  const p01 = proj(a0, b1);

  const e00 = { x: p00.x, y: p00.y - baseH };
  const e10 = { x: p10.x, y: p10.y - baseH };
  const e11 = { x: p11.x, y: p11.y - baseH };
  const e01 = { x: p01.x, y: p01.y - baseH };

  if (ridgeAxis === 'u') {
    const vm = (b0 + b1) * 0.5;
    const r0 = proj(a0 + 0.08, vm);
    const r1 = proj(a1 - 0.08, vm);
    const rt0 = { x: r0.x, y: r0.y - baseH - ridgeH };
    const rt1 = { x: r1.x, y: r1.y - baseH - ridgeH };

    // Back slope
    drawIsoQuad(ctx, [e00, e10, rt1, rt0], roofColors.dark, INK, 1.4);
    // Front slope (sunlit)
    drawIsoQuad(ctx, [e01, e11, rt1, rt0], roofColors.main, INK, 1.4);
    // Right gable triangle
    drawIsoQuad(ctx, [e11, e10, rt1], roofColors.gable, INK, 1.4);

    // Subtle kawara tile rib lines on front slope
    ctx.save();
    ctx.strokeStyle = 'rgba(38, 43, 56, 0.24)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      const f = i / 6;
      ctx.beginPath();
      ctx.moveTo(e01.x + (e11.x - e01.x) * f, e01.y + (e11.y - e01.y) * f);
      ctx.lineTo(rt0.x + (rt1.x - rt0.x) * f, rt0.y + (rt1.y - rt0.y) * f);
      ctx.stroke();
    }
    ctx.restore();

    // Ridge beam highlight
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(rt0.x, rt0.y);
    ctx.lineTo(rt1.x, rt1.y);
    ctx.stroke();
  } else {
    const um = (a0 + a1) * 0.5;
    const r0 = proj(um, b0 + 0.08);
    const r1 = proj(um, b1 - 0.08);
    const rt0 = { x: r0.x, y: r0.y - baseH - ridgeH };
    const rt1 = { x: r1.x, y: r1.y - baseH - ridgeH };

    drawIsoQuad(ctx, [e00, e01, rt1, rt0], roofColors.dark, INK, 1.4);
    drawIsoQuad(ctx, [e10, e11, rt1, rt0], roofColors.main, INK, 1.4);
    drawIsoQuad(ctx, [e01, e11, rt1], roofColors.gable, INK, 1.4);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(rt0.x, rt0.y);
    ctx.lineTo(rt1.x, rt1.y);
    ctx.stroke();
  }
}

/**
 * Draws a crisp striped storefront awning (Matcha Café / Shotengai charm!).
 */
export function drawStripedAwning(ctx, proj, u0, u1, v, height, depth, colorA, colorB) {
  const stripes = 6;
  for (let i = 0; i < stripes; i++) {
    const su0 = u0 + ((u1 - u0) * i) / stripes;
    const su1 = u0 + ((u1 - u0) * (i + 1)) / stripes;
    const b0 = proj(su0, v);
    const b1 = proj(su1, v);
    const f0 = proj(su0, v + depth);
    const f1 = proj(su1, v + depth);
    drawIsoQuad(
      ctx,
      [
        { x: b0.x, y: b0.y - height },
        { x: b1.x, y: b1.y - height },
        { x: f1.x, y: f1.y - height + 9 },
        { x: f0.x, y: f0.y - height + 9 },
      ],
      i % 2 === 0 ? colorA : colorB,
      INK,
      1.0
    );
  }
}

/**
 * Draws a charming Japanese cherry blossom or lush green neighborhood tree with crisp ink outline.
 */
export function drawIsoTree(ctx, pos, { scale = 1, sakura = false, sway = 0 }) {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.scale(scale, scale);

  // Soft shadow
  ctx.fillStyle = 'rgba(34, 42, 60, 0.14)';
  ctx.beginPath();
  ctx.ellipse(5, 2, 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#8b6248';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-4, -22, 8, 23, 3);
  ctx.fill();
  ctx.stroke();

  // Foliage puffs
  const mainCol = sakura ? '#f9b4c8' : '#85c96e';
  const hiCol = sakura ? '#ffd7e4' : '#a9df88';
  const shCol = sakura ? '#e68ea9' : '#65ad55';

  const drawPuff = (x, y, r, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x + sway, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  };

  drawPuff(-11, -24, 12, shCol);
  drawPuff(11, -24, 12, mainCol);
  drawPuff(0, -33, 15, mainCol);

  // Highlight accent inside crown
  ctx.fillStyle = hiCol;
  ctx.beginPath();
  ctx.arc(-3 + sway, -37, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draws authentic Japanese small-town street props:
 * - Iconic Red Round Postbox (〒)
 * - Pastel Drink Vending Machine (自販機)
 * - Parked Mamachari Bicycle
 * - Street Lamp / Convex Mirror
 */
export function drawRedPostbox(ctx, pos, scale = 1) {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(34, 42, 60, 0.16)';
  ctx.beginPath();
  ctx.ellipse(2, 1, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#d94336';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(-5, -20, 10, 19, 3);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -20, 5.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-3.5, -16, 7, 2);
  ctx.restore();
}

export function drawVendingMachine(ctx, pos, scale = 1, accent = '#58b4e6') {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(34, 42, 60, 0.16)';
  ctx.beginPath();
  ctx.ellipse(3, 2, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Machine body
  ctx.fillStyle = accent;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(-9, -28, 18, 28, 3);
  ctx.fill();
  ctx.stroke();

  // Illuminated drink display
  ctx.fillStyle = '#fff9df';
  ctx.fillRect(-6.5, -24, 13, 12);
  ctx.strokeRect(-6.5, -24, 13, 12);

  // Tiny colorful drink cans
  ['#e05a47', '#39a36b', '#f2be35', '#4b9be0'].forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.fillRect(-5 + idx * 2.8, -21, 2, 4);
    ctx.fillRect(-5 + idx * 2.8, -16, 2, 3.5);
  });

  // Pickup slot
  ctx.fillStyle = '#262b38';
  ctx.fillRect(-6, -8, 12, 5);
  ctx.restore();
}

export function drawBicycle(ctx, pos, scale = 1, color = '#5ea88a') {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;

  // Wheels
  ctx.beginPath();
  ctx.arc(-8, -5, 5, 0, Math.PI * 2);
  ctx.arc(8, -5, 5, 0, Math.PI * 2);
  ctx.stroke();

  // Frame
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -5);
  ctx.lineTo(-1, -12);
  ctx.lineTo(7, -12);
  ctx.lineTo(8, -5);
  ctx.moveTo(7, -12);
  ctx.lineTo(9, -17);
  ctx.stroke();

  // Cute front basket
  ctx.fillStyle = '#d4a36a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.fillRect(8, -17, 5, 4);
  ctx.strokeRect(8, -17, 5, 4);
  ctx.restore();
}

export function drawStreetLamp(ctx, pos, scale = 1, glowing = false) {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -34);
  ctx.quadraticCurveTo(0, -40, 8, -39);
  ctx.stroke();

  if (glowing) {
    ctx.fillStyle = 'rgba(255, 224, 126, 0.42)';
    ctx.beginPath();
    ctx.arc(8, -36, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff5cc';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(8, -36, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawToriiArch(ctx, proj, u, v, axis = 'v', scale = 1, badgeText = null) {
  const pos = proj(u, v);
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.scale(scale, scale);

  const spread = axis === 'u' ? 24 : 26;
  ctx.fillStyle = '#d94436';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;

  // Twin pillars
  ctx.fillRect(-spread, -44, 6, 44);
  ctx.strokeRect(-spread, -44, 6, 44);
  ctx.fillRect(spread - 6, -44, 6, 44);
  ctx.strokeRect(spread - 6, -44, 6, 44);

  // Sub-beam
  ctx.fillRect(-spread - 4, -36, spread * 2 + 8, 5);
  ctx.strokeRect(-spread - 4, -36, spread * 2 + 8, 5);

  // Curved kasagi top beam
  ctx.beginPath();
  ctx.moveTo(-spread - 10, -47);
  ctx.quadraticCurveTo(0, -42, spread + 10, -47);
  ctx.lineTo(spread + 8, -41);
  ctx.quadraticCurveTo(0, -37, -spread - 8, -41);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dark cap strip
  ctx.fillStyle = INK;
  ctx.fillRect(-5, -42, 10, 8);

  if (badgeText) {
    ctx.fillStyle = '#1e2430';
    ctx.beginPath();
    ctx.roundRect(-34, -72, 68, 22, 11);
    ctx.fill();
    ctx.strokeStyle = '#ffd24d';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffd562';
    ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, 0, -61);
  }
  ctx.restore();
}

/**
 * Draws a charming striped Japanese railway crossing gate (踏切) blocking locked Station Avenue.
 */
export function drawCrossingGate(ctx, pos, scale = 1, badgeText = '★ 4') {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.scale(scale, scale);

  // Crossing signal pole
  ctx.fillStyle = '#f2c84b';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.fillRect(-34, -38, 6, 38);
  ctx.strokeRect(-34, -38, 6, 38);

  // Twin red signal lights
  ctx.fillStyle = '#e04a3b';
  ctx.beginPath();
  ctx.arc(-36, -32, 3.5, 0, Math.PI * 2);
  ctx.arc(-26, -32, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Striped crossing bar across street
  ctx.fillStyle = '#ffd24d';
  ctx.beginPath();
  ctx.roundRect(-32, -16, 66, 7, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = INK;
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(-26 + i * 12, -15.5, 6, 6);
  }

  // Star requirement badge
  ctx.fillStyle = '#1e2430';
  ctx.beginPath();
  ctx.roundRect(-38, -62, 76, 22, 11);
  ctx.fill();
  ctx.strokeStyle = '#ffd24d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffd562';
  ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, 0, -51);
  ctx.restore();
}

/**
 * Draws a charming ligne-claire illustrated chibi traveler or townsfolk NPC!
 */
export function drawIsoPerson(ctx, pos, appearance, { scale = 1, walkPhase = 0, isMoving = false, flip = false, label = null, badge = null, badgeColor = '#d97724' } = {}) {
  const {
    hair = '#222a38',
    outfit = '#347ab7',
    accent = '#f2c75c',
    skin = '#fde0c5',
  } = appearance || {};

  const bob = isMoving ? Math.abs(Math.sin(walkPhase)) * 3.5 : Math.sin(walkPhase * 0.4) * 1.1;
  const legSwing = isMoving ? Math.sin(walkPhase) * 4.5 : 0;

  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.scale(scale, scale);

  // Soft oval shadow
  ctx.fillStyle = 'rgba(30, 36, 48, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  if (flip) ctx.scale(-1, 1);

  // Animated legs
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3.5, -10 - bob);
  ctx.lineTo(-4.5 - legSwing * 0.6, -1);
  ctx.moveTo(3.5, -10 - bob);
  ctx.lineTo(4.5 + legSwing * 0.6, -1);
  ctx.stroke();

  // Cozy adventure backpack peeking behind
  ctx.fillStyle = '#8b5a3c';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(-10, -23 - bob, 7, 11, 3);
  ctx.fill();
  ctx.stroke();

  // Coat / Torso
  ctx.fillStyle = outfit;
  ctx.beginPath();
  ctx.roundRect(-8, -25 - bob, 16, 17, 6);
  ctx.fill();
  ctx.stroke();

  // Scarf / Collar accent
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(-7.5, -26 - bob, 15, 5, 2.5);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, -35 - bob, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(244, 128, 128, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-5, -33 - bob, 2.6, 1.4, 0, 0, Math.PI * 2);
  ctx.ellipse(5, -33 - bob, 2.6, 1.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive eyes
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-3.5, -35 - bob, 1.7, 0, Math.PI * 2);
  ctx.arc(3.8, -35 - bob, 1.7, 0, Math.PI * 2);
  ctx.fill();

  // Hair cap & bangs
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(0, -37.5 - bob, 11, Math.PI * 0.92, Math.PI * 2.08);
  ctx.lineTo(8, -35 - bob);
  ctx.quadraticCurveTo(0, -40 - bob, -8, -35 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  // Crisp floating nameplate pill (for Guide Hana)
  if (label) {
    ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
    const textW = ctx.measureText(label).width;
    const pillW = textW + (badge ? 58 : 22);
    const pillY = -66;

    ctx.fillStyle = 'rgba(251, 248, 241, 0.96)';
    ctx.strokeStyle = 'rgba(38, 43, 56, 0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-pillW / 2, pillY, pillW, 22, 11);
    ctx.fill();
    ctx.stroke();

    if (badge) {
      ctx.fillStyle = badgeColor;
      ctx.beginPath();
      ctx.roundRect(-pillW / 2 + 3, pillY + 3, 42, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 9.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badge, -pillW / 2 + 24, pillY + 11.5);

      ctx.fillStyle = INK;
      ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(label, -pillW / 2 + 50, pillY + 11.5);
    } else {
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, pillY + 11.5);
    }
  }

  ctx.restore();
}

/**
 * Draws a cute walking Shiba Inu dog on a leash beside a town resident!
 */
export function drawShibaDog(ctx, pos, scale = 1, walkPhase = 0) {
  const hop = Math.abs(Math.sin(walkPhase * 1.4)) * 2;
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#e39a48';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-6, -9 - hop, 12, 7, 3);
  ctx.fill();
  ctx.stroke();
  // Head + pointy ears
  ctx.beginPath();
  ctx.arc(6, -11 - hop, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(4, -14 - hop);
  ctx.lineTo(3, -18 - hop);
  ctx.lineTo(7, -15 - hop);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
