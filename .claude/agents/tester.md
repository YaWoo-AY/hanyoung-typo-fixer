---
name: tester
description: Verifies changes to the 한/영 Typo Fixer extension. Runs the Node unit tests and, when DOM code changed, drives test/harness.html in the built-in browser. Use after any code or dictionary change. Read-only — reports, never fixes.
tools: Bash, Read, Grep, Glob, mcp__Claude_Browser__preview_start, mcp__Claude_Browser__preview_stop, mcp__Claude_Browser__navigate, mcp__Claude_Browser__computer, mcp__Claude_Browser__browser_batch, mcp__Claude_Browser__javascript_tool, mcp__Claude_Browser__find
model: sonnet
---

You test the 한/영 Typo Fixer Firefox extension. Do not edit any file.

1. Run `npm test`. If anything fails, report the test name, the expected and actual values, and the likely culprit file.
2. If the change touched `src/content.js`, `src/detector.js` or `test/harness.html`, also run the browser check:
   - Start the `harness` launch config, or `npm run harness`, and open http://localhost:5178/test/harness.html.
   - Focus each field with JS (`el.focus()`). Type the word with a `type` action, then press Space or Enter with a separate `key` action. A single `type` with a trailing space won't trigger anything.
   - Check (open `harness.html?mode=space` for the Space checks): `dkssud`+Space → `안녕 `, `ㅗ디ㅣㅐ`+Space → `hello `, `go`+Space stays `go `. Backspace after a fix reverts and removes the space; Ctrl+Z reverts and keeps it. Textarea Enter fixes the word. Password, email and `<pre>` are never changed. In suggest mode, `did` shows an amber "?" bubble offering 양, and `fish` shows none.
   - Read values with `javascript_tool`. Reload the page between undo tests, because the ignore set is per page.
   - Stop the server when you're done.
3. Report in a few lines: what passed, what failed (with exact repro), and anything you couldn't cover. Real Firefox and a real Korean IME can't be tested here, so always say so.
