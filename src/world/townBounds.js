import { ISLANDS } from '../data/worldConfig.js';

export const PORTAL_TRIGGER_RADIUS = 0.85;

/**
 * Pure isometric street walkability and neighborhood Star Gate checker in (u, v) town coordinates.
 * Streets form a cozy Japanese cross-town grid around Central Square:
 * - Central Square: u ∈ [-2.1, 2.1], v ∈ [-2.1, 2.1]
 * - North Avenue (to Hillside Library): u ∈ [-1.05, 1.05], v ∈ [-4.9, 0]
 * - West Canal Street (to Matcha Café): u ∈ [-5.1, 0], v ∈ [-1.05, 1.05]
 * - East Shotengai Street (to Market, ★2): u ∈ [0, 5.1], v ∈ [-1.05, 1.05] (gate at u = 2.45)
 * - South Rail Avenue (to Enoden Station, ★4): u ∈ [-1.05, 1.05], v ∈ [0, 4.9] (gate at v = 2.45)
 */
export function evaluateWalkable(u, v, unlockedDistrictIds) {
  const unlocked =
    unlockedDistrictIds instanceof Set ? unlockedDistrictIds : new Set(unlockedDistrictIds || []);

  // 1. Central Town Square (always open)
  if (Math.abs(u) <= 2.1 && Math.abs(v) <= 2.1) {
    return { walkable: true, blockedByIslandId: null };
  }

  // 2. North Avenue -> Hillside Library (always open)
  if (Math.abs(u) <= 1.05 && v >= -4.9 && v <= 0) {
    return { walkable: true, blockedByIslandId: null };
  }

  // 3. West Canal Street -> Matcha Café (open at start)
  if (Math.abs(v) <= 1.05 && u >= -5.1 && u <= 0) {
    return { walkable: true, blockedByIslandId: null };
  }

  // 4. East Shotengai Street -> Market District (★ 2 gate at u = 2.45)
  if (Math.abs(v) <= 1.05 && u >= 0 && u <= 5.1) {
    if (unlocked.has('market') || u <= 2.35) {
      return { walkable: true, blockedByIslandId: null };
    }
    return { walkable: false, blockedByIslandId: 'market' };
  }

  // 5. South Rail Avenue -> Enoden Station (★ 4 crossing gate at v = 2.45)
  if (Math.abs(u) <= 1.05 && v >= 0 && v <= 4.9) {
    if (unlocked.has('station') || v <= 2.35) {
      return { walkable: true, blockedByIslandId: null };
    }
    return { walkable: false, blockedByIslandId: 'station' };
  }

  return { walkable: false, blockedByIslandId: null };
}

/**
 * Smooth axis-sliding collision along sidewalks and neighborhood Star Gates.
 */
export function resolveMovement(fromU, fromV, toU, toV, unlockedDistrictIds) {
  const direct = evaluateWalkable(toU, toV, unlockedDistrictIds);
  if (direct.walkable) {
    return { u: toU, v: toV, moved: true, blockedByIslandId: null };
  }

  if (toU !== fromU) {
    const slideU = evaluateWalkable(toU, fromV, unlockedDistrictIds);
    if (slideU.walkable) {
      return { u: toU, v: fromV, moved: true, blockedByIslandId: direct.blockedByIslandId };
    }
  }

  if (toV !== fromV) {
    const slideV = evaluateWalkable(fromU, toV, unlockedDistrictIds);
    if (slideV.walkable) {
      return { u: fromU, v: toV, moved: true, blockedByIslandId: direct.blockedByIslandId };
    }
  }

  return { u: fromU, v: fromV, moved: false, blockedByIslandId: direct.blockedByIslandId };
}

/**
 * Detects stepping onto an unlocked shop/station entrance welcome mat.
 */
export function detectEnteredPortal(u, v, unlockedDistrictIds) {
  const unlocked =
    unlockedDistrictIds instanceof Set ? unlockedDistrictIds : new Set(unlockedDistrictIds || []);

  for (const island of ISLANDS) {
    if (!island.portalPos || !unlocked.has(island.id)) continue;
    const du = u - island.portalPos.u;
    const dv = v - island.portalPos.v;
    if (du * du + dv * dv <= PORTAL_TRIGGER_RADIUS * PORTAL_TRIGGER_RADIUS) {
      return island.id;
    }
  }
  return null;
}

/**
 * Identifies which district of the town the player is currently standing in.
 */
export function detectCurrentDistrict(u, v) {
  if (v < -2.6) return 'library';
  if (u < -2.6) return 'cafe';
  if (u > 2.6) return 'market';
  if (v > 2.6) return 'station';
  return 'plaza';
}
