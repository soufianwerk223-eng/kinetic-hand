export const vingerNamen = ["Duim", "Wijsvinger", "Middelvinger", "Ringvinger", "Pink"];

// MediaPipe nummert de pols als 0. Daarna telt het van de duim naar de pink.
export const vingerPunten = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 11, 12],
  [13, 14, 15, 16],
  [17, 18, 19, 20],
];

export const verbindingen = [
  [0, 1], [0, 5], [0, 9], [0, 13], [0, 17],
  [5, 9], [9, 13], [13, 17],
];

for (const vinger of vingerPunten) {
  for (let i = 1; i < vinger.length; i++) {
    verbindingen.push([vinger[i - 1], vinger[i]]);
  }
}

function tussen(getal, klein, groot) {
  return Math.max(klein, Math.min(groot, getal));
}

function richting(van, naar) {
  return { x: naar.x - van.x, y: naar.y - van.y, z: naar.z - van.z };
}

function lengte(lijn) {
  return Math.hypot(lijn.x, lijn.y, lijn.z);
}

// Geeft aan hoeveel twee richtingen dezelfde kant op wijzen.
function overlap(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function hoek(a, b) {
  const product = lengte(a) * lengte(b);
  if (product < 0.0000000001) return 0;
  return Math.acos(tussen(overlap(a, b) / product, -1, 1));
}

// Deze richting staat recht op de handpalm, ook als je je pols draait.
function loodrecht(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function puntenKloppen(punten) {
  if (!Array.isArray(punten) || punten.length !== 21) return false;
  for (const punt of punten) {
    if (!punt || ![punt.x, punt.y, punt.z].every(Number.isFinite)) return false;
  }
  return true;
}

export function leesHand(beeldPunten, dieptePunten, breedteVerhouding = 1) {
  if (!puntenKloppen(beeldPunten)) return null;
  if (!Number.isFinite(breedteVerhouding) || breedteVerhouding <= 0) return null;

  // De camera geeft x en y als delen van een rechthoek. Maak die schaal gelijk.
  const beeld = beeldPunten.map(({x, y, z}) => ({
    x: x * breedteVerhouding,
    y,
    z: z * breedteVerhouding,
  }));

  const punten = puntenKloppen(dieptePunten) ? dieptePunten : beeld;
  const handOmhoog = richting(punten[0], punten[9]);
  const handOpzij = richting(punten[17], punten[5]);
  const palm = loodrecht(handOmhoog, handOpzij);
  if (lengte(handOmhoog) < 0.00001 || lengte(handOpzij) < 0.00001 || lengte(palm) < 0.00000001) {
    return null;
  }

  const fingers = [];
  for (const [basis, eerste, tweede, top] of vingerPunten) {
    const onder = richting(punten[basis], punten[eerste]);
    const midden = richting(punten[eerste], punten[tweede]);
    const boven = richting(punten[tweede], punten[top]);

    // Een dubbel of ontbrekend gewricht zou een sprong op het scherm geven.
    if ([onder, midden, boven].some((stuk) => lengte(stuk) < 0.00001)) return null;

    let basisBuiging;
    if (basis === 1) {
      // De duim beweegt naar de handpalm. Meet vanaf het duimgewricht, niet de top.
      const duimHoek = hoek(onder, richting(punten[0], punten[5]));
      basisBuiging = tussen((1.45 - duimHoek) / 1.2, 0, 1) * 0.95;
    } else {
      // Zijwaarts spreiden is geen buigen. Tel bij de basis alleen beweging uit het palmvlak.
      const uitDePalm = Math.abs(overlap(onder, palm)) / (lengte(onder) * lengte(palm));
      basisBuiging = tussen(Math.asin(tussen(uitDePalm, 0, 1)) - 0.09, 0, 1.48);
    }

    fingers.push([
      basisBuiging,
      tussen(hoek(onder, midden) - 0.07, 0, basis === 1 ? 1.05 : 1.67),
      tussen(hoek(midden, boven) - 0.07, 0, basis === 1 ? 1.16 : 1.35),
    ]);
  }

  const inBeeld = richting(beeld[0], beeld[9]);
  const beeldLengte = Math.hypot(inBeeld.x, inBeeld.y);
  if (beeldLengte < 0.003) return null;

  // Gebruik de horizontale richting voor de kanteling, zonder sprong bij 180 graden.
  return {
    fingers,
    roll: -0.95 * inBeeld.x / beeldLengte,
    pitch: tussen(1.24 * handOmhoog.z / lengte(handOmhoog), -0.65, 0.65),
    yaw: tussen(0.82 * handOpzij.z / lengte(handOpzij), -0.62, 0.62),
  };
}

export function vingerBuiging(gewrichten, vinger) {
  const [basis, midden, top] = gewrichten;
  const volleBuiging = vinger === 0 ? 2.45 : 3.85;
  return tussen((basis + midden + top) / volleBuiging, 0, 1);
}

export function maakHouding(waarden, roll = 0) {
  return {
    fingers: waarden.map((n, i) =>
      i === 0 ? [n * 0.95, n * 0.72, n * 0.78] : [n * 1.27, n * 1.49, n * 1.09],
    ),
    roll,
    pitch: 0,
    yaw: 0,
  };
}

export const houdingen = {
  open: [0.06, 0.02, 0.02, 0.035, 0.063],
  fist: [0.81, 0.92, 0.95, 0.97, 0.94],
  pinch: [0.91, 0.56, 0.11, 0.14, 0.21],
  wave: [0.14, 0.02, 0.03, 0.05, 0.06],
};
