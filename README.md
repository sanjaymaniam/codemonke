<div align="center">
  <h1>🐒 codemonke</h1>
  <p>
    <strong>return to go monke.</strong><br />
    A tactile, low-friction Go typing trainer built on 55 complete, runnable <a href="https://gobyexample.com">Go by Example</a> programs.
  </p>

  <p>
    <a href="https://codemonke.sanjaymaniam.com"><img src="https://img.shields.io/badge/Live-codemonke.sanjaymaniam.com-7aa2f7" alt="Live App" /></a>
    <img src="https://img.shields.io/badge/React%20%2B%20TypeScript-Vite%206-3178C6?logo=typescript&logoColor=white" alt="React + TypeScript" />
    <img src="https://img.shields.io/badge/Offline-Client--Side%20%7C%20Zero%20Telemetry-244225" alt="Client-Side, Zero Telemetry" />
    <a href="https://creativecommons.org/licenses/by/3.0/"><img src="https://img.shields.io/badge/Examples-CC%20BY%203.0-blue.svg" alt="Go by Example CC BY 3.0" /></a>
  </p>

  <p>
    <a href="#why-codemonke">Why codemonke</a> •
    <a href="#features">Features</a> •
    <a href="#run-locally">Run Locally</a> •
    <a href="#project-structure">Project Structure</a> •
    <a href="#deployment">Deployment</a> •
    <a href="#credits">Credits</a>
  </p>
</div>

## Why codemonke?

AI autocomplete makes it easy to stop actually typing code. `codemonke` brings back the tactile muscle memory of real Go programs without accounts, backends, or clutter:

- **Complete Runnable Programs:** All **55 drills across 8 packs** include `package main`, imports, helper types/functions, and `func main()`—hit **Copy** anytime to paste straight into the Go Playground.
- **Paint-the-Code Flow:** Untyped ghost text lights up into full syntax-highlighted color (`Tokyo Night`, `Catppuccin`, `Gruvbox`) as you type.
- **Active Recall Built In:** Switch to **Test mode** (`from memory`) to hide untyped code behind plain-English line comments and reveal graduated zero-penalty hints (`Hint word`, `Hint line`, `Peek`).
- **100% Client-Side & Private:** Zero backend, zero accounts, zero telemetry—all progress persists in `localStorage`.

<table>
  <tr>
    <td align="center">
      <img src="docs/screenshots/practice-tokyo-night.png" width="400" alt="Practice Mode (Tokyo Night)" /><br />
      <sub><b>Practice Mode</b> — Paint-the-code highlighting (Tokyo Night)</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/curiosity-popover.png" width="400" alt="Curiosity Popover" /><br />
      <sub><b>Curiosity Popover</b> — Concise Go idiom notes via <code>?</code></sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/screenshots/test-mode.png" width="400" alt="Test Mode" /><br />
      <sub><b>Test Mode (from memory)</b> — Comment blueprints &amp; graduated hints</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/pack-picker.png" width="400" alt="Monke Packs Picker" /><br />
      <sub><b>Monke Packs</b> — 55 runnable drills across 8 themed packs</sub>
    </td>
  </tr>
</table>

## Features

- **Typing & Memory Mechanics**
  - **Per-Line Guidance:** Plain-English `// ...` comments above every line explain what the code does and double as blueprints in Test mode
  - **Ghost-Fade:** Idiomatic Go tokens (`:=`, `defer`, `make(chan`, `<-`, `if err != nil`, etc.) fade after repeated reps and ease back if you pause
  - **Soft & Strict Modes:** Practice in forgiving flow or tighten accuracy checking
  - **Graduated Hints:** Peel back a single word (**Hint word**), a whole line (**Hint line**), or the full snippet (**Peek**) in Test mode
- **Learning Aids**
  - **Curiosity Pills:** Click any dotted-underlined idiom or press `?` for a concise note explaining *why* Go does it that way (110 curated notes)
  - **One-Click Copy:** Copy the complete runnable Go program to your clipboard at any time
  - **Pack Navigation:** Press `esc` to jump across all 8 packs, track completion, or reset progress
- **Tactile Feel & Themes**
  - **3 Built-In Themes:** `Tokyo Night`, `Catppuccin`, and `Gruvbox`
  - **Mechanical Audio:** Optional pure Web Audio key-thock synthesizer
  - **Local Persistence:** Progress, preferences, and idiom exposure auto-save in `localStorage` (`codemonke:v1`)

<details>
<summary>More screenshots (Catppuccin Theme &amp; Onboarding)</summary>
<br />
<table>
  <tr>
    <td align="center">
      <img src="docs/screenshots/theme-catppuccin.png" width="400" alt="Catppuccin Theme" /><br />
      <sub><b>Catppuccin Theme</b> — Alternate syntax palette</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/onboarding.png" width="400" alt="Onboarding Story" /><br />
      <sub><b>Onboarding</b> — First-run field manual &amp; walkthrough</sub>
    </td>
  </tr>
</table>
</details>

## Run Locally

Requires **Node.js 20+** (Vite 6).

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

Regenerate snippets and curiosity notes from Go by Example:

```bash
npm run ingest
```

## Project Structure

- `src/components/` — `TopBar`, `CodeCanvas`, `BottomBar`, `CompletionBanner`, `CuriosityPopover`, `OnboardingTour`
- `src/engine/` — Core typing engine, tokenizer, `ghostFade` progression, line comments, and Web Audio synthesizer
- `src/hooks/` — `useTypingSession` state machine and `useLocalStorage` persistence
- `src/data/grooves.json` — Generated pack & snippet dataset (55 runnable Go drills)
- `scripts/` — `ingest-gbe.ts` pipeline and `curated-notes.ts` (110 curated Go idiom notes)

## Deployment

Every push to `main` automatically builds with Node 22 and deploys to Cloudflare Pages via GitHub Actions (`.github/workflows/deploy.yml`).

- **Live:** https://codemonke.sanjaymaniam.com *(and https://codemonke.pages.dev)*

## Credits

Go code examples sourced from [mmcgrana/gobyexample](https://github.com/mmcgrana/gobyexample) under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
