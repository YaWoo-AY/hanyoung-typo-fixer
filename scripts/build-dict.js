#!/usr/bin/env node
/*
 * build-dict.js — optional. Merge a plain-text word list into src/dict-en.js.
 *
 *   npm run build -- path/to/words.txt [--top 20000]   merge words (one per line, or whitespace-separated)
 *   npm run collisions                                  only list Korean/English collisions
 *
 * A "collision" is an English word whose keystrokes also form clean, common Hangul
 * (go -> 해). Those are protected automatically by being in dict-en, but if the Hangul
 * is a real Korean word you also want it in src/dict-ko.js, or typing it in Korean
 * would be "corrected" into English.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const H = require("../src/hangul.js");

const DICT_PATH = path.join(__dirname, "..", "src", "dict-en.js");
const args = process.argv.slice(2);
const listOnly = args.includes("--collisions");
const topIdx = args.indexOf("--top");
const top = topIdx >= 0 ? parseInt(args[topIdx + 1], 10) : Infinity;
const file = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--top");

function loadExisting() {
  delete require.cache[require.resolve(DICT_PATH)];
  return new Set(require(DICT_PATH));
}

function writeDict(words) {
  const sorted = [...words].sort();
  const lines = [];
  for (let i = 0; i < sorted.length; i += 14) lines.push(sorted.slice(i, i + 14).join(" "));
  const src = fs.readFileSync(DICT_PATH, "utf8");
  // Swap only the template-literal word block; keep the header and wrapper as they are.
  const out = src.replace(/const WORDS = `[\s\S]*?`;/, "const WORDS = `\n" + lines.join("\n") + "\n`;");
  fs.writeFileSync(DICT_PATH, out);
}

function collisions(words) {
  const out = [];
  for (const w of words) {
    const r = H.latinToHangul(w);
    if (r && r.complete && [...r.text].every(H.isCommonSyllable)) out.push(`${w} → ${r.text}`);
  }
  return out;
}

let words = loadExisting();
if (!listOnly) {
  if (!file) {
    console.error("Usage: npm run build -- <wordlist.txt> [--top N]");
    process.exit(1);
  }
  const incoming = fs.readFileSync(file, "utf8")
    .split(/\s+/)
    .map((w) => w.trim().toLowerCase())
    .filter((w) => /^[a-z]+$/.test(w))
    .slice(0, top);
  const before = words.size;
  for (const w of incoming) words.add(w);
  writeDict(words);
  console.log(`dict-en.js: ${before} → ${words.size} words`);
}

const c = collisions(words);
console.log(`\n${c.length} English words that type as clean Hangul (check the real Korean ones are in dict-ko.js):`);
console.log(c.join(", "));
