"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("../src/hangul.js");
const D = require("../src/detector.js");
const EN = require("../src/dict-en.js");
const KO = require("../src/dict-ko.js");

test("latinToHangul: composition, compounds, final migration", () => {
  const cases = {
    dkssud: "안녕", rkskek: "가나다", gksrmf: "한글", ekfr: "닭", ekfrk: "달가",
    dhkd: "왕", dmlwk: "의자", dlTek: "있다", Rk: "까", tkfkdgo: "사랑해", qnpfh: "붸로",
  };
  for (const [k, v] of Object.entries(cases)) assert.equal(H.latinToHangul(k).text, v, k);
  assert.equal(H.latinToHangul("hello").complete, false);
  assert.equal(H.latinToHangul("abc1"), null);
});

test("hangulToLatin: syllables, stray jamo, compounds", () => {
  assert.equal(H.hangulToLatin("ㅗ디ㅣㅐ"), "hello");
  assert.equal(H.hangulToLatin("솓"), "the");
  assert.equal(H.hangulToLatin("닭"), "ekfr");
  assert.equal(H.hangulToLatin("왜"), "dho");
  assert.equal(H.hangulToLatin("있다"), "dlTek");
});

test("round trip for every common syllable", () => {
  for (let c = 0xac00; c <= 0xd7a3; c++) {
    const ch = String.fromCharCode(c);
    if (!H.isCommonSyllable(ch)) continue;
    assert.equal(H.latinToHangul(H.hangulToLatin(ch)).text, ch, ch);
  }
});

test("auto: converts wrong-layout words", () => {
  const cases = {
    dkssud: "안녕", "dkssud.": "안녕.", "(dkssud)": "(안녕)", gksrmf: "한글", tkfkdgo: "사랑해",
    "ㅗ디ㅣㅐ": "hello", "솓": "the", "ㅗㅑ": "hi", "ㄱㄷㅁㅣㅣㅛ": "really", "쟈소": "with",
  };
  for (const [k, v] of Object.entries(cases)) assert.equal(D.fixToken(k), v, k);
});

test("auto: leaves real words, shorthand and code alone", () => {
  const keep = [
    "go", "do", "to", "so", "did", "girl", "fish", "dog", "hello", "the", "NASA", "iPhone", "Dkssud",
    "example.com", "user@mail", "#tag", "a1b2", "foo_bar", "x",
    "해", "새", "애", "내", "양", "걍", "재가", "안녕", "감사합니다",
    "ㅋㅋㅋ", "ㅎㅎ", "ㅠㅠ", "ㅜㅜ", "ㅇㅋ", "ㄱㄱ", "ㅇㅇ", "안녕ㅋㅋ", "감사ㅠㅠ", "좋아ㅎ", "ㅁㄴㅇㄹ",
    "dkssud안녕",
  ];
  for (const w of keep) assert.equal(D.fixToken(w), null, w);
});

test("typing mode (bubble) skips unfinished English words", () => {
  assert.equal(D.fixToken("dis"), "얀");                       // finished word: allowed
  assert.equal(D.fixToken("dis", { typing: true }), null);     // could become "discover"
  assert.equal(D.fixToken("dkssud", { typing: true }), "안녕");
  assert.equal(D.fixToken("ㅗ디ㅣㅐ", { typing: true }), "hello");
});

test("ignore set suppresses a word the user reverted", () => {
  assert.equal(D.fixToken("dkssud", { ignore: new Set(["dkssud"]) }), null);
});

test("suggest: sure answers match fixToken", () => {
  assert.deepEqual(D.suggest("dkssud"), { text: "안녕", kind: "sure", inDict: true });
  assert.deepEqual(D.suggest("ㅗ디ㅣㅐ."), { text: "hello.", kind: "sure", inDict: true });
  assert.deepEqual(D.suggest("솓"), { text: "the", kind: "sure", inDict: true });
  assert.deepEqual(D.suggest("rkskek"), { text: "가나다", kind: "sure", inDict: false });
});

test("suggest: words real in both layouts are offered when the other reading is a dictionary word", () => {
  const both = { did: "양", go: "해", to: "새", do: "애", so: "내", "양": "did", "해": "go", "새": "to", "(did)": "(양)" };
  for (const [w, out] of Object.entries(both))
    assert.deepEqual(D.suggest(w), { text: out, kind: "both", inDict: true }, w);
  // The other reading isn't a dictionary word: nothing to offer.
  for (const w of ["fish", "girl", "hello", "the", "dog", "님차", "애기", "내가", "했", "얘"])
    assert.equal(D.suggest(w), null, w);
});

test("suggest: everyday Korean is only ever offered as a both-layouts word", () => {
  const words = ("애기 회의 메일 내용 확인 부탁 수고 시작 준비 점심 회사 가자 대박 진심 헐 짱 화이팅 최고 별로 " +
    "그냥 진짜 혹시 제발 완전 아까 미팅 리뷰 코드 버그 배포 서버 사람 시간 생각 친구 사랑 마음 오늘 커피 라면 " +
    "ㅋㅋ ㅎㅎ ㅠㅠ ㅇㅇ ㅇㅋ 안녕ㅋㅋ 감사ㅠㅠ").split(" ");
  for (const w of words) assert.equal(D.suggest(w, { typing: true }), null, w);
  for (const w of KO) {
    const s = D.suggest(w);
    assert.ok(!s || s.kind === "both", `${w} -> ${s && s.text}`);
  }
});

test("every English word that types as clean Hangul is protected", () => {
  for (const w of EN) {
    const r = H.latinToHangul(w);
    if (r && r.complete) assert.equal(D.fixToken(w), null, w);
  }
});

test("dict-ko words are never converted to English", () => {
  for (const w of KO) if (/^[가-힣]+$/.test(w)) assert.equal(D.fixToken(w), null, w);
});
