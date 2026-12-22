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
 * Living Japanese mini-town growth tiers tied directly to Stars earned!
 */
export const TOWN_GROWTH_STAGES = [
  {
    level: 1,
    minStars: 0,
    name: 'Quiet Corner',
    jpName: 'はじまりの まち',
    summary: 'Central Square, Matcha Café, and Hillside Library welcome you.',
  },
  {
    level: 2,
    minStars: 2,
    name: 'Market Street Blooms',
    jpName: 'しょうてんがい たんじょう',
    summary: 'Shotengai Market stalls, red postbox, vending machines, and neighbors arrive!',
  },
  {
    level: 3,
    minStars: 4,
    name: 'Enoden Rail Town',
    jpName: 'えき と でんしゃ',
    summary: 'Kamakura-style Train Station opens and the green-and-cream tram starts running!',
  },
  {
    level: 4,
    minStars: 7,
    name: 'Blossom Neighborhood',
    jpName: 'さくらの じゅうたくがい',
    summary: 'Cozy machiya townhouses, a riverside park, and neighbors walking a Shiba appear!',
  },
  {
    level: 5,
    minStars: 10,
    name: 'Matsuri Festival City',
    jpName: 'おまつりの まち',
    summary: 'Festival lantern strings and drifting sakura petals light up your thriving city!',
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
    center: { u: 0, v: 0 },
    spawn: { u: 0, v: 0.7 },
    portalPos: null,
    exitPos: { u: 0, v: 0.7 },
    sceneImage: null,
    accent: '#d97724',
    icon: '⛩️',
    description: 'The sunny cobblestone heart of your growing Japanese town.',
  },
  {
    id: 'library',
    name: 'Hillside Library',
    jpName: 'おかの としょかん',
    kanjiName: '丘の図書館',
    subtitle: 'Study & Archive',
    requiredStars: 0,
    type: 'library',
    center: { u: 0, v: -5.2 },
    spawn: { u: 0, v: -2.8 },
    portalPos: { u: 0, v: -4.4 },
    exitPos: { u: 0, v: -2.9 },
    sceneImage: librarySceneImg,
    accent: '#2c5e8a',
    icon: '📚',
    description: 'Always open. Study starter guides, hear Kana sounds, and review archived phrases.',
  },
  {
    id: 'cafe',
    name: 'Matcha Café',
    jpName: 'まっちゃ カフェ',
    kanjiName: '抹茶カフェ',
    subtitle: 'First Words & Café',
    requiredStars: 0,
    type: 'scenario',
    center: { u: -5.0, v: 0 },
    spawn: { u: -2.8, v: 0 },
    portalPos: { u: -4.6, v: 0 },
    exitPos: { u: -3.0, v: 0 },
    sceneImage: cafeSceneImg,
    mainScenarioId: 'cafe_main',
    bonusScenarioId: 'cafe_side',
    accent: '#2f7d57',
    icon: '🍵',
    description: 'Canal-side kissaten café. Say hello, order matcha, and say thank you.',
  },
  {
    id: 'market',
    name: 'Shotengai Market',
    jpName: 'しょうてんがい',
    kanjiName: '商店街',
    subtitle: 'Prices & Shopping',
    requiredStars: 2,
    type: 'scenario',
    center: { u: 5.0, v: 0 },
    spawn: { u: 2.8, v: 0 },
    portalPos: { u: 4.6, v: 0 },
    exitPos: { u: 3.0, v: 0 },
    sceneImage: marketSceneImg,
    mainScenarioId: 'market_main',
    bonusScenarioId: 'market_side',
    accent: '#c84630',
    icon: '🏮',
    description: 'Lantern-lit Japanese shopping street. Ask prices and pick souvenirs.',
  },
  {
    id: 'station',
    name: 'Enoden Station',
    jpName: 'そらえき',
    kanjiName: '空駅',
    subtitle: 'Tickets & Directions',
    requiredStars: 4,
    type: 'scenario',
    center: { u: 0, v: 5.2 },
    spawn: { u: 0, v: 2.8 },
    portalPos: { u: 0, v: 4.4 },
    exitPos: { u: 0, v: 2.9 },
    sceneImage: stationSceneImg,
    mainScenarioId: 'station_main',
    bonusScenarioId: 'station_side',
    accent: '#3b6ea5',
    icon: '🚆',
    description: 'Small-town commuter station. Buy a ticket and learn simple directions.',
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
    position: { u: 0.9, v: -0.9 },
    appearance: {
      hair: '#5a3825',
      outfit: '#dc5b4a',
      accent: '#f5cc64',
      skin: '#fde0c5',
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
    title: 'Matcha Barista',
    portrait: aoiPortrait,
    accent: '#2f7d57',
  },
  {
    id: 'cafe_side',
    islandId: 'cafe',
    role: 'side',
    maxStars: 1,
    name: 'Barista Aoi',
    jpName: 'アオイ',
    title: 'Quick Café Drill',
    portrait: aoiPortrait,
    accent: '#2f7d57',
  },
  {
    id: 'market_main',
    islandId: 'market',
    role: 'main',
    maxStars: 3,
    name: 'Shopkeeper Taro',
    jpName: 'タロウ',
    title: 'Souvenir Stall',
    portrait: taroPortrait,
    accent: '#c84630',
  },
  {
    id: 'market_side',
    islandId: 'market',
    role: 'side',
    maxStars: 1,
    name: 'Shopkeeper Taro',
    jpName: 'タロウ',
    title: 'Counting Drill',
    portrait: taroPortrait,
    accent: '#c84630',
  },
  {
    id: 'station_main',
    islandId: 'station',
    role: 'main',
    maxStars: 3,
    name: 'Attendant Sato',
    jpName: 'サトウ',
    title: 'Station Master',
    portrait: satoPortrait,
    accent: '#24476e',
  },
  {
    id: 'station_side',
    islandId: 'station',
    role: 'side',
    maxStars: 1,
    name: 'Attendant Sato',
    jpName: 'サトウ',
    title: 'Directions Drill',
    portrait: satoPortrait,
    accent: '#24476e',
  },
];

export const SCENARIO_ENTRY_BY_ID = Object.fromEntries(SCENARIO_ENTRIES.map((s) => [s.id, s]));

export const TOTAL_COLLECTABLE_STARS = SCENARIO_ENTRIES.reduce((sum, s) => sum + s.maxStars, 0);

export const AVATAR_PRESETS = [
  {
    id: 'sora',
    name: 'Sora',
    jpName: 'ソラ',
    tagline: 'Town Explorer',
    portrait: soraPortrait,
    hair: '#222a38',
    outfit: '#347ab7',
    accent: '#f2c75c',
    skin: '#fde0c5',
  },
  {
    id: 'sakura',
    name: 'Sakura',
    jpName: 'サクラ',
    tagline: 'Spring Traveler',
    portrait: sakuraPortrait,
    hair: '#5c3828',
    outfit: '#df6b6c',
    accent: '#f9ecd2',
    skin: '#fde0c5',
  },
  {
    id: 'matcha',
    name: 'Ren',
    jpName: 'レン',
    tagline: 'Tea Scholar',
    portrait: renPortrait,
    hair: '#22262e',
    outfit: '#3d7d57',
    accent: '#dfb04c',
    skin: '#f6d6b8',
  },
];

export const AVATAR_BY_ID = Object.fromEntries(AVATAR_PRESETS.map((a) => [a.id, a]));
