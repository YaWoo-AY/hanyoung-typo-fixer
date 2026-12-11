/*
 * content.js — watches text fields and fixes wrong-layout words. Two modes:
 *   "suggest": a bubble under the word shows the conversion as you type; Tab accepts, Esc dismisses.
 *              Besides clear typos it also offers, marked with "?", words that are real dictionary words
 *              in both layouts (did -> 양, 양 -> did).
 *   "space":   clear typos are replaced automatically on Space/Enter.
 * Any fix can be undone with Backspace or Ctrl+Z right after it.
 *
 * Depends on (loaded before it by manifest.json): hangul.js, dict-en.js, dict-ko.js, detector.js, i18n.js.
 * Nothing leaves the page: no network, no logging of what you type.
 */
(function () {
  "use strict";
  const api = typeof browser !== "undefined" ? browser : null;
  const Detect = globalThis.HanYoungDetect;

  // ---- Settings ------------------------------------------------------------
  // mode: "suggest" | "space" (an old "manual" = suggest); lang: bubble language, "ko" | "en" | "" (browser's)
  const settings = { enabled: true, mode: "suggest", lang: "" };
  if (api && api.storage) {
    api.storage.local.get(settings).then((s) => Object.assign(settings, s));
    api.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      for (const k of Object.keys(changes)) if (k in settings) settings[k] = changes[k].newValue;
      hideSuggestion();
    });
  }
  const autoOn = () => settings.enabled && settings.mode === "space";
  const suggestOn = () => settings.enabled && settings.mode !== "space";

  // ---- State ---------------------------------------------------------------
  let lastFix = null;          // { el, original, replacement, trailing } — the undo target
  let busy = false;            // true while we are editing, so our own events are ignored
  let pendingEnter = false;    // Enter pressed while an IME composition was open
  const ignore = new Set();    // words the user reverted on this page: never touch them again
  let suggestion = null;       // { el, original, fixed } — what the bubble is offering
  let pendingAccept = null;    // { el, original }: Tab pressed while an IME composition was open
  let swallowTabUntil = 0;     // ignore a duplicate Tab keydown some IMEs send after committing
  const dismissed = new Set(); // tokens the user dismissed with Esc on this page

  // ---- Which fields we touch ------------------------------------------------
  const TEXT_TYPES = new Set(["text", "search", ""]);
  const CODE_SELECTOR = "code, pre, .CodeMirror, .cm-editor, .monaco-editor, .ace_editor";

  /** The real event target, looking through open shadow roots. */
  const realTarget = (e) => (e.composedPath ? e.composedPath()[0] : e.target);

  /** Return the element if it's a field we should watch, else null. */
  function editableFrom(node) {
    if (!node || node.nodeType !== 1) node = node && node.parentElement;
    if (!node) return null;
    if (node.closest(CODE_SELECTOR)) return null;
    if (node.tagName === "INPUT") {
      const type = (node.getAttribute("type") || "").toLowerCase();
      return TEXT_TYPES.has(type) && !node.readOnly && !node.disabled ? node : null;
    }
    if (node.tagName === "TEXTAREA") return !node.readOnly && !node.disabled ? node : null;
    if (node.isContentEditable) {
      // The caret itself must not be inside a code block (e.g. a <pre> inside a rich editor).
      const sel = node.ownerDocument.getSelection();
      const caretEl = sel && sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
      if (caretEl && caretEl.closest(CODE_SELECTOR)) return null;
      return node;
    }
    return null;
  }

  const isField = (el) => el.tagName === "INPUT" || el.tagName === "TEXTAREA";

  // ---- Reading text around the caret ----------------------------------------
  /**
   * Text before a collapsed caret, plus a handle to write back. For contenteditable we only
   * look inside the caret's text node, so a word split across formatting is left alone.
   */
  function caretContext(el) {
    if (isField(el)) {
      if (el.selectionStart !== el.selectionEnd) return null;
      return { el, before: el.value.slice(0, el.selectionStart), node: null };
    }
    const sel = el.ownerDocument.getSelection();
    if (!sel || !sel.isCollapsed || !sel.anchorNode || sel.anchorNode.nodeType !== 3) return null;
    return { el, before: sel.anchorNode.data.slice(0, sel.anchorOffset), node: sel.anchorNode };
  }

  /** Replace [start, end) of the caret's field/text node with `text`, then put the caret at `caretAfter`. */
  function replaceRange(ctx, start, end, text, caretAfter) {
    busy = true;
    try {
      const { el } = ctx;
      if (isField(el)) {
        el.setSelectionRange(start, end);
        // execCommand keeps frameworks (React/Vue) in sync and records native undo.
        if (!el.ownerDocument.execCommand("insertText", false, text)) {
          el.setRangeText(text, start, end, "end");
          el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertReplacementText", data: text }));
        }
        const pos = start + text.length + caretAfter;
        el.setSelectionRange(pos, pos);
      } else {
        const doc = el.ownerDocument;
        const sel = doc.getSelection();
        const range = doc.createRange();
        range.setStart(ctx.node, start);
        range.setEnd(ctx.node, end);
        sel.removeAllRanges();
        sel.addRange(range);
        if (!doc.execCommand("insertText", false, text)) {
          range.deleteContents();
          const t = doc.createTextNode(text);
          range.insertNode(t);
          sel.collapse(t, t.length);
          el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertReplacementText", data: text }));
        }
        for (let i = 0; i < caretAfter; i++) sel.modify("move", "forward", "character");
      }
    } finally {
      busy = false;
    }
  }

  /**
   * Try to fix the word that ends `trailing.length` characters before the caret.
   * Returns true if something was replaced.
   */
  function fixBeforeCaret(el, trailing) {
    const ctx = caretContext(el);
    if (!ctx || !ctx.before.endsWith(trailing)) return false;
    const upto = ctx.before.length - trailing.length;
    const head = ctx.before.slice(0, upto);
    const m = head.match(/\S+$/);
    if (!m) return false;
    const token = m[0];
    const fixed = Detect.fixToken(token, { ignore });
    if (!fixed) return false;
    const start = upto - token.length;
    replaceRange(ctx, start, upto, fixed, trailing.length);
    lastFix = { el, original: token, replacement: fixed, trailing };
    return true;
  }

  /** Undo the last fix. keepTrailing=false also removes the space (Backspace semantics). */
  function undoLastFix(keepTrailing) {
    const fix = lastFix;
    lastFix = null;
    const ctx = caretContext(fix.el);
    const tail = fix.replacement + fix.trailing;
    if (!ctx || !ctx.before.endsWith(tail)) return false;
    const start = ctx.before.length - tail.length;
    const end = ctx.before.length - (keepTrailing ? fix.trailing.length : 0);
    replaceRange(ctx, start, end, fix.original, keepTrailing ? fix.trailing.length : 0);
    // Remember the bare word (punctuation stripped) so the next Space leaves it alone.
    const parts = Detect.splitToken(fix.original);
    if (parts) ignore.add(parts.core);
    return true;
  }

  // ---- Suggestion bubble ----------------------------------------------------
  // Lives in a closed shadow root so page CSS can't restyle it and page scripts can't read it.
  const Bubble = (() => {
    let host = null, root = null, word = null, box = null;
    const CSS = `
      :host { all: initial; }
      .b {
        position: fixed; z-index: 2147483647; pointer-events: none;
        display: flex; flex-direction: column; gap: 6px;
        padding: 8px 10px; border-radius: 8px;
        background: #2b2a33; color: #fbfbfe; border: 1px solid #45444f;
        box-shadow: 0 6px 20px rgba(0,0,0,.35);
        font: 13px/1.3 system-ui, -apple-system, "Segoe UI", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif;
        white-space: nowrap; opacity: 0; transform: translateY(-2px);
        transition: opacity .08s, transform .08s;
      }
      .b.on { opacity: 1; transform: none; }
      .top { display: flex; align-items: center; gap: 8px; }
      .i {
        width: 22px; height: 22px; border-radius: 50%; flex: none;
        display: grid; place-items: center; background: #3b82f6; color: #fff; font-size: 13px; font-weight: 700;
      }
      .b.maybe .i { background: #d97706; }
      .why { color: #b8b7c2; font-size: 12px; font-weight: 400; }
      .b:not(.maybe) .why { display: none; }
      .w { font-weight: 700; font-size: 14px; }
      .k { color: #b8b7c2; font-size: 12px; display: flex; align-items: center; gap: 4px; }
      kbd {
        font: 11px/1 ui-monospace, Consolas, monospace; color: #fbfbfe;
        padding: 3px 5px; border-radius: 4px; border: 1px solid #5b5a66; background: #38373f;
      }
      @media (prefers-color-scheme: light) {
        .b { background: #ffffff; color: #1f2328; border-color: #d0d7de; box-shadow: 0 6px 20px rgba(0,0,0,.15); }
        .k, .why { color: #656d76; }
        kbd { color: #1f2328; border-color: #d0d7de; background: #f6f8fa; }
      }`;

    function ensure() {
      if (host && host.isConnected) return;
      host = document.createElement("hanyoung-suggest");
      root = host.attachShadow({ mode: "closed" });
      // Built with DOM calls, not innerHTML (AMO's linter flags any innerHTML assignment).
      const el = (tag, cls, text) => {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text) n.textContent = text;
        return n;
      };
      const style = el("style", "", CSS);
      word = el("span", "w");
      box = el("div", "b");
      box.setAttribute("role", "status");
      box.setAttribute("aria-live", "polite");
      const top = el("div", "top");
      top.append(el("span", "i", "⇄"), word, el("span", "why"));
      const keys = el("div", "k");
      keys.append(el("kbd", "", "Tab"), " ", el("span", "acc"), " · ", el("kbd", "", "Esc"), " ", el("span", "dis"));
      box.append(top, keys);
      root.append(style, box);
      document.documentElement.appendChild(host);
    }

    /** Show `text` near `anchor` ({left, top, bottom} in viewport px). */
    /** kind: "sure" | "both" (see detector.js suggest()). "both" (real in both layouts) gets an amber "?". */
    function show(text, anchor, kind = "sure") {
      ensure();
      word.textContent = `“${text}”`;
      const maybe = kind !== "sure";
      box.classList.toggle("maybe", maybe);
      // Labels follow the popup's language setting (한/EN).
      const t = globalThis.HanYoungI18n.strings(settings.lang);
      box.querySelector(".i").textContent = maybe ? "?" : "⇄";
      box.querySelector(".why").textContent = maybe ? t.maybe : "";
      box.querySelector(".acc").textContent = t.accept;
      box.querySelector(".dis").textContent = t.dismiss;
      box.style.left = "0px";
      box.style.top = "-9999px";
      box.classList.add("on");
      const w = box.offsetWidth, h = box.offsetHeight, gap = 6;
      const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
      let top = anchor.bottom + gap;
      if (top + h > vh && anchor.top - gap - h >= 0) top = anchor.top - gap - h; // flip above if no room below
      const left = Math.max(4, Math.min(anchor.left - 4, vw - w - 4));
      box.style.left = `${left}px`;
      box.style.top = `${top}px`;
    }

    function hide() { if (box) box.classList.remove("on"); }

    /** Attach a temporary node inside the closed shadow root, out of the page's sight and CSS. */
    function mount(node) { ensure(); root.appendChild(node); }

    return { show, hide, mount };
  })();

  const MIRROR_PROPS = ["boxSizing", "width", "borderTopWidth", "borderRightWidth", "borderBottomWidth",
    "borderLeftWidth", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "fontStyle", "fontVariant",
    "fontWeight", "fontStretch", "fontSize", "lineHeight", "fontFamily", "textAlign", "textTransform",
    "textIndent", "letterSpacing", "wordSpacing", "tabSize"];

  /**
   * Viewport position of character `index` in a field ({left, top, bottom}). Inputs and textareas don't
   * expose caret geometry, so we lay the same text out in an invisible copy styled like the field.
   */
  function fieldAnchor(el, index) {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const div = document.createElement("div");
    for (const p of MIRROR_PROPS) div.style[p] = cs[p];
    Object.assign(div.style, {
      position: "fixed", left: "0", top: "0", visibility: "hidden", overflow: "hidden",
      whiteSpace: el.tagName === "TEXTAREA" ? "pre-wrap" : "pre", overflowWrap: "break-word",
    });
    div.textContent = el.value.slice(0, index);
    const mark = document.createElement("span");
    mark.textContent = "​";
    div.appendChild(mark);
    Bubble.mount(div); // inside our closed shadow root: page scripts/observers never see the text
    const x = r.left + mark.offsetLeft - el.scrollLeft;
    const lineTop = r.top + mark.offsetTop - el.scrollTop;
    const lineH = mark.offsetHeight || parseFloat(cs.fontSize) * 1.3;
    div.remove();
    const left = Math.max(r.left, Math.min(x, r.right - 8));
    // Single-line inputs: sit under the whole box. Textareas: sit under the caret's line.
    return el.tagName === "INPUT"
      ? { left, top: r.top, bottom: r.bottom }
      : { left, top: lineTop, bottom: Math.min(lineTop + lineH, r.bottom) };
  }

  /** Viewport position of the start of `ctx.node[start]` in a contenteditable. */
  function editableAnchor(ctx, start) {
    const range = ctx.el.ownerDocument.createRange();
    range.setStart(ctx.node, start);
    range.setEnd(ctx.node, Math.min(start + 1, ctx.node.length));
    const rect = range.getClientRects()[0] || ctx.el.getBoundingClientRect();
    return { left: rect.left, top: rect.top, bottom: rect.bottom };
  }

  function hideSuggestion() {
    suggestion = null;
    pendingAccept = null;
    Bubble.hide();
  }

  // Fields where people type IDs/names and then press Tab to move on: a Tab hijack there would
  // silently turn "dlwlrma" into 이지금. Suggestions are off in them (auto-replace mode is unaffected: IDs have no spaces).
  const ID_AUTOCOMPLETE = /\b(username|nickname|name|given-name|family-name|additional-name|one-time-code|organization)\b/i;
  const ID_NAME = /user|login|account|nick|(^|[^a-z])id($|[^a-z])/i;
  function isIdentifierField(el) {
    if (el.tagName !== "INPUT") return false;
    if (ID_AUTOCOMPLETE.test(el.getAttribute("autocomplete") || "")) return true;
    if (ID_NAME.test(el.name || "") || ID_NAME.test(el.id || "")) return true;
    return !!(el.form && el.form.querySelector('input[type="password"]')); // any field of a login form
  }

  /** True while `el` (or the editor containing it) still has focus. */
  function stillFocused(el) {
    const a = deepActiveElement();
    return !!a && (a === el || a.contains(el) || el.contains(a));
  }

  /** The suggestion is still about exactly the text before the caret. */
  function suggestionIsFresh(s) {
    const ctx = s && caretContext(s.el);
    return !!ctx && ctx.before.endsWith(s.original) && stillFocused(s.el);
  }

  const HANGUL_TOKEN = /^[ㄱ-ㅣ가-힣]+$/;
  /**
   * Mid-composition the last syllable is unfinished (감ㅅ on the way to 감사), so judge only the part the IME
   * has already committed: suggest only if that part is clearly not Korean (stray jamo or a rare syllable).
   */
  function composingLooksKorean(token) {
    if (!HANGUL_TOKEN.test(token)) return false;
    const H = globalThis.HanYoung;
    const done = [...token].slice(0, -1);
    return !done.some((c) => H.isCompatJamo(c) || (H.isSyllable(c) && !H.isCommonSyllable(c)));
  }

  /** Re-check the word under the caret and show or hide the bubble. */
  function updateSuggestion(el, composing) {
    if (!suggestOn() || !stillFocused(el) || isIdentifierField(el)) return hideSuggestion();
    const ctx = caretContext(el);
    const m = ctx && ctx.before.match(/\S+$/);
    if (!m || dismissed.has(m[0])) return hideSuggestion();
    const token = m[0];
    const start = ctx.before.length - token.length;
    const s = Detect.suggest(token, { ignore, typing: true });
    if (!s) return hideSuggestion();
    // Mid-composition Korean that still looks like Korean (감ㅅ on the way to 감사) only gets a bubble when
    // the suggestion is a real dictionary word (솓 -> the, 양 -> did): the IME only commits the last
    // syllable on Space, so waiting for the commit would mean never showing these at all.
    const hasSyllable = /[가-힣]/.test(token);
    if (composing && composingLooksKorean(token) && !(s.inDict && hasSyllable)) return hideSuggestion();
    // A pending Tab only applies to the word it was pressed on.
    if (pendingAccept && (pendingAccept.el !== el || pendingAccept.original !== token)) pendingAccept = null;
    suggestion = { el, original: token, fixed: s.text, kind: s.kind };
    Bubble.show(s.text, isField(el) ? fieldAnchor(el, start) : editableAnchor(ctx, start), s.kind);
  }

  /** Replace the suggested word (if it's still what's before the caret). Undo works as for auto-fixes. */
  function acceptSuggestion() {
    const s = suggestion;
    hideSuggestion();
    if (!suggestionIsFresh(s)) return false;
    const ctx = caretContext(s.el);
    const end = ctx.before.length;
    replaceRange(ctx, end - s.original.length, end, s.fixed, 0);
    lastFix = { el: s.el, original: s.original, replacement: s.fixed, trailing: "" };
    return true;
  }

  // ---- Event wiring ---------------------------------------------------------
  // keydown: undo keys, Enter trigger, and clearing the undo window on any other key.
  document.addEventListener("keydown", (e) => {
    if (busy || !settings.enabled) return;
    const el = editableFrom(realTarget(e));
    if (!el) return;

    const isTab = (e.key === "Tab" || e.code === "Tab") && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey;
    const composing = e.isComposing || e.keyCode === 229;

    // Some IMEs send Tab twice (once composing, once after the commit): eat the echo of an accepted Tab.
    if (isTab && !composing && performance.now() < swallowTabUntil) {
      swallowTabUntil = 0;
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    // Suggestion bubble: Tab accepts, Esc dismisses. Tab is only taken while the bubble is showing AND still
    // matches the text before the caret, so normal Tab navigation keeps working otherwise.
    if (suggestion && suggestion.el === el) {
      if (isTab) {
        if (!suggestionIsFresh(suggestion)) { hideSuggestion(); return; } // stale: let Tab do its normal job
        e.preventDefault();
        e.stopPropagation();
        if (composing) {
          // Accept once the IME commits (compositionend); if it never does, accept shortly anyway.
          const p = (pendingAccept = { el, original: suggestion.original });
          setTimeout(() => { if (pendingAccept === p) { acceptSuggestion(); swallowTabUntil = performance.now() + 150; } }, 80);
        } else acceptSuggestion();
        return;
      }
      if (e.key === "Escape" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // Not prevented or stopped: the page's own Esc handling (closing a dialog, etc.) still runs.
        dismissed.add(suggestion.original);
        hideSuggestion();
        return;
      }
      if (/^(Arrow|Page|Home|End|Enter)/.test(e.key) || e.ctrlKey || e.metaKey) hideSuggestion();
    }
    // Any other key cancels a Tab that was waiting for the IME.
    if (pendingAccept && !isTab && !["Shift", "Process"].includes(e.key)) pendingAccept = null;

    const isUndoKey =
      (e.key === "Backspace" && !e.ctrlKey && !e.metaKey && !e.altKey) ||
      ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "z");
    if (lastFix && lastFix.el === el && isUndoKey && !e.isComposing) {
      if (undoLastFix(e.key !== "Backspace")) { e.preventDefault(); e.stopPropagation(); }
      return;
    }
    if (!["Shift", "Control", "Alt", "Meta", "CapsLock", "HangulMode", "Hangul"].includes(e.key)) lastFix = null;

    if (e.key === "Enter" || e.code === "Enter" || e.code === "NumpadEnter") {
      if (!autoOn() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.isComposing || e.keyCode === 229) { pendingEnter = true; return; }
      // Runs before the browser inserts the newline / submits the form.
      if (fixBeforeCaret(el, "") && lastFix) {
        if (el.tagName === "TEXTAREA") lastFix.trailing = "\n";
        else lastFix = null; // single-line submit or rich-editor block split: no reliable undo
      }
    }
  }, true);

  // input: refreshes the suggestion bubble (also mid-composition, so Korean IME text is covered),
  // and is the Space trigger in auto mode (fires after an IME commits its text).
  document.addEventListener("input", (e) => {
    if (busy || !settings.enabled) return;
    const el = editableFrom(realTarget(e));
    if (!el) return hideSuggestion();
    if (suggestOn()) return updateSuggestion(el, e.isComposing);
    if (!autoOn() || e.isComposing) return;
    if (e.inputType !== "insertText" || (e.data !== " " && e.data !== " ")) return;
    // Rich editors often store a typed space as NBSP, so read the actual character back.
    const ctx = caretContext(el);
    const sp = ctx && ctx.before.match(/[  ]$/);
    if (sp) fixBeforeCaret(el, sp[0]);
  }, true);

  // IME commit: re-judge the now-finished word, and complete a Tab that was pressed mid-composition.
  // (Runs only in suggest mode; the Enter listener below only acts in auto mode, so they never overlap.)
  document.addEventListener("compositionend", (e) => {
    if (!suggestOn() || busy) return;
    const el = editableFrom(realTarget(e));
    if (!el) return;
    queueMicrotask(() => {
      const p = pendingAccept;
      updateSuggestion(el, false);
      if (p && suggestion && suggestion.el === p.el && suggestion.original === p.original) {
        acceptSuggestion();
        swallowTabUntil = performance.now() + 150;
      } else if (p) pendingAccept = null;
    });
  }, true);

  // Enter pressed mid-composition: fix the word once the IME has committed it.
  document.addEventListener("compositionend", (e) => {
    if (!pendingEnter) return;
    pendingEnter = false;
    const el = editableFrom(realTarget(e));
    if (!el || !autoOn()) return;
    queueMicrotask(() => {
      if (!fixBeforeCaret(el, "") && el.tagName === "TEXTAREA") fixBeforeCaret(el, "\n");
      lastFix = null;
    });
  }, true);

  // Any click or focus change ends the undo window and closes the bubble; scrolling closes the bubble.
  document.addEventListener("mousedown", () => { lastFix = null; hideSuggestion(); }, true);
  document.addEventListener("focusout", () => { lastFix = null; pendingEnter = false; hideSuggestion(); }, true);
  window.addEventListener("scroll", () => { if (suggestion) hideSuggestion(); }, { capture: true, passive: true });
  window.addEventListener("resize", () => { if (suggestion) hideSuggestion(); }, { passive: true });

  /** Focused element, descending into shadow roots. */
  function deepActiveElement() {
    let a = document.activeElement;
    while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
    return a;
  }

  // Exposed for the local test harness only (content-script globals are invisible to pages in Firefox).
  globalThis.__hanyoungSettings = settings;
  globalThis.__hanyoungState = () => ({ suggestion: suggestion && suggestion.fixed, kind: suggestion && suggestion.kind, pending: !!pendingAccept });
})();
