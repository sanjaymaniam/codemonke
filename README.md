# 🐒 codemonke

> return to go monke — a tactile, low-friction Go typing trainer built on complete, runnable [Go by Example](https://gobyexample.com) programs.

## Features
- **Complete Runnable Programs**: All **55 drills across 8 packs** include `package main`, imports, helper types/functions, and `func main()`—copy any drill straight into the Go Playground (`Copy` button in the bottom bar).
- **Paint-the-Code Rendering**: Untyped ghost text lights up into full syntax-highlighted color (`Tokyo Night`, `Catppuccin`, `Gruvbox`) as you type.
- **Per-Line Guidance**: Plain-English `// ...` comments above every line explain what the code does (and stay visible as your blueprint in Test mode).
- **Test Mode (`from memory`)**: Hide untyped code and recall the drill from the comments, with graduated zero-penalty hints (`Hint word`, `Hint line`, `Peek`).
- **Ghost-Fade**: Idiomatic Go tokens (`:=`, `defer`, `make(chan`, `<-`, `if err != nil`, etc.) gradually fade after repeated reps and smoothly ease back if you pause for 1.2s.
- **Curiosity Pills**: Click dotted-underlined idioms or press `?` for a concise 2-sentence note.
- **Mechanical Audio & Persistence**: Optional pure Web Audio key-thock synthesizer and automatic `localStorage` saving (`codemonke:v1`, auto-migrating from `goflow:v1`).

## Run Locally
```bash
npm install
npm run dev
```

## Regenerate Snippets
```bash
npm run ingest
```

## Credits
Go code examples sourced from [mmcgrana/gobyexample](https://github.com/mmcgrana/gobyexample) under CC BY 3.0.
