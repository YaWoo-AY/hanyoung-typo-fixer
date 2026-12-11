#!/usr/bin/env node
/*
 * package.js: builds the upload package for addons.mozilla.org.
 *
 *   npm run package   ->  dist/hanyoung-typo-fixer-<version>.zip  (upload this)
 *                         dist/unpacked/                          (same files, for `npm run lint`)
 *
 * Only what the extension needs at runtime goes in: manifest.json, src/, popup/, icons/.
 * Tests, scripts, docs and Claude config stay out. No dependencies: the zip is written by hand
 * with forward-slash paths, which AMO requires (PowerShell's Compress-Archive can write backslashes).
 */
"use strict";
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const ROOT = path.resolve(__dirname, "..");
const INCLUDE = ["manifest.json", "src", "popup", "icons"];
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));

/** Every file under the INCLUDE entries, as forward-slash paths relative to ROOT, sorted. */
function listFiles() {
  const out = [];
  const walk = (rel) => {
    const abs = path.join(ROOT, rel);
    if (fs.statSync(abs).isDirectory()) for (const name of fs.readdirSync(abs)) walk(rel + "/" + name);
    else out.push(rel);
  };
  INCLUDE.forEach(walk);
  return out.sort();
}

/** Every file referenced by the manifest and popup must exist, or the add-on breaks after install. */
function checkReferences(files) {
  const have = new Set(files);
  const cs = manifest.content_scripts.flatMap((c) => c.js);
  const refs = [...cs, ...manifest.background.scripts, manifest.browser_action.default_popup,
    ...Object.values(manifest.icons)];
  const missing = refs.filter((r) => !have.has(r));
  if (missing.length) throw new Error("Missing files referenced by manifest.json: " + missing.join(", "));
}

/** Minimal zip writer (deflate, no zip64): fine for a package of a few hundred KB. */
function zip(entries) {
  const local = [], central = [];
  let offset = 0;
  const dosTime = 0, dosDate = (2020 - 1980) << 9 | 1 << 5 | 1; // fixed date: reproducible builds
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, "utf8");
    const packed = zlib.deflateRawSync(data, { level: 9 });
    const crc = zlib.crc32(data) >>> 0;
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); // UTF-8 names
    head.writeUInt16LE(8, 8); head.writeUInt16LE(dosTime, 10); head.writeUInt16LE(dosDate, 12);
    head.writeUInt32LE(crc, 14); head.writeUInt32LE(packed.length, 18); head.writeUInt32LE(data.length, 22);
    head.writeUInt16LE(nameBuf.length, 26); head.writeUInt16LE(0, 28);
    local.push(head, nameBuf, packed);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8); cen.writeUInt16LE(8, 10); cen.writeUInt16LE(dosTime, 12); cen.writeUInt16LE(dosDate, 14);
    cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(packed.length, 20); cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(nameBuf.length, 28); cen.writeUInt32LE(offset, 42);
    central.push(cen, nameBuf);
    offset += head.length + nameBuf.length + packed.length;
  }
  const cenSize = central.reduce((n, b) => n + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cenSize, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, ...central, end]);
}

const files = listFiles();
checkReferences(files);

const dist = path.join(ROOT, "dist");
const unpacked = path.join(dist, "unpacked");
fs.rmSync(unpacked, { recursive: true, force: true });
const entries = files.map((name) => {
  const data = fs.readFileSync(path.join(ROOT, name));
  const dest = path.join(unpacked, name);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, data);
  return { name, data };
});

const out = path.join(dist, `hanyoung-typo-fixer-${manifest.version}.zip`);
fs.writeFileSync(out, zip(entries));
console.log(`${path.relative(ROOT, out)}  (${files.length} files, ${(fs.statSync(out).size / 1024).toFixed(1)} KB)`);
for (const f of files) console.log("  " + f);
