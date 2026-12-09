import test from "node:test";
import assert from "node:assert/strict";
import {
  leesHand,
  chains,
  vingerBuiging,
  maakHouding,
  houdingen,
} from "../site/js/vingers.mjs";

function hand() {
  const p = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }));
  p[0] = { x: 0.48, y: 0.83, z: 0 };
  for (let f = 0; f < 5; f++) {
    for (let k = 0; k < 4; k++) {
      p[chains[f][k]] = { x: 0.33 + f * 0.08, y: 0.64 - k * 0.095, z: 0 };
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
