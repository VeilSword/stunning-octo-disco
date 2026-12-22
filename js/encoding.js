export const EFFECT_ALPHA = Object.freeze({
  standard: 255, emissive: 254, glass: 253, water: 252, smooth: 251, dummy: 0
});
export const MAX_DIM = 255;

export function clampByte(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(255, Math.round(n))) : 0;
}
export function intSize(v) {
  return Math.max(1, Math.min(MAX_DIM, Math.round(v)));
}
export function round2(v) {
  return Math.round(v * 100) / 100;
}
export function toHexRgb(r, g, b) {
  return "#" + [r, g, b].map(c => clampByte(c).toString(16).padStart(2, "0")).join("");
}
export function parseHexRgb(hex) {
  const clean = String(hex || "").trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const num = parseInt(clean, 16);
  return { r: (num >>> 16) & 0xff, g: (num >>> 8) & 0xff, b: num & 0xff };
}
export function encodeRgbEffect(r, g, b, effect = "standard") {
  const alpha = EFFECT_ALPHA[effect] ?? 255;
  const val = (((alpha & 0xff) << 24) | ((clampByte(r) & 0xff) << 16) | ((clampByte(g) & 0xff) << 8) | (clampByte(b) & 0xff)) >>> 0;
  return val >= 0x80000000 ? val - 0x100000000 : val;
}
export function encodeSize(wX, hY, dZ, swapXZ) {
  let ix = intSize(wX), iy = intSize(hY), iz = intSize(dZ);
  if (swapXZ) [ix, iz] = [iz, ix];
  return ((ix << 16) | (iy << 8) | iz) >>> 0;
}
export function decodeSize(sizeI, swapXZ) {
  const ix = (sizeI >>> 16) & 0xff, iy = (sizeI >>> 8) & 0xff, iz = sizeI & 0xff;
  return swapXZ ? [iz, iy, ix] : [ix, iy, iz];
}
export function mat3FromBasis(ux, uy, uz, vx, vy, vz, wx, wy, wz) {
  return [ux, vx, wx, uy, vy, wy, uz, vz, wz];
}
export function eulerFromMat3(M) {
  const sp = Math.max(-1, Math.min(1, -M[5]));
  const pitch = Math.asin(sp);
  const cp = Math.cos(pitch);
  let yaw, roll;
  if (Math.abs(cp) > 1e-4) {
    yaw = Math.atan2(M[2], M[8]);
    roll = Math.atan2(M[3], M[4]);
  } else {
    roll = 0;
    yaw = Math.atan2(-M[6], M[0]);
  }
  const norm = d => round2(((d % 360) + 360) % 360);
  return { ex: norm((pitch * 180) / Math.PI), ey: norm((yaw * 180) / Math.PI), ez: norm((roll * 180) / Math.PI) };
}
export function mat3FromEuler(yawDeg, pitchDeg, rollDeg) {
  const ry = (yawDeg * Math.PI) / 180, rp = (pitchDeg * Math.PI) / 180, rr = (rollDeg * Math.PI) / 180;
  const cy = Math.cos(ry), sy = Math.sin(ry), cp = Math.cos(rp), sp = Math.sin(rp), cr = Math.cos(rr), sr = Math.sin(rr);
  return [
    cy * cr + sy * sp * sr, -cy * sr + sy * sp * cr, sy * cp,
    cp * sr, cp * cr, -sp,
    -sy * cr + cy * sp * sr, sy * sr + cy * sp * cr, cy * cp
  ];
}
