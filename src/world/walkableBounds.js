import { BRIDGES, ISLANDS } from '../data/worldConfig.js';

/**
 * Checks whether a world XZ coordinate lies on a walkable island or bridge,
 * respecting locked Mario 64-style Star Gates.
 *
 * @param {number} x
 * @param {number} z
 * @param {Set<string>|string[]} unlockedIslandIds
 * @returns {{ walkable: boolean, blockedByIslandId: string|null }}
 */
export function evaluateWalkable(x, z, unlockedIslandIds) {
  const unlockedSet =
    unlockedIslandIds instanceof Set ? unlockedIslandIds : new Set(unlockedIslandIds || []);

  // 1. Check islands
  for (const island of ISLANDS) {
    const dx = x - island.center.x;
    const dz = z - island.center.z;
    if (dx * dx + dz * dz <= island.walkRadius * island.walkRadius) {
      if (unlockedSet.has(island.id)) {
        return { walkable: true, blockedByIslandId: null };
      }
      return { walkable: false, blockedByIslandId: island.id };
    }
  }

  // 2. Check bridges
  for (const bridge of BRIDGES) {
    const insideBridge =
      x >= bridge.xMin && x <= bridge.xMax && z >= bridge.zMin && z <= bridge.zMax;
    if (!insideBridge) continue;

    if (unlockedSet.has(bridge.targetIslandId)) {
      return { walkable: true, blockedByIslandId: null };
    }

    // Allow walking right up to the Star Gate on the Plaza side so players can inspect it!
    if (bridge.gatePos) {
      if (bridge.targetIslandId === 'market' && x < bridge.gatePos.x - 0.8) {
        return { walkable: true, blockedByIslandId: null };
      }
      if (bridge.targetIslandId === 'station' && z < bridge.gatePos.z - 0.8) {
        return { walkable: true, blockedByIslandId: null };
      }
    }

    return { walkable: false, blockedByIslandId: bridge.targetIslandId };
  }

  return { walkable: false, blockedByIslandId: null };
}

/**
 * Attempts to move from (fromX, fromZ) to (toX, toZ) with clean axis sliding
 * so the character glides along railings and stops gently at locked Star Gates.
 */
export function resolveMovement(fromX, fromZ, toX, toZ, unlockedIslandIds) {
  const direct = evaluateWalkable(toX, toZ, unlockedIslandIds);
  if (direct.walkable) {
    return { x: toX, z: toZ, moved: true, blockedByIslandId: null };
  }

  // Try sliding along X only when X actually changes
  if (toX !== fromX) {
    const slideX = evaluateWalkable(toX, fromZ, unlockedIslandIds);
    if (slideX.walkable) {
      return { x: toX, z: fromZ, moved: true, blockedByIslandId: direct.blockedByIslandId };
    }
  }

  // Try sliding along Z only when Z actually changes
  if (toZ !== fromZ) {
    const slideZ = evaluateWalkable(fromX, toZ, unlockedIslandIds);
    if (slideZ.walkable) {
      return { x: fromX, z: toZ, moved: true, blockedByIslandId: direct.blockedByIslandId };
    }
  }

  return { x: fromX, z: fromZ, moved: false, blockedByIslandId: direct.blockedByIslandId };
}

/**
 * Returns the nearest island ID (or 'plaza' while on bridges near center).
 */
export function detectCurrentIsland(x, z) {
  for (const island of ISLANDS) {
    const dx = x - island.center.x;
    const dz = z - island.center.z;
    if (dx * dx + dz * dz <= (island.walkRadius + 1.5) * (island.walkRadius + 1.5)) {
      return island.id;
    }
  }
  return 'plaza';
}
