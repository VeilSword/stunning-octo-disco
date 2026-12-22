import { MAX_DIM, round2, encodeSize, mat3FromBasis, eulerFromMat3 } from "./encoding.js";

export function pushPrimBasis(target, x, y, z, wX, hY, dZ, basisM, col, swapXZ) {
  const ang = eulerFromMat3(basisM);
  target.push({
    px: round2(x), py: round2(y), pz: round2(z),
    ex: ang.ex, ey: ang.ey, ez: ang.ez,
    sizeI: encodeSize(wX, hY, dZ, swapXZ), rgb255: col
  });
}
export function pushPrimEuler(target, x, y, z, wX, hY, dZ, ex, ey, ez, col, swapXZ) {
  target.push({
    px: round2(x), py: round2(y), pz: round2(z),
    ex: round2(((ex % 360) + 360) % 360),
    ey: round2(((ey % 360) + 360) % 360),
    ez: round2(((ez % 360) + 360) % 360),
    sizeI: encodeSize(wX, hY, dZ, swapXZ), rgb255: col
  });
}
// Canonical cylinder-deck box: tSpan = circumferential width, rHeight = radial thickness, zLen = axial length
export function pushDeckBox(target, a, z, floorR, rIn, tSpan, rHeight, zLen, col, swapXZ, tOff = 0) {
  const cosA = Math.cos(a), sinA = Math.sin(a);
  const tx = -sinA, ty = cosA, rx = cosA, ry = sinA;
  const basis = mat3FromBasis(tx, ty, 0, rx, ry, 0, 0, 0, 1);
  const rad = floorR - rIn;
  pushPrimBasis(target, rx * rad + tx * tOff, ry * rad + ty * tOff, z, tSpan, rHeight, zLen, basis, col, swapXZ);
}
export function addBudgetedRing(target, cx, cy, zCenter, radius, sides, bandLengthZ, col, swapXZ, thickY) {
  const stepRad = (Math.PI * 2) / sides;
  const zTiles = Math.max(1, Math.ceil(bandLengthZ / MAX_DIM));
  const tileZ = bandLengthZ / zTiles;

  for (let i = 0; i < sides; i++) {
    const a0 = i * stepRad, a1 = (i + 1) * stepRad;
    const x0 = cx + Math.cos(a0) * radius, y0 = cy + Math.sin(a0) * radius;
    const x1 = cx + Math.cos(a1) * radius, y1 = cy + Math.sin(a1) * radius;
    const dx = x1 - x0, dy = y1 - y0;
    const wallLen = Math.hypot(dx, dy);
    const tx = dx / wallLen, ty = dy / wallLen;
    const basis = mat3FromBasis(tx, ty, 0, -ty, tx, 0, 0, 0, 1);

    const wTiles = Math.max(1, Math.min(5, Math.ceil(wallLen / MAX_DIM)));
    const tileW = wallLen / wTiles;

    for (let zt = 0; zt < zTiles; zt++) {
      const zMid = zCenter - bandLengthZ * 0.5 + (zt + 0.5) * tileZ;
      for (let wt = 0; wt < wTiles; wt++) {
        const frac = (wt + 0.5) / wTiles;
        pushPrimBasis(target, x0 + dx * frac, y0 + dy * frac, zMid, tileW * 1.08, thickY, tileZ * 1.08, basis, col, swapXZ);
      }
    }
  }
}
export function addBudgetedEndCap(target, zBase, radius, sides, thick, col, swapXZ, dirSign, isDome, doorW = 0, doorH = 0) {
  const hasDoor = doorW > 0 && doorH > 0;
  const doorR = hasDoor ? Math.max(doorW, doorH) * 0.56 : 0;
  const bands = isDome ? 6 : 3;
  const domeDepth = isDome ? radius * 0.42 : 0;
  const stepRad = (Math.PI * 2) / sides;

  for (let b = 0; b < bands; b++) {
    const t0 = b / bands, t1 = (b + 1) / bands;
    const phi0 = t0 * Math.PI * 0.5, phi1 = t1 * Math.PI * 0.5;
    const r0 = isDome ? radius * Math.cos(phi0) : radius * (1 - t0);
    const r1 = isDome ? radius * Math.cos(phi1) : radius * (1 - t1);
    if (hasDoor && r0 < doorR) continue;
    const rInner = hasDoor ? Math.max(r1, doorR) : r1;
    const rMid = (r0 + rInner) * 0.5;

    const z0 = zBase + dirSign * (isDome ? Math.sin(phi0) * domeDepth : 0);
    const z1 = zBase + dirSign * (isDome ? Math.sin(Math.acos(Math.min(1, rInner / radius))) * domeDepth : 0);
    const zMid = (z0 + z1) * 0.5;

    const dr = rInner - r0, dz = z1 - z0;
    const vLen = Math.hypot(dr, dz) || 1;
    const vr = dr / vLen, vz = dz / vLen;
    const bandWidth = Math.max(20, vLen * 1.18);

    for (let i = 0; i < sides; i++) {
      const aMid = (i + 0.5) * stepRad;
      const cosA = Math.cos(aMid), sinA = Math.sin(aMid);
      const px = cosA * rMid, py = sinA * rMid;
      const ux = -sinA, uy = cosA, uz = 0;
      const vx = cosA * vr, vy = sinA * vr, vz_ = vz;
      const wx = uy * vz_ - uz * vy, wy = uz * vx - ux * vz_, wz = ux * vy - uy * vx;
      const basis = mat3FromBasis(ux, uy, uz, vx, vy, vz_, wx, wy, wz);
      const chord = 2 * Math.max(r0, rInner) * Math.sin(stepRad * 0.5);
      const wTiles = Math.max(1, Math.min(2, Math.ceil(chord / MAX_DIM)));
      const tileW = (chord / wTiles) * 1.1;
      for (let wt = 0; wt < wTiles; wt++) {
        const off = ((wt + 0.5) / wTiles - 0.5) * chord;
        pushPrimBasis(target, px + ux * off, py + uy * off, zMid, tileW, bandWidth, thick, basis, col, swapXZ);
      }
    }
  }
}
export function addAirlockBox(target, cx, cy, zPlane, dirSign, doorW, doorH, wallT, depthZ, hullCol, trimCol, emCol, swapXZ) {
  const safeDepth = Math.max(24, Math.min(MAX_DIM, depthZ));
  const halfW = doorW * 0.5, halfH = doorH * 0.5;
  const spanW = doorW + wallT * 2, spanH = doorH + wallT * 2;
  const zMid = zPlane + dirSign * (safeDepth * 0.5);

  pushPrimEuler(target, cx - halfW - wallT * 0.5, cy, zMid, wallT, spanH, safeDepth, 0, 0, 0, hullCol, swapXZ);
  pushPrimEuler(target, cx + halfW + wallT * 0.5, cy, zMid, wallT, spanH, safeDepth, 0, 0, 0, hullCol, swapXZ);
  pushPrimEuler(target, cx, cy - halfH - wallT * 0.5, zMid, spanW, wallT, safeDepth, 0, 0, 0, hullCol, swapXZ);
  pushPrimEuler(target, cx, cy + halfH + wallT * 0.5, zMid, spanW, wallT, safeDepth, 0, 0, 0, hullCol, swapXZ);

  for (const zEdge of [zPlane + dirSign * 4, zPlane + dirSign * (safeDepth - 4)]) {
    pushPrimEuler(target, cx, cy + halfH + wallT * 0.5, zEdge, spanW + 18, 14, wallT + 4, 0, 0, 0, trimCol, swapXZ);
    pushPrimEuler(target, cx, cy - halfH - wallT * 0.5, zEdge, spanW + 18, 14, wallT + 4, 0, 0, 0, trimCol, swapXZ);
    pushPrimEuler(target, cx - halfW - wallT * 0.5, cy, zEdge, 14, doorH, wallT + 4, 0, 0, 0, emCol, swapXZ);
    pushPrimEuler(target, cx + halfW + wallT * 0.5, cy, zEdge, 14, doorH, wallT + 4, 0, 0, 0, emCol, swapXZ);
  }
}
export function addWalkableBuilding(target, a, zBase, floorR, w, h, d, wallT, wallCol, floorCol, emCol, swapXZ) {
  const cosA = Math.cos(a), sinA = Math.sin(a);
  const tx = -sinA, ty = cosA, rx = cosA, ry = sinA;
  const basisRTA = mat3FromBasis(rx, ry, 0, tx, ty, 0, 0, 0, 1);
  const basisTRA = mat3FromBasis(tx, ty, 0, -rx, -ry, 0, 0, 0, 1);
  const basisATR = mat3FromBasis(0, 0, 1, tx, ty, 0, -rx, -ry, 0);

  const addRTA = (tPos, rIn, zPos, dimR, dimT, dimZ, col) => pushPrimBasis(target, rx * (floorR - rIn) + tx * tPos, ry * (floorR - rIn) + ty * tPos, zBase + zPos, dimR, dimT, dimZ, basisRTA, col, swapXZ);
  const addTRA = (tPos, rIn, zPos, dimT, dimR, dimZ, col) => pushPrimBasis(target, rx * (floorR - rIn) + tx * tPos, ry * (floorR - rIn) + ty * tPos, zBase + zPos, dimT, dimR, dimZ, basisTRA, col, swapXZ);
  const addATR = (tPos, rIn, zPos, dimZ, dimT, dimR, col) => pushPrimBasis(target, rx * (floorR - rIn) + tx * tPos, ry * (floorR - rIn) + ty * tPos, zBase + zPos, dimZ, dimT, dimR, basisATR, col, swapXZ);

  addRTA(0, -2.5, 0, 8, w + 12, d + 12, floorCol);
  addRTA(0, h, 0, 4, w, d, wallCol);
  addTRA(-w * 0.5 + wallT * 0.5, h * 0.5, 0, wallT, h, d, wallCol);
  addTRA( w * 0.5 - wallT * 0.5, h * 0.5, 0, wallT, h, d, wallCol);
  addATR(0, h * 0.5, -d * 0.5 + wallT * 0.5, wallT, w, h, wallCol);

  const doorW = Math.min(18, w * 0.36);
  const sideW = (w - doorW) * 0.5;
  if (sideW > 3) {
    addATR(-(doorW * 0.5 + sideW * 0.5), h * 0.5, d * 0.5 - wallT * 0.5, wallT, sideW, h, wallCol);
    addATR( (doorW * 0.5 + sideW * 0.5), h * 0.5, d * 0.5 - wallT * 0.5, wallT, sideW, h, wallCol);
  }
  const doorH = Math.min(22, h * 0.48);
  if (h - doorH > 2) addATR(0, doorH + (h - doorH) * 0.5, d * 0.5 - wallT * 0.5, wallT, doorW, h - doorH, emCol);

  if (h >= 54) {
    const midH = h * 0.5;
    addRTA(0, midH, -d * 0.14, 3, w - wallT * 2, d * 0.62, floorCol);
    addRTA(-w * 0.24, midH * 0.35, d * 0.22, 3, w * 0.28, d * 0.22, floorCol);
    addRTA(-w * 0.24, midH * 0.70, d * 0.04, 3, w * 0.28, d * 0.22, floorCol);
  }
}
