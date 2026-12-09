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
const video = $("video");
const feed = $("feed");
const canvas = $("landmarks");
const ctx = canvas.getContext("2d");
const cameraKnop = $("camera");
const demoKnop = $("demo");
const moves = $("moves");
const statusLabel = $("mode-label");
const statusPunt = $("dot");
const melding = $("status");

let stand = "demo";
let gekozenHouding = "open";
let standen = [...houdingen.open];
let servoDoelen = maakServoDoelen(standen);
const servoStanden = [...servoDoelen];

let handModel = null;
let stream = null;
let cameraSessie = 0;
const handInBeeld = new HandInBeeld();

let vorigeVideoTijd = -1;
let vorigeMeting = -Infinity;
let vorigBeeld = performance.now();
let vorigeMelding = "";
let vorigeStatus = "";
let vorigeKleur = "";
let handTekening;

// Maak een schuifje en een hoekmeter per vinger
const schuifjes = vingerNamen.map((naam, i) => {
  const rij = document.createElement("div");
  const label = document.createElement("label");
  const input = document.createElement("input");
  const output = document.createElement("output");
  rij.className = "finger";
  input.type = "range";
  input.min = "0";
  input.max = "100";
  input.id = "flex-" + i;
  label.htmlFor = input.id;
  label.textContent = naam;
  output.htmlFor = input.id;
  input.addEventListener("input", () => {
    if (stand !== "demo") return;
    gekozenHouding = "custom";
    standen[i] = Number(input.value) / 100;
    servoDoelen = maakServoDoelen(standen);
    werkKnoppenBij();
    toonStatus(
      "Demostand",
      "off",
      "Gebruik de schuifjes of kies een voorbeeld.",
    );
  });
  rij.append(label, input, output);
  $("fingers").append(rij);
  return { input, output };
});

const houdingKnoppen = [...moves.querySelectorAll("button")];
function werkKnoppenBij() {
  const inDemo = stand === "demo";
  for (const knop of houdingKnoppen) {
    knop.disabled = !inDemo;
    const gekozen = knop.dataset.pose === gekozenHouding;
    knop.setAttribute("aria-pressed", String(inDemo && gekozen));
  }
  for (const { input } of schuifjes) input.disabled = !inDemo;
} 
// Schrijf alleen naar het scherm als de tekst of kleur verandert
function toonStatus(titel, kleur, tekst) {
  if (titel !== vorigeStatus) {
    statusLabel.textContent = titel;
    vorigeStatus = titel;
  }
  if (kleur !== vorigeKleur) {
    statusPunt.dataset.state = kleur;
    vorigeKleur = kleur;
  }
  if (tekst !== vorigeMelding) {
    melding.textContent = tekst;
    vorigeMelding = tekst;
  }
}

function kiesHouding(naam) {
  if (stand !== "demo" || !(naam in houdingen)) return;
  gekozenHouding = naam;
  standen = [...houdingen[naam]];
  servoDoelen = maakServoDoelen(standen);
  werkKnoppenBij();
  toonStatus(
    "Demostand",
    "off",
    "Kies een houding of beweeg zelf één vinger tegelijk.",
  );
}
for (const knop of houdingKnoppen) {
  knop.addEventListener("click", () => kiesHouding(knop.dataset.pose));
}
$("view").addEventListener("click", () => handTekening?.draaiBeeld());

// Probeer de hand in drie dimensies, gebruik anders een platte tekening
async function laadHandTekening() {
  const vak = $("render");
  let fout3D;

  try {
    const { maakRobothand } = await import("./robothand.mjs");
    handTekening = maakRobothand(vak);
    return;
  } catch (fout) {
    fout3D = fout;
  }

  try {
    const { maakCanvasHand } = await import("./canvas-hand.mjs");
    handTekening = maakCanvasHand(vak);
    vak.dataset.renderer = "canvas";
  } catch (fout) {
    $("render-error").hidden = false;
    $("view").disabled = true;
    console.warn("Robothand tekenen mislukt", fout3D, fout);
  }
}

laadHandTekening();

function stopCameraBeeld() {
  stopStream(stream);
  stream = null;
  video.srcObject = null;
  feed.dataset.active = "false";
  if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function gaNaarDemo(tekst) {
  ++cameraSessie;
  stand = "demo";
  stopCameraBeeld();
  cameraKnop.textContent = "Camera starten";
  demoKnop.disabled = false;
  kiesHouding("open");
  if (tekst) toonStatus("Demostand", "off", tekst);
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
  if (stand !== "demo") {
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
  // Controleer of deze startpoging nog geldig is na het wachten
  const id = ++cameraSessie;
  stand = "starting";
  cameraKnop.textContent = "Annuleren";
  werkKnoppenBij();
  toonStatus(
    "Camera starten",
    "waiting",
    "Geef je browser toestemming om de camera te gebruiken.",
  );
  try {
    const beeld = await vraagCamera();
    if (id !== cameraSessie) {
      stopStream(beeld);
      return;
    }
    stream = beeld;
    for (const track of stream.getTracks())
      track.addEventListener(
        "ended",
        () => {
          if (id === cameraSessie)
            gaNaarDemo(
              "De camera is gestopt. Start hem opnieuw als je verder wilt.",
            );
        },
        { once: true },
      );
    video.srcObject = stream;
    await video.play();
    if (id !== cameraSessie) return;
    feed.dataset.active = "true";
    toonStatus(
      "Handherkenning laden",
      "waiting",
      "De handherkenning wordt geladen. Je video blijft op dit apparaat.",
    );
    handModel = await laadHerkenning();
    if (id !== cameraSessie) return;
    stand = "camera";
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
    if (id === cameraSessie) {
      console.warn("Camera starten mislukt", err);
      gaNaarDemo(cameraFout(err));
    }
  }
}
cameraKnop.addEventListener("click", startCameraBeeld);
demoKnop.addEventListener("click", () => gaNaarDemo());
window.addEventListener("pagehide", () => {
  ++cameraSessie;
  stand = "demo";
  stopCameraBeeld();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) gaNaarDemo();
});
function meetCamerabeeld(nu) {
  // Lees ieder nieuw camerabeeld maar één keer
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

// Elke servo heeft tijd nodig om naar de nieuwe stand te bewegen
function werkHandBij(nu) {
  const verstrekenTijd = Math.min(60, nu - vorigBeeld);
  vorigBeeld = nu;

  if (stand === "camera") {
    try {
      meetCamerabeeld(nu);
    } catch (fout) {
      console.warn("Handherkenning mislukt", fout);
      gaNaarDemo("De handherkenning is gestopt. Start de camera opnieuw.");
    }
  }

  beweegServos(servoStanden, servoDoelen, verstrekenTijd);
  const houding = houdingVanServos(servoStanden);
  handTekening?.update(houding);

  for (let i = 0; i < schuifjes.length; i++) {
    const { input, output } = schuifjes[i];
    if (stand === "demo") {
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
