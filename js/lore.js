import { MAX_DIM } from "./encoding.js";
import { pushDeckBox, pushPrimEuler } from "./geometry.js";

export function addMechBayMarker(target, zPos, floorR, sideSign, bayCol, trimCol, emCol, swapXZ) {
  const a = sideSign * 0.16;
  pushDeckBox(target, a, zPos, floorR, 2, 76, 6, 110, bayCol, swapXZ);
  pushDeckBox(target, a, zPos - 26, floorR, 5, 10, 5, 42, trimCol, swapXZ);
  pushDeckBox(target, a, zPos + 26, floorR, 5, 10, 5, 42, trimCol, swapXZ);
  pushDeckBox(target, a, zPos, floorR, 14, 14, 14, 14, emCol, swapXZ);
}
export function addGuardWorkMech(target, a, zPos, floorR, hullCol, trimCol, emCol, swapXZ) {
  pushDeckBox(target, a, zPos, floorR, 18, 16, 36, 20, hullCol, swapXZ, -16);
  pushDeckBox(target, a, zPos, floorR, 18, 16, 36, 20, hullCol, swapXZ,  16);
  pushDeckBox(target, a, zPos, floorR, 54, 46, 38, 42, trimCol, swapXZ,   0);
  pushDeckBox(target, a, zPos + 4, floorR, 62, 16, 24, 52, hullCol, swapXZ, -32);
  pushDeckBox(target, a, zPos + 4, floorR, 62, 16, 24, 52, hullCol, swapXZ,  32);
  pushDeckBox(target, a, zPos + 12, floorR, 78, 22, 14, 16, emCol, swapXZ,   0);
}
export function addVaultGantrySpan(target, zPos, innerR, hullCol, trimCol, emCol, swapXZ) {
  const spanW = Math.min(MAX_DIM, Math.round(innerR * 1.45));
  const yArch = Math.round(innerR * 0.62);
  pushPrimEuler(target, 0, yArch, zPos, spanW, 18, 26, 0, 0, 0, hullCol, swapXZ);
  pushPrimEuler(target, 0, yArch - 14, zPos, Math.min(MAX_DIM, Math.round(spanW * 0.55)), 8, 12, 0, 0, 0, trimCol, swapXZ);
  pushPrimEuler(target, -spanW * 0.34, yArch - 24, zPos, 14, 14, 14, 0, 0, 0, emCol, swapXZ);
  pushPrimEuler(target,  spanW * 0.34, yArch - 24, zPos, 14, 14, 14, 0, 0, 0, emCol, swapXZ);
  pushPrimEuler(target, -spanW * 0.44, yArch * 0.5, zPos, 18, Math.min(MAX_DIM, Math.round(yArch)), 22, 0, 0, 0, hullCol, swapXZ);
  pushPrimEuler(target,  spanW * 0.44, yArch * 0.5, zPos, 18, Math.min(MAX_DIM, Math.round(yArch)), 22, 0, 0, 0, hullCol, swapXZ);
}
export function addCanalCheckpointBridge(target, zPos, floorR, riverW, hullCol, trimCol, emCol, swapXZ) {
  const spanW = Math.min(MAX_DIM, Math.round(riverW + 96));
  const deckR = floorR - 22;
  pushPrimEuler(target, 0, deckR, zPos, spanW, 12, 46, 0, 0, 0, hullCol, swapXZ);
  pushPrimEuler(target, -riverW * 0.55, deckR - 26, zPos, 24, 54, 28, 0, 0, 0, trimCol, swapXZ);
  pushPrimEuler(target,  riverW * 0.55, deckR - 26, zPos, 24, 54, 28, 0, 0, 0, trimCol, swapXZ);
  pushPrimEuler(target, 0, deckR - 46, zPos, riverW * 0.72, 12, 14, 0, 0, 0, emCol, swapXZ);
}
export function addSalvageStack(target, a, zPos, floorR, hullCol, trimCol, swapXZ) {
  pushDeckBox(target, a, zPos, floorR, 14, 48, 28, 64, hullCol, swapXZ);
  pushDeckBox(target, a, zPos - 10, floorR, 34, 32, 18, 36, trimCol, swapXZ);
}
export function addWheatField(target, L, floorR, wheatRows, riverAng, soilCol, wheatCol, wheatTip, swapXZ) {
  const startZ = L * 0.28, spanZ = L * 0.18;
  const rowLen = Math.min(MAX_DIM, (spanZ / Math.max(1, wheatRows)) * 0.72);
  for (let wr = 0; wr < wheatRows; wr++) {
    const z = startZ + ((wr + 0.5) / Math.max(1, wheatRows)) * spanZ;
    for (const side of [-1, 1]) {
      const a = riverAng + side * (0.48 + (wr % 3) * 0.28);
      pushDeckBox(target, a, z, floorR, 1, 124, 4, rowLen, soilCol, swapXZ);
      pushDeckBox(target, a, z, floorR, 8, 116, 12, rowLen * 0.86, wr % 2 === 0 ? wheatCol : wheatTip, swapXZ);
    }
  }
}
export function addTreeClusters(target, L, floorR, treeCount, riverAng, soilCol, grassCol, trunkCol, leafCol, swapXZ) {
  for (let t = 0; t < treeCount; t++) {
    const z = -L * 0.40 + (((t * 41 + 13) % 100) / 100) * (L * 0.60);
    const side = t % 2 === 0 ? 1 : -1;
    const a = riverAng + side * (0.34 + ((t * 29) % 100) / 100 * 1.15);
    pushDeckBox(target, a, z, floorR, 1, 38, 3, 38, t % 3 === 0 ? soilCol : grassCol, swapXZ);
    pushDeckBox(target, a, z, floorR, 12, 8, 20, 8, trunkCol, swapXZ);
    pushDeckBox(target, a, z, floorR, 26, 28, 16, 28, leafCol, swapXZ);
  }
}
