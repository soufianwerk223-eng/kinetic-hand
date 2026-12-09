import test from "node:test";
import assert from "node:assert/strict";
import { HandInBeeld, maakBewegingVloeiend } from "../app/invoer.mjs";
import {
  leesHand,
  vingerPunten,
  vingerBuiging,
  maakHouding,
  houdingen,
} from "../app/vingers.mjs";

function hand() {
  const p = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }));
  p[0] = { x: 0.48, y: 0.83, z: 0 };
  for (let f = 0; f < 5; f++) {
    for (let k = 0; k < 4; k++) {
      p[vingerPunten[f][k]] = { x: 0.33 + f * 0.08, y: 0.64 - k * 0.095, z: 0 };
    }
  }
  return p;
}
test("Slaat ontbrekende of ongeldige meetpunten over", () => {
  assert.equal(leesHand([], []), null);
  const a = hand();
  a[1].z = NaN;
  assert.equal(leesHand(a, null), null);
});
test("De wijsvinger en middelvinger blijven recht", () => {
  const a = hand();
  const p = leesHand(a, a);
  assert.ok(vingerBuiging(p.fingers[1], 1) < 0.05);
  assert.ok(vingerBuiging(p.fingers[2], 2) < 0.05);
});
test("De middelvinger blijft recht als de wijsvinger buigt", () => {
  const a = hand();
  a[7] = { x: a[6].x, y: a[6].y, z: 0.1 };
  a[8] = { x: a[6].x, y: a[6].y + 0.08, z: 0.14 };
  const p = leesHand(a, a);
  assert.ok(vingerBuiging(p.fingers[1], 1) > 0.38);
  assert.ok(vingerBuiging(p.fingers[2], 2) < 0.05);
});
test("Gebruikt punten uit het camerabeeld als de diepte ontbreekt", () => {
  const a = hand();
  assert.ok(leesHand(a, null, 1.3));
});
test("De vuist en knijphouding bewegen de juiste vingers", () => {
  const f = maakHouding(houdingen.fist),
    p = maakHouding(houdingen.pinch),
    o = maakHouding(houdingen.open);
  assert.ok(f.fingers.every((v, i) => vingerBuiging(v, i) > 0.75));
  assert.ok(
    p.fingers[0][0] > o.fingers[0][0] && p.fingers[1][1] > p.fingers[2][1],
  );
});

test("Een wijsvinger die opzij beweegt krult niet", () => {
  const punten = hand();
  for (let nummer = 6; nummer <= 8; nummer++) {
    punten[nummer].x += (nummer - 5) * 0.062;
  }

  assert.equal(leesHand(punten, punten).fingers[1][0], 0);
});

test("De basis buigt wel als de wijsvinger uit het palmvlak gaat", () => {
  const punten = hand();
  for (let nummer = 6; nummer <= 8; nummer++) {
    punten[nummer].z += (nummer - 5) * 0.09;
  }

  const houding = leesHand(punten, punten);
  assert.ok(houding.fingers[1][0] > 0.6);
  assert.equal(houding.fingers[2][0], 0);
});

test("Een dubbel gewricht geeft geen ongeldige beweging", () => {
  const punten = hand();
  punten[6] = punten[5];
  assert.equal(leesHand(punten, punten), null);
});

test("Buiging verandert niet als de hele hand draait", () => {
  const punten = hand();
  punten[6].z += 0.08;
  punten[7].z += 0.15;
  punten[8].z += 0.22;

  const gedraaid = punten.map(({ x, y, z }) => ({
    x,
    y: y * 0.8 - z * 0.6,
    z: y * 0.6 + z * 0.8,
  }));

  const normaal = leesHand(punten, punten).fingers[1][0];
  const schuin = leesHand(punten, gedraaid).fingers[1][0];
  assert.ok(Math.abs(normaal - schuin) < 0.00001);
});

test("Een losse meting telt niet en kort wegvallen houdt de laatste houding vast", () => {
  const zicht = new HandInBeeld();
  assert.equal(zicht.update(true, 0), "zoeken");
  assert.equal(zicht.update(false, 33), "zoeken");
  assert.equal(zicht.update(true, 66), "zoeken");
  assert.equal(zicht.update(true, 99), "gevonden");
  assert.equal(zicht.update(false, 200), "wachten");
  assert.equal(zicht.update(false, 400), "zoeken");
  assert.equal(zicht.update(true, 433), "zoeken");
  assert.equal(zicht.update(true, 466), "gevonden");
});

test("Een grote zichtbare beweging volgt sneller dan een kleine schommeling", () => {
  const nu = maakHouding(houdingen.open);
  const doel = maakHouding(houdingen.open);
  nu.roll = 0;
  nu.pitch = 0;
  doel.roll = 0.6;
  doel.pitch = 0.06;
  maakBewegingVloeiend(nu, doel, 16);
  assert.ok(nu.roll / doel.roll > nu.pitch / doel.pitch);
  maakBewegingVloeiend(nu, doel, 16, true);
  assert.deepEqual(nu, doel);
});
