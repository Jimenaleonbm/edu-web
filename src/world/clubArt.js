import { STAGE_HEIGHT, STAGE_WIDTH } from '../data/worldConfig.js';

/**
 * Flash-Era Club Penguin Style 2D Vector Art Engine!
 * Bold rounded navy outlines, glossy sky & water gradients, chunky curved Japanese architecture,
 * hover-opening doorways, interactive room props, and customizable Wardrobe chibi characters.
 */

export const OUTLINE = '#24293d';

function strokeFill(ctx, fill, lineW = 3, stroke = OUTLINE) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (lineW > 0 && stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineW;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

function drawCloud(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(-28, 6, 18, Math.PI * 0.5, Math.PI * 1.5);
  ctx.arc(-8, -8, 24, Math.PI * 1.0, Math.PI * 1.9);
  ctx.arc(20, -4, 20, Math.PI * 1.1, Math.PI * 1.95);
  ctx.arc(36, 8, 16, Math.PI * 1.4, Math.PI * 0.5);
  ctx.closePath();
  strokeFill(ctx, '#ffffff', 2.6, '#84b4d8');
  ctx.restore();
}

function drawSunnySky(ctx, t, { showFuji = true, seaHorizon = false } = {}) {
  const BLEED = 900;
  const sky = ctx.createLinearGradient(0, -260, 0, 390);
  sky.addColorStop(0, '#5bb9f5');
  sky.addColorStop(0.62, '#a8e0ff');
  sky.addColorStop(1, '#fff3d6');
  ctx.fillStyle = sky;
  ctx.fillRect(-BLEED, -400, STAGE_WIDTH + BLEED * 2, 810);

  // Cheerful cartoon sun glow in top-left sky
  const sun = ctx.createRadialGradient(170, 92, 16, 170, 92, 95);
  sun.addColorStop(0, 'rgba(255, 246, 184, 0.95)');
  sun.addColorStop(0.5, 'rgba(255, 232, 148, 0.45)');
  sun.addColorStop(1, 'rgba(255, 232, 148, 0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(170, 92, 95, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy drifting Flash-style clouds
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + t * (10 + i * 2.5)) % (STAGE_WIDTH + 220)) - 110;
    const cy = 78 + (i % 2) * 38;
    drawCloud(ctx, cx, cy, 0.9 + (i % 3) * 0.14);
  }

  // Iconic snow-capped Mount Fuji on the horizon
  if (showFuji) {
    const fx = seaHorizon ? 980 : 285;
    const fy = seaHorizon ? 262 : 295;
    ctx.beginPath();
    ctx.moveTo(fx - 210, fy);
    ctx.quadraticCurveTo(fx - 72, fy - 62, fx - 34, fy - 128);
    ctx.lineTo(fx + 34, fy - 128);
    ctx.quadraticCurveTo(fx + 72, fy - 62, fx + 210, fy);
    ctx.closePath();
    strokeFill(ctx, '#7e9ec9', 3, '#4c6991');

    ctx.beginPath();
    ctx.moveTo(fx - 34, fy - 128);
    ctx.lineTo(fx + 34, fy - 128);
    ctx.lineTo(fx + 58, fy - 86);
    ctx.lineTo(fx + 22, fy - 96);
    ctx.lineTo(fx, fy - 80);
    ctx.lineTo(fx - 24, fy - 95);
    ctx.lineTo(fx - 58, fy - 86);
    ctx.closePath();
    strokeFill(ctx, '#ffffff', 2.4, '#6e8bb5');
  }

  if (!seaHorizon) {
    // Rolling glossy green Kamakura hills extended edge-to-edge
    ctx.beginPath();
    ctx.moveTo(-BLEED, 395);
    ctx.lineTo(-BLEED, 282);
    ctx.lineTo(0, 290);
    ctx.quadraticCurveTo(220, 220, 470, 275);
    ctx.quadraticCurveTo(730, 195, 1020, 265);
    ctx.quadraticCurveTo(1170, 235, STAGE_WIDTH, 275);
    ctx.lineTo(STAGE_WIDTH + BLEED, 282);
    ctx.lineTo(STAGE_WIDTH + BLEED, 395);
    ctx.closePath();
    strokeFill(ctx, '#8bd174', 3.2, '#4a8543');

    ctx.beginPath();
    ctx.moveTo(-BLEED, 415);
    ctx.lineTo(-BLEED, 326);
    ctx.lineTo(0, 330);
    ctx.quadraticCurveTo(320, 278, 640, 315);
    ctx.quadraticCurveTo(960, 265, STAGE_WIDTH, 325);
    ctx.lineTo(STAGE_WIDTH + BLEED, 326);
    ctx.lineTo(STAGE_WIDTH + BLEED, 415);
    ctx.closePath();
    strokeFill(ctx, '#a6df7f', 3.2, '#5a944a');
  }
}

function drawChunkyTree(ctx, x, y, type = 'sakura', s = 1, sway = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // Ground shadow
  ctx.fillStyle = 'rgba(36, 41, 61, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 42, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Chunky curved trunk
  ctx.beginPath();
  ctx.moveTo(-12, 2);
  ctx.quadraticCurveTo(-8, -32, -6 + sway, -58);
  ctx.lineTo(8 + sway, -58);
  ctx.quadraticCurveTo(9, -32, 13, 2);
  ctx.closePath();
  strokeFill(ctx, '#9c6642', 3);

  const pal =
    type === 'sakura'
      ? { base: '#ff9eb8', hi: '#ffd4e0', dark: '#e37191' }
      : type === 'willow'
        ? { base: '#7ec972', hi: '#b8e89e', dark: '#549b4e' }
        : { base: '#5eb862', hi: '#9be08a', dark: '#3e8746' };

  const cy = -82;
  // Fluffy Club Penguin cloud canopy
  ctx.beginPath();
  ctx.arc(-28 + sway, cy + 12, 26, 0, Math.PI * 2);
  ctx.arc(28 + sway, cy + 12, 26, 0, Math.PI * 2);
  ctx.arc(0 + sway, cy - 12, 34, 0, Math.PI * 2);
  ctx.arc(-18 + sway, cy - 2, 26, 0, Math.PI * 2);
  ctx.arc(18 + sway, cy - 2, 26, 0, Math.PI * 2);
  strokeFill(ctx, pal.base, 3.2);

  // Glossy cel highlight puff
  ctx.fillStyle = pal.hi;
  ctx.beginPath();
  ctx.ellipse(-12 + sway, cy - 18, 22, 12, -0.2, 0, Math.PI * 2);
  ctx.fill();

  if (type === 'willow') {
    ctx.strokeStyle = pal.dark;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 12 + sway, cy + 20);
      ctx.quadraticCurveTo(i * 13 + sway * 1.6, cy + 44, i * 11 + sway * 2, cy + 66);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawTorii(ctx, x, y, s = 1, inWater = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  if (inWater) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(-38, 2, 16, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(38, 2, 16, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (const px of [-38, 38]) {
    ctx.beginPath();
    ctx.roundRect(px - 8, -98, 16, 98, 4);
    strokeFill(ctx, '#e04838', 3);
    if (!inWater) {
      ctx.beginPath();
      ctx.roundRect(px - 11, -12, 22, 14, 4);
      strokeFill(ctx, '#4f5568', 2.6);
    }
  }
  ctx.beginPath();
  ctx.roundRect(-56, -78, 112, 13, 5);
  strokeFill(ctx, '#e04838', 3);

  ctx.beginPath();
  ctx.roundRect(-10, -96, 20, 22, 3);
  strokeFill(ctx, '#2b3042', 2.6);
  ctx.fillStyle = '#ffd559';
  ctx.fillRect(-3, -91, 6, 12);

  // Curved upper lintel
  ctx.beginPath();
  ctx.moveTo(-68, -104);
  ctx.quadraticCurveTo(0, -92, 68, -104);
  ctx.lineTo(62, -90);
  ctx.quadraticCurveTo(0, -80, -62, -90);
  ctx.closePath();
  strokeFill(ctx, '#e04838', 3.2);

  ctx.beginPath();
  ctx.moveTo(-72, -108);
  ctx.quadraticCurveTo(0, -96, 72, -108);
  ctx.lineTo(68, -100);
  ctx.quadraticCurveTo(0, -90, -68, -100);
  ctx.closePath();
  strokeFill(ctx, '#2d3347', 2.8);

  ctx.restore();
}

function drawHoverDoor(ctx, x, y, w, h, isOpen, labelKanji, norenColor) {
  // Warm golden glow inside doorway when hovered!
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, [10, 10, 2, 2]);
  strokeFill(ctx, isOpen ? '#ffde7d' : '#573a2c', 3.2);

  if (isOpen) {
    const glow = ctx.createRadialGradient(x + w * 0.5, y + h * 0.6, 8, x + w * 0.5, y + h * 0.6, w);
    glow.addColorStop(0, 'rgba(255, 244, 178, 0.95)');
    glow.addColorStop(1, 'rgba(255, 198, 92, 0.15)');
    ctx.fillStyle = glow;
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  }

  // Sliding wooden shoji door panels (slide open on hover!)
  const slide = isOpen ? w * 0.34 : 0;
  const panelW = w * 0.5 - 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, w - 4, h - 4, [8, 8, 2, 2]);
  ctx.clip();

  for (const side of [0, 1]) {
    const px = side === 0 ? x + 2 - slide : x + w * 0.5 + slide;
    ctx.beginPath();
    ctx.rect(px, y + 2, panelW, h - 4);
    strokeFill(ctx, '#d99e62', 2.4);
    ctx.fillStyle = '#fff3cf';
    ctx.fillRect(px + 6, y + 10, panelW - 12, h * 0.45);
    ctx.strokeStyle = '#734b30';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 6, y + 10, panelW - 12, h * 0.45);
  }
  ctx.restore();

  // Traditional Japanese Noren Curtain overhead
  if (labelKanji) {
    const nw = w + 16;
    const nx = x - 8;
    const ny = y - 8;
    const flaps = 3;
    const fw = (nw - 6) / flaps;
    for (let i = 0; i < flaps; i++) {
      ctx.beginPath();
      ctx.roundRect(nx + i * (fw + 3), ny, fw, 32, [4, 4, 7, 7]);
      strokeFill(ctx, norenColor, 2.6);
    }
    ctx.fillStyle = '#fff9ec';
    ctx.font = '800 18px "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelKanji, x + w * 0.5, ny + 17);
  }

  // Cheerful Club Penguin bouncing yellow arrow when hovered
  if (isOpen) {
    ctx.save();
    ctx.translate(x + w * 0.5, y - 28);
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(-14, -2);
    ctx.lineTo(-6, -2);
    ctx.lineTo(-6, -16);
    ctx.lineTo(6, -16);
    ctx.lineTo(6, -2);
    ctx.lineTo(14, -2);
    ctx.closePath();
    strokeFill(ctx, '#ffd84d', 2.8);
    ctx.restore();
  }
}

function drawChunkyStorefront(ctx, opts) {
  const {
    x,
    y,
    w,
    h,
    roofColor,
    roofHi,
    wallColor = '#fff4de',
    awning = null,
    doorOpen = false,
    kanji = '',
    norenColor = '#2f8c5f',
    signTitle = '',
  } = opts;

  const left = x - w * 0.5;
  const top = y - h;

  // Ground shadow
  ctx.fillStyle = 'rgba(36, 41, 61, 0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, w * 0.54, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Slightly flared Club Penguin chunky building body!
  ctx.beginPath();
  ctx.moveTo(left + 8, top);
  ctx.lineTo(left + w - 8, top);
  ctx.lineTo(left + w, y);
  ctx.lineTo(left, y);
  ctx.closePath();
  strokeFill(ctx, wallColor, 3.4);

  // Lower warm cedar wainscoting
  ctx.beginPath();
  ctx.rect(left + 2, y - 42, w - 4, 40);
  strokeFill(ctx, '#9c6943', 2.8);

  // Glowing cartoon windows flanking doorway
  for (const wx of [left + 22, left + w - 72]) {
    ctx.beginPath();
    ctx.roundRect(wx, top + 46, 50, 48, 8);
    strokeFill(ctx, '#ffe89e', 3);
    ctx.strokeStyle = '#734b30';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(wx + 25, top + 46);
    ctx.lineTo(wx + 25, top + 94);
    ctx.moveTo(wx, top + 70);
    ctx.lineTo(wx + 50, top + 70);
    ctx.stroke();
  }

  // Hover-opening doorway
  drawHoverDoor(ctx, x - 38, y - 92, 76, 92, doorOpen, kanji, norenColor);

  // Striped scalloped awning over left window
  if (awning) {
    const ax = left + 14;
    const ay = top + 34;
    const aw = 68;
    const stripes = 4;
    const sw = aw / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.beginPath();
      ctx.roundRect(ax + i * sw, ay, sw, 22, [3, 3, 9, 9]);
      strokeFill(ctx, i % 2 === 0 ? awning[0] : awning[1], 2.4);
    }
  }

  // Bouncy curved Club Penguin Japanese kawara roof!
  ctx.beginPath();
  ctx.moveTo(left - 24, top + 14);
  ctx.quadraticCurveTo(left + 12, top - 34, left + 44, top - 66);
  ctx.lineTo(left + w - 44, top - 66);
  ctx.quadraticCurveTo(left + w - 12, top - 34, left + w + 24, top + 14);
  ctx.quadraticCurveTo(x, top + 24, left - 24, top + 14);
  ctx.closePath();
  strokeFill(ctx, roofColor, 3.6);

  // Glossy roof highlight curve
  ctx.fillStyle = roofHi;
  ctx.beginPath();
  ctx.ellipse(x - 16, top - 36, w * 0.28, 12, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // Chunky wooden storefront sign plaque on roof!
  if (signTitle) {
    ctx.save();
    ctx.font = '800 15px "Plus Jakarta Sans", system-ui, sans-serif';
    const tw = ctx.measureText(signTitle).width + 26;
    ctx.beginPath();
    ctx.roundRect(x - tw * 0.5, top - 52, tw, 30, 12);
    strokeFill(ctx, '#fff8e8', 3);
    ctx.fillStyle = OUTLINE;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(signTitle, x, top - 36);
    ctx.restore();
  }
}

function drawExitFloorMat(ctx, x, y, label, hovered) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x - 86, y - 22, 172, 44, 18);
  strokeFill(ctx, hovered ? '#ffe066' : '#f5e4be', 3.2);
  ctx.fillStyle = OUTLINE;
  ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`↓ ${label}`, x, y + 1);
  ctx.restore();
}

function drawFestivalGarland(ctx, x0, y0, x1, y1, count, t) {
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 36, x1, y1);
  ctx.stroke();

  for (let i = 1; i <= count; i++) {
    const f = i / (count + 1);
    const lx = x0 + (x1 - x0) * f;
    const ly = y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * 20;
    const bob = Math.sin(t * 2.5 + i) * 2;
    ctx.beginPath();
    ctx.ellipse(lx, ly + 8 + bob, 11, 14, 0, 0, Math.PI * 2);
    strokeFill(ctx, i % 2 === 0 ? '#ff6452' : '#ffda5c', 2.6);
  }
}

function drawEnodenTramVector(ctx, x, y, s = 1, bellActive = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // Forest green & cream Kamakura coastal tram body
  ctx.beginPath();
  ctx.roundRect(-130, -56, 260, 56, 16);
  strokeFill(ctx, '#2f7d53', 3.4);

  ctx.beginPath();
  ctx.roundRect(-124, -50, 248, 28, [12, 12, 4, 4]);
  strokeFill(ctx, '#fff5db', 2.4);

  // Golden stripe
  ctx.fillStyle = '#f5c242';
  ctx.fillRect(-126, -24, 252, 6);

  // Shiny windows
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.roundRect(-108 + i * 46, -45, 34, 18, 5);
    strokeFill(ctx, '#9ee0ff', 2.4);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(-104 + i * 46, -42, 8, 12);
  }

  // Pantograph on roof
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-18, -56);
  ctx.lineTo(0, -78);
  ctx.lineTo(18, -56);
  ctx.stroke();

  if (bellActive) {
    ctx.fillStyle = '#ffd64d';
    ctx.font = '800 22px sans-serif';
    ctx.fillText('🔔♪', 0, -86);
  }

  ctx.restore();
}

/**
 * Renders the full Flash-style Club Penguin cartoon backdrop for any of the 8 rooms!
 */
export function drawRoomBackdrop(ctx, roomId, state) {
  const { t, hoveredId, totalStars, townLevel, propFlash } = state;
  const BLEED = 900;

  if (roomId === 'town_square') {
    drawSunnySky(ctx, t, { showFuji: true, seaHorizon: false });

    // Wide Club Penguin perspective cobblestone plaza!
    const ground = ctx.createLinearGradient(0, 385, 0, STAGE_HEIGHT + 400);
    ground.addColorStop(0, '#9bd97c');
    ground.addColorStop(1, '#79bf60');
    ctx.fillStyle = ground;
    ctx.fillRect(-BLEED, 380, STAGE_WIDTH + BLEED * 2, STAGE_HEIGHT + 600);

    // Sweeping sunlit cream cobblestone plaza floor
    ctx.beginPath();
    ctx.moveTo(-BLEED, 460);
    ctx.lineTo(0, 460);
    ctx.quadraticCurveTo(360, 390, 640, 390);
    ctx.quadraticCurveTo(920, 390, STAGE_WIDTH, 460);
    ctx.lineTo(STAGE_WIDTH + BLEED, 460);
    ctx.lineTo(STAGE_WIDTH + BLEED, STAGE_HEIGHT + 600);
    ctx.lineTo(-BLEED, STAGE_HEIGHT + 600);
    ctx.closePath();
    strokeFill(ctx, '#f7ebd2', 3.4, '#b89f78');

    // Decorative curved plaza paving rings
    ctx.strokeStyle = 'rgba(184, 159, 120, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(640, 505, 310, 92, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Hillside Library perched proudly at top center behind Shrine Torii & Stone Stairs!
    drawChunkyStorefront(ctx, {
      x: 640,
      y: 350,
      w: 225,
      h: 120,
      roofColor: '#3b6696',
      roofHi: '#6290c2',
      doorOpen: hoveredId === 'exit_to_library',
      kanji: '本',
      norenColor: '#345c8a',
      signTitle: '📚 Hillside Library',
    });

    // Chunky stone shrine stairs + vermilion Torii gate
    ctx.beginPath();
    ctx.moveTo(575, 355);
    ctx.lineTo(705, 355);
    ctx.lineTo(735, 412);
    ctx.lineTo(545, 412);
    ctx.closePath();
    strokeFill(ctx, '#dfd3bc', 3);
    for (let i = 1; i <= 3; i++) {
      const sy = 355 + i * 14;
      ctx.beginPath();
      ctx.moveTo(575 - i * 8, sy);
      ctx.lineTo(705 + i * 8, sy);
      ctx.stroke();
    }
    drawTorii(ctx, 640, 392, 0.85, false);

    // Sakura trees flanking the square (more blossoms at Lv.4+)
    drawChunkyTree(ctx, 215, 412, 'sakura', 1.15, Math.sin(t) * 2);
    drawChunkyTree(ctx, 1065, 412, 'sakura', 1.15, Math.sin(t + 1) * 2);
    if (townLevel >= 4) {
      drawChunkyTree(ctx, 395, 392, 'sakura', 0.92, Math.sin(t + 2) * 2);
      drawChunkyTree(ctx, 885, 392, 'sakura', 0.92, Math.sin(t + 3) * 2);
    }

    // West Exit Signpost -> Canal Walk & Matcha Café
    ctx.save();
    const westHover = hoveredId === 'exit_to_canal';
    ctx.translate(92, 482);
    ctx.beginPath();
    ctx.roundRect(-72, -26, 144, 52, 16);
    strokeFill(ctx, westHover ? '#ffe066' : '#fff8e8', 3.2);
    ctx.fillStyle = OUTLINE;
    ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('← 🍵 Canal Walk', 0, -4);
    ctx.fillStyle = '#2f8c5f';
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Matcha Café', 0, 14);
    ctx.restore();

    // East Exit -> Shotengai Street (wooden Star Gate if < 2★!)
    ctx.save();
    const marketOpen = totalStars >= 2;
    const eastHover = hoveredId === 'exit_to_shotengai';
    ctx.translate(1182, 482);
    ctx.beginPath();
    ctx.roundRect(-78, -28, 156, 56, 16);
    strokeFill(ctx, !marketOpen ? '#f4d9c6' : eastHover ? '#ffe066' : '#fff8e8', 3.2);
    ctx.fillStyle = OUTLINE;
    ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(marketOpen ? '🏮 Shotengai →' : '🔒 Shotengai', 0, -5);
    ctx.fillStyle = marketOpen ? '#d64836' : '#9c4c2e';
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(marketOpen ? 'Market Street' : 'Unlocks at ★ 2', 0, 14);
    ctx.restore();

    // South Exit -> Kamakura Beach & Enoden Station (striped gate if < 4★!)
    const beachOpen = totalStars >= 4;
    const southHover = hoveredId === 'exit_to_beach';
    ctx.save();
    ctx.translate(640, 610);
    ctx.beginPath();
    ctx.roundRect(-124, -22, 248, 44, 18);
    strokeFill(ctx, !beachOpen ? '#f7e5b4' : southHover ? '#ffe066' : '#fff8e8', 3.2);
    ctx.fillStyle = OUTLINE;
    ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      beachOpen ? '↓ 🏖️ Kamakura Beach & Station' : '🔒 Beach & Station (Unlocks at ★ 4)',
      0,
      1
    );
    ctx.restore();

    // Bubbling Central Plaza Fountain!
    const fHover = hoveredId === 'fountain' || propFlash === 'fountain';
    ctx.beginPath();
    ctx.ellipse(640, 468, 72, 28, 0, 0, Math.PI * 2);
    strokeFill(ctx, '#dfd4be', 3.2);
    ctx.beginPath();
    ctx.ellipse(640, 462, 58, 20, 0, 0, Math.PI * 2);
    strokeFill(ctx, fHover ? '#8ee8ff' : '#5ac7eb', 2.6);
    // Animated water jet
    const jetH = 28 + Math.sin(t * 7) * 5;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(640, 460);
    ctx.quadraticCurveTo(626, 460 - jetH, 616, 458);
    ctx.moveTo(640, 460);
    ctx.quadraticCurveTo(654, 460 - jetH, 664, 458);
    ctx.stroke();

    // Level 5 Matsuri Festival Lantern Garlands!
    if (townLevel >= 5) {
      drawFestivalGarland(ctx, 215, 295, 535, 255, 5, t);
      drawFestivalGarland(ctx, 745, 255, 1065, 295, 5, t);
    }
    return;
  }

  if (roomId === 'canal_walk') {
    drawSunnySky(ctx, t, { showFuji: true, seaHorizon: false });

    // Lush canal meadow + sunlit cream walking promenade
    ctx.fillStyle = '#97d678';
    ctx.fillRect(-BLEED, 380, STAGE_WIDTH + BLEED * 2, STAGE_HEIGHT + 600);

    // Sweeping Kurashiki Willow Canal curving right down the center-right!
    ctx.beginPath();
    ctx.moveTo(670, 380);
    ctx.quadraticCurveTo(750, 500, 960, STAGE_HEIGHT + 450);
    ctx.lineTo(680, STAGE_HEIGHT + 450);
    ctx.quadraticCurveTo(610, 515, 590, 380);
    ctx.closePath();
    strokeFill(ctx, '#54c2e0', 3.5, '#3b8da8');

    // Swimming koi fish in canal
    const koiY = 545 + Math.sin(t * 1.4) * 28;
    const koiX = 760 + Math.cos(t * 1.1) * 22;
    ctx.beginPath();
    ctx.ellipse(koiX, koiY, 14, 7, 0.3, 0, Math.PI * 2);
    strokeFill(ctx, '#ff7342', 2.2);
    ctx.beginPath();
    ctx.ellipse(koiX + 32, koiY - 22, 12, 6, -0.4, 0, Math.PI * 2);
    strokeFill(ctx, '#fff7e8', 2.2);

    // Cream cobblestone bank on left & right + Arched Vermilion Bridge!
    ctx.beginPath();
    ctx.rect(-BLEED, 425, 620 + BLEED, 210);
    strokeFill(ctx, '#f7ebd2', 3.2, '#b89f78');
    ctx.beginPath();
    ctx.rect(860, 425, 420 + BLEED, 210);
    strokeFill(ctx, '#f7ebd2', 3.2, '#b89f78');

    // Arched wooden Kurashiki footbridge with vermilion railings!
    ctx.beginPath();
    ctx.moveTo(575, 455);
    ctx.quadraticCurveTo(735, 418, 895, 455);
    ctx.lineTo(905, 540);
    ctx.quadraticCurveTo(735, 502, 565, 540);
    ctx.closePath();
    strokeFill(ctx, '#dea66b', 3.4);
    ctx.strokeStyle = '#e04838';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(575, 444);
    ctx.quadraticCurveTo(735, 405, 895, 444);
    ctx.stroke();

    // Weeping willow & sakura trees
    drawChunkyTree(ctx, 130, 425, 'sakura', 1.1, Math.sin(t) * 2);
    drawChunkyTree(ctx, 945, 415, 'willow', 1.12, Math.sin(t + 1) * 2);

    // Chunky Flash-vector Matcha Café storefront!
    drawChunkyStorefront(ctx, {
      x: 360,
      y: 438,
      w: 270,
      h: 150,
      roofColor: '#2f8c5f',
      roofHi: '#56b885',
      awning: ['#2f8c5f', '#fff7e6'],
      doorOpen: hoveredId === 'enter_cafe_door',
      kanji: '茶',
      norenColor: '#25704b',
      signTitle: '🍵 Matcha Café',
    });

    // Outdoor crimson tea parasol + clickable Mochi the Cat!
    ctx.beginPath();
    ctx.roundRect(535, 442, 54, 18, 6);
    strokeFill(ctx, '#e04838', 2.8);
    ctx.beginPath();
    ctx.ellipse(562, 438, 16, 11, 0, 0, Math.PI * 2);
    strokeFill(ctx, hoveredId === 'canal_cat' ? '#ffb35c' : '#e8984c', 2.6);
    ctx.fillStyle = OUTLINE;
    ctx.font = '700 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(propFlash === 'canal_cat' ? '♪ Nyaa!' : '🐱', 562, 422);

    // Right exit back to Town Square
    const backHover = hoveredId === 'exit_canal_to_square';
    ctx.save();
    ctx.translate(1182, 500);
    ctx.beginPath();
    ctx.roundRect(-78, -26, 156, 52, 16);
    strokeFill(ctx, backHover ? '#ffe066' : '#fff8e8', 3.2);
    ctx.fillStyle = OUTLINE;
    ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⛩️ Town Square →', 0, 1);
    ctx.restore();
    return;
  }

  if (roomId === 'shotengai_street') {
    drawSunnySky(ctx, t, { showFuji: false, seaHorizon: false });

    // Sunlit cobblestone Shotengai shopping arcade floor
    ctx.beginPath();
    ctx.rect(-BLEED, 415, STAGE_WIDTH + BLEED * 2, STAGE_HEIGHT + 600);
    strokeFill(ctx, '#f5e8cf', 3.2, '#b89f78');

    // Side Ramen shop (left) & Sweets shop (right)
    drawChunkyStorefront(ctx, {
      x: 245,
      y: 432,
      w: 225,
      h: 138,
      roofColor: '#3b6696',
      roofHi: '#6290c2',
      wallColor: '#e8c492',
      kanji: '麺',
      norenColor: '#2d4f78',
      signTitle: '🍜 Ramen Bar',
    });

    // Main Flagship Shotengai Market (center, hover-opening!)
    drawChunkyStorefront(ctx, {
      x: 660,
      y: 434,
      w: 280,
      h: 158,
      roofColor: '#d9523d',
      roofHi: '#f57d67',
      awning: ['#e04838', '#fff8e8'],
      doorOpen: hoveredId === 'enter_market_door',
      kanji: '市',
      norenColor: '#ba3a27',
      signTitle: '🏮 Shotengai Shop',
    });

    // Clickable Red Japanese Postbox (〒)
    const postHover = hoveredId === 'red_postbox';
    ctx.beginPath();
    ctx.roundRect(322, 392, 36, 54, 8);
    strokeFill(ctx, postHover ? '#ff6757' : '#e04838', 3);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('〒', 340, 424);

    // Clickable Humming Pastel Vending Machine!
    const vendHover = hoveredId === 'vending_machine';
    ctx.beginPath();
    ctx.roundRect(928, 336, 72, 108, 10);
    strokeFill(ctx, vendHover ? '#78d5ff' : '#58b4e6', 3.2);
    ctx.beginPath();
    ctx.roundRect(938, 348, 52, 48, 6);
    strokeFill(ctx, '#ffffff', 2.4);
    const cols = ['#ff6b6b', '#5cd68d', '#ffd54f', '#64b5f6'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = cols[i];
      ctx.fillRect(944 + i * 11, 358, 7, 14);
      ctx.fillRect(944 + i * 11, 376, 7, 14);
    }

    drawChunkyTree(ctx, 1130, 430, 'sakura', 1.12, Math.sin(t) * 2);
    drawFestivalGarland(ctx, 240, 215, 1080, 215, 9, t);

    // Left exit back to Town Square
    const backHover = hoveredId === 'exit_shotengai_to_square';
    ctx.save();
    ctx.translate(92, 500);
    ctx.beginPath();
    ctx.roundRect(-78, -26, 156, 52, 16);
    strokeFill(ctx, backHover ? '#ffe066' : '#fff8e8', 3.2);
    ctx.fillStyle = OUTLINE;
    ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← ⛩️ Town Square', 0, 1);
    ctx.restore();
    return;
  }

  if (roomId === 'beach_station') {
    drawSunnySky(ctx, t, { showFuji: true, seaHorizon: true });

    // Sparkling Kamakura Turquoise Bay!
    const sea = ctx.createLinearGradient(0, 258, 0, 445);
    sea.addColorStop(0, '#369ec7');
    sea.addColorStop(0.55, '#59c7e0');
    sea.addColorStop(1, '#9be8ee');
    ctx.fillStyle = sea;
    ctx.fillRect(-BLEED, 258, STAGE_WIDTH + BLEED * 2, 195);

    // Sea Torii standing out in Kamakura Bay!
    drawTorii(ctx, 1040, 325, 0.72, true);

    // Animated rolling white ocean waves
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let wx = -BLEED; wx <= STAGE_WIDTH + BLEED; wx += 40) {
      const wy = 432 + Math.sin(wx * 0.025 + t * 2.6) * 5;
      if (wx === -BLEED) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();

    // Elevated Coastal Enoden Railway Track + Live Gliding Enoden Tram!
    ctx.beginPath();
    ctx.rect(-BLEED, 378, STAGE_WIDTH + BLEED * 2, 22);
    strokeFill(ctx, '#c7b89c', 2.8);
    ctx.fillStyle = '#5c6678';
    ctx.fillRect(-BLEED, 383, STAGE_WIDTH + BLEED * 2, 4);
    ctx.fillRect(-BLEED, 392, STAGE_WIDTH + BLEED * 2, 4);

    const tramX = ((t * 115) % (STAGE_WIDTH + 340)) - 170;
    drawEnodenTramVector(ctx, tramX, 385, 0.92, propFlash === 'enoden_bell' || hoveredId === 'enoden_bell');

    // Warm Golden Sandy Kamakura Cove Floor!
    ctx.beginPath();
    ctx.moveTo(-BLEED, 430);
    ctx.lineTo(0, 430);
    ctx.quadraticCurveTo(640, 418, STAGE_WIDTH, 436);
    ctx.lineTo(STAGE_WIDTH + BLEED, 436);
    ctx.lineTo(STAGE_WIDTH + BLEED, STAGE_HEIGHT + 600);
    ctx.lineTo(-BLEED, STAGE_HEIGHT + 600);
    ctx.closePath();
    strokeFill(ctx, '#f8e3b2', 3.2, '#cfa76b');

    // Chunky Enoden Station Storefront on Left!
    drawChunkyStorefront(ctx, {
      x: 325,
      y: 444,
      w: 270,
      h: 144,
      roofColor: '#2f6ea8',
      roofHi: '#5da0db',
      doorOpen: hoveredId === 'enter_station_door',
      kanji: '駅',
      norenColor: '#24588a',
      signTitle: '🚆 Enoden Station',
    });

    // Top-center path back up to Town Square
    const backHover = hoveredId === 'exit_beach_to_square';
    ctx.save();
    ctx.translate(640, 405);
    ctx.beginPath();
    ctx.roundRect(-84, -20, 168, 40, 14);
    strokeFill(ctx, backHover ? '#ffe066' : '#fff8e8', 3);
    ctx.fillStyle = OUTLINE;
    ctx.font = '800 12.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('↑ ⛩️ Town Square', 0, 1);
    ctx.restore();
    return;
  }

  // ==================== 4 WALKABLE INTERIOR ROOMS ====================
  if (roomId === 'cafe_interior') {
    // Warm cozy kissaten timber walls + sunny wood plank floor
    ctx.fillStyle = '#f5e4c4';
    ctx.fillRect(-BLEED, -400, STAGE_WIDTH + BLEED * 2, 830);

    // Wide panoramic window looking out onto willow canal & sky!
    ctx.beginPath();
    ctx.roundRect(140, 88, 1000, 210, 18);
    strokeFill(ctx, '#9ee0ff', 4);
    ctx.fillStyle = '#97d678';
    ctx.fillRect(144, 218, 992, 76);
    drawCloud(ctx, 320, 145, 0.75);
    drawCloud(ctx, 940, 138, 0.8);
    drawChunkyTree(ctx, 250, 285, 'sakura', 0.62, Math.sin(t) * 1.5);
    drawChunkyTree(ctx, 1020, 285, 'willow', 0.62, Math.sin(t + 1) * 1.5);
    // Window mullion beams
    ctx.strokeStyle = '#754c30';
    ctx.lineWidth = 6;
    ctx.strokeRect(140, 88, 1000, 210);
    for (const wx of [460, 820]) {
      ctx.beginPath();
      ctx.moveTo(wx, 88);
      ctx.lineTo(wx, 298);
      ctx.stroke();
    }

    // Perspective polished wooden plank floor
    ctx.beginPath();
    ctx.rect(-BLEED, 425, STAGE_WIDTH + BLEED * 2, STAGE_HEIGHT + 600);
    strokeFill(ctx, '#d9a46c', 3.4);
    ctx.strokeStyle = 'rgba(115, 75, 48, 0.35)';
    ctx.lineWidth = 2.4;
    for (let fy = 458; fy < STAGE_HEIGHT + 500; fy += 34) {
      ctx.beginPath();
      ctx.moveTo(-BLEED, fy);
      ctx.lineTo(STAGE_WIDTH + BLEED, fy);
      ctx.stroke();
    }

    // Green Menu Chalkboard on wall
    ctx.beginPath();
    ctx.roundRect(865, 118, 225, 118, 12);
    strokeFill(ctx, '#2b6147', 4, '#754c30');
    ctx.fillStyle = '#fff9eb';
    ctx.font = '800 15px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🍵 MATCHA MENU', 977, 148);
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Matcha Latte • まっちゃ', 977, 178);
    ctx.fillText('Sakura Mochi • もち', 977, 204);

    // Glossy Matcha Bar Counter across center!
    ctx.beginPath();
    ctx.roundRect(365, 368, 550, 74, 14);
    strokeFill(ctx, '#8f5b38', 3.6);
    ctx.beginPath();
    ctx.roundRect(352, 354, 576, 22, 10);
    strokeFill(ctx, '#c78c56', 3.2);

    // Clickable Steaming Matcha Kettle on counter!
    const kHover = hoveredId === 'cafe_kettle';
    ctx.beginPath();
    ctx.ellipse(470, 352, 22, 16, 0, 0, Math.PI * 2);
    strokeFill(ctx, kHover ? '#4fa876' : '#357853', 2.8);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    const steam = Math.sin(t * 4) * 5;
    ctx.beginPath();
    ctx.moveTo(470, 332);
    ctx.quadraticCurveTo(464 + steam, 316, 474, 302);
    ctx.stroke();

    drawExitFloorMat(ctx, 640, 602, 'Exit to Canal Walk', hoveredId === 'exit_cafe_to_canal');
    return;
  }

  if (roomId === 'market_interior') {
    ctx.fillStyle = '#fae8cf';
    ctx.fillRect(-BLEED, -400, STAGE_WIDTH + BLEED * 2, 830);

    // Warm striped shop walls + colorful souvenir shelves
    ctx.beginPath();
    ctx.roundRect(140, 120, 290, 235, 14);
    strokeFill(ctx, '#c98e57', 3.4);
    ctx.beginPath();
    ctx.roundRect(850, 120, 290, 235, 14);
    strokeFill(ctx, '#c98e57', 3.4);
    for (const sx of [160, 870]) {
      for (let row = 0; row < 3; row++) {
        const ry = 175 + row * 62;
        ctx.fillStyle = '#754c30';
        ctx.fillRect(sx, ry, 250, 8);
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.roundRect(sx + 18 + i * 58, ry - 32, 34, 32, 8);
          strokeFill(ctx, ['#e05a47', '#3f9668', '#4d88c4', '#f2bd46'][(i + row) % 4], 2.6);
        }
      }
    }

    drawFestivalGarland(ctx, 120, 85, 1160, 85, 8, t);

    // Tatami-accent wooden floor
    ctx.beginPath();
    ctx.rect(-BLEED, 425, STAGE_WIDTH + BLEED * 2, STAGE_HEIGHT + 600);
    strokeFill(ctx, '#e2b982', 3.4);

    // Shopkeeper Counter + Clickable Golden Maneki-neko Lucky Cat!
    ctx.beginPath();
    ctx.roundRect(380, 368, 520, 74, 14);
    strokeFill(ctx, '#a64132', 3.6);
    ctx.beginPath();
    ctx.roundRect(368, 354, 544, 22, 10);
    strokeFill(ctx, '#e0a263', 3.2);

    const nekoHover = hoveredId === 'maneki_neko';
    ctx.beginPath();
    ctx.ellipse(865, 348, 20, 24, 0, 0, Math.PI * 2);
    strokeFill(ctx, nekoHover ? '#ffe670' : '#ffd147', 3);
    ctx.fillStyle = OUTLINE;
    ctx.font = '800 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🐱✨', 865, 316);

    drawExitFloorMat(ctx, 640, 602, 'Exit to Shotengai', hoveredId === 'exit_market_to_street');
    return;
  }

  if (roomId === 'station_interior') {
    // Breezy open-air seaside Kamakura train platform!
    drawSunnySky(ctx, t, { showFuji: true, seaHorizon: true });

    // Sparkling ocean behind platform railing
    ctx.fillStyle = '#4fbcd9';
    ctx.fillRect(-BLEED, 258, STAGE_WIDTH + BLEED * 2, 165);

    // Passing green-and-cream Enoden tram right outside platform!
    const tramX = ((t * 95) % (STAGE_WIDTH + 340)) - 170;
    drawEnodenTramVector(ctx, tramX, 345, 0.85, false);

    // Platform roof canopy & beams
    ctx.beginPath();
    ctx.rect(-BLEED, -400, STAGE_WIDTH + BLEED * 2, 478);
    strokeFill(ctx, '#2f5d8c', 3.6);

    // Concrete seaside platform floor with bright yellow safety tactile strip!
    ctx.beginPath();
    ctx.rect(-BLEED, 388, STAGE_WIDTH + BLEED * 2, STAGE_HEIGHT + 600);
    strokeFill(ctx, '#e3dfd5', 3.4);
    ctx.fillStyle = '#ffd54a';
    ctx.fillRect(-BLEED, 412, STAGE_WIDTH + BLEED * 2, 14);

    // Iconic Japanese Station Sign (`鎌倉 • Kamakura`)
    ctx.beginPath();
    ctx.roundRect(495, 118, 290, 64, 12);
    strokeFill(ctx, '#ffffff', 3.4);
    ctx.fillStyle = '#2f8c5f';
    ctx.fillRect(502, 154, 276, 12);
    ctx.fillStyle = OUTLINE;
    ctx.font = '800 20px "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('鎌倉 • KAMAKURA', 640, 144);

    // Clickable Departure Board
    const bHover = hoveredId === 'departure_board';
    ctx.beginPath();
    ctx.roundRect(835, 290, 155, 76, 10);
    strokeFill(ctx, bHover ? '#3a4966' : '#263042', 3);
    ctx.fillStyle = '#8ef59a';
    ctx.font = '800 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ENODEN LINE', 912, 318);
    ctx.fillStyle = '#ffe070';
    ctx.fillText('10:15 ON TIME', 912, 344);

    // Station Attendant Booth Counter
    ctx.beginPath();
    ctx.roundRect(480, 368, 320, 68, 14);
    strokeFill(ctx, '#356496', 3.4);
    ctx.beginPath();
    ctx.roundRect(468, 356, 344, 20, 10);
    strokeFill(ctx, '#e8edf2', 3);

    drawExitFloorMat(ctx, 640, 602, 'Exit to Kamakura Beach', hoveredId === 'exit_station_to_beach');
    return;
  }

  if (roomId === 'library_interior') {
    // Cozy timber-and-indigo Hillside Library study hall!
    ctx.fillStyle = '#efe3cc';
    ctx.fillRect(-BLEED, -400, STAGE_WIDTH + BLEED * 2, 830);

    // Arched sakura garden window behind Kana board
    ctx.beginPath();
    ctx.arc(640, 210, 175, Math.PI, 0);
    ctx.lineTo(815, 320);
    ctx.lineTo(465, 320);
    ctx.closePath();
    strokeFill(ctx, '#b4e4ff', 4, '#5a3f2d');
    drawChunkyTree(ctx, 560, 315, 'sakura', 0.65, Math.sin(t) * 1.5);
    drawChunkyTree(ctx, 730, 315, 'sakura', 0.65, Math.sin(t + 1) * 1.5);

    // Warm parquet floor
    ctx.beginPath();
    ctx.rect(-BLEED, 425, STAGE_WIDTH + BLEED * 2, STAGE_HEIGHT + 600);
    strokeFill(ctx, '#d49e66', 3.4);

    // 3 Large Interactive Library Stations!
    const drawStationCard = (x, y, w, h, title, sub, col, hovered) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 16);
      strokeFill(ctx, hovered ? '#ffe57f' : col, 3.6);
      ctx.beginPath();
      ctx.roundRect(x + 14, y + 16, w - 28, h - 32, 10);
      strokeFill(ctx, '#fffaf0', 2.4);
      ctx.fillStyle = OUTLINE;
      ctx.font = '800 16px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, x + w * 0.5, y + h * 0.44);
      ctx.fillStyle = '#5a6678';
      ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(sub, x + w * 0.5, y + h * 0.64);
    };

    drawStationCard(255, 240, 195, 175, '📖 Study Guides', 'Click to Learn', '#3e73a8', hoveredId === 'lib_study_shelf');
    drawStationCard(535, 232, 210, 175, 'あ Kana Chart', 'Tap to Hear Sounds', '#2f8c5f', hoveredId === 'lib_kana_board');
    drawStationCard(830, 240, 200, 175, '🗂️ Phrase Archive', 'Notes & Flashcards', '#d66b38', hoveredId === 'lib_archive_desk');

    drawExitFloorMat(ctx, 640, 602, 'Exit to Town Square', hoveredId === 'exit_library_to_square');
  }
}

/**
 * Chunky Flash-Vector Club Penguin Style Dressed-Up Chibi Character!
 * Supports live Wardrobe outfits, scarves, glasses, hats/mascot hoods, emotes & speech bubbles!
 */
export function drawClubCharacter(ctx, x, y, appearance, opts = {}) {
  const {
    scale = 1,
    walkPhase = 0,
    isMoving = false,
    flip = false,
    emote = null, // 'wave' | 'sip' | 'cheer' | 'dance'
    equipped = null,
    label = null,
    badge = null,
    badgeColor = '#e07a2f',
    speech = null,
  } = opts;

  const s = scale;
  const eq = {
    hat: equipped?.hat ?? appearance.hat ?? 'none',
    eyewear: equipped?.eyewear ?? appearance.eyewear ?? 'none',
    neck: equipped?.neck ?? appearance.neck ?? 'none',
    outfit: equipped?.outfit ?? 'default',
  };

  let bob = isMoving ? Math.abs(Math.sin(walkPhase)) * 7 * s : Math.sin(walkPhase * 0.45) * 1.5 * s;
  let tilt = 0;
  if (emote === 'cheer') bob += Math.abs(Math.sin(walkPhase * 2.2)) * 12 * s;
  if (emote === 'dance') tilt = Math.sin(walkPhase * 2.6) * 0.14;
  const swing = isMoving ? Math.sin(walkPhase) * 6 * s : 0;

  // Soft oval floor shadow
  ctx.fillStyle = 'rgba(36, 41, 61, 0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 3 * s, 22 * s, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y - bob);
  ctx.rotate(tilt);
  if (flip) ctx.scale(-1, 1);

  // Chunky cartoon boots
  for (const [fx, fy] of [
    [-8 * s, -3 * s + swing * 0.45],
    [8 * s, -3 * s - swing * 0.45],
  ]) {
    ctx.beginPath();
    ctx.ellipse(fx, fy, 6.5 * s, 4.5 * s, 0, 0, Math.PI * 2);
    strokeFill(ctx, '#4d382c', 2.4 * s);
  }

  // Outfit color resolution (Traveler Coat / Indigo Haori / Matsuri Happi)
  let coatCol = appearance.outfit || '#3d82c4';
  let trimCol = appearance.trim || '#fff6e3';
  if (eq.outfit === 'indigo_haori') {
    coatCol = '#2d4b7c';
    trimCol = '#7ec4f2';
  } else if (eq.outfit === 'matsuri_happi') {
    coatCol = '#df4538';
    trimCol = '#ffd452';
  }

  // Chunky bean-shaped Club Penguin torso!
  ctx.beginPath();
  ctx.moveTo(-12 * s, -38 * s);
  ctx.lineTo(12 * s, -38 * s);
  ctx.quadraticCurveTo(20 * s, -18 * s, 17 * s, -6 * s);
  ctx.quadraticCurveTo(0, -2 * s, -17 * s, -6 * s);
  ctx.quadraticCurveTo(-20 * s, -18 * s, -12 * s, -38 * s);
  ctx.closePath();
  strokeFill(ctx, coatCol, 2.8 * s);

  // Coat trim stripe & kimono lapel
  ctx.fillStyle = trimCol;
  ctx.fillRect(-15 * s, -13 * s, 30 * s, 5 * s);
  if (eq.outfit === 'indigo_haori' || eq.outfit === 'matsuri_happi') {
    ctx.fillStyle = trimCol;
    ctx.fillRect(-3.5 * s, -36 * s, 7 * s, 26 * s);
  }

  // Neck accessory (Starter Scarf / Red Matsuri Scarf / Shrine Bell Bow)
  if (eq.neck === 'red_scarf') {
    ctx.beginPath();
    ctx.ellipse(0, -35 * s, 14 * s, 6 * s, 0, 0, Math.PI * 2);
    strokeFill(ctx, '#e24438', 2.2 * s);
    ctx.beginPath();
    ctx.roundRect(5 * s, -34 * s, 7 * s, 16 * s, 3 * s);
    strokeFill(ctx, '#e24438', 2.2 * s);
  } else if (eq.neck === 'bell_ribbon') {
    ctx.beginPath();
    ctx.ellipse(0, -35 * s, 13 * s, 5 * s, 0, 0, Math.PI * 2);
    strokeFill(ctx, '#e24438', 2 * s);
    ctx.beginPath();
    ctx.arc(0, -30 * s, 5 * s, 0, Math.PI * 2);
    strokeFill(ctx, '#ffd84d', 2 * s);
  } else {
    ctx.beginPath();
    ctx.ellipse(0, -35 * s, 13 * s, 5.5 * s, 0, 0, Math.PI * 2);
    strokeFill(ctx, appearance.accent || '#f7c148', 2.2 * s);
  }

  // Expressive swinging / waving / sipping arms
  const rightArmY = emote === 'wave' || emote === 'cheer' ? -36 * s + Math.sin(walkPhase * 3) * 5 * s : -21 * s + swing * 0.5;
  ctx.beginPath();
  ctx.arc(-16 * s, -21 * s - swing * 0.5, 5.2 * s, 0, Math.PI * 2);
  strokeFill(ctx, appearance.skin || '#ffe0c4', 2.2 * s);
  ctx.beginPath();
  ctx.arc(16 * s, rightArmY, 5.2 * s, 0, Math.PI * 2);
  strokeFill(ctx, appearance.skin || '#ffe0c4', 2.2 * s);

  if (emote === 'sip') {
    ctx.beginPath();
    ctx.roundRect(12 * s, -28 * s, 10 * s, 11 * s, 3 * s);
    strokeFill(ctx, '#4ea36e', 2 * s);
  }

  // Head & Hair
  const hairCol = appearance.hair || '#2a374d';
  const hairHi = appearance.hairHighlight || '#516991';

  // Shiba Hood wraps behind head if equipped!
  if (eq.hat === 'shiba_hood') {
    ctx.beginPath();
    ctx.arc(0, -52 * s, 23 * s, 0, Math.PI * 2);
    strokeFill(ctx, '#e89948', 2.8 * s);
    // Pointy Shiba ears
    ctx.beginPath();
    ctx.moveTo(-18 * s, -65 * s);
    ctx.lineTo(-14 * s, -82 * s);
    ctx.lineTo(-4 * s, -72 * s);
    ctx.closePath();
    strokeFill(ctx, '#e89948', 2.6 * s);
    ctx.beginPath();
    ctx.moveTo(18 * s, -65 * s);
    ctx.lineTo(14 * s, -82 * s);
    ctx.lineTo(4 * s, -72 * s);
    ctx.closePath();
    strokeFill(ctx, '#e89948', 2.6 * s);
  } else {
    ctx.beginPath();
    ctx.ellipse(0, -53 * s, 19.5 * s, 17.5 * s, 0, 0, Math.PI * 2);
    strokeFill(ctx, hairCol, 2.8 * s);
  }

  // Round cartoon face
  ctx.beginPath();
  ctx.ellipse(0, -50 * s, 16 * s, 14.2 * s, 0, 0, Math.PI * 2);
  strokeFill(ctx, appearance.skin || '#ffe0c4', 2.5 * s);

  // Cute rosy cheeks
  ctx.fillStyle = 'rgba(255, 132, 148, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-8.5 * s, -46 * s, 3.8 * s, 2.2 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(8.5 * s, -46 * s, 3.8 * s, 2.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bright expressive eyes + happy smile
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(-5.5 * s, -50.5 * s, 2.5 * s, 0, Math.PI * 2);
  ctx.arc(5.5 * s, -50.5 * s, 2.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-4.7 * s, -51.4 * s, 0.95 * s, 0, Math.PI * 2);
  ctx.arc(6.3 * s, -51.4 * s, 0.95 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.8 * s;
  ctx.beginPath();
  ctx.arc(0, -45.5 * s, 3.2 * s, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // Front hair bangs + glossy Flash highlight
  if (eq.hat !== 'shiba_hood') {
    ctx.beginPath();
    ctx.arc(0, -55 * s, 17.5 * s, Math.PI * 0.98, Math.PI * 2.02);
    ctx.quadraticCurveTo(6 * s, -50 * s, 0, -56 * s);
    ctx.quadraticCurveTo(-7 * s, -50 * s, -17.5 * s, -55 * s);
    strokeFill(ctx, hairCol, 2.6 * s);

    if (appearance.style === 'topknot' || appearance.style === 'bob_bun') {
      ctx.beginPath();
      ctx.arc(0, -72 * s, 6.5 * s, 0, Math.PI * 2);
      strokeFill(ctx, hairCol, 2.4 * s);
    } else if (appearance.style === 'twin_buns') {
      ctx.beginPath();
      ctx.arc(-15 * s, -66 * s, 6 * s, 0, Math.PI * 2);
      strokeFill(ctx, hairCol, 2.4 * s);
      ctx.beginPath();
      ctx.arc(15 * s, -66 * s, 6 * s, 0, Math.PI * 2);
      strokeFill(ctx, hairCol, 2.4 * s);
    }

    ctx.fillStyle = hairHi;
    ctx.beginPath();
    ctx.ellipse(-5 * s, -64 * s, 7 * s, 2.6 * s, -0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyewear slot
  if (eq.eyewear === 'round_glasses') {
    ctx.strokeStyle = '#47342b';
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.arc(-6 * s, -50 * s, 5.2 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6 * s, -50 * s, 5.2 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1 * s, -50 * s);
    ctx.lineTo(1 * s, -50 * s);
    ctx.stroke();
  } else if (eq.eyewear === 'star_shades') {
    ctx.beginPath();
    ctx.roundRect(-13 * s, -55 * s, 11 * s, 8 * s, 3 * s);
    strokeFill(ctx, '#24293d', 2 * s);
    ctx.beginPath();
    ctx.roundRect(2 * s, -55 * s, 11 * s, 8 * s, 3 * s);
    strokeFill(ctx, '#24293d', 2 * s);
    ctx.fillStyle = '#75d5ff';
    ctx.fillRect(-10 * s, -53 * s, 4 * s, 3 * s);
    ctx.fillRect(5 * s, -53 * s, 4 * s, 3 * s);
  }

  // Hat / Headwear slot
  if (eq.hat === 'sakura_pin') {
    ctx.beginPath();
    ctx.arc(11 * s, -63 * s, 5.5 * s, 0, Math.PI * 2);
    strokeFill(ctx, '#ff9cb8', 2 * s);
    ctx.fillStyle = '#fff08a';
    ctx.beginPath();
    ctx.arc(11 * s, -63 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (eq.hat === 'matcha_beret') {
    ctx.beginPath();
    ctx.ellipse(2 * s, -69 * s, 18 * s, 8.5 * s, -0.14, 0, Math.PI * 2);
    strokeFill(ctx, '#389664', 2.6 * s);
    ctx.beginPath();
    ctx.arc(3 * s, -78 * s, 3 * s, 0, Math.PI * 2);
    strokeFill(ctx, '#246642', 2 * s);
  } else if (eq.hat === 'cat_ears') {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 6 * s, -68 * s);
      ctx.lineTo(dir * 16 * s, -84 * s);
      ctx.lineTo(dir * 18 * s, -65 * s);
      ctx.closePath();
      strokeFill(ctx, dir < 0 ? '#fff7e8' : '#e8984c', 2.4 * s);
    }
  } else if (eq.hat === 'star_crown') {
    ctx.beginPath();
    ctx.moveTo(-12 * s, -68 * s);
    ctx.lineTo(-14 * s, -83 * s);
    ctx.lineTo(-5 * s, -75 * s);
    ctx.lineTo(0, -86 * s);
    ctx.lineTo(5 * s, -75 * s);
    ctx.lineTo(14 * s, -83 * s);
    ctx.lineTo(12 * s, -68 * s);
    ctx.closePath();
    strokeFill(ctx, '#ffd84d', 2.4 * s);
  } else if (eq.hat === 'station_cap') {
    ctx.beginPath();
    ctx.roundRect(-16 * s, -74 * s, 32 * s, 11 * s, 5 * s);
    strokeFill(ctx, '#2a5687', 2.4 * s);
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(-15 * s, -66 * s, 30 * s, 3 * s);
  }

  ctx.restore();

  // Nameplate below or above head (Club Penguin puts clean nameplates under feet or tidy pill above!)
  if (label) {
    ctx.save();
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    const textW = ctx.measureText(label).width;
    const badgeW = badge ? ctx.measureText(badge).width + 12 : 0;
    const totalW = textW + badgeW + 20 + (badge ? 6 : 0);
    const py = y + 20 * s;

    ctx.beginPath();
    ctx.roundRect(x - totalW * 0.5, py - 12, totalW, 24, 12);
    strokeFill(ctx, 'rgba(255, 252, 244, 0.96)', 2.2);

    let curX = x - totalW * 0.5 + 10;
    if (badge) {
      ctx.fillStyle = badgeColor;
      ctx.beginPath();
      ctx.roundRect(curX, py - 8, badgeW, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badge, curX + badgeW * 0.5, py + 0.5);
      curX += badgeW + 6;
    }

    ctx.fillStyle = OUTLINE;
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, curX, py + 0.5);
    ctx.restore();
  }

  // Iconic Club Penguin Comic Speech Bubble above character's head!
  if (speech) {
    drawSpeechBubble(ctx, x, y - 92 * s, speech);
  }
}

export function drawSpeechBubble(ctx, x, y, text) {
  ctx.save();
  ctx.font = '800 13.5px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
  const lines = String(text).split('\n').slice(0, 2);
  const maxW = Math.max(...lines.map((l) => ctx.measureText(l).width), 46);
  const boxW = Math.min(270, maxW + 28);
  const boxH = lines.length > 1 ? 48 : 34;

  const bx = Math.max(boxW * 0.5 + 14, Math.min(STAGE_WIDTH - boxW * 0.5 - 14, x));
  const by = Math.max(boxH + 16, y);

  ctx.beginPath();
  ctx.roundRect(bx - boxW * 0.5, by - boxH, boxW, boxH, 16);
  strokeFill(ctx, '#ffffff', 2.8);

  // Cute comic speech tail
  ctx.beginPath();
  ctx.moveTo(bx - 7, by - 1);
  ctx.lineTo(bx, by + 11);
  ctx.lineTo(bx + 8, by - 1);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(bx - 7, by);
  ctx.lineTo(bx, by + 11);
  ctx.lineTo(bx + 8, by);
  ctx.stroke();

  ctx.fillStyle = OUTLINE;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, idx) => {
    const ly = lines.length > 1 ? by - boxH + 15 + idx * 18 : by - boxH * 0.5;
    ctx.fillText(line, bx, ly, boxW - 18);
  });
  ctx.restore();
}
