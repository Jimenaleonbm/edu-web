import { ISLANDS, WORLD_HEIGHT, WORLD_WIDTH } from '../data/worldConfig.js';

export const PORTAL_TRIGGER_RADIUS = 46;
export const MARKET_GATE_X = 1790;
export const STATION_GATE_Y = 1320;

/**
 * Smooth meandering Kurashiki canal spine running north-to-south on the west side of town.
 */
export function getCanalCenterX(y) {
  return 870 + Math.sin(y * 0.0042) * 58 - (y > 1400 ? (y - 1400) * 0.14 : 0);
}

export function getCanalHalfWidth(y) {
  return y > 1520 ? 58 + (y - 1520) * 0.15 : 46;
}

/**
 * Smooth Kamakura coastline curve along the south edge of the town.
 */
export function getCoastlineY(x) {
  return 1735 + Math.sin(x * 0.0031 + 0.6) * 26;
}

/**
 * Bridges spanning the Kurashiki canal (open for walking!).
 */
export const CANAL_BRIDGES = [
  { id: 'main_bridge', yMin: 970, yMax: 1072 },
  { id: 'north_bridge', yMin: 615, yMax: 688 },
];

/**
 * Wooden ocean pier extending south into Kamakura bay (accessible once South Coast / Station unlocks).
 */
export const OCEAN_PIER_RECT = { xMin: 1850, xMax: 1938, yMin: 1685, yMax: 1885 };

/**
 * Solid building collision rectangles (slightly inset from roof eaves so walking feels natural).
 * Each entry can optionally specify `minLevel` (active only once built).
 */
export const BUILDING_COLLIDERS = [
  // Hillside Library (always present)
  { xMin: 1255, xMax: 1545, yMin: 225, yMax: 392, minLevel: 1 },
  // Matcha Café (always present)
  { xMin: 365, xMax: 585, yMin: 830, yMax: 998, minLevel: 1 },
  // Shotengai Market flagship shop + side stalls (built at Lv. 2 / ★2)
  { xMin: 2130, xMax: 2350, yMin: 820, yMax: 990, minLevel: 2 },
  { xMin: 1900, xMax: 2075, yMin: 815, yMax: 955, minLevel: 2 },
  { xMin: 2410, xMax: 2575, yMin: 855, yMax: 995, minLevel: 2 },
  // Enoden Station house (built at Lv. 3 / ★4)
  { xMin: 1215, xMax: 1425, yMin: 1350, yMax: 1465, minLevel: 3 },
  // Blossom Neighborhood machiya townhouses & tea gazebo (built at Lv. 4 / ★7)
  { xMin: 2020, xMax: 2195, yMin: 440, yMax: 565, minLevel: 4 },
  { xMin: 365, xMax: 545, yMin: 1280, yMax: 1405, minLevel: 4 },
  { xMin: 1005, xMax: 1125, yMin: 360, yMax: 455, minLevel: 4 },
];

/**
 * Evaluates open organic walkability across the 2800×2000 coastal Japanese town.
 * Players can freely roam cobblestone squares, grassy meadows, bamboo hills, sandy cove,
 * bridges, and the wooden ocean pier—blocked only by water, cliff walls, buildings, and Star Gates.
 */
export function evaluateWalkable(x, y, unlockedDistrictIds, townLevel = 1) {
  const unlocked =
    unlockedDistrictIds instanceof Set ? unlockedDistrictIds : new Set(unlockedDistrictIds || []);

  // 1. Soft outer world border
  if (x < 95 || x > WORLD_WIDTH - 95 || y < 120 || y > WORLD_HEIGHT - 85) {
    return { walkable: false, blockedByIslandId: null };
  }

  // 2. East Shotengai Market Star Gate (★2)
  if (!unlocked.has('market') && x > MARKET_GATE_X && y > 620 && y < 1340) {
    return { walkable: false, blockedByIslandId: 'market' };
  }
  // Keep locked east hillside meadow out of reach around the gate too
  if (!unlocked.has('market') && x > MARKET_GATE_X + 40) {
    return { walkable: false, blockedByIslandId: 'market' };
  }

  // 3. South Enoden Station & Kamakura Coast Star Gate (★4)
  if (!unlocked.has('station') && y > STATION_GATE_Y) {
    return { walkable: false, blockedByIslandId: 'station' };
  }

  // 4. Wooden ocean pier (overrides deep water check when walking onto the pier)
  const onPier =
    x >= OCEAN_PIER_RECT.xMin &&
    x <= OCEAN_PIER_RECT.xMax &&
    y >= OCEAN_PIER_RECT.yMin &&
    y <= OCEAN_PIER_RECT.yMax;

  // 5. Kamakura ocean shoreline
  const coastY = getCoastlineY(x);
  if (y > coastY && !onPier) {
    return { walkable: false, blockedByIslandId: null };
  }

  // 6. Winding Kurashiki Canal (passable only across the two arched wooden bridges)
  const canalX = getCanalCenterX(y);
  const canalHalf = getCanalHalfWidth(y);
  const onBridge = CANAL_BRIDGES.some((b) => y >= b.yMin && y <= b.yMax);
  if (Math.abs(x - canalX) < canalHalf && !onBridge) {
    return { walkable: false, blockedByIslandId: null };
  }

  // 7. North terraced hillside stone retaining wall (passable up the central stone stairs or west bamboo trail)
  const inCliffBand = y >= 552 && y <= 604;
  const onCentralStairs = x >= 1295 && x <= 1505;
  const onWestTrail = x >= 510 && x <= 655;
  const onEastTrail = unlocked.has('market') && x >= 2160 && x <= 2310;
  if (inCliffBand && !onCentralStairs && !onWestTrail && !onEastTrail) {
    return { walkable: false, blockedByIslandId: null };
  }

  // 8. Solid buildings (only active colliders for the current townLevel)
  for (const b of BUILDING_COLLIDERS) {
    if (townLevel < b.minLevel) continue;
    if (x >= b.xMin && x <= b.xMax && y >= b.yMin && y <= b.yMax) {
      return { walkable: false, blockedByIslandId: null };
    }
  }

  return { walkable: true, blockedByIslandId: null };
}

/**
 * Smooth axis-sliding movement resolution across organic terrain and Star Gates.
 */
export function resolveMovement(fromX, fromY, toX, toY, unlockedDistrictIds, townLevel = 1) {
  const direct = evaluateWalkable(toX, toY, unlockedDistrictIds, townLevel);
  if (direct.walkable) {
    return { x: toX, y: toY, moved: true, blockedByIslandId: null };
  }

  if (toX !== fromX) {
    const slideX = evaluateWalkable(toX, fromY, unlockedDistrictIds, townLevel);
    if (slideX.walkable) {
      return { x: toX, y: fromY, moved: true, blockedByIslandId: direct.blockedByIslandId };
    }
  }

  if (toY !== fromY) {
    const slideY = evaluateWalkable(fromX, toY, unlockedDistrictIds, townLevel);
    if (slideY.walkable) {
      return { x: fromX, y: toY, moved: true, blockedByIslandId: direct.blockedByIslandId };
    }
  }

  return { x: fromX, y: fromY, moved: false, blockedByIslandId: direct.blockedByIslandId };
}

/**
 * Detects stepping onto an unlocked shop, library, or station doorway mat.
 */
export function detectEnteredPortal(x, y, unlockedDistrictIds) {
  const unlocked =
    unlockedDistrictIds instanceof Set ? unlockedDistrictIds : new Set(unlockedDistrictIds || []);

  for (const island of ISLANDS) {
    if (!island.portalPos || !unlocked.has(island.id)) continue;
    const dx = x - island.portalPos.x;
    const dy = y - island.portalPos.y;
    if (dx * dx + dy * dy <= PORTAL_TRIGGER_RADIUS * PORTAL_TRIGGER_RADIUS) {
      return island.id;
    }
  }
  return null;
}

/**
 * Identifies which district of the coastal town the player is currently exploring.
 */
export function detectCurrentDistrict(x, y) {
  if (y < 600) return 'library';
  if (y > 1320) return 'station';
  if (x < getCanalCenterX(y) - 10) return 'cafe';
  if (x > MARKET_GATE_X) return 'market';
  return 'plaza';
}
