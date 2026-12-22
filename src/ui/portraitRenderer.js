/**
 * Renders expressive stylized chibi SVG character portraits for full-screen Island Scenes.
 * Supports live expressions: 'neutral' | 'happy' | 'oops' | 'celebrate'
 */
export function renderCharacterPortraitSvg(appearance, { expression = 'neutral', flip = false } = {}) {
  const {
    hair = '#2a363b',
    outfit = '#2f7d57',
    accent = '#f7d16c',
    skin = '#fde0c5',
    hat = null,
  } = appearance || {};

  let eyesSvg = `
    <ellipse cx="62" cy="86" rx="7.5" ry="9.5" fill="#1e2430"/>
    <circle cx="59.5" cy="82.5" r="2.8" fill="#ffffff"/>
    <ellipse cx="98" cy="86" rx="7.5" ry="9.5" fill="#1e2430"/>
    <circle cx="95.5" cy="82.5" r="2.8" fill="#ffffff"/>
  `;
  let mouthSvg = `<path d="M72 103 Q80 110 88 103" fill="none" stroke="#6b3e33" stroke-width="3.4" stroke-linecap="round"/>`;
  let extrasSvg = '';

  if (expression === 'happy' || expression === 'celebrate') {
    eyesSvg = `
      <path d="M54 87 Q62 77 70 87" fill="none" stroke="#1e2430" stroke-width="4" stroke-linecap="round"/>
      <path d="M90 87 Q98 77 106 87" fill="none" stroke="#1e2430" stroke-width="4" stroke-linecap="round"/>
    `;
    mouthSvg = `<path d="M70 101 Q80 113 90 101 Z" fill="#e06d67" stroke="#6b3e33" stroke-width="2.4" stroke-linejoin="round"/>`;
    if (expression === 'celebrate') {
      extrasSvg = `
        <text x="18" y="42" font-size="22" fill="#ffd24d">✦</text>
        <text x="128" y="38" font-size="18" fill="#ffd24d">★</text>
      `;
    }
  } else if (expression === 'oops') {
    eyesSvg = `
      <ellipse cx="62" cy="86" rx="6.5" ry="7.5" fill="#1e2430"/>
      <circle cx="60" cy="83" r="2.3" fill="#ffffff"/>
      <ellipse cx="98" cy="86" rx="6.5" ry="7.5" fill="#1e2430"/>
      <circle cx="96" cy="83" r="2.3" fill="#ffffff"/>
      <path d="M54 74 L68 77" stroke="${hair}" stroke-width="3" stroke-linecap="round"/>
      <path d="M106 74 L92 77" stroke="${hair}" stroke-width="3" stroke-linecap="round"/>
    `;
    mouthSvg = `<ellipse cx="80" cy="105" rx="5.5" ry="4.5" fill="#d9756c"/>`;
    extrasSvg = `<text x="126" y="46" font-size="20" fill="#6cc0f5">💧</text>`;
  }

  let hatSvg = '';
  if (hat === 'ribbon') {
    hatSvg = `
      <path d="M68 38 L52 28 L56 45 Z" fill="${accent}" stroke="#1e2430" stroke-width="2"/>
      <path d="M92 38 L108 28 L104 45 Z" fill="${accent}" stroke="#1e2430" stroke-width="2"/>
      <circle cx="80" cy="39" r="6" fill="${accent}" stroke="#1e2430" stroke-width="2"/>
    `;
  } else if (hat === 'cap') {
    hatSvg = `
      <path d="M40 54 Q80 20 120 54 Z" fill="${outfit}" stroke="#1e2430" stroke-width="2.5"/>
      <rect x="34" y="50" width="92" height="10" rx="5" fill="${accent}" stroke="#1e2430" stroke-width="2"/>
    `;
  } else if (hat === 'chef') {
    hatSvg = `
      <circle cx="64" cy="34" r="16" fill="#ffffff" stroke="#1e2430" stroke-width="2.2"/>
      <circle cx="96" cy="34" r="16" fill="#ffffff" stroke="#1e2430" stroke-width="2.2"/>
      <circle cx="80" cy="28" r="18" fill="#ffffff" stroke="#1e2430" stroke-width="2.2"/>
      <rect x="52" y="40" width="56" height="16" rx="4" fill="#ffffff" stroke="#1e2430" stroke-width="2.2"/>
    `;
  } else if (hat === 'beret') {
    hatSvg = `
      <ellipse cx="84" cy="40" rx="38" ry="15" transform="rotate(-8 84 40)" fill="${accent}" stroke="#1e2430" stroke-width="2.5"/>
      <circle cx="84" cy="24" r="4" fill="${accent}" stroke="#1e2430" stroke-width="2"/>
    `;
  } else if (hat === 'headband') {
    hatSvg = `<path d="M40 60 Q80 46 120 60" fill="none" stroke="${accent}" stroke-width="8" stroke-linecap="round"/>`;
  }

  const apronSvg =
    hat === 'apron'
      ? `<path d="M58 134 L102 134 L106 176 L54 176 Z" fill="${accent}" stroke="#1e2430" stroke-width="2"/>`
      : '';

  const transformAttr = flip ? 'transform="scale(-1 1) translate(-160 0)"' : '';

  return `
    <svg viewBox="0 0 160 180" class="portrait-svg" aria-hidden="true">
      <g ${transformAttr}>
        <!-- Back hair silhouette -->
        <ellipse cx="80" cy="84" rx="46" ry="44" fill="${hair}"/>
        <!-- Shoulders & Outfit -->
        <path d="M32 178 C34 134 52 124 80 124 C108 124 126 134 128 178 Z" fill="${outfit}" stroke="#1e2430" stroke-width="3"/>
        <!-- Collar / Scarf accent -->
        <path d="M54 127 Q80 144 106 127 Q102 140 80 146 Q58 140 54 127 Z" fill="${accent}" stroke="#1e2430" stroke-width="2.2"/>
        ${apronSvg}
        <!-- Neck -->
        <rect x="71" y="114" width="18" height="16" rx="6" fill="${skin}"/>
        <!-- Chibi Head -->
        <circle cx="80" cy="82" r="39" fill="${skin}" stroke="#1e2430" stroke-width="3"/>
        <!-- Rosy cheeks -->
        <ellipse cx="52" cy="96" rx="8" ry="4.5" fill="rgba(240, 120, 120, 0.45)"/>
        <ellipse cx="108" cy="96" rx="8" ry="4.5" fill="rgba(240, 120, 120, 0.45)"/>
        <!-- Front hair bangs -->
        <path d="M40 76 C42 42 118 42 120 76 C112 64 102 58 92 66 C84 56 74 56 66 66 C56 58 48 64 40 76 Z" fill="${hair}" stroke="#1e2430" stroke-width="2.5" stroke-linejoin="round"/>
        ${eyesSvg}
        ${mouthSvg}
        ${hatSvg}
        ${extrasSvg}
      </g>
    </svg>
  `;
}
