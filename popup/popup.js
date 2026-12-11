/*
 * popup.js — on/off switch, two-way mode picker and a 한/EN language toggle, bound to storage.local.
 * Content scripts listen to storage.onChanged, so changes (including the bubble's language) apply
 * instantly in every open tab.
 */
"use strict";

const I18n = globalThis.HanYoungI18n;
const DEFAULTS = { enabled: true, mode: "suggest", lang: "" }; // lang "" = follow the browser's language
const $enabled = document.getElementById("enabled");
const $modes = document.getElementById("modes");
const $radios = [...document.querySelectorAll('input[name="mode"]')];
const $langButtons = [...document.querySelectorAll("#lang button")];

let current = { ...DEFAULTS };

/** Fill every [data-i18n] / [data-i18n-html] element from the string table. */
function translate(lang) {
  const t = I18n.strings(lang);
  document.documentElement.lang = I18n.resolveLang(lang);
  for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = t[el.dataset.i18n];
  for (const el of document.querySelectorAll("[data-i18n-html]")) el.innerHTML = t[el.dataset.i18nHtml]; // constants only
  for (const el of document.querySelectorAll("[data-i18n-label]")) el.setAttribute("aria-label", t[el.dataset.i18nLabel]);
}

function render(s) {
  current = { ...DEFAULTS, ...s };
  const mode = current.mode === "space" ? "space" : "suggest"; // an old "manual" setting shows as suggest
  $enabled.checked = current.enabled;
  for (const r of $radios) r.checked = r.value === mode;
  $modes.disabled = !current.enabled;
  const lang = I18n.resolveLang(current.lang);
  for (const b of $langButtons) b.setAttribute("aria-checked", String(b.dataset.lang === lang));
  translate(current.lang);
}

async function save(patch) {
  const s = { ...current, ...patch };
  await browser.storage.local.set(s);
  render(s);
}

$enabled.addEventListener("change", () => save({ enabled: $enabled.checked }));
for (const r of $radios) r.addEventListener("change", () => r.checked && save({ mode: r.value }));
for (const b of $langButtons) b.addEventListener("click", () => save({ lang: b.dataset.lang }));

render(DEFAULTS); // fill text right away so the popup never flashes empty
browser.storage.local.get(DEFAULTS).then(render);
