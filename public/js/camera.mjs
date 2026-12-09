let herkenning;

// Start één keer met laden, probeer opnieuw als het laden mislukt
export function laadHerkenning() {
  if (!herkenning) {
    herkenning = maakHandModel().catch((fout) => {
      herkenning = null;
      throw fout;
    });
  }
  return herkenning;
}

async function maakHandModel() {
  const { HandLandmarker, FilesetResolver } = await import("../vendor/vision_bundle.mjs");
  const wasmPad = new URL("../vendor/wasm", import.meta.url).href;
  const modelPad = new URL("../vendor/hand_landmarker.task", import.meta.url).href;
  const bestanden = await FilesetResolver.forVisionTasks(wasmPad);

  return HandLandmarker.createFromOptions(bestanden, {
    baseOptions: { modelAssetPath: modelPad, delegate: "CPU" },
    runningMode: "VIDEO",
    numHands: 1,
    minHandDetectionConfidence: 0.56,
    minHandPresenceConfidence: 0.54,
    minTrackingConfidence: 0.56,
  });
}

export function vraagCamera() {
  return navigator.mediaDevices.getUserMedia({
    video: {
      width: { ideal: 640 },
      height: { ideal: 480 },
      facingMode: { ideal: "user" },
    },
    audio: false,
  });
}

export function stopStream(stream) {
  if (!stream) return;
  for (const track of stream.getTracks()) track.stop();
}
