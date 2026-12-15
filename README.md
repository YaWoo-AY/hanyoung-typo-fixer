# 한/영 Typo Fixer (Firefox)

**[Install from Firefox Add-ons](https://addons.mozilla.org/firefox/addon/%ED%95%9C-%EC%98%81-typo-fixer/)** (Firefox 140+, desktop and Android)

Fixes words typed with the wrong keyboard layout as you type:

| You typed | Becomes | Why |
|---|---|---|
| `dkssud` | 안녕 | English layout on, meant Korean |
| `ㅗ디ㅣㅐ` | hello | Korean IME on, meant English |
| `솓` | the | Korean IME on, meant English |

Everything runs locally. There are no network requests and no analytics, and nothing you type is stored. The only permission it asks for is `storage`, which holds your settings.

## Install from source (temporary, for development)

1. Open Firefox and go to `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Select `manifest.json` in this folder.

The 한A icon appears in the toolbar. You may need to pin it from the puzzle-piece menu. Temporary add-ons are removed when Firefox restarts. To install permanently, sign the add-on through addons.mozilla.org, or use Firefox Developer Edition/Nightly with `xpinstall.signatures.required = false`.

No build step is needed. The `npm` scripts below are optional.

## Using it

Pick a mode in the toolbar popup. Changes apply immediately in every open tab.

The **한 | EN** toggle in the popup's top-right corner sets the language of both the popup and the suggestion bubble (*Tab 수락 · Esc 무시* or *Tab Accept · Esc Dismiss*). Until you pick one, it follows Firefox's UI language.

- **Suggest** (default): while you type, a small bubble under the word shows the conversion, e.g. `dkssud` → “안녕”.
  - **Tab** accepts it. **Esc** dismisses it, and that word won't be offered again on the page.
  - Tab only does this while the bubble is showing and still matches the word before the cursor, so normal Tab navigation keeps working. Esc also still reaches the page, so a dialog's own Esc keeps working.
  - No bubble appears while a word could still become English: `dis` might be on its way to `discover`.
  - With the Korean IME, a half-typed syllable (`감ㅅ` on the way to 감사) gets no bubble. There are two exceptions: the part already committed is clearly not Korean (`ㅗ디ㅣ…`), or the suggestion is a real dictionary word (`솓` → the, `양` → did).
  - Login and ID fields never show the bubble, so Tab there always moves to the next field. That covers inputs whose name or id mentions user/login/account/id, username/name autocomplete fields, and any field in a form that has a password box. Otherwise an ID like `dlwlrma` would become 이지금.
  - **Words that are real in both layouts** get an amber **?** badge and the label *혹시?* (*Maybe?* in English), for example `did` → 양, `양` → did, `go` → 해, `해` → go, `to` → 새. They're offered whenever the other reading is a word in the bundled dictionaries (`dict-en` / `dict-ko`). Tab accepts them like any other suggestion.
    - That means typing these common short words, or Korean words that start with them (내가, 해요), briefly shows a **?** bubble. Keep typing and it goes away.
- **Auto-replace**: on **Space / Enter**, the word just before the cursor is replaced if it's clearly a wrong-layout typo. Only the certain cases are used, never the **?** ones.

In both modes:
- **Backspace** right after a fix brings back what you typed (removing an auto-inserted space). **Ctrl+Z** (⌘Z) brings it back and keeps the space. Once you've undone a word, it won't be fixed or suggested again on that page.
- The *Auto-correct* switch turns everything off.

**Where it works:** `<input type="text">` (including inputs with no type), `<input type="search">`, `<textarea>`, and `contenteditable` editors, including inside iframes and open shadow DOM.

**Where it never touches anything:** password, email, URL, number and other input types; anything inside `<code>` or `<pre>`; read-only fields; and code editors (CodeMirror, Monaco, Ace).

## How it decides (conservative by design)

These are the rules for certain fixes: auto-replace, and bubbles without the **?**.

**English letters → Hangul** happens only if all of these are true:
- The word is letters only, at least 2 long, and uses capitals only on Shift-significant keys (Q W E R T O P → ㅃㅉㄸㄲㅆㅒㅖ). So `NASA` or `iPhone` are never touched.
- It is **not** in the bundled English word list. This protects `go` (→해), `did` (→양), `girl` (→햐기) and so on.
- The keystrokes compose into **complete syllables only**, with no stray ㅗ or ㄱ left over. Composition follows the real 2-set IME rules: compound vowels (ㅘ), compound finals (ㄺ), and a final consonant moving to the next syllable when a vowel follows (`ekfrk` → 달가).
- Every syllable is one of the 2,350 everyday KS X 1001 syllables. This rejects odd results like `dog` → 앻. The set is decoded locally with `TextDecoder('euc-kr')`.

**Hangul → English letters:**
- Chat shorthand is never touched: ㅋㅋ, ㅎㅎ, ㅠㅠ, ㅇㅋ, ㄱㄱ, and Korean followed by laughter or crying like `안녕ㅋㅋ` or `감사ㅠㅠ`.
- Common Korean words (`src/dict-ko.js`) are never touched. This protects 해, 새, 애, 내, 걍, 재가 and others.
- If the text looks like real Korean (all common syllables, e.g. `솓`), it's only converted when the keystrokes spell a dictionary word, without Shift. 했 is typed with Shift (`goT`), so it never becomes "got".
- If it clearly isn't Korean (stray jamo like `ㅗ디ㅣㅐ`, or rare syllables), it's converted when the result is a dictionary word or passes an English-shape check. The check looks for vowels, no long consonant runs, and a sensible vowel ratio.

URLs, emails, hashtags, and tokens with digits, `_`, `.`, `/` and similar are skipped. Punctuation around a word is kept: `(dkssud).` → `(안녕).`.

## Files

```
manifest.json        MV2 manifest (gecko id, content scripts, popup)
src/hangul.js        2-set layout maps, IME-accurate composer, decomposer
src/detector.js      the decision rules above
src/dict-en.js       ~2.6k common English words
src/dict-ko.js       Korean words that must stay Korean
src/i18n.js          popup and bubble text in Korean and English
src/content.js       field detection, suggestion bubble, Space/Enter/IME handling, replace, undo
src/background.js    default settings
popup/               toolbar popup (on/off switch, mode picker, 한/EN language toggle)
scripts/             build-dict.js (word list tool), serve.js (harness server), package.js (AMO upload zip)
test/                engine.test.js (node:test), harness.html (try it in any browser)
```

## Development

Requires Node 18+ for the optional scripts.

```sh
npm test                                     # engine + detector tests
npm run harness                              # then open http://localhost:5178/test/harness.html
npm run build -- path/to/wordlist.txt        # merge a bigger English list into src/dict-en.js
npm run build -- words.txt --top 20000       #   ...only the first 20k entries
npm run collisions                           # list English words that also type as clean Hangul
npm run package                              # build dist/hanyoung-typo-fixer-<version>.zip (Node 22+)
npm run lint                                 # package, then run Mozilla's add-on linter on it
```

After adding words, run `npm run collisions`. Any result that is a real Korean word belongs in `src/dict-ko.js`. If it's missing, typing that Korean word would be "corrected" into English.

## Publishing to Firefox Add-ons (AMO)

1. Bump `version` in `manifest.json` (and `package.json`). AMO rejects a version it has already seen.
2. `npm run lint`. Fix any errors. Warnings are worth reading too.
3. Sign in at https://addons.mozilla.org/developers/ and choose **Submit a New Add-on**, or **Upload New Version** for an update.
   - **On this site** lists it publicly after review.
   - **On your own** signs it for self-distribution without a public listing.
4. Upload `dist/hanyoung-typo-fixer-<version>.zip`. Source code isn't requested: nothing is minified or bundled.
5. For the listing, use category *Language Support*, license *MIT*, and homepage = this repo. Note that no data is collected; the manifest declares `data_collection_permissions: none`. Reviewers will ask why it runs on all sites: it has to read the word you're typing in any text field, and it does that on your device only.

The add-on ID (`hanyoung-typo-fixer@yawoo-ay.github.io`) is permanent once submitted, so don't change it afterwards.

## Known limitations

- Canvas-rendered editors such as Google Docs, and some heavily customised rich editors, don't expose their text and aren't supported.
- **Tab while the Korean IME is still composing:** the suggestion is accepted once the IME commits the last syllable. If the IME doesn't commit on Tab, press Tab again.
- The bubble is drawn in a closed shadow root at the top of the page. Pages with unusual transforms or zoom can place it slightly off. It hides on scroll and reappears as you type.
- **Enter while the Korean IME is still composing:** the fix runs after the IME commits. A single-line form may submit before that happens. Space doesn't have this problem.
- In `contenteditable`, a word is only fixed when it sits in a single text node. A word split by bold or other formatting is left alone.
- The word lists are finite. An uncommon English word that happens to form clean, common Hangul could be converted. Backspace undoes it, and the word is then ignored for the rest of the page.
- Both-layouts (**?**) suggestions only cover pairs where both words are in the bundled dictionaries. `dict-ko` is small, so pairs like `fish` → 랴노 are never offered.
