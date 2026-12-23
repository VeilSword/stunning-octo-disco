import { clampByte, toHexRgb, parseHexRgb } from "./encoding.js";
import { buildColonyMccd } from "./colonyBuilder.js";
import { PreviewRenderer } from "./preview.js";

const colorState = {
  hull:     { label: "Hull",     r: 120, g: 126, b: 132, effect: "standard" },
  trim:     { label: "Trim",     r: 235, g: 175, b: 35,  effect: "standard" },
  emissive: { label: "Emissive", r: 70,  g: 220, b: 245, effect: "emissive" }
};
let activeSlot = null;
let currentBundle = null;

const preview = new PreviewRenderer(document.getElementById("previewCanvas"));

function refreshSwatches() {
  for (const s of ["hull", "trim", "emissive"]) {
    const c = colorState[s], el = document.getElementById(`${s}Swatch`);
    el.style.background = toHexRgb(c.r, c.g, c.b);
    el.classList.toggle("active", activeSlot === s);
  }
}
function syncEditorInputs(slot) {
  const c = colorState[slot], hex = toHexRgb(c.r, c.g, c.b);
  document.getElementById("editorTitle").textContent = `${c.label} Color`;
  document.getElementById("editorPicker").value = hex;
  document.getElementById("editorHex").value = hex;
  document.getElementById("editorR").value = c.r;
  document.getElementById("editorG").value = c.g;
  document.getElementById("editorB").value = c.b;
  document.getElementById("editorEffect").value = c.effect;
}
function regenerate() {
  const cfg = {
    ringSides: Math.max(6, Number(document.getElementById("ringSides").value) || 12),
    barrelRings: Math.max(4, Number(document.getElementById("barrelRings").value) || 14),
    cylRadius: Math.max(160, Number(document.getElementById("cylRadius").value) || 620),
    cylLength: Math.max(600, Number(document.getElementById("cylLength").value) || 3600),
    outerThick: Math.max(4, Number(document.getElementById("outerThick").value) || 16),
    innerThick: Math.max(1, Number(document.getElementById("innerThick").value) || 3),
    mirrorAngle: Math.max(0, Math.min(75, Number(document.getElementById("mirrorAngle").value) || 28)),
    wingCount: Math.max(0, Math.min(6, Number(document.getElementById("wingCount").value) || 3)),
    cityBlocks: Math.max(0, Number(document.getElementById("cityBlocks").value) || 0),
    wheatRows: Math.max(0, Number(document.getElementById("wheatRows").value) || 0),
    treeCount: Math.max(0, Number(document.getElementById("treeCount").value) || 0),
    riverWidth: Math.max(60, Number(document.getElementById("riverWidth").value) || 140),
    doorW: Math.max(60, Number(document.getElementById("doorW").value) || 190),
    doorH: Math.max(60, Number(document.getElementById("doorH").value) || 220),
    mechUnits: Math.max(0, Math.min(24, Number(document.getElementById("mechUnits").value) || 0)),
    gantrySpans: Math.max(0, Math.min(24, Number(document.getElementById("gantrySpans").value) || 0)),
    wallWrap: Math.max(0.8, Math.min(3.1, Number(document.getElementById("wallWrap").value) || 2.88)),
    waterEffect: document.getElementById("waterEffect").value || "standard",
    doorCapEnd: document.getElementById("doorCapEnd").value || "back",
    capShape: document.getElementById("capShape").value || "dome",
    exportPart: document.getElementById("exportPart").value || "all",
    zfightStep: 2.0,
    swapXZ: Boolean(document.getElementById("swapXZ").checked)
  };
  currentBundle = buildColonyMccd(cfg, colorState);
  preview.buildPreview(currentBundle.mccd.primData, cfg.swapXZ);
  const c = currentBundle.counts;
  document.getElementById("primBadge").textContent = `${currentBundle.mccd.primData.length.toLocaleString()} primitives`;
  document.getElementById("statsBox").innerHTML =
    `<strong>Shell:</strong> ${c.shell} &nbsp;|&nbsp; <strong>Caps:</strong> ${c.caps} &nbsp;|&nbsp; <strong>Interior:</strong> ${c.interior}<br>` +
    `<strong>Mechs:</strong> ${cfg.mechUnits} &nbsp;|&nbsp; <strong>Gantries:</strong> ${cfg.gantrySpans} &nbsp;|&nbsp; <strong>Arc:</strong> ${cfg.wallWrap.toFixed(2)} rad`;
  preview.render();
}

for (const s of ["hull", "trim", "emissive"]) {
  document.getElementById(`${s}Swatch`).addEventListener("click", () => {
    activeSlot = activeSlot === s ? null : s;
    document.getElementById("colorEditor").classList.toggle("open", Boolean(activeSlot));
    if (activeSlot) syncEditorInputs(activeSlot);
    refreshSwatches();
  });
}
document.getElementById("editorClose").addEventListener("click", () => {
  activeSlot = null;
  document.getElementById("colorEditor").classList.remove("open");
  refreshSwatches();
});
document.getElementById("editorPicker").addEventListener("input", e => {
  if (!activeSlot) return;
  const rgb = parseHexRgb(e.target.value);
  if (!rgb) return;
  Object.assign(colorState[activeSlot], rgb);
  syncEditorInputs(activeSlot);
  refreshSwatches();
  regenerate();
});
for (const axis of ["R", "G", "B"]) {
  document.getElementById(`editor${axis}`).addEventListener("input", e => {
    if (!activeSlot) return;
    colorState[activeSlot][axis.toLowerCase()] = clampByte(e.target.value);
    syncEditorInputs(activeSlot);
    refreshSwatches();
    regenerate();
  });
}
document.getElementById("editorHex").addEventListener("change", e => {
  if (!activeSlot) return;
  const rgb = parseHexRgb(e.target.value);
  if (!rgb) return;
  Object.assign(colorState[activeSlot], rgb);
  syncEditorInputs(activeSlot);
  refreshSwatches();
  regenerate();
});
document.getElementById("editorEffect").addEventListener("change", e => {
  if (activeSlot) { colorState[activeSlot].effect = e.target.value; regenerate(); }
});

for (const id of ["ringSides", "barrelRings", "cylRadius", "cylLength", "outerThick", "innerThick", "mirrorAngle", "wingCount", "cityBlocks", "wheatRows", "treeCount", "riverWidth", "doorW", "doorH", "mechUnits", "gantrySpans", "wallWrap", "waterEffect", "doorCapEnd", "capShape", "exportPart", "swapXZ"]) {
  document.getElementById(id).addEventListener("change", regenerate);
}
document.getElementById("regenBtn").addEventListener("click", regenerate);
document.getElementById("resetCamBtn").addEventListener("click", () => preview.resetCamera());
document.getElementById("downloadBtn").addEventListener("click", () => {
  regenerate();
  let name = (document.getElementById("filename").value || "Orbital_Colony_Guard_v11_7.mccd").trim();
  if (!name.toLowerCase().endsWith(".mccd")) name += ".mccd";
  const blob = new Blob([JSON.stringify(currentBundle.mccd)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

refreshSwatches();
regenerate();
