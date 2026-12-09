import { maakHouding } from "./vingers.mjs";

// Voorbeeldwaarden voor deze simulatie. Meet de grenzen opnieuw op een echte hand.
export const servoGrenzen = [
  { open: 32, dicht: 104 }, // Duim
  { open: 28, dicht: 120 }, // Wijsvinger
  { open: 26, dicht: 124 }, // Middelvinger
  { open: 30, dicht: 118 }, // Ringvinger
  { open: 34, dicht: 112 }, // Pink
];

// Hoe snel de trekdraad aantrekt en hoe snel de vinger terugveert.
const sluitenPerSeconde = 250;
const openenPerSeconde = 190;

export function maakServoDoelen(waarden, vorigeDoelen = null) {
  return servoGrenzen.map(({ open, dicht }, vinger) => {
    const buiging = Math.max(0, Math.min(1, waarden[vinger]));
    const doel = Math.round(open + buiging * (dicht - open));
    const vorig = vorigeDoelen?.[vinger];

    // Alleen bij webcam-invoer: negeer kleine trillingen rond dezelfde stand.
    if (vorig !== undefined && Math.abs(doel - vorig) < 2) return vorig;
    return doel;
  });
}

export function beweegServos(standen, doelen, milliseconden) {
  const seconden = milliseconden / 1000;

  for (let vinger = 0; vinger < servoGrenzen.length; vinger++) {
    const { open, dicht } = servoGrenzen[vinger];
    const doel = Math.max(open, Math.min(dicht, doelen[vinger]));
    const stand = standen[vinger];

    if (doel > stand) {
      standen[vinger] = Math.min(doel, stand + sluitenPerSeconde * seconden);
    } else {
      standen[vinger] = Math.max(doel, stand - openenPerSeconde * seconden);
    }
  }
}

export function houdingVanServos(standen) {
  const waarden = servoGrenzen.map(({ open, dicht }, vinger) => {
    return (standen[vinger] - open) / (dicht - open);
  });

  // Eén stand per vinger bepaalt alle gewrichten. Er is geen motor voor de pols.
  return maakHouding(waarden);
}
