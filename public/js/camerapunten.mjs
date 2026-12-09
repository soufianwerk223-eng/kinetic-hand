import { verbindingen } from "../app/vingers.mjs";

// Teken de meetpunten op dezelfde plek als de vingers in het camerabeeld
export function tekenPunten(video, feed, canvas, punten) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const breedte = feed.clientWidth;
  const hoogte = feed.clientHeight;
  const schermschaal = Math.min(window.devicePixelRatio || 1, 2);
  if (
    canvas.width !== Math.round(breedte * schermschaal) ||
    canvas.height !== Math.round(hoogte * schermschaal)
  ) {
    canvas.width = Math.round(breedte * schermschaal);
    canvas.height = Math.round(hoogte * schermschaal);
  }
  ctx.setTransform(schermschaal, 0, 0, schermschaal, 0, 0);
  ctx.clearRect(0, 0, breedte, hoogte);
  if (!punten || !video.videoWidth || !breedte || !hoogte) return;
  const videoschaal = Math.min(breedte / video.videoWidth, hoogte / video.videoHeight);
  const videoBreedte = video.videoWidth * videoschaal;
  const videoHoogte = video.videoHeight * videoschaal;
  const margeLinks = (breedte - videoBreedte) / 2;
  const margeBoven = (hoogte - videoHoogte) / 2;

  // De video kan lege ruimte naast of boven het beeld hebben
  function plek(i) {
    const punt = punten[i];
    return [margeLinks + punt.x * videoBreedte, margeBoven + punt.y * videoHoogte];
  }

  ctx.strokeStyle = "#e2f590";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const [a, b] of verbindingen) {
    ctx.moveTo(...plek(a));
    ctx.lineTo(...plek(b));
  }
  ctx.stroke();
  ctx.fillStyle = "#f0ffb3";
  for (let i = 0; i < punten.length; i++) {
    const [x, y] = plek(i);
    ctx.beginPath();
    ctx.arc(x, y, i % 4 === 0 ? 2.45 : 1.75, 0, Math.PI * 2);
    ctx.fill();
  }
}
