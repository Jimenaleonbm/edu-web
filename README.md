# KotoSky (コトスカイ)

An interactive 3D floating sky-archipelago built with **Vite**, **Vanilla JavaScript**, and **Three.js** where learners walk between themed islands, practice real Japanese conversations, unlock new bridges via **Mario 64-style Star Gates**, and study or archive phrases in an always-open **Sky Library**.

## Islands & Progression (16 Collectable Stars)
- **⛩️ Central Hub Plaza** (*Open at start*) — Polite Japanese greetings & self-introductions (4 ★).
- **📚 Sky Library & Academy** (*Always open*) — Grammar study guides, interactive 46-character Hiragana/Katakana pronunciation chart, personal Learning Archive with notes, and Flashcard Review.
- **🍵 Matcha Café** (*Open at start*) — Ordering drinks, recommendations, seating counters, and asking for the check (4 ★).
- **🏮 Local Market** (*Unlocks at ★ 2*) — Asking prices, checking colors, native counters (`ひとつ・ふたつ・みっつ`), and paying by card (4 ★).
- **🚆 Sky Station** (*Unlocks at ★ 4*) — Buying tickets (`一枚`), asking platform numbers (`何番線`), and giving/understanding directions (4 ★).

## Features
- **3-Way Instant Japanese Script Toggle**: Switch anytime between **Romaji + Kana**, **Kanji + Furigana (`<ruby>`)**, and **Pure Japanese**, plus on-demand **English translation** toggle.
- **Guided Branching Dialogues & Sentence Builder**: Mix of polite reply choices and interactive Japanese block-ordering puzzles with hints and gentle Japanese NPC feedback.
- **Japanese Voice & SFX**: Browser Web Speech API (`ja-JP`) playback with **Normal (1x)** and **Slow (0.68x)** speeds plus synthesized Web Audio UI & unlock effects.
- **Controls**: `WASD` / Arrow keys, click-to-move on islands & bridges, click NPCs or press `E` / `Space` to talk, and Quick-Warp island pills.
- **Persistence**: Automatic `localStorage` saving for avatar preset, earned Stars, unlocked Star Gates, studied guides, archived phrases, mastery flags, and personal study notes.

## Development
```bash
npm install
npm run dev      # Start Vite dev server
npm test         # Run Vitest unit tests
npm run build    # Build production bundle
```
