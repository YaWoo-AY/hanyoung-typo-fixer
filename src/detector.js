/*
 * detector.js — decides whether a typed word is a wrong-layout typo and what it should be.
 *
 *   HanYoungDetect.fixToken("dkssud")   -> "안녕"
 *   HanYoungDetect.fixToken("(ㅗ디ㅣㅐ!") -> "(hello!"
 *   HanYoungDetect.fixToken("hello")    -> null   (nothing to fix)
 *
 *   HanYoungDetect.suggest("did") -> { text: "양", kind: "both", inDict: true }
 *
 * fixToken is deliberately conservative: when in doubt, leave the word alone. It drives auto-replace.
 * suggest() feeds the bubble, where the user decides with Tab:
 *   kind "sure" — same answer fixToken gives
 *   kind "both" — the word is real in BOTH layouts (did/양, go/해): offered because the other reading is a
 *                 dictionary word too
 *   inDict      — the suggested word is in a bundled dictionary (dict-en for English, dict-ko for Korean)
 */
(function (root) {
  "use strict";
  const isNode = typeof module === "object" && module.exports;
  const H = isNode ? require("./hangul.js") : root.HanYoung;
  const EN = isNode ? require("./dict-en.js") : root.HanYoungDictEn;
  const KO = isNode ? require("./dict-ko.js") : root.HanYoungDictKo;

  const HANGUL_RE = /^[ㄱ-ㅣ가-힣]+$/;
  const LATIN_RE = /^[A-Za-z]+$/;
  const LEAD_PUNCT = /^[("'\[{“‘«]+/;
  const TRAIL_PUNCT = /[.,!?;:)"'\]}”’»…~]+$/;

  // Consonant-only chat shorthand that should never be "corrected".
  const CHAT = new Set(["ㅇㅋ", "ㄱㅅ", "ㅅㄱ", "ㅈㅅ", "ㄴㄴ", "ㅇㅇ", "ㄱㄱ", "ㄷㄷ", "ㅂㅂ", "ㅃㅃ", "ㅊㅋ", "ㅎㅇ",
    "ㄹㅇ", "ㅁㄹ", "ㅇㄷ", "ㅈㄹ", "ㅅㅂ", "ㄱㄷ", "ㅌㅌ", "ㅍㅌ", "ㅂㄷ", "ㄱㅊ", "ㅎㄷㄷ", "ㅇㅈ", "ㄴㅇㅅ", "ㅊㅊ"]);

  /** Split "(word!)" into { lead: "(", core: "word", trail: "!)" }; null if core isn't one script. */
  function splitToken(token) {
    const lead = (token.match(LEAD_PUNCT) || [""])[0];
    const rest = token.slice(lead.length);
    const trail = (rest.match(TRAIL_PUNCT) || [""])[0];
    const core = rest.slice(0, rest.length - trail.length);
    if (!core) return null;
    // Anything else inside (digits, @ # / . _ - etc.) means URL / email / code / mixed: skip.
    if (!LATIN_RE.test(core) && !HANGUL_RE.test(core)) return null;
    return { lead, core, trail };
  }

  const VOWELS = "aeiouy";
  /** Rough "does this look like an English word" test for words not in the dictionary. */
  function plausibleEnglish(w) {
    if (w.length < 3 || !/[aeiou]/.test(w)) return false;
    if (/(.)\1\1/.test(w)) return false;                 // "eee", "lll"
    if (/[^aeiouy]{4,}/.test(w)) return false;           // "dkss", "rkdtk"
    const v = [...w].filter((c) => VOWELS.includes(c)).length / w.length;
    return v >= 0.25 && v <= 0.7;
  }

  /** True if `w` is the start of a longer dictionary word ("dis" -> "discover"). */
  function isEnglishPrefix(w) {
    for (const word of EN) if (word.length > w.length && word.startsWith(w)) return true;
    return false;
  }

  /** Latin keys -> clean, common Hangul, ignoring the dictionary; null if it doesn't compose cleanly. */
  function composeClean(core) {
    if (core.length < 2) return null;
    // Uppercase only makes sense on Shift-significant keys (ㅃㅉㄸㄲㅆㅒㅖ); "NASA", "iPhone" are skipped.
    if (/[A-Z]/.test(core.replace(/[QWERTOP]/g, ""))) return null;
    const r = H.latinToHangul(core);
    if (!r || !r.complete) return null;                      // stray jamo left: not a clean Korean word
    if (![...r.text].every(H.isCommonSyllable)) return null; // rare syllables like 앻 ("dog")
    return r.text;
  }

  /** Latin core -> Hangul, or null (strict). */
  function latinToKorean(core, typing) {
    const lower = core.toLowerCase();
    if (EN.has(lower)) return null;
    // Mid-word (suggestion bubble): an English word may still be on its way.
    if (typing && isEnglishPrefix(lower)) return null;
    return composeClean(core);
  }

  /** Real Korean followed by laughter/crying: 안녕ㅋㅋ, 감사ㅠㅠ, 좋아ㅎ. */
  function koreanWithEmoticon(core) {
    const m = core.match(/^([가-힣]+)([ㄱ-ㅣ]+)$/);
    return !!m && [...m[1]].every(H.isCommonSyllable) && /^([ㅋㅎㅠ]+|ㅜㅜ+|ㅡㅡ+)$/.test(m[2]);
  }

  /** Hangul core -> English, or null (strict). */
  function koreanToEnglish(core) {
    if (KO.has(core)) return null;
    const keys = H.hangulToLatin(core);
    const lower = keys.toLowerCase();
    const chars = [...core];
    const hasSyllable = chars.some(H.isSyllable);
    const allCommon = chars.every((c) => H.isSyllable(c) && H.isCommonSyllable(c));

    // Pure jamo (ㅋㅋㅋ, ㅠㅠ, ㅇㅋ, ㅗㅑ): only a dictionary hit counts, never chat shorthand or repeats.
    if (!hasSyllable) {
      if (CHAT.has(core) || /^(.)\1+$/.test(core)) return null;
      return EN.has(lower) ? keys : null;
    }
    if (koreanWithEmoticon(core)) return null;
    // Looks like Korean: need strong evidence (솓 -> the), and the exact keys (했 is "goT", not "got").
    if (allCommon) return keys === lower && EN.has(lower) ? keys : null;
    // Stray jamo or rare syllables mixed in (ㅗ디ㅣㅐ): clearly not Korean, a plausible word is enough.
    return EN.has(lower) || plausibleEnglish(lower) ? keys : null;
  }

  /**
   * Fix one whitespace-delimited token. Returns the replacement token (punctuation kept)
   * or null when it should be left alone.
   * opts.ignore: Set of words not to touch.
   * opts.typing: the word may be unfinished (suggestion bubble), so skip English prefixes.
   */
  function fixToken(token, opts = {}) {
    const parts = splitToken(token);
    if (!parts) return null;
    if (opts.ignore && opts.ignore.has(parts.core)) return null;
    const fixed = LATIN_RE.test(parts.core)
      ? latinToKorean(parts.core, opts.typing)
      : koreanToEnglish(parts.core);
    return fixed ? parts.lead + fixed + parts.trail : null;
  }

  /**
   * What the suggestion bubble should offer for `token`: { text, kind, inDict } or null.
   * opts.ignore / opts.typing: as for fixToken.
   */
  function suggest(token, opts = {}) {
    const parts = splitToken(token);
    if (!parts || (opts.ignore && opts.ignore.has(parts.core))) return null;
    const { lead, core, trail } = parts;
    const isLatin = LATIN_RE.test(core);

    const sure = isLatin ? latinToKorean(core, opts.typing) : koreanToEnglish(core);
    if (sure) {
      const inDict = isLatin ? KO.has(sure) : EN.has(sure);
      return { text: lead + sure + trail, kind: "sure", inDict };
    }

    // Real in both layouts: offer the other reading whenever it's a dictionary word too.
    if (isLatin) {
      if (!EN.has(core.toLowerCase())) return null;
      const ko = composeClean(core);
      return ko && KO.has(ko) ? { text: lead + ko + trail, kind: "both", inDict: true } : null; // did -> 양
    }
    if (!KO.has(core)) return null;
    const keys = H.hangulToLatin(core);
    // Exact lowercase keys only: Shift syllables (했 = "goT") aren't English words.
    if (keys !== keys.toLowerCase() || !EN.has(keys)) return null;
    return { text: lead + keys + trail, kind: "both", inDict: true };                         // 양 -> did
  }

  const api = { fixToken, suggest, splitToken, plausibleEnglish };
  if (isNode) module.exports = api;
  else root.HanYoungDetect = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
