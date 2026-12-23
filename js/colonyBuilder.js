import { MAX_DIM, encodeRgbEffect, mat3FromBasis } from "./encoding.js";
import {
  pushPrimBasis, pushPrimEuler, pushDeckBox,
  addBudgetedRing, addBudgetedEndCap, addAirlockBox, addWalkableBuilding
} from "./geometry.js";
import {
  addMechBayMarker, addGuardWorkMech, addVaultGantrySpan,
  addCanalCheckpointBridge, addSalvageStack, addWheatField, addTreeClusters
} from "./lore.js";

// Set to your verified signed int32 rgb255 (e.g. -64324394) only if MachineCraft's
// water shader disagrees with encodeRgbEffect(42, 124, 214, "water").
const WATER_RGB255_OVERRIDE = null;

export function buildColonyMccd(cfg, colorState) {
  const shellData = [];
  const capData = [];
  const interiorData = [];

  const hullCol   = encodeRgbEffect(colorState.hull.r, colorState.hull.g, colorState.hull.b, colorState.hull.effect);
  const trimCol   = encodeRgbEffect(colorState.trim.r, colorState.trim.g, colorState.trim.b, colorState.trim.effect);
  const emCol     = encodeRgbEffect(colorState.emissive.r, colorState.emissive.g, colorState.emissive.b, colorState.emissive.effect);

  const grassCol  = encodeRgbEffect(68, 138, 76, "standard");
  const soilCol   = encodeRgbEffect(116, 84, 58, "standard");
  const roadCol   = encodeRgbEffect(36, 40, 46, "standard");
  const cityBase  = encodeRgbEffect(128, 134, 142, "standard");
  const waterMode = cfg.waterEffect || "water";
  const waterCol  = WATER_RGB255_OVERRIDE !== null
    ? WATER_RGB255_OVERRIDE
    : encodeRgbEffect(42, 124, 214, waterMode);
  const wheatCol  = encodeRgbEffect(224, 184, 66, "standard");
  const wheatTip  = encodeRgbEffect(240, 208, 96, "standard");
  const cityLight = encodeRgbEffect(186, 192, 200, "standard");
  const cityDark  = encodeRgbEffect(104, 110, 120, "standard");
  const cityBrown = encodeRgbEffect(138, 104, 78, "standard");
  const trunkCol  = encodeRgbEffect(98, 66, 42, "standard");
  const leafCol   = encodeRgbEffect(44, 128, 62, "standard");
  const radPlate  = encodeRgbEffect(150, 208, 238, "glass");
  const radRib    = encodeRgbEffect(218, 162, 42, "standard");
  const glassCol  = encodeRgbEffect(165, 215, 235, "glass");
  const patchCol  = encodeRgbEffect(84, 90, 98, "standard");
  const bayPadCol = encodeRgbEffect(52, 56, 62, "standard");

  const R = cfg.cylRadius, L = cfg.cylLength;
  const sides = Math.max(6, cfg.ringSides);
  const rings = Math.max(4, cfg.barrelRings);
  const bandZ = L / rings;
  const outerR = R + cfg.outerThick * 0.5 + cfg.zfightStep;
  const innerR = R - cfg.innerThick * 0.5 - cfg.zfightStep;

  for (let r = 0; r < rings; r++) {
    const zMid = -L * 0.5 + (r + 0.5) * bandZ;
    const zNorm = zMid / (L * 0.5);
    const zoneCol = zNorm > 0.45 ? soilCol : (zNorm > -0.82 ? cityBase : grassCol);
    const ringHull = (r % 5 === 0) ? patchCol : hullCol;
    addBudgetedRing(shellData, 0, 0, zMid, outerR, sides, bandZ, ringHull, cfg.swapXZ, cfg.outerThick);
    addBudgetedRing(shellData, 0, 0, zMid, innerR, sides, bandZ, zoneCol, cfg.swapXZ, cfg.innerThick);
    if (r % 3 === 0) {
      addBudgetedRing(shellData, 0, 0, zMid, outerR + cfg.outerThick * 0.5 + 2, sides, Math.min(bandZ, 36), emCol, cfg.swapXZ, 2);
    }
  }

  const zFront = -L * 0.5, zBack = L * 0.5;
  const isDome = cfg.capShape === "dome";
  const doorAtBack = cfg.doorCapEnd !== "front";
  addBudgetedEndCap(capData, zFront, outerR, sides, doorAtBack ? Math.max(3, cfg.innerThick) : cfg.outerThick, doorAtBack ? glassCol : hullCol, cfg.swapXZ, -1, isDome, doorAtBack ? 0 : cfg.doorW, doorAtBack ? 0 : cfg.doorH);
  addBudgetedEndCap(capData, zBack, outerR, sides, doorAtBack ? cfg.outerThick : Math.max(3, cfg.innerThick), doorAtBack ? hullCol : glassCol, cfg.swapXZ, 1, isDome, doorAtBack ? cfg.doorW : 0, doorAtBack ? cfg.doorH : 0);

  const dirSign = doorAtBack ? 1 : -1;
  const zDoor = (doorAtBack ? zBack : zFront) + dirSign * (isDome ? outerR * 0.41 : 0);
  const doorCenterY = 0;
  const airlockDepth = Math.min(MAX_DIM, Math.max(120, cfg.outerThick * 12));
  addAirlockBox(capData, 0, doorCenterY, zDoor - dirSign * 4, dirSign, cfg.doorW, cfg.doorH, Math.max(18, cfg.outerThick + 6), airlockDepth, hullCol, trimCol, emCol, cfg.swapXZ);
  pushPrimEuler(capData, 0, doorCenterY + cfg.doorH * 0.5 + 9, zDoor, cfg.doorW + 36, 18, cfg.outerThick + 6, 0, 0, 0, trimCol, cfg.swapXZ);
  pushPrimEuler(capData, 0, doorCenterY - cfg.doorH * 0.5 - 9, zDoor, cfg.doorW + 36, 18, cfg.outerThick + 6, 0, 0, 0, trimCol, cfg.swapXZ);
  pushPrimEuler(capData, -cfg.doorW * 0.5 - 9, doorCenterY, zDoor, 18, cfg.doorH, cfg.outerThick + 6, 0, 0, 0, emCol, cfg.swapXZ);
  pushPrimEuler(capData, cfg.doorW * 0.5 + 9, doorCenterY, zDoor, 18, cfg.doorH, cfg.outerThick + 6, 0, 0, 0, emCol, cfg.swapXZ);

  const flareRad = (cfg.mirrorAngle * Math.PI) / 180;
  const finLen = L * 0.96;
  const segs = Math.max(18, Math.ceil(finLen / 190));
  const stepDist = finLen / segs;
  const segLen = Math.min(MAX_DIM, Math.max(stepDist * 1.18, 195));
  const finSpanW = Math.min(MAX_DIM, R * 0.44);

  for (let w = 0; w < cfg.wingCount; w++) {
    const ang = (w / Math.max(1, cfg.wingCount)) * Math.PI * 2 + Math.PI / 6;
    const cosA = Math.cos(ang), sinA = Math.sin(ang);
    const tx = -sinA, ty = cosA, rx = cosA, ry = sinA;
    const ax = rx * Math.sin(flareRad), ay = ry * Math.sin(flareRad), az = Math.cos(flareRad);
    const nx = rx * Math.cos(flareRad), ny = ry * Math.cos(flareRad), nz = -Math.sin(flareRad);
    const basis = mat3FromBasis(tx, ty, 0, nx, ny, nz, ax, ay, az);
    const baseR = outerR + cfg.outerThick * 0.5 + 8;
    for (let s = 0; s < segs; s++) {
      const dist = (s + 0.5) * stepDist;
      const px = rx * (baseR + dist * Math.sin(flareRad));
      const py = ry * (baseR + dist * Math.sin(flareRad));
      const pz = zFront + dist * Math.cos(flareRad);
      pushPrimBasis(shellData, px, py, pz, finSpanW, 4, segLen, basis, radPlate, cfg.swapXZ);
      pushPrimBasis(shellData, px + nx * 3, py + ny * 3, pz + nz * 3, Math.min(MAX_DIM, finSpanW * 0.22), 5, segLen, basis, s % 2 === 0 ? radRib : hullCol, cfg.swapXZ);
    }
  }

  const apothem = innerR * Math.cos(Math.PI / sides);
  const floorR = apothem - 12;
  const riverAng = 0.0;
  const riverSegs = Math.max(18, Math.min(32, rings * 2));
  const riverSegLen = (L * 0.90) / riverSegs;
  const rWidth = Math.min(MAX_DIM, Math.min(cfg.riverWidth, apothem * 0.34));

  for (let i = 0; i < riverSegs; i++) {
    const z = -L * 0.45 + (i + 0.5) * riverSegLen;
    const a = riverAng + Math.sin(i * 0.42) * 0.04;
    // Keep water proud of the deck liner (rIn = 0) so banks/roads cannot cover it.
    pushDeckBox(interiorData, a, z, floorR, 0, rWidth, 6, riverSegLen * 1.15, waterCol, cfg.swapXZ);
    for (const side of [-1, 1]) {
      pushDeckBox(interiorData, a + side * (rWidth * 0.58) / Math.max(1, floorR), z, floorR, 2, 22, 4, riverSegLen * 1.12, soilCol, cfg.swapXZ);
      pushDeckBox(interiorData, a + side * (rWidth * 0.85) / Math.max(1, floorR), z, floorR, 2, 18, 3, riverSegLen * 1.14, roadCol, cfg.swapXZ);
    }
  }

  for (const zBay of [-L * 0.36, -L * 0.08, L * 0.16]) {
    addMechBayMarker(interiorData, zBay, floorR, -1, bayPadCol, trimCol, emCol, cfg.swapXZ);
    addMechBayMarker(interiorData, zBay, floorR,  1, bayPadCol, trimCol, emCol, cfg.swapXZ);
  }

  const bridgeCount = 4;
  for (let br = 0; br < bridgeCount; br++) {
    const zBr = -L * 0.35 + (br / Math.max(1, bridgeCount - 1)) * (L * 0.65);
    addCanalCheckpointBridge(interiorData, zBr, floorR, rWidth, hullCol, trimCol, emCol, cfg.swapXZ);
  }
  for (let g = 0; g < cfg.gantrySpans; g++) {
    const zG = -L * 0.44 + ((g + 0.5) / Math.max(1, cfg.gantrySpans)) * (L * 0.88);
    addVaultGantrySpan(interiorData, zG, innerR, patchCol, trimCol, emCol, cfg.swapXZ);
  }

  const mechPairs = Math.floor(cfg.mechUnits / 2);
  for (let m = 0; m < mechPairs; m++) {
    const zM = -L * 0.40 + ((m + 0.5) / Math.max(1, mechPairs)) * (L * 0.72);
    const aM = 0.22 + (m % 3) * 0.26;
    addGuardWorkMech(interiorData,  aM, zM, floorR, hullCol, trimCol, emCol, cfg.swapXZ);
    addGuardWorkMech(interiorData, -aM, zM + 90, floorR, patchCol, trimCol, emCol, cfg.swapXZ);
  }

  const cityPalette = [cityLight, cityDark, cityBrown];
  const cityStartZ = -L * 0.45, citySpanZ = L * 0.71;
  const totalBlocks = Math.max(cfg.cityBlocks, 0);
  const colsPerSide = 11;
  const wrapSpan = Math.max(0.8, Math.min(3.05, cfg.wallWrap));
  const rowsZ = totalBlocks > 0 ? Math.max(10, Math.ceil(totalBlocks / (colsPerSide * 2))) : 0;
  const stepZ = rowsZ > 0 ? citySpanZ / rowsZ : citySpanZ;

  for (let rz = 0; rz < rowsZ; rz++) {
    const z = cityStartZ + (rz + 0.5) * stepZ;
    for (const sideSign of [-1, 1]) {
      for (let col = 0; col < colsPerSide; col++) {
        const idx = rz * colsPerSide * 2 + (sideSign > 0 ? 0 : 1) * colsPerSide + col;
        const frac = (col + 0.5) / colsPerSide;
        const a = riverAng + sideSign * (0.24 + frac * (wrapSpan - 0.24) + ((rz + col) % 2) * 0.02);
        const h = 42 + ((idx * 7 + rz * 3) % 5) * 30;
        const w = 58 + ((idx * 11) % 38);
        const d = Math.min(MAX_DIM, stepZ * 0.88);
        addWalkableBuilding(interiorData, a, z, floorR, w, h, d, 5, cityPalette[idx % cityPalette.length], cityBase, emCol, cfg.swapXZ);
      }
    }
  }

  for (let s = 0; s < 18; s++) {
    const zS = -L * 0.38 + ((s + 0.5) / 18) * (L * 0.78);
    addSalvageStack(interiorData, (s % 2 === 0 ? 1 : -1) * (0.52 + (s % 4) * 0.34), zS, floorR, patchCol, trimCol, cfg.swapXZ);
  }

  addWheatField(interiorData, L, floorR, cfg.wheatRows, riverAng, soilCol, wheatCol, wheatTip, cfg.swapXZ);
  addTreeClusters(interiorData, L, floorR, cfg.treeCount, riverAng, soilCol, grassCol, trunkCol, leafCol, cfg.swapXZ);

  let primData;
  if (cfg.exportPart === "shell") primData = [...shellData, ...capData];
  else if (cfg.exportPart === "interior") primData = interiorData;
  else primData = [...shellData, ...capData, ...interiorData];

  return {
    mccd: {
      version: "0.248c", localPath: null, downloadURL: null, textureURL: null, stageURL: "",
      primCounts: [shellData.length, capData.length, interiorData.length],
      primData, scale: 0
    },
    counts: { shell: shellData.length, caps: capData.length, interior: interiorData.length }
  };
}
