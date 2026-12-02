# Farscape theme editor

A standalone program for making your own Farscape themes and layouts. Nothing else needs to be installed: no Node, no source checkout, no terminal.

## Download

Download the latest [GitHub release](https://github.com/eastmesh/meshcore-timeline/releases/latest). It includes a Windows x86_64 ZIP and a Linux Mint 21+ x86_64 tarball. The Linux build is produced on Ubuntu 22.04 for compatibility with Linux Mint 21 and newer.

## For users

1. **Windows:** unzip `farscape-theme-editor-…-windows-x86_64.zip` and double-click `farscape-theme-editor.exe`. A console window opens and stays open while the editor runs; close it to quit. If SmartScreen warns, choose *More info → Run anyway* (the program is unsigned).
   **Linux Mint 21+ (64-bit):** extract `farscape-theme-editor-…-linux-x86_64.tar.gz`, then right-click `farscape-theme-editor` → *Run*, or run `./farscape-theme-editor` in a terminal. (If the file manager only offers to open it as text, tick *Allow executing as program* in the file's Properties → Permissions.)
2. Your browser opens the editor. Farscape separates the **look** of the interface from its **colours**, and so does the editor:
   - **Colour schemes** are palettes (17 colours, dark or light). They appear in Farscape's *Color scheme* menu.
   - **Theme styles** are shape and layout: corner radii, sizes, fonts, shadows, plus any element edits and icon swaps you make. They appear in Farscape's *Theme style* menu.
   Any style works with any scheme, built-in or your own. The *Style* and *Colours* menus above the preview let you try combinations.
3. Press **Save**, refresh Farscape, and choose them under **Settings → Display** (your items are listed under *Custom*).

Your colour schemes and styles are stored in the same folder Farscape keeps its other settings (`%APPDATA%\meshcore-client\themes.json` on Windows, `~/.local/share/meshcore-client/themes.json` on Linux). **Export…** and **Import…** move themes between computers. The editor does not need Farscape running, and Farscape does not need the editor running. If Farscape's theme list doesn't show your theme, check both programs use the same user account.

The editor listens only on `127.0.0.1` (this computer), starting at port 8899 and using the next free port if that is busy. `--port N` picks a port and `--no-open` skips opening the browser.

## Editing in the preview (WYSIWYG)

The header toggles **Edit** (click to select, press-and-drag to change) and **Use app** (interact normally: open Settings, switch to Chat, play the timeline, then switch back to edit those views).

- **Click** any element to select it. The **Element** tab shows breadcrumbs (click an ancestor to select it), an *Applies to* selector menu with match counts (pick "this exact element" or "all elements like it"), and a screen-size scope (all / wider than 580px / 580px and narrower).
- The inspector exposes background colour/gradient, opacity, text, per-side **borders and edge colours**, radius, shadow, outline, spacing, size, display (set `none` to hide), and flex alignment. Set values are highlighted; `×` clears one; **Reset element** clears the selector's edits.
- **Drag** a selected element to move it (stored as a `translate` offset on that exact element; arrow keys nudge by 1px, Shift for 10px). With **Drag: reorder**, dragging inside a flex/grid parent (toolbar, header, button rows) rewrites the siblings' `order`.
- **Icon / content** replaces what an element shows with one of ~60 bundled icons, an emoji, or a short text label, at any size. Icons are drawn with the text colour, so they follow the theme.
- Ctrl/⌘+Z undoes. **All element edits** lists every rule so you can jump to or delete one.

Safety: all edits are stored as data, then sanitised before becoming CSS: a property whitelist, no `url()`, quotes, braces, `;`, `@` or comments in values, no commas in selectors, and icons only from the bundled whitelist. Every rule is scoped to the theme's `html[data-theme]`, with `!important` so it beats the built-in specificity.

Limits: dynamic elements (individual timeline tracks and messages) are re-created by the app, so selector-based edits (e.g. `.clip`) are reliable but one-off positions on a single track may not survive reordering. Edits are CSS-only; they can't add new controls or change behaviour.

## What can be edited

Custom items get ids starting `x-`. A scheme's CSS is scoped to `html[data-color-scheme="x-<name>-dark|light"]` and contains palette variables only; a style's CSS is scoped to `html[data-theme="x-<name>"]` and never sets palette colours. Built-ins cannot be affected. Built-ins are read-only; **Duplicate** one (for schemes, or *Start from → Copy*) to begin from its palette; duplicating a built-in style starts from approximate values.

- **Colour scheme** (17 colours): page, header gradient, panels, buttons, inputs, borders, text, accent, pressed state, ruler, track header, lane, message bubble, chat bubbles.
- **Style layout**: button radius, bubble radius, track header width, timeline message font size, toolbar button size, chat sidebar width, button shadow style, body and title font. Presets: Compact, Comfortable, Spacious.
- The sizes that depend on width apply on screens wider than 580px. The companion's mobile layout keeps its own touch-sized controls.

## Limits

Built-in themes with bespoke CSS (e.g. the ’80s studio mixer's textures) can't be edited as tokens, only duplicated for their palette. Gradients, textures and per-element tweaks beyond the controls above still mean editing `web/index.html` by hand.

## For developers

It is a second binary in the main Cargo project (`src/bin/theme-editor.rs`), built with the service:

```sh
cargo build --release --locked --bin farscape-theme-editor
cargo run --locked --bin farscape-theme-editor
node --test tools/theme-editor/lib.test.mjs   # editor library tests (Node 18+, tests only)
cargo test --locked themes                    # theme file validation tests
```

- `editor.html` and `lib.mjs` (this folder) are compiled into the binary together with a copy of `web/index.html`, `web/app.js` and the bundled fonts, so the preview always matches the build.
- The preview is the real Farscape page running against a built-in mock backend (sample channels, DMs and a failed message). No radio or network is touched, and sending does nothing.
- **Save** sends each theme's generated CSS plus its editable data to `src/themes.rs`, which validates it (`x-…` ids, schemes ending `-dark`/`-light`, every line scoped to the item's own `data-theme` or `data-color-scheme`, `@media` only, no `url()` except bundled inline icons, no `@import`, no backslashes, size limits) and writes `themes.json`.
- The Farscape service serves that file as `/custom-themes.css` and `/custom-themes.json` (read per request). `web/app.js` adds the items to the *Theme style* and *Color scheme* menus, and falls back to Modern / Standard · Dark if a saved item no longer exists. The shared palette rules in `web/index.html` list `[data-color-scheme^="x-"]` next to the built-in Aurora, Field Notes and Amber schemes, so a custom scheme only has to define variables.
- The validation is defence in depth, not a sandbox: `themes.json` is the user's own local file.
- Releases: the Linux archive contains the editor; the Windows job in `.github/workflows/release.yml` builds `farscape-theme-editor.exe`. The Windows build has not been run from the development container, so check the first release artifact on a Windows machine.
