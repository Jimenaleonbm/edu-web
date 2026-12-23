import { ROOM_BY_ID } from '../data/worldConfig.js';

/**
 * Pure perspective room floor walkability, Club Penguin depth scaling, and hotspot hit-testing.
 */

export function getFloorXRange(room, y) {
  const f = room.floor;
  const t = Math.max(0, Math.min(1, (y - f.yMin) / Math.max(1, f.yMax - f.yMin)));
  return {
    xMin: f.xMinTop + (f.xMinBot - f.xMinTop) * t,
    xMax: f.xMaxTop + (f.xMaxBot - f.xMaxTop) * t,
  };
}

export function isPointInRoomFloor(roomId, x, y) {
  const room = ROOM_BY_ID[roomId];
  if (!room) return false;
  const f = room.floor;
  if (y < f.yMin || y > f.yMax) return false;
  const { xMin, xMax } = getFloorXRange(room, y);
  if (x < xMin || x > xMax) return false;

  // Keep player walking around the central fountain basin in Town Square
  if (roomId === 'town_square') {
    const dx = (x - 640) / 78;
    const dy = (y - 465) / 34;
    if (dx * dx + dy * dy < 1) return false;
  }

  return true;
}

/**
 * Clamps any clicked coordinate cleanly onto the nearest walkable point in the room's floor.
 */
export function clampToRoomFloor(roomId, x, y) {
  const room = ROOM_BY_ID[roomId];
  if (!room) return { x, y };
  const f = room.floor;
  const cy = Math.max(f.yMin, Math.min(f.yMax, y));
  const { xMin, xMax } = getFloorXRange(room, cy);
  let cx = Math.max(xMin, Math.min(xMax, x));

  if (roomId === 'town_square') {
    const dx = (cx - 640) / 82;
    const dy = (cy - 465) / 38;
    const d = Math.hypot(dx, dy);
    if (d < 1) {
      const ang = d < 0.001 ? Math.PI * 0.5 : Math.atan2(dy, dx);
      cx = 640 + Math.cos(ang) * 84;
      return {
        x: Math.max(xMin, Math.min(xMax, cx)),
        y: Math.max(f.yMin, Math.min(f.yMax, 465 + Math.sin(ang) * 40)),
      };
    }
  }

  return { x: cx, y: cy };
}

/**
 * Club Penguin perspective depth scaling: smaller near the horizon/back wall, larger in foreground!
 */
export function getDepthScale(roomId, y) {
  const room = ROOM_BY_ID[roomId];
  if (!room) return 1.0;
  const f = room.floor;
  const t = Math.max(0, Math.min(1, (y - f.yMin) / Math.max(1, f.yMax - f.yMin)));
  return room.depthScale.min + (room.depthScale.max - room.depthScale.min) * t;
}

/**
 * Smooth axis-sliding movement across the room's walkable perspective floor.
 */
export function resolveRoomMovement(roomId, fromX, fromY, toX, toY) {
  if (isPointInRoomFloor(roomId, toX, toY)) {
    return { x: toX, y: toY, moved: true };
  }
  if (toX !== fromX && isPointInRoomFloor(roomId, toX, fromY)) {
    return { x: toX, y: fromY, moved: true };
  }
  if (toY !== fromY && isPointInRoomFloor(roomId, fromX, toY)) {
    return { x: fromX, y: toY, moved: true };
  }
  return { x: fromX, y: fromY, moved: false };
}

function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/**
 * Detects whether the cursor is hovering over a clickable NPC, doorway exit, or interactive prop.
 */
export function findHoveredHotspot(roomId, x, y, totalStars = 0) {
  const room = ROOM_BY_ID[roomId];
  if (!room) return null;

  // 1. Check NPCs first (highest priority!)
  for (const npc of room.npcs || []) {
    if (Math.hypot(x - npc.x, y - (npc.y - 34)) < 54) {
      return {
        type: 'npc',
        id: npc.id,
        label: `💬 Talk to ${npc.name}`,
        data: npc,
        locked: false,
      };
    }
  }

  // 2. Check doorway exits
  for (const ex of room.exits || []) {
    if (pointInRect(x, y, ex.rect)) {
      const locked = totalStars < (ex.requiredStars || 0);
      return {
        type: 'exit',
        id: ex.id,
        label: locked ? `🔒 ${ex.label} (Needs ★ ${ex.requiredStars})` : `🚪 ${ex.label}`,
        data: ex,
        locked,
      };
    }
  }

  // 3. Check clickable interactive room props
  for (const prop of room.props || []) {
    if (pointInRect(x, y, prop.rect)) {
      return {
        type: 'prop',
        id: prop.id,
        label: `✨ ${prop.label}`,
        data: prop,
        locked: false,
      };
    }
  }

  return null;
}
