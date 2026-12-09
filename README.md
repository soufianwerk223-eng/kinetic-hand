# Kinetic Hand

Beweeg je hand voor je webcam en de robothand op het scherm beweegt mee. Zonder camera kun je de hand bedienen met schuifjes of een van de voorbeeldhoudingen kiezen.

## Zelf starten

Open deze map in VS Code. Je hebt Node.js 20 of hoger en internet nodig om de bestanden de eerste keer op te halen.

```sh
npm install
npm run bouwen
npm start
```

Open [localhost:8000](http://localhost:8000). Kies **Camera starten** en geef je browser toestemming. Gebruik Chrome of Edge met WebGL aan. Met de demostand kun je ook zonder WebGL de vingers bewegen.

## Waar staat wat?

`site/index.html`: De tekst, knoppen en indeling.

`site/style.css`: De kleuren, afstanden en mobiele weergave.

`site/js/bediening.mjs`: De webcam, het camerabeeld en de knoppen.

`site/js/vingers.mjs`: Berekent hoe ver je vingers buigen.

`site/js/robothand.mjs`: Tekent de hand met Three.js.

`site/js/canvas-hand.mjs`: Tekent de hand voor browsers zonder WebGL.

Draai `npm test` om de berekening van de vingerstanden te controleren.

## Bronnen en privacy

De handherkenning is gebaseerd op het bestaande [MediaPipe Hand Landmarker-model van Google](https://github.com/google-ai-edge/mediapipe). `npm run bouwen` haalt het officiële model op en controleert of het bestand klopt. De site gebruikt ook [Three.js](https://github.com/mrdoob/three). De eigen websitecode is met AI-hulp gemaakt.

De site vraagt alleen om je camera, niet om je microfoon. De beelden worden niet opgeslagen of verstuurd.

## Volgende stap

Dit project bedient alleen de hand op het scherm. Mijn volgende stap is een fysieke robotarm bouwen en testen of ik die met dezelfde handbewegingen kan besturen.

