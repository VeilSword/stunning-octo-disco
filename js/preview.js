import { EFFECT_ALPHA, decodeSize, mat3FromEuler } from "./encoding.js";

export class PreviewRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.boxes = [];
    this.radius = 1800;
    this.camYaw = 2.5;
    this.camPitch = 0.25;
    this.camZoom = 0.72;
    this.panX = 0;
    this.panY = 0;
    this.dragMode = null;
    this.lastX = 0;
    this.lastY = 0;
    this._bindEvents();
  }
  resetCamera() {
    this.camYaw = 2.5;
    this.camPitch = 0.25;
    this.camZoom = 0.72;
    this.panX = 0;
    this.panY = 0;
    this.render();
  }
  buildPreview(primData, swapXZ) {
    const stride = Math.max(1, Math.ceil(primData.length / 6500));
    this.boxes = [];
    let maxDist = 400;
    for (let i = 0; i < primData.length; i += stride) {
      const p = primData[i];
      const [wX, hY, dZ] = decodeSize(p.sizeI, swapXZ);
      const hx = wX * 0.5, hy = Math.max(1.5, hY * 0.5), hz = Math.max(1.5, dZ * 0.5);
      const M = mat3FromEuler(p.ey, p.ex, p.ez);
      const corners = [[-hx,-hy,-hz],[hx,-hy,-hz],[hx,hy,-hz],[-hx,hy,-hz],[-hx,-hy,hz],[hx,-hy,hz],[hx,hy,hz],[-hx,hy,hz]].map(([lx,ly,lz]) => {
        const wx = p.px + M[0]*lx + M[1]*ly + M[2]*lz;
        const wy = p.py + M[3]*lx + M[4]*ly + M[5]*lz;
        const wz = p.pz + M[6]*lx + M[7]*ly + M[8]*lz;
        const d = Math.hypot(wx, wy, wz);
        if (d > maxDist) maxDist = d;
        return [wx, wy, wz];
      });
      const u = p.rgb255 >>> 0;
      const alpha = ((u >>> 24) & 0xff) === EFFECT_ALPHA.glass ? 0.42 : 1.0;
      this.boxes.push({ corners, color: `rgba(${(u>>>16)&255},${(u>>>8)&255},${u&255},${alpha})` });
    }
    this.radius = maxDist;
  }
  render() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.clearRect(0, 0, rect.width, rect.height);

    const cx = rect.width * 0.5 + this.panX, cy = rect.height * 0.5 + this.panY;
    const cosY = Math.cos(this.camYaw), sinY = Math.sin(this.camYaw);
    const cosP = Math.cos(this.camPitch), sinP = Math.sin(this.camPitch);
    const camDist = this.radius * 2.2;
    const fov = Math.min(rect.width, rect.height) * 1.35 * this.camZoom;
    const faces = [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]];
    const drawList = [];

    for (const box of this.boxes) {
      const pts = box.corners.map(([wx, wy, wz]) => {
        const vx = wx * cosY + wz * sinY, vzRaw = -wx * sinY + wz * cosY;
        const vy = wy * cosP - vzRaw * sinP, vz = wy * sinP + vzRaw * cosP + camDist;
        const s = fov / Math.max(80, vz);
        return [cx + vx * s, cy - vy * s, vz];
      });
      for (const idx of faces) {
        const p0 = pts[idx[0]], p1 = pts[idx[1]], p2 = pts[idx[2]], p3 = pts[idx[3]];
        if ((p1[0]-p0[0])*(p2[1]-p0[1]) - (p1[1]-p0[1])*(p2[0]-p0[0]) <= 0) continue;
        drawList.push({ p0, p1, p2, p3, depth: (p0[2]+p1[2]+p2[2]+p3[2])*0.25, color: box.color });
      }
    }
    drawList.sort((a, b) => b.depth - a.depth);
    for (const f of drawList) {
      this.ctx.beginPath();
      this.ctx.moveTo(f.p0[0], f.p0[1]);
      this.ctx.lineTo(f.p1[0], f.p1[1]);
      this.ctx.lineTo(f.p2[0], f.p2[1]);
      this.ctx.lineTo(f.p3[0], f.p3[1]);
      this.ctx.closePath();
      this.ctx.fillStyle = f.color;
      this.ctx.fill();
    }
  }
  _bindEvents() {
    this.canvas.addEventListener("contextmenu", e => e.preventDefault());
    this.canvas.addEventListener("mousedown", e => {
      this.dragMode = e.button === 2 ? "pan" : "orbit";
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    window.addEventListener("mouseup", () => (this.dragMode = null));
    window.addEventListener("mousemove", e => {
      if (!this.dragMode) return;
      const dx = e.clientX - this.lastX, dy = e.clientY - this.lastY;
      if (this.dragMode === "pan") { this.panX += dx; this.panY += dy; }
      else { this.camYaw += dx * 0.01; this.camPitch = Math.max(-1.45, Math.min(1.45, this.camPitch + dy * 0.01)); }
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.render();
    });
    this.canvas.addEventListener("wheel", e => {
      e.preventDefault();
      this.camZoom = Math.max(0.2, Math.min(4, this.camZoom * (e.deltaY > 0 ? 0.92 : 1.08)));
      this.render();
    }, { passive: false });
    window.addEventListener("resize", () => this.render());
  }
}
