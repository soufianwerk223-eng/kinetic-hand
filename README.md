# Robot Hand

Een simulatie van een Arduino-hand met trekdraden. Bedien de hand met je webcam, de schuifjes of de voorbeeldhoudingen.

## Zelf starten

Open deze map in VS Code. Je hebt Node.js 20 of hoger en internet nodig om de bestanden de eerste keer op te halen.

```sh
npm install
npm run bouwen
npm start
```

Open [localhost:8000](http://localhost:8000). Kies **Camera starten** en geef je browser toestemming. Gebruik Chrome of Edge met WebGL aan. Met de demostand kun je ook zonder WebGL de vingers bewegen.

## Wat kan deze hand wel en niet?

- Er zijn vijf servo's, één per vinger. Eén trekdraad sluit de gewrichten van die vinger samen. Als de draad wordt gevierd, veert de vinger weer open.
- De pols staat vast. De vingers kunnen niet zijwaarts bewegen en de gewrichten zijn niet los van elkaar te bedienen.
- Elke servo heeft een open en een dichte stand. Een beweging duurt even. Met de webcam worden kleine schommelingen genegeerd. Als je hand langer dan 280 ms uit beeld is, begint de robothand te openen.
- De hoeken en snelheden zijn voorbeeldwaarden. Dit programma modelleert geen gripkracht, voorwerpen, stroomverbruik of echte terugkoppeling. Er is geen Arduino aangesloten.

## Hoe loopt een beweging door de code?

1. MediaPipe geeft 21 meetpunten van je hand door.
2. De code maakt daar één getal per vinger van: hoeveel je die wilt sluiten.
3. De simulatie rekent dat getal om naar een servohoek en beweegt daar stap voor stap naartoe.
4. De robothand volgt de nagebootste servo's. Bij de schuifjes zie je hun huidige hoek.

## Waar staat wat?

- `app/` rekent camerametingen om naar vingerbewegingen en servohoeken.
- `resources/` bevat de pagina en de opmaak.
- `public/` bevat de code voor de knoppen, de webcam en de hand op het scherm.
- `scripts/` bouwt de site en start de lokale server.
- `tests/` controleert de berekeningen en de invoer.

| Bestand | Wat doet het? |
| --- | --- |
| `resources/views/index.html` | De pagina met de knoppen en de tekst. |
| `resources/css/style.css` | De opmaak van de pagina. |
| `public/js/bediening.mjs` | Verbindt de knoppen, de camera en de robothand. |
| `public/js/camera.mjs` | Start de webcam en laadt MediaPipe. |
| `public/js/camerapunten.mjs` | Tekent de meetpunten over het camerabeeld. |
| `app/vingers.mjs` | Rekent de meetpunten om naar de stand van je vingers. |
| `app/invoer.mjs` | Vangt onderbrekingen van de webcam op. |
| `app/servos.mjs` | Bevat de vijf servohoeken, hun grenzen en bewegingssnelheden. |
| `public/js/robothand.mjs` | Tekent het 3D-model. |
| `public/js/canvas-hand.mjs` | Tekent een vervangende hand als 3D niet werkt. |
| `tests/vingers.test.mjs` | Controleert vingerstanden, bewegingen en wegvallend beeld. |

Draai `npm test` om de tests uit te voeren. Na een wijziging in de broncode draai je `npm run bouwen` opnieuw en vernieuw je de pagina.

## Bronnen en privacy

De handherkenning is gebaseerd op het bestaande [MediaPipe Hand Landmarker-model van Google](https://github.com/google-ai-edge/mediapipe). `npm run bouwen` haalt het officiële model op en controleert of het bestand klopt. De site gebruikt ook [Three.js](https://github.com/mrdoob/three.js). De eigen websitecode is met AI-hulp gemaakt.

Voor de werking van de servo en trekdraad: [Arduino Servo](https://docs.arduino.cc/learn/electronics/servo-motors/) en [Yale OpenHand](https://www.eng.yale.edu/grablab/openhand/). De simulatie bootst geen specifiek bestaand model na.

De site vraagt alleen om je camera, niet om je microfoon. De beelden worden niet opgeslagen of verstuurd.

## Volgende stap

Dit project bedient alleen de hand op het scherm. Mijn volgende stap is een fysieke robotarm bouwen en testen of ik die met dezelfde handbewegingen kan besturen.
