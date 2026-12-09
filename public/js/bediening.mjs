import { laadHerkenning, vraagCamera, stopStream } from "./camera.mjs";
import { tekenPunten } from "./camerapunten.mjs";
import { HandInBeeld } from "../app/invoer.mjs";
import { maakServoDoelen, beweegServos, houdingVanServos } from "../app/servos.mjs";
import {
  vingerNamen,
  houdingen,
  leesHand,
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
let mode = "demo",
  pose = "open",
  standen = [...houdingen.open];
let servoDoelen = maakServoDoelen(standen);
const servoStanden = [...servoDoelen];
let handModel = null,
  stream = null,
  session = 0;
const handInBeeld = new HandInBeeld();
let vorigeVideoTijd = -1,
  vorigeMeting = -Infinity,
  vorigBeeld = performance.now();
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
    pose = "custom";
    standen[i] = Number(input.value) / 100;
    servoDoelen = maakServoDoelen(standen);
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
  servoDoelen = maakServoDoelen(standen);
  werkKnoppenBij();
  toonStatus(
    "Demostand",
    "off",
    "Kies een houding of beweeg zelf één vinger tegelijk.",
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
    const buigingPerVinger = nieuweHouding.fingers.map(vingerBuiging);
    servoDoelen = maakServoDoelen(buigingPerVinger, servoDoelen);
    tekenPunten(video, feed, canvas, punten);
    toonStatus("Hand gevonden", "live", "Beweeg je vingers en houd je hele hand in beeld.");
  }

  if (toestand === "zoeken") {
    tekenPunten(video, feed, canvas, null);
    servoDoelen = maakServoDoelen(houdingen.open);
    toonStatus("Zoekt een hand", "waiting", "Geen hand gevonden. De robothand opent.");
  }
}

// De servo's hebben tijd nodig om naar hun nieuwe stand te bewegen.
function werkHandBij(nu) {
  const verstrekenTijd = Math.min(60, nu - vorigBeeld);
  vorigBeeld = nu;

  if (mode === "camera") {
    try {
      meetCamerabeeld(nu);
    } catch (fout) {
      console.warn("Handherkenning mislukt", fout);
      gaNaarDemo("De handherkenning is gestopt. Start de camera opnieuw.");
    }
  }

  beweegServos(servoStanden, servoDoelen, verstrekenTijd);
  const houding = houdingVanServos(servoStanden);
  rig?.update(houding);

  for (let i = 0; i < schuifjes.length; i++) {
    const { input, output } = schuifjes[i];
    if (mode === "demo") {
      const gevraagd = String(Math.round(standen[i] * 100));
      if (input.value !== gevraagd) input.value = gevraagd;
    }
    const hoek = Math.round(servoStanden[i]) + "°";
    if (output.value !== hoek) output.value = hoek;
  }

  requestAnimationFrame(werkHandBij);
}
kiesHouding("open");
requestAnimationFrame(werkHandBij);
