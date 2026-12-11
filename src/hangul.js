/*
 * hangul.js — Korean 2-set (두벌식) keyboard conversion engine.
 *
 *   latinToHangul("dkssud")  -> { text: "안녕", complete: true }
 *   hangulToLatin("ㅗ디ㅣㅐ") -> "hello"
 *
 * No dependencies. Works as a plain content script (defines globalThis.HanYoung)
 * and as a CommonJS module for Node tests.
 */
(function (root) {
  "use strict";

  // Unicode composition tables (order matters: index = position in the syllable formula).
  const CHO  = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";              // 19 initials
  const JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";          // 21 medials
  const JONG = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"]; // 28 finals (0 = none)

  const SYL_BASE = 0xac00, SYL_LAST = 0xd7a3;

  // QWERTY key -> jamo (standard 2-set layout).
  const KEY_TO_JAMO = {
    q: "ㅂ", w: "ㅈ", e: "ㄷ", r: "ㄱ", t: "ㅅ", y: "ㅛ", u: "ㅕ", i: "ㅑ", o: "ㅐ", p: "ㅔ",
    a: "ㅁ", s: "ㄴ", d: "ㅇ", f: "ㄹ", g: "ㅎ", h: "ㅗ", j: "ㅓ", k: "ㅏ", l: "ㅣ",
    z: "ㅋ", x: "ㅌ", c: "ㅊ", v: "ㅍ", b: "ㅠ", n: "ㅜ", m: "ㅡ",
    // Shifted keys that produce a different jamo.
    Q: "ㅃ", W: "ㅉ", E: "ㄸ", R: "ㄲ", T: "ㅆ", O: "ㅒ", P: "ㅖ",
  };
  // Uppercase letters whose jamo is the same as the lowercase one (Shift has no effect in 2-set).
  const SHIFT_SIGNIFICANT = new Set("QWERTOP");

  // Two-key vowels and two-consonant finals produced by the IME.
  const VOWEL_PAIRS = { "ㅗㅏ": "ㅘ", "ㅗㅐ": "ㅙ", "ㅗㅣ": "ㅚ", "ㅜㅓ": "ㅝ", "ㅜㅔ": "ㅞ", "ㅜㅣ": "ㅟ", "ㅡㅣ": "ㅢ" };
  const FINAL_PAIRS = {
    "ㄱㅅ": "ㄳ", "ㄴㅈ": "ㄵ", "ㄴㅎ": "ㄶ", "ㄹㄱ": "ㄺ", "ㄹㅁ": "ㄻ", "ㄹㅂ": "ㄼ",
    "ㄹㅅ": "ㄽ", "ㄹㅌ": "ㄾ", "ㄹㅍ": "ㄿ", "ㄹㅎ": "ㅀ", "ㅂㅅ": "ㅄ",
  };
  const FINAL_SPLIT = Object.fromEntries(Object.entries(FINAL_PAIRS).map(([k, v]) => [v, k]));

  // jamo -> key sequence (reverse of the above, compounds expanded).
  const JAMO_TO_KEYS = {};
  for (const [k, j] of Object.entries(KEY_TO_JAMO)) JAMO_TO_KEYS[j] = k;
  for (const [pair, j] of Object.entries(VOWEL_PAIRS)) JAMO_TO_KEYS[j] = JAMO_TO_KEYS[pair[0]] + JAMO_TO_KEYS[pair[1]];
  for (const [pair, j] of Object.entries(FINAL_PAIRS)) JAMO_TO_KEYS[j] = JAMO_TO_KEYS[pair[0]] + JAMO_TO_KEYS[pair[1]];

  const isVowel = (j) => JUNG.includes(j);
  const isConsonant = (j) => CHO.includes(j) || JONG.includes(j);
  const canBeFinal = (j) => JONG.indexOf(j) > 0;

  const compose = (cho, jung, jong) =>
    String.fromCharCode(SYL_BASE + (CHO.indexOf(cho) * 21 + JUNG.indexOf(jung)) * 28 + JONG.indexOf(jong || ""));

  /** True for precomposed syllables (가-힣). */
  const isSyllable = (ch) => { const c = ch.charCodeAt(0); return c >= SYL_BASE && c <= SYL_LAST; };
  /** True for Hangul Compatibility Jamo (ㄱ-ㅣ), i.e. a "stray" letter. */
  const isCompatJamo = (ch) => { const c = ch.charCodeAt(0); return c >= 0x3131 && c <= 0x3163; };

  /**
   * Run a QWERTY string through a 2-set IME automaton.
   * Returns { text, complete } where complete === true only if every output
   * character is a full syllable (no stray jamo left over), and null if the
   * string has a character that isn't a mappable letter.
   */
  function latinToHangul(input) {
    let out = "";
    let complete = true;
    let cho = null, jung = null, jong = null;

    const flush = () => {
      if (cho && jung) out += compose(cho, jung, jong);
      else {
        if (cho) out += cho;
        if (jung) out += jung;
        if (cho || jung) complete = false;
      }
      cho = jung = jong = null;
    };

    for (const ch of input) {
      const key = SHIFT_SIGNIFICANT.has(ch) ? ch : ch.toLowerCase();
      const j = KEY_TO_JAMO[key];
      if (!j) return null;

      if (isConsonant(j)) {
        if (cho && jung) {
          if (!jong) {
            if (canBeFinal(j)) jong = j;
            else { flush(); cho = j; }            // ㄸ ㅃ ㅉ can't be finals
          } else if (FINAL_PAIRS[jong + j]) {
            jong = FINAL_PAIRS[jong + j];          // 달 + ㄱ -> 닭
          } else { flush(); cho = j; }
        } else { flush(); cho = j; }
      } else {
        // vowel
        if (cho && !jung) jung = j;
        else if (cho && jung && !jong) {
          if (VOWEL_PAIRS[jung + j]) jung = VOWEL_PAIRS[jung + j];
          else { flush(); jung = j; }
        } else if (cho && jung && jong) {
          // The final consonant migrates to start the next syllable: 닭 + ㅏ -> 달가
          // (a compound final splits: only its second half moves).
          let carry;
          const split = FINAL_SPLIT[jong];
          if (split) { jong = split[0]; carry = split[1]; }
          else { carry = jong; jong = null; }
          flush();
          cho = carry;
          jung = j;
        } else if (!cho && jung) {
          if (VOWEL_PAIRS[jung + j]) jung = VOWEL_PAIRS[jung + j];
          else { flush(); jung = j; }
        } else jung = j;
      }
    }
    flush();
    return { text: out, complete };
  }

  // Lazily built set of the 2,350 KS X 1001 syllables (the ones people actually use).
  let ksSet;
  function ksx1001() {
    if (ksSet !== undefined) return ksSet;
    try {
      const dec = new TextDecoder("euc-kr");
      const bytes = [];
      for (let lead = 0xb0; lead <= 0xc8; lead++)
        for (let trail = 0xa1; trail <= 0xfe; trail++) bytes.push(lead, trail);
      ksSet = new Set(dec.decode(new Uint8Array(bytes)));
    } catch (_) {
      ksSet = null; // decoder unavailable: treat every syllable as common
    }
    return ksSet;
  }
  /** True if the syllable is one of the 2,350 common (KS X 1001) syllables. */
  const isCommonSyllable = (ch) => { const s = ksx1001(); return s ? s.has(ch) : isSyllable(ch); };

  /** Decompose Hangul text into the QWERTY keys that would type it. Non-Hangul passes through. */
  function hangulToLatin(input) {
    let out = "";
    for (const ch of input) {
      if (isSyllable(ch)) {
        const idx = ch.charCodeAt(0) - SYL_BASE;
        out += JAMO_TO_KEYS[CHO[Math.floor(idx / 588)]];
        out += JAMO_TO_KEYS[JUNG[Math.floor((idx % 588) / 28)]];
        const f = JONG[idx % 28];
        if (f) out += JAMO_TO_KEYS[f];
      } else if (JAMO_TO_KEYS[ch]) out += JAMO_TO_KEYS[ch];
      else out += ch;
    }
    return out;
  }

  const api = { latinToHangul, hangulToLatin, isSyllable, isCompatJamo, isCommonSyllable, isVowel, KEY_TO_JAMO };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HanYoung = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
