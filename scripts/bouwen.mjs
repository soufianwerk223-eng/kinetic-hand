import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const pad = (naam) => new URL(naam, import.meta.url);
const uitvoer = pad("../dist/");
const vendor = pad("../dist/vendor/");
const modelPad = pad("../dist/vendor/hand_landmarker.task");
const modelUrl =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const controle =
  "fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1";

function kloptModel(bestand) {
  return createHash("sha256").update(bestand).digest("hex") === controle;
}

await mkdir(vendor, { recursive: true });
let model = await readFile(modelPad).catch(() => null);

if (!model || !kloptModel(model)) {
  const antwoord = await fetch(modelUrl, {
    signal: AbortSignal.timeout(60000),
  });
  if (!antwoord.ok)
    throw new Error("Het MediaPipe-model kon niet worden opgehaald.");
  model = Buffer.from(await antwoord.arrayBuffer());
  if (!kloptModel(model))
    throw new Error(
      "Het MediaPipe-model komt niet overeen met de verwachte versie.",
    );
  await writeFile(modelPad, model);
}

// Zet de pagina en alle bestanden van de website bij elkaar voor de browser
await cp(pad("../resources/views/index.html"), new URL("index.html", uitvoer));
await cp(pad("../resources/css/"), new URL("css/", uitvoer), { recursive: true });
await cp(pad("../public/js/"), new URL("js/", uitvoer), { recursive: true });
await cp(pad("../app/"), new URL("app/", uitvoer), { recursive: true });
for (const [bron, doel] of [
  ["three/build/three.module.js", "three.module.js"],
  ["three/LICENSE", "THREE-LICENSE.txt"],
  ["@mediapipe/tasks-vision/vision_bundle.mjs", "vision_bundle.mjs"],
  ["@mediapipe/tasks-vision/wasm", "wasm"],
]) {
  await cp(pad("../node_modules/" + bron), new URL(doel, vendor), {
    recursive: true,
  });
}
await cp(
  pad("../bronnen/MEDIAPIPE-LICENSE.txt"),
  new URL("MEDIAPIPE-LICENSE.txt", vendor),
);
console.log("De website staat in dist. Start de site met npm start.");
