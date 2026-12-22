export const SCRIPT_MODES = {
  ROMAJI_KANA: 'romaji_kana',
  FURIGANA: 'furigana',
  PURE: 'pure',
};

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Formats a structured Japanese utterance for the active script mode.
 * Default (romaji_kana) is Romaji-first for true zero-Japanese beginners,
 * with Hiragana/Katakana gently below.
 */
export function formatJapaneseHtml(jp, scriptMode = SCRIPT_MODES.ROMAJI_KANA) {
  if (!jp) return '';

  if (scriptMode === SCRIPT_MODES.PURE) {
    const primary = jp.kanji || jp.kana || jp.romaji;
    return `<span class="jp-primary">${escapeHtml(primary)}</span>`;
  }

  if (scriptMode === SCRIPT_MODES.FURIGANA) {
    if (Array.isArray(jp.furigana) && jp.furigana.length > 0) {
      const rubyHtml = jp.furigana
        .map((seg) =>
          seg.rt
            ? `<ruby>${escapeHtml(seg.text)}<rt>${escapeHtml(seg.rt)}</rt></ruby>`
            : escapeHtml(seg.text)
        )
        .join('');
      return `<span class="jp-primary jp-ruby">${rubyHtml}</span>`;
    }
    return `<span class="jp-primary">${escapeHtml(jp.kanji || jp.kana)}</span>`;
  }

  // Default: Romaji-first (big, friendly) + Kana gently underneath
  return `<span class="jp-primary jp-romaji-hero">${escapeHtml(jp.romaji)}</span><span class="jp-sub-kana">${escapeHtml(jp.kana || jp.kanji)}</span>`;
}

/**
 * Formats a compact word tile for the sentence builder.
 */
export function formatTileHtml(tile, scriptMode = SCRIPT_MODES.ROMAJI_KANA) {
  if (!tile) return '';
  if (scriptMode === SCRIPT_MODES.PURE) {
    return `<span class="tile-main">${escapeHtml(tile.kanji || tile.kana)}</span>`;
  }
  if (scriptMode === SCRIPT_MODES.FURIGANA) {
    if (Array.isArray(tile.furigana) && tile.furigana.length > 0) {
      const rubyHtml = tile.furigana
        .map((seg) =>
          seg.rt
            ? `<ruby>${escapeHtml(seg.text)}<rt>${escapeHtml(seg.rt)}</rt></ruby>`
            : escapeHtml(seg.text)
        )
        .join('');
      return `<span class="tile-main jp-ruby">${rubyHtml}</span>`;
    }
    return `<span class="tile-main">${escapeHtml(tile.kanji || tile.kana)}</span>`;
  }
  // Romaji-first tile for absolute beginners
  return `<span class="tile-main tile-romaji">${escapeHtml(tile.romaji)}</span><span class="tile-sub">${escapeHtml(tile.kana)}</span>`;
}

export function getSpeechText(jp) {
  if (!jp) return '';
  return jp.kanji || jp.kana || jp.romaji || '';
}
