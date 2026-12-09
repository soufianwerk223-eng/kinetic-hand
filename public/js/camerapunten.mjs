import { verbindingen } from "../app/vingers.mjs";

// Teken de meetpunten op dezelfde plek als de vingers in het camerabeeld.
export function tekenPunten(video, feed, canvas, points) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = feed.clientWidth,
    h = feed.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (
    canvas.width !== Math.round(w * dpr) ||
    canvas.height !== Math.round(h * dpr)
  ) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (!points || !video.videoWidth || !w || !h) return;
  const s = Math.min(w / video.videoWidth, h / video.videoHeight);
  const vw = video.videoWidth * s,
    vh = video.videoHeight * s,
    ox = (w - vw) / 2,
    oy = (h - vh) / 2;
  const px = (i) => [ox + points[i].x * vw, oy + points[i].y * vh];
  ctx.strokeStyle = "#e2f590";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const [a, b] of verbindingen) {
    ctx.moveTo(...px(a));
    ctx.lineTo(...px(b));
  }
  ctx.stroke();
  ctx.fillStyle = "#f0ffb3";
  for (let i = 0; i < points.length; i++) {
    const [x, y] = px(i);
    ctx.beginPath();
    ctx.arc(x, y, i % 4 === 0 ? 2.45 : 1.75, 0, Math.PI * 2);
    ctx.fill();
  }
}
