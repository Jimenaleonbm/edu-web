# KotoSky (コトスカイ)

A cozy 3D floating sky-archipelago built with **Vite**, **Vanilla JavaScript**, and **Three.js** where you wander across bridges, step through Mario 64-style glowing portals into illustrated Japanese conversation scenes, collect Stars to unlock new bridges, and study or archive what you learn in the **Sky Library**.

## Core Loop & Islands (12 Collectable Stars)
- **⛩️ Central Plaza** (*Sky Hub*) — Meet **Guide Hana** for directions, follow the golden 3D compass arrow, or click the **Next Step** pill to walk straight to your next destination.
- **📚 Sky Library** (*Always Open*, North bridge) — Illustrated sky-library featuring Study Guides, an interactive 46-character Hiragana/Katakana pronunciation chart, your Learning Archive with personal study notes, and Flashcard Review.
- **🍵 Matcha Café** (*Open at Start*, West bridge) — Step into the illustrated kissaten scene with **Barista Aoi** (4-turn Main Story, `3 ★`) and **Chef Mochi** (Bonus Drill, `1 ★`).
- **🏮 Local Market** (*Unlocks at ★ 2*, East bridge) — Step into the lantern-lit shotengai stall with **Shopkeeper Taro** (`3 ★`) and **Florist Yuki** (`1 ★`).
- **🚆 Sky Station** (*Unlocks at ★ 4*, South bridge) — Step onto the elevated rail platform with **Attendant Sato** (`3 ★`) and **Traveler Mei** (`1 ★`).

## Controls & Features
- **Cozy 3/4 Camera**: Click anywhere to walk, drag mouse to rotate camera smoothly, press `R` to recenter, or use `WASD` / Arrow keys (moves relative to current camera view).
- **Minimal HUD**: Clickable Island badge (Fast Travel popover), Star counter, clickable **Next Step** guide pill, Library shortcut, and a single **Menu** popover for Japanese display mode (`Romaji` / `Furigana` / `日本語`), voice speed (`1x` / `Slow`), audio toggle, chibi avatar switcher, and progress reset.

## Development
```bash
npm install
npm run dev      # Start Vite dev server
npm test         # Run Vitest unit tests
npm run build    # Build production bundle
```
