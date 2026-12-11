import { maakHouding } from "./vingers.mjs";

// Dit zijn voorbeeldwaarden voor de simulatie
// Meet de grenzen opnieuw op een echte hand
export const servoGrenzen = [
  { open: 32, dicht: 104 }, // Duim
  { open: 28, dicht: 120 }, // Wijsvinger
  { open: 26, dicht: 124 }, // Middelvinger
  { open: 30, dicht: 118 }, // Ringvinger
  { open: 34, dicht: 112 }, // Pink
];

// Hoe snel de trekdraad aantrekt en hoe snel de vinger terugveert
const sluitenPerSeconde = 250;
const openenPerSeconde = 190;

// Houd een waarde tussen twee grenzen
function binnenGrenzen(waarde, laag, hoog) {
  return Math.max(laag, Math.min(hoog, waarde));
}

export function maakServoDoelen(waarden, vorigeDoelen = null) {
  return servoGrenzen.map(({ open, dicht }, vinger) => {
    const buiging = binnenGrenzen(waarden[vinger], 0, 1);
    const doel = Math.round(open + buiging * (dicht - open));
    const vorig = vorigeDoelen?.[vinger];

    // Negeer kleine trillingen alleen bij gebruik van de webcam
    if (vorig !== undefined && Math.abs(doel - vorig) < 2) return vorig;
    return doel;
  });
}

export function beweegServos(standen, doelen, milliseconden) {
  const seconden = milliseconden / 1000;
  const stapDicht = sluitenPerSeconde * seconden;
  const stapOpen = openenPerSeconde * seconden;

  for (let vinger = 0; vinger < servoGrenzen.length; vinger++) {
    const { open, dicht } = servoGrenzen[vinger];
    const doel = binnenGrenzen(doelen[vinger], open, dicht);
    const stand = standen[vinger];

    // Stop bij het doel ook als de stap groter is
    if (doel > stand) {
      standen[vinger] = Math.min(doel, stand + stapDicht);
    } else {
      standen[vinger] = Math.max(doel, stand - stapOpen);
    }
  }
}

export function houdingVanServos(standen) {
  const waarden = servoGrenzen.map(({ open, dicht }, vinger) => {
    return (standen[vinger] - open) / (dicht - open);
  });

  // Eén stand per vinger bepaalt alle gewrichten
  // Er is geen motor voor de pols
  return maakHouding(waarden);
}
