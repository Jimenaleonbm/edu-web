import cafeSceneImg from '../assets/scenes/cafe.jpg?inline';
import marketSceneImg from '../assets/scenes/market.jpg?inline';
import stationSceneImg from '../assets/scenes/station.jpg?inline';
import librarySceneImg from '../assets/scenes/library.jpg?inline';

import hanaPortrait from '../assets/portraits/hana.jpg?inline';
import aoiPortrait from '../assets/portraits/aoi.jpg?inline';
import taroPortrait from '../assets/portraits/taro.jpg?inline';
import satoPortrait from '../assets/portraits/sato.jpg?inline';
import soraPortrait from '../assets/portraits/sora.jpg?inline';
import sakuraPortrait from '../assets/portraits/sakura.jpg?inline';
import renPortrait from '../assets/portraits/ren.jpg?inline';

export const WORLD_WIDTH = 2800;
export const WORLD_HEIGHT = 2000;

export const SCENE_IMAGES = {
  cafe: cafeSceneImg,
  market: marketSceneImg,
  station: stationSceneImg,
  library: librarySceneImg,
};

export const PORTRAITS = {
  hana: hanaPortrait,
  aoi: aoiPortrait,
  taro: taroPortrait,
  sato: satoPortrait,
  sora: soraPortrait,
  sakura: sakuraPortrait,
  ren: renPortrait,
};

/**
 * Living Japanese coastal town growth tiers tied directly to Stars earned!
 */
export const TOWN_GROWTH_STAGES = [
  {
    level: 1,
    minStars: 0,
    name: 'Quiet Canal Village',
    jpName: 'はじまりの まち',
    summary: 'Central Square, Kurashiki Canal Matcha Café, and Hillside Library welcome you.',
  },
  {
    level: 2,
    minStars: 2,
    name: 'Market Street Blooms',
    jpName: 'しょうてんがい たんじょう',
    summary: 'Shotengai timber shops, noren banners, red postbox, bicycles, and shoppers arrive!',
  },
  {
    level: 3,
    minStars: 4,
    name: 'Kamakura Rail & Coast',
    jpName: 'うみ と でんしゃ',
    summary: 'Enoden Station, the green coastal tram, sandy cove, and wooden sea pier open!',
  },
  {
    level: 4,
    minStars: 7,
    name: 'Blossom Neighborhood',
    jpName: 'さくらの じゅうたくがい',
    summary: 'Machiya homes, hillside tea gazebo, napping cats, and a Shiba Inu join the town!',
  },
  {
    level: 5,
    minStars: 10,
    name: 'Matsuri Festival Town',
    jpName: 'おまつりの まち',
    summary: 'Warm chouchin lantern garlands and drifting sakura petals light up the whole coast!',
  },
];

export const ISLANDS = [
  {
    id: 'plaza',
    name: 'Central Square',
    jpName: 'ちゅうおう ひろば',
    kanjiName: '中央広場',
    subtitle: 'Town Hub',
    requiredStars: 0,
    type: 'hub',
    center: { x: 1400, y: 1020 },
    spawn: { x: 1400, y: 1085 },
    portalPos: null,
    exitPos: { x: 1400, y: 1085 },
    sceneImage: null,
    accent: '#c96f32',
    icon: '⛩️',
    description: 'The sunlit cobblestone square at the heart of your coastal Japanese town.',
  },
  {
    id: 'library',
    name: 'Hillside Library',
    jpName: 'おかの としょかん',
    kanjiName: '丘の図書館',
    subtitle: 'Study & Archive',
    requiredStars: 0,
    type: 'library',
    center: { x: 1400, y: 315 },
    spawn: { x: 1400, y: 505 },
    portalPos: { x: 1400, y: 425 },
    exitPos: { x: 1400, y: 515 },
    sceneImage: librarySceneImg,
    accent: '#3b648a',
    icon: '📚',
    description: 'Always open atop the bamboo shrine hill. Study starter guides, Kana sounds, and archived phrases.',
  },
  {
    id: 'cafe',
    name: 'Matcha Café',
    jpName: 'まっちゃ カフェ',
    kanjiName: '抹茶カフェ',
    subtitle: 'First Words & Café',
    requiredStars: 0,
    type: 'scenario',
    center: { x: 475, y: 925 },
    spawn: { x: 590, y: 1055 },
    portalPos: { x: 475, y: 1030 },
    exitPos: { x: 605, y: 1055 },
    sceneImage: cafeSceneImg,
    mainScenarioId: 'cafe_main',
    bonusScenarioId: 'cafe_side',
    accent: '#3b7d5c',
    icon: '🍵',
    description: 'Canal-side willow kissaten. Say hello, order matcha, and say thank you.',
  },
  {
    id: 'market',
    name: 'Shotengai Market',
    jpName: 'しょうてんがい',
    kanjiName: '商店街',
    subtitle: 'Prices & Shopping',
    requiredStars: 2,
    type: 'scenario',
    center: { x: 2240, y: 915 },
    spawn: { x: 2115, y: 1045 },
    portalPos: { x: 2240, y: 1020 },
    exitPos: { x: 2115, y: 1055 },
    sceneImage: marketSceneImg,
    mainScenarioId: 'market_main',
    bonusScenarioId: 'market_side',
    accent: '#c45138',
    icon: '🏮',
    description: 'Timber-lined Japanese shopping street. Ask prices and pick souvenirs.',
  },
  {
    id: 'station',
    name: 'Enoden Station',
    jpName: 'えのでん えき',
    kanjiName: '江ノ電駅',
    subtitle: 'Tickets & Directions',
    requiredStars: 4,
    type: 'scenario',
    center: { x: 1320, y: 1400 },
    spawn: { x: 1320, y: 1320 },
    portalPos: { x: 1320, y: 1495 },
    exitPos: { x: 1465, y: 1495 },
    sceneImage: stationSceneImg,
    mainScenarioId: 'station_main',
    bonusScenarioId: 'station_side',
    accent: '#3e6f99',
    icon: '🚆',
    description: 'Kamakura seafront rail station. Buy a ticket, watch the green tram, and stroll the sandy cove.',
  },
];

export const ISLAND_BY_ID = Object.fromEntries(ISLANDS.map((island) => [island.id, island]));

export const HUB_NPCS = [
  {
    id: 'plaza_guide',
    islandId: 'plaza',
    role: 'guide',
    name: 'Hana',
    jpName: 'ハナ',
    title: 'Town Guide',
    portrait: hanaPortrait,
    position: { x: 1505, y: 965 },
    appearance: {
      hair: '#4f3324',
      hairHighlight: '#7c533c',
      outfit: '#d15c49',
      trim: '#f7ead2',
      accent: '#f3d796',
      skin: '#f8dbc0',
      blush: '#eb9d8e',
      style: 'bob_bun',
    },
  },
];

export const SCENARIO_ENTRIES = [
  {
    id: 'cafe_main',
    islandId: 'cafe',
    role: 'main',
    maxStars: 3,
    name: 'Barista Aoi',
    jpName: 'アオイ',
    title: 'Matcha Café Barista',
    accent: '#2f7d57',
    portrait: aoiPortrait,
    appearance: {
      hair: '#2b2420',
      outfit: '#2f7d57',
      accent: '#f4e6c8',
      skin: '#fde0c5',
    },
  },
  {
    id: 'cafe_side',
    islandId: 'cafe',
    role: 'side',
    maxStars: 1,
    name: 'Barista Aoi',
    jpName: 'アオイ',
    title: 'Quick Café Drill',
    accent: '#2f7d57',
    portrait: aoiPortrait,
    appearance: {
      hair: '#2b2420',
      outfit: '#2f7d57',
      accent: '#f4e6c8',
      skin: '#fde0c5',
    },
  },
  {
    id: 'market_main',
    islandId: 'market',
    role: 'main',
    maxStars: 3,
    name: 'Shopkeeper Taro',
    jpName: 'タロウ',
    title: 'Shotengai Stall Owner',
    accent: '#c84630',
    portrait: taroPortrait,
    appearance: {
      hair: '#2a2a30',
      outfit: '#2f4b7c',
      accent: '#f0b849',
      skin: '#f6d2b0',
    },
  },
  {
    id: 'market_side',
    islandId: 'market',
    role: 'side',
    maxStars: 1,
    name: 'Shopkeeper Taro',
    jpName: 'タロウ',
    title: 'Quick Market Drill',
    accent: '#c84630',
    portrait: taroPortrait,
    appearance: {
      hair: '#2a2a30',
      outfit: '#2f4b7c',
      accent: '#f0b849',
      skin: '#f6d2b0',
    },
  },
  {
    id: 'station_main',
    islandId: 'station',
    role: 'main',
    maxStars: 3,
    name: 'Attendant Sato',
    jpName: 'サトウ',
    title: 'Enoden Station Staff',
    accent: '#3b6ea5',
    portrait: satoPortrait,
    appearance: {
      hair: '#323640',
      outfit: '#2d5380',
      accent: '#f3cf6b',
      skin: '#f7d8bc',
    },
  },
  {
    id: 'station_side',
    islandId: 'station',
    role: 'side',
    maxStars: 1,
    name: 'Attendant Sato',
    jpName: 'サトウ',
    title: 'Quick Rail Drill',
    accent: '#3b6ea5',
    portrait: satoPortrait,
    appearance: {
      hair: '#323640',
      outfit: '#2d5380',
      accent: '#f3cf6b',
      skin: '#f7d8bc',
    },
  },
];

export const SCENARIO_ENTRY_BY_ID = Object.fromEntries(SCENARIO_ENTRIES.map((s) => [s.id, s]));

export const TOTAL_COLLECTABLE_STARS = SCENARIO_ENTRIES.reduce((sum, s) => sum + s.maxStars, 0);

export const AVATAR_PRESETS = [
  {
    id: 'sora',
    name: 'Sora',
    description: 'Sky Scarf Traveler',
    portrait: soraPortrait,
    hair: '#2d3748',
    hairHighlight: '#50617a',
    outfit: '#4a7ea8',
    trim: '#f7eedc',
    accent: '#ebb654',
    skin: '#f8dbc0',
    blush: '#eb9d8e',
    style: 'topknot',
  },
  {
    id: 'sakura',
    name: 'Sakura',
    description: 'Spring Explorer',
    portrait: sakuraPortrait,
    hair: '#5a3629',
    hairHighlight: '#855644',
    outfit: '#cf677e',
    trim: '#fdf3e3',
    accent: '#f2cb72',
    skin: '#fae0c8',
    blush: '#f09ba8',
    style: 'twin_buns',
  },
  {
    id: 'ren',
    name: 'Ren',
    description: 'Matcha Wanderer',
    portrait: renPortrait,
    hair: '#3b2b20',
    hairHighlight: '#634a39',
    outfit: '#478462',
    trim: '#f7eedc',
    accent: '#dd7f48',
    skin: '#f4d2b2',
    blush: '#e39682',
    style: 'messy',
  },
];

export const AVATAR_BY_ID = Object.fromEntries(AVATAR_PRESETS.map((a) => [a.id, a]));
