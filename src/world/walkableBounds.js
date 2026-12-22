import { BRIDGES, ISLANDS } from '../data/worldConfig.js';

export const PORTAL_TRIGGER_RADIUS = 2.35;

/**
 * Checks whether a world XZ coordinate lies on a walkable island or bridge,
 * respecting locked Mario 64-style Star Gates.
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

    // Allow walking right up to the Star Gate on the Plaza side so players can inspect it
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
 * Smooth axis-sliding collision along island edges and locked Star Gates.
 */
export function resolveMovement(fromX, fromZ, toX, toZ, unlockedIslandIds) {
  const direct = evaluateWalkable(toX, toZ, unlockedIslandIds);
  if (direct.walkable) {
    return { x: toX, z: toZ, moved: true, blockedByIslandId: null };
  }

  if (toX !== fromX) {
    const slideX = evaluateWalkable(toX, fromZ, unlockedIslandIds);
    if (slideX.walkable) {
      return { x: toX, z: fromZ, moved: true, blockedByIslandId: direct.blockedByIslandId };
    }
  }

  if (toZ !== fromZ) {
    const slideZ = evaluateWalkable(fromX, toZ, unlockedIslandIds);
    if (slideZ.walkable) {
      return { x: fromX, z: toZ, moved: true, blockedByIslandId: direct.blockedByIslandId };
    }
  }

  return { x: fromX, z: fromZ, moved: false, blockedByIslandId: direct.blockedByIslandId };
}

/**
 * Detects whether the player stepped onto an unlocked satellite island's glowing entrance portal.
 */
export function detectEnteredPortal(x, z, unlockedIslandIds) {
  const unlockedSet =
    unlockedIslandIds instanceof Set ? unlockedIslandIds : new Set(unlockedIslandIds || []);

  for (const island of ISLANDS) {
    if (!island.portalPos || !unlockedSet.has(island.id)) continue;
    const dx = x - island.portalPos.x;
    const dz = z - island.portalPos.z;
    if (dx * dx + dz * dz <= PORTAL_TRIGGER_RADIUS * PORTAL_TRIGGER_RADIUS) {
      return island.id;
    }
  }
  return null;
}

/**
 * Returns the current island ID (or 'plaza' while in the hub/bridges).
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
