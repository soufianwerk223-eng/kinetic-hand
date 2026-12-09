import { laadHerkenning, vraagCamera, stopStream } from "./camera.mjs";
import { tekenPunten } from "./camerapunten.mjs";
import { HandInBeeld, maakBewegingVloeiend } from "../app/invoer.mjs";
import {
  vingerNamen,
  houdingen,
  leesHand,
  maakHouding,
  vingerBuiging,
} from "../app/vingers.mjs";

const $ = (id) => document.getElementById(id);
const video = $("video"),
  feed = $("feed"),
  canvas = $("landmarks"),
  ctx = canvas.getContext("2d");
const cameraKnop = $("camera"),
  demoKnop = $("demo"),
  moves = $("moves");
const minderBeweging = window.matchMedia("(prefers-reduced-motion: reduce)");
let mode = "demo",
  pose = "open",
  standen = [...houdingen.open],
  target = maakHouding(standen),
  current = maakHouding(standen);
let handModel = null,
  stream = null,
  session = 0,
  gespiegeld = false,
  kandidaatSpiegel = null,
  spiegelMetingen = 0;
const handInBeeld = new HandInBeeld();
let vorigeVideoTijd = -1,
  vorigeMeting = -Infinity,
  vorigBeeld = performance.now(),
  startZwaai = 0;
let vorigeMelding = "",
  vorigeStatus = "",
  vorigeKleur = "",
  rig;
const schuifjes = vingerNamen.map((name, i) => {
  const row = document.createElement("div"),
    label = document.createElement("label");
  const input = document.createElement("input"),
    output = document.createElement("output");
  row.className = "finger";
  input.type = "range";
  input.min = "0";
  input.max = "100";
  input.id = "flex-" + i;
  label.htmlFor = input.id;
  label.textContent = name;
  output.htmlFor = input.id;
  input.addEventListener("input", () => {
    if (mode !== "demo") return;
    if (pose === "wave") standen = [...houdingen.wave];
    if (pose !== "custom") standen = [...standen];
    pose = "custom";
    standen[i] = Number(input.value) / 100;
    target = maakHouding(standen);
    werkKnoppenBij();
    toonStatus(
      "Demostand",
      "off",
      "Gebruik de schuifjes of kies een voorbeeld.",
    );
  });
  row.append(label, input, output);
  $("fingers").append(row);
  return { input, output };
});
const buttons = [...moves.querySelectorAll("button")];
function werkKnoppenBij() {
  for (const button of buttons) {
    button.disabled = mode !== "demo";
    button.setAttribute(
      "aria-pressed",
      String(mode === "demo" && button.dataset.pose === pose),
    );
  }
  for (const { input } of schuifjes) input.disabled = mode !== "demo";
}
function toonStatus(badge, signal, description) {
  if (badge !== vorigeStatus) {
    $("mode-label").textContent = badge;
    vorigeStatus = badge;
  }
  if (signal !== vorigeKleur) {
    $("dot").dataset.state = signal;
    vorigeKleur = signal;
  }
  if (description !== vorigeMelding) {
    $("status").textContent = description;
    vorigeMelding = description;
  }
}
function kiesHouding(name) {
  if (mode !== "demo" || !(name in houdingen)) return;
  pose = name;
  standen = [...houdingen[name]];
  target = maakHouding(standen);
  startZwaai = performance.now();
  werkKnoppenBij();
  toonStatus(
    "Demostand",
    "off",
    name === "wave"
      ? "De hand zwaait in de demostand."
      : "Kies een houding of beweeg zelf één vinger tegelijk.",
  );
}
for (const button of buttons)
  button.addEventListener("click", () => kiesHouding(button.dataset.pose));
$("view").addEventListener("click", () => rig?.draaiBeeld());
import("./robothand.mjs")
  .then(({ maakRobothand }) => {
    rig = maakRobothand($("render"));
  })
  .catch(async (err) => {
    try {
      const { maakCanvasHand } = await import("./canvas-hand.mjs");
      rig = maakCanvasHand($("render"));
      $("render").dataset.renderer = "canvas";
    } catch (fallbackError) {
      $("render-error").hidden = false;
      $("view").disabled = true;
      console.warn("Robothand tekenen mislukt", err, fallbackError);
    }
  });

function stopCameraBeeld() {
  stopStream(stream);
  stream = null;
  video.srcObject = null;
  feed.dataset.active = "false";
  if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
}
function gaNaarDemo(message) {
  ++session;
  mode = "demo";
  stopCameraBeeld();
  gespiegeld = false;
  spiegelMetingen = 0;
  kandidaatSpiegel = null;
  cameraKnop.textContent = "Camera starten";
  demoKnop.disabled = false;
  kiesHouding("open");
  if (message) toonStatus("Demostand", "off", message);
}
function cameraFout(err) {
  if (err.name === "NotAllowedError" || err.name === "SecurityError")
    return "De camera is niet toegestaan. Geef toestemming of gebruik de demostand.";
  if (err.name === "NotFoundError")
    return "Geen camera gevonden. Sluit een camera aan of gebruik de demostand.";
  if (/activeTexture|webgl|gl context/i.test(err.message || ""))
    return "Zonder WebGL werkt de camera niet. Probeer Chrome of Edge, of gebruik de demostand.";
  if (err.name === "NotReadableError")
    return "De camera is bezet. Sluit andere apps die de camera gebruiken.";
  return "De handherkenning kon niet starten. Probeer Chrome of Edge, of gebruik de demostand.";
}
async function startCameraBeeld() {
  if (mode !== "demo") {
    gaNaarDemo();
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    toonStatus(
      "Demostand",
      "off",
      "De camera werkt alleen via HTTPS of localhost. De demostand werkt wel.",
    );
    return;
  }
  const glProbe = document.createElement("canvas");
  const gl = glProbe.getContext("webgl2") || glProbe.getContext("webgl");
  if (!gl) {
    toonStatus(
      "Demostand",
      "off",
      "Zonder WebGL werkt de camera niet. Probeer Chrome of Edge, of gebruik de demostand.",
    );
    return;
  }
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  const id = ++session;
  mode = "starting";
  cameraKnop.textContent = "Annuleren";
  werkKnoppenBij();
  toonStatus(
    "Camera starten",
    "waiting",
    "Geef je browser toestemming om de camera te gebruiken.",
  );
  try {
    const received = await vraagCamera();
    if (id !== session) {
      stopStream(received);
      return;
    }
    stream = received;
    for (const track of stream.getTracks())
      track.addEventListener(
        "ended",
        () => {
          if (id === session)
            gaNaarDemo(
              "De camera is gestopt. Start hem opnieuw als je verder wilt.",
            );
        },
        { once: true },
      );
    video.srcObject = stream;
    await video.play();
    if (id !== session) return;
    feed.dataset.active = "true";
    toonStatus(
      "Handherkenning laden",
      "waiting",
      "De handherkenning wordt geladen. Je video blijft op dit apparaat.",
    );
    handModel = await laadHerkenning();
    if (id !== session) return;
    mode = "camera";
    handInBeeld.reset();
    vorigeVideoTijd = -1;
    vorigeMeting = -Infinity;
    cameraKnop.textContent = "Camera stoppen";
    toonStatus(
      "Zoekt een hand",
      "waiting",
      "Houd één hand in beeld met je handpalm naar de camera.",
    );
  } catch (err) {
    if (id === session) {
      console.warn("Camera starten mislukt", err);
      gaNaarDemo(cameraFout(err));
    }
  }
}
cameraKnop.addEventListener("click", startCameraBeeld);
demoKnop.addEventListener("click", () => gaNaarDemo());
window.addEventListener("pagehide", () => {
  ++session;
  mode = "demo";
  stopCameraBeeld();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) gaNaarDemo();
});
function meetCamerabeeld(nu) {
  // Lees ieder nieuw camerabeeld maar één keer.
  if (!handModel || video.readyState < 2) return;
  if (video.currentTime === vorigeVideoTijd || nu - vorigeMeting < 30) return;
  vorigeMeting = nu;
  vorigeVideoTijd = video.currentTime;

  const meting = handModel.detectForVideo(video, nu);
  const punten = meting.landmarks[0];
  const nieuweHouding = leesHand(
    punten,
    meting.worldLandmarks[0],
    video.videoWidth / video.videoHeight,
  );

  const toestand = handInBeeld.update(nieuweHouding, nu);
  if (toestand === "gevonden") {
    const hand = meting.handedness?.[0]?.[0];
    if (hand && hand.score >= 0.7) {
      const links = hand.categoryName.toLowerCase() === "left";
      if (links !== kandidaatSpiegel) {
        kandidaatSpiegel = links;
        spiegelMetingen = 1;
      } else {
        spiegelMetingen++;
        if (spiegelMetingen >= 3) gespiegeld = links;
      }
    } else {
      spiegelMetingen = 0;
    }

    target = nieuweHouding;
    tekenPunten(video, feed, canvas, punten);
    toonStatus("Hand gevonden", "live", "Beweeg je vingers en houd je hele hand in beeld.");
  }

  if (toestand === "zoeken") {
    tekenPunten(video, feed, canvas, null);
    target = maakHouding(houdingen.open);
    toonStatus("Zoekt een hand", "waiting", "Geen hand gevonden. Houd één hand in beeld.");
  }
}

// Werk de hand bij zonder dat kleine schokken in het beeld meteen zichtbaar zijn.
function tick(now) {
  const dt = Math.min(60, now - vorigBeeld);
  vorigBeeld = now;
  if (mode === "demo" && pose === "wave") {
    const wiggle = Math.sin((now - startZwaai) / 255) * 0.48;
    target = maakHouding(houdingen.wave, minderBeweging.matches ? 0 : wiggle);
    if (!minderBeweging.matches)
      target.yaw = Math.sin((now - startZwaai) / 470) * 0.15;
  }
  if (mode === "camera")
    try {
      meetCamerabeeld(now);
    } catch (err) {
      console.warn("Handherkenning mislukt", err);
      gaNaarDemo("De handherkenning is gestopt. Start de camera opnieuw.");
    }
  maakBewegingVloeiend(current, target, dt, minderBeweging.matches);
  for (let i = 0; i < 5; i++) {
    const n = Math.round(
      (mode === "demo" ? standen[i] : vingerBuiging(current.fingers[i], i)) *
        100,
    );
    const { input, output } = schuifjes[i];
    if (Number(input.value) !== n) input.value = String(n);
    const readout = n + "%";
    if (output.value !== readout) output.value = readout;
  }
  rig?.update(current, gespiegeld);
  requestAnimationFrame(tick);
}
kiesHouding("open");
requestAnimationFrame(tick);
