# Theme & layout editor

A standalone developer tool for editing Farscape themes and layout. It is **not** part of the companion: nothing in `src/` or `web/` imports it, and it is not embedded in the binary. Requires Node 18+; no dependencies.

```sh
node tools/theme-editor/server.mjs            # http://127.0.0.1:8899/  (--port N to change)
node tools/theme-editor/server.mjs apply      # write custom-themes.json into web/ without the UI
node --test tools/theme-editor/lib.test.mjs   # tests
```

## How it works

- The preview is the **real** `web/index.html` and `web/app.js`, served against a mock backend with sample channels, DMs and a failed message. No radio or network is touched, and sending is a no-op. The preview also works at tablet and phone widths.
- Editing a colour or layout control restyles the preview live. Use **Save** to write `tools/theme-editor/custom-themes.json` (commit this file; it is the source of truth for custom themes).
- **Apply to companion** (or the `apply` command) regenerates three marked blocks in the companion, then you review and commit the diff:
  - `/* custom-themes:begin */ … /* custom-themes:end */` at the end of the `<style>` in `web/index.html`
  - `<!--custom-themes:begin--> … <!--custom-themes:end-->` inside the `#themeChoice` select
  - `/*custom-themes:begin*/ … /*custom-themes:end*/` in the theme allow-list in `web/app.js`

  Applying is idempotent. Deleting a theme and applying again removes it. Hand-written code outside the markers is never touched.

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

Custom themes get ids `x-<name>`, and every generated rule is scoped to `html[data-theme="x-<name>"]`, so built-in themes cannot be affected. Built-ins are read-only; **Duplicate** one (or use *Start from → Copy colours*) to begin from its palette.

- **Colours** (17): page, header gradient, panels, buttons, inputs, borders, text, accent, pressed state, ruler, track header, lane, message bubble, chat bubbles.
- **Layout**: button radius, bubble radius, track header width, timeline message font size, toolbar button size, chat sidebar width, button shadow style, body and title font. Presets: Compact, Comfortable, Spacious.
- The sizes that depend on width apply on screens wider than 580px. The companion's mobile layout keeps its own touch-sized controls.

## Limits

Built-in themes with bespoke CSS (e.g. the ’80s studio mixer's textures) can't be edited as tokens, only duplicated for their palette. Gradients, textures and per-element tweaks beyond the controls above still mean editing `web/index.html` by hand.
