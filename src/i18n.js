/*
 * i18n.js — UI strings for the popup and the suggestion bubble, in Korean and English.
 * Shared by the content script (loaded via manifest.json) and the popup (loaded via <script>).
 *
 * The language is the `lang` setting ("ko" | "en"); when unset it follows the browser's UI language.
 * Strings marked HTML are inserted with innerHTML: they're constants from this file, never user text.
 */
(function (root) {
  "use strict";

  const STRINGS = {
    ko: {
      // Suggestion bubble
      accept: "수락",
      dismiss: "무시",
      maybe: "혹시?",
      // Popup
      enabledTitle: "자동 교정",
      enabledHint: "잘못된 자판으로 입력한 단어를 찾아 줍니다",
      modeTitle: "모드",
      suggestTitle: "제안",
      suggestHint: // HTML
        "입력하는 동안 말풍선으로 보여 줍니다 — <kbd>Tab</kbd> 수락, <kbd>Esc</kbd> 무시. " +
        "두 자판 모두에서 단어가 되는 경우(did ↔ 양, go ↔ 해)도 <b class=\"maybe\">?</b> 로 표시해 제안합니다",
      spaceTitle: "자동 바꾸기",
      spaceHint: "Space / Enter를 누르면 확실한 오타를 바로 고칩니다",
      foot: "고친 직후 Backspace나 Ctrl+Z를 누르면 되돌립니다. 모든 처리는 이 기기 안에서만 이루어집니다.",
      langLabel: "언어",
    },
    en: {
      accept: "Accept",
      dismiss: "Dismiss",
      maybe: "Maybe?",
      enabledTitle: "Auto-correct",
      enabledHint: "Catch wrong-layout words as you type",
      modeTitle: "Mode",
      suggestTitle: "Suggest",
      suggestHint: // HTML
        "Show a bubble while typing — <kbd>Tab</kbd> accept, <kbd>Esc</kbd> dismiss. " +
        "Also offers words that are real in both layouts (did ↔ 양, go ↔ 해), marked <b class=\"maybe\">?</b>",
      spaceTitle: "Auto-replace",
      spaceHint: "Fix clear typos on Space / Enter",
      foot: "Backspace or Ctrl+Z right after a fix undoes it. Everything runs locally.",
      langLabel: "Language",
    },
  };

  /** "ko" or "en": the saved choice, else the browser's UI language. */
  function resolveLang(saved) {
    if (saved === "ko" || saved === "en") return saved;
    const nav = (typeof navigator !== "undefined" && navigator.language) || "en";
    return nav.toLowerCase().startsWith("ko") ? "ko" : "en";
  }

  /** The string table for a saved `lang` setting. */
  const strings = (saved) => STRINGS[resolveLang(saved)];

  const api = { strings, resolveLang, STRINGS };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HanYoungI18n = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
