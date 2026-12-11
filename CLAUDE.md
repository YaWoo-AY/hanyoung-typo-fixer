# 한/영 Typo Fixer — notes for Claude

A Firefox MV2 extension that fixes Korean/English keyboard-layout typos offline. Plain JS with no bundler; the files load in the order listed in `manifest.json`.

## Layout
- `src/hangul.js`: 2-set composer and decomposer, plus the KS X 1001 syllable set. Pure, testable in Node.
- `src/detector.js`: the decision rules: `fixToken` (strict, used by auto-replace) and `suggest` (for the bubble: adds kind "both" for words real in both layouts, whenever the other reading is in dict-en/dict-ko; no context or guessing). Pure.
- `src/dict-en.js` / `src/dict-ko.js`: word lists. EN protects real English; KO protects real Korean.
- `src/content.js`: DOM handling (fields, suggestion bubble with Tab/Esc, Space/Enter/IME, replace, undo). Browser-only. Modes: `suggest` (default), `space`. There is no manual mode and no keyboard shortcut.
- `src/i18n.js`: popup and bubble strings (ko/en), picked by the `lang` setting ("" = browser language). Keep both tables' keys in sync. Loaded by the content script and by the popup.
- `src/background.js`, `popup/`: default settings (migrates an old `manual` mode to `suggest`), the mode picker and the 한/EN toggle (top right).
- `test/engine.test.js` (`npm test`), `test/harness.html` (`npm run harness` → http://localhost:5178/test/harness.html).

## Invariants: never break these
- Fully offline: no network calls, no external APIs, no logging of typed text. The only permission is `storage`.
- Be conservative: when unsure, don't convert. A missed fix is cheap; mangling real text is not.
- Never touch password, email or url inputs, `<code>`/`<pre>`, or code editors.
- The modules keep the dual export (`module.exports` or a global) so Node tests and content scripts share one file.
- Every English word in dict-en that types as clean common Hangul must stay protected. If that Hangul is a real Korean word, it goes in dict-ko (`npm run collisions` lists them).

## Orchestration
The main session plans the work and delegates to the project subagents in `.claude/agents/`. It integrates their results and reports to the user.

| Agent | Use it for | Writes code? |
|---|---|---|
| `tester` | Running `npm test` and the browser harness after any change; reporting failures with repro steps | No |
| `dict-curator` | Adding, removing or auditing words in dict-en/dict-ko; resolving collisions | Only `src/dict-*.js` |
| `reviewer` | Reviewing a diff against the invariants above and IME/edge cases | No |

Typical flow:
1. Main session makes the change, or sends dictionary work to `dict-curator`.
2. `tester` verifies it. For a change to `src/content.js`, it also runs the harness.
3. For a change to detection rules or DOM handling, `reviewer` checks it before you report back.

Pieces that don't depend on each other (e.g. dictionary work and popup changes) can run in parallel. Changes to `detector.js` and `content.js` must not run in parallel with each other.

## Commands
- `npm test`: unit tests (Node 18+).
- `npm run harness`: static server on port 5178 for `test/harness.html`.
- `npm run collisions`: English words that type as clean Hangul.
- `npm run build -- words.txt [--top N]`: merge a word list into dict-en.
- `npm run package`: build the AMO upload zip in `dist/` (runtime files only). `npm run lint` packages it, then runs `web-ext lint`.
- The add-on ID in manifest.json is permanent once on AMO. Bump `version` for every upload.

## Testing gotchas
- In the browser pane, a `type` action sends the whole string as one `insertText`. Press Space and Enter with a separate `key` action, or the triggers won't fire.
- Contenteditable stores typed spaces as NBSP, so match `[  ]`.
- The ignore and dismissed sets are per page. Reload the harness between undo tests.
- Pick the mode with `harness.html?mode=suggest|space`, and the bubble language with `&lang=ko|en`.
- The bubble fades in over 80ms, so wait a moment before taking a screenshot of it. To check it from JS, use `__hanyoungState()`.
- IME paths can be simulated with dispatched `InputEvent({isComposing:true})`, `KeyboardEvent({code:"Tab",keyCode:229})` and `CompositionEvent("compositionend")`. A hidden pane throttles `setTimeout`, so use `await Promise.resolve()` for timing-sensitive checks.
- If `preview_start` serves an old folder, run `node scripts/serve.js <project path>` in the background instead.
