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

## Hoe loopt een beweging door de code?

1. De camera geeft een nieuw beeld aan MediaPipe. MediaPipe geeft 21 punten terug.
2. De code meet de buiging van elk gewricht. Een vinger die alleen opzij beweegt, hoort niet te krullen aan de basis.
3. Bij een korte onderbreking houdt de robothand de vorige stand vast. Grote bewegingen volgen sneller dan kleine schommelingen.
4. De robothand op de pagina neemt de nieuwe houding over.

## Waar staat wat?

De namen `app`, `resources`, `public` en `tests` volgen hetzelfde idee als bij Laravel. Deze site heeft geen PHP, database of Laravel nodig.

| Bestand | Wat doet het? |
| --- | --- |
| `resources/views/index.html` | De pagina met de knoppen en de tekst. |
| `resources/css/style.css` | De opmaak van de pagina. |
| `public/js/bediening.mjs` | Verbindt de knoppen, de camera en de robothand. |
| `public/js/camera.mjs` | Start de webcam en laadt MediaPipe. |
| `public/js/camerapunten.mjs` | Tekent de meetpunten over het camerabeeld. |
| `app/vingers.mjs` | Rekent de meetpunten om naar de stand van je vingers en pols. |
| `app/invoer.mjs` | Vangt korte onderbrekingen op en maakt bewegingen vloeiend. |
| `public/js/robothand.mjs` | Tekent het 3D-model. |
| `public/js/canvas-hand.mjs` | Tekent een vervangende hand als 3D niet werkt. |
| `tests/vingers.test.mjs` | Controleert vingerstanden, bewegingen en wegvallend beeld. |

Draai `npm test` om de tests uit te voeren. Na een wijziging in de broncode draai je `npm run bouwen` opnieuw en vernieuw je de pagina.

## Bronnen en privacy

De handherkenning is gebaseerd op het bestaande [MediaPipe Hand Landmarker-model van Google](https://github.com/google-ai-edge/mediapipe). `npm run bouwen` haalt het officiële model op en controleert of het bestand klopt. De site gebruikt ook [Three.js](https://github.com/mrdoob/three). De eigen websitecode is met AI-hulp gemaakt.

De site vraagt alleen om je camera, niet om je microfoon. De beelden worden niet opgeslagen of verstuurd.

## Volgende stap

Dit project bedient alleen de hand op het scherm. Mijn volgende stap is een fysieke robotarm bouwen en testen of ik die met dezelfde handbewegingen kan besturen.

