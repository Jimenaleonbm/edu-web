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
 * Formats a structured Japanese utterance object into safe HTML for the active script mode.
 * @param {{ romaji: string, kana: string, kanji?: string, furigana?: Array<{text: string, rt?: string}> }} jp
 * @param {string} scriptMode
 * @returns {string}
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
        .map((seg) => {
          if (seg.rt) {
            return `<ruby>${escapeHtml(seg.text)}<rt>${escapeHtml(seg.rt)}</rt></ruby>`;
          }
          return escapeHtml(seg.text);
        })
        .join('');
      return `<span class="jp-primary jp-ruby">${rubyHtml}</span>`;
    }
    return `<span class="jp-primary">${escapeHtml(jp.kanji || jp.kana)}</span>`;
  }

  // Default: romaji_kana
  return `<span class="jp-primary">${escapeHtml(jp.kana || jp.kanji)}</span><span class="jp-romaji">${escapeHtml(jp.romaji)}</span>`;
}

/**
 * Formats a compact Japanese tile (for sentence builder blocks) for the active script mode.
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
  return `<span class="tile-main">${escapeHtml(tile.kana)}</span><span class="tile-sub">${escapeHtml(tile.romaji)}</span>`;
}

export function getSpeechText(jp) {
  if (!jp) return '';
  return jp.kanji || jp.kana || jp.romaji || '';
}
