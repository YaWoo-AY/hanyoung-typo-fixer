/*
 * background.js — sets default settings on install/update. Everything else happens in the content script.
 */
"use strict";

const DEFAULTS = { enabled: true, mode: "suggest", lang: "" }; // mode: "suggest" | "space"; lang: "ko" | "en" | "" (browser language)

browser.runtime.onInstalled.addListener(async () => {
  // Fill in any missing keys without overwriting the user's choices.
  const current = await browser.storage.local.get(DEFAULTS);
  // "manual" mode (Alt+S only) was removed: move anyone still on it to suggest.
  if (current.mode !== "space") current.mode = "suggest";
  await browser.storage.local.set(current);
});
