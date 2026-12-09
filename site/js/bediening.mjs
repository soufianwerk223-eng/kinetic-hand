import {
  vingerNamen,
  verbindingen,
  houdingen,
  leesHand,
  maakHouding,
  vingerBuiging,
} from "./vingers.mjs";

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
  loading = null,
  stream = null,
  session = 0,
  gespiegeld = false,
  kandidaatSpiegel = null,
  spiegelMetingen = 0;
let laatstGezien = -Infinity,
  laatstGemeten = 0,
  vorigeVideoTijd = -1,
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

async function laadHerkenning() {
  if (handModel) return handModel;
  if (!loading)
    loading = (async () => {
      const { HandLandmarker, FilesetResolver } = await import(
        "../vendor/vision_bundle.mjs"
      );
      const fileset = await FilesetResolver.forVisionTasks(
        new URL("../vendor/wasm", import.meta.url).href,
      );
      handModel = await HandLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: new URL(
            "../vendor/hand_landmarker.task",
            import.meta.url,
          ).href,
          delegate: "CPU",
        },
        runningMode: "VIDEO",
        numHands: 1,
        minHandDetectionConfidence: 0.56,
        minHandPresenceConfidence: 0.54,
        minTrackingConfidence: 0.56,
      });
      return handModel;
    })().catch((err) => {
      loading = null;
      throw err;
    });
  return loading;
}
function stopCameraBeeld() {
  if (stream) for (const track of stream.getTracks()) track.stop();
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
    const received = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        facingMode: { ideal: "user" },
      },
      audio: false,
    });
    if (id !== session) {
      received.getTracks().forEach((t) => t.stop());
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
    await laadHerkenning();
    if (id !== session) return;
    mode = "camera";
    laatstGezien = -Infinity;
    laatstGemeten = 0;
    vorigeVideoTijd = -1;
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
function draw(points) {
  if (!ctx) return;
  const w = feed.clientWidth,
    h = feed.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (
    canvas.width !== Math.round(w * dpr) ||
    canvas.height !== Math.round(h * dpr)
  ) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (!points || !video.videoWidth || !w || !h) return;
  const s = Math.min(w / video.videoWidth, h / video.videoHeight);
  const vw = video.videoWidth * s,
    vh = video.videoHeight * s,
    ox = (w - vw) / 2,
    oy = (h - vh) / 2;
  const px = (i) => [ox + points[i].x * vw, oy + points[i].y * vh];
  ctx.strokeStyle = "#e2f590";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const [a, b] of verbindingen) {
    ctx.moveTo(...px(a));
    ctx.lineTo(...px(b));
  }
  ctx.stroke();
  ctx.fillStyle = "#f0ffb3";
  for (let i = 0; i < points.length; i++) {
    const [x, y] = px(i);
    ctx.beginPath();
    ctx.arc(x, y, i % 4 === 0 ? 2.45 : 1.75, 0, Math.PI * 2);
    ctx.fill();
  }
}
function track(now) {
  if (
    !handModel ||
    video.readyState < 2 ||
    video.currentTime === vorigeVideoTijd ||
    now - laatstGemeten < 37
  )
    return;
  laatstGemeten = now;
  vorigeVideoTijd = video.currentTime;
  const result = handModel.detectForVideo(video, now);
  const points = result.landmarks[0];
  const next = leesHand(
    points,
    result.worldLandmarks[0],
    video.videoWidth / video.videoHeight,
  );
  if (next) {
    laatstGezien = now;
    const label = result.handedness?.[0]?.[0]?.categoryName;
    if (label) {
      const f = label.toLowerCase() === "left";
      if (f !== kandidaatSpiegel) {
        kandidaatSpiegel = f;
        spiegelMetingen = 1;
      } else if (++spiegelMetingen >= 3) gespiegeld = f;
    }
    target = next;
    draw(points);
    toonStatus(
      "Hand gevonden",
      "live",
      "Beweeg je vingers langzaam en houd ze in beeld.",
    );
  } else {
    draw(null);
    if (now - laatstGezien > 320) {
      target = maakHouding(houdingen.open);
      toonStatus(
        "Zoekt een hand",
        "waiting",
        "Geen hand gevonden. Houd één hand in beeld.",
      );
    }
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
      track(now);
    } catch (err) {
      console.warn("Handherkenning mislukt", err);
      gaNaarDemo("De handherkenning is gestopt. Start de camera opnieuw.");
    }
  const a = minderBeweging.matches ? 1 : 1 - Math.exp(-dt / 62);
  for (const k of ["roll", "pitch", "yaw"])
    current[k] += (target[k] - current[k]) * a;
  current.fingers.forEach((f, i) =>
    f.forEach((x, j) => (f[j] += (target.fingers[i][j] - x) * a)),
  );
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
