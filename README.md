# Robot Hand

Robot Hand is een simulatie van een Arduino-hand met trekdraden. Buig je vingers voor de webcam en je ziet de vingers van de robothand meebewegen.

Het kan ook zonder camera. Gebruik de schuifjes om zelf de vingers te bewegen of kies een van de voorbeeldhoudingen.

## Zelf starten

Open de projectmap in VS Code. Je hebt Node.js 20 of hoger nodig en de eerste keer een internetverbinding om de bestanden op te halen.

```sh
npm install
npm run bouwen
npm start
```

Open [localhost:8000](http://localhost:8000) in Chrome of Edge met WebGL ingeschakeld. Klik op **Camera starten** en geef de browser toegang tot je webcam.

Werkt WebGL niet? In de demostand kun je de vingers alsnog bewegen.

## Hoe bewegen de vingers?

De hand heeft vijf servo's. Elke servo trekt aan één draad, waardoor de gewrichten van die vinger samen buigen. Zodra de draad weer losser komt te staan, veert de vinger open.

De pols staat vast. De vingers kunnen niet zijwaarts bewegen en je kunt de gewrichten van een vinger niet apart bedienen.

Elke servo heeft een stand voor een open en een gesloten vinger. Het kost even tijd om van de ene stand naar de andere te bewegen.

Bij de bediening met de webcam negeert de simulatie kleine schommelingen. Blijft je hand langer dan 280 ms buiten beeld, dan begint de robothand zich te openen.

## Wat simuleer ik?

De hoeken en snelheden zijn voorbeeldwaarden. Er is geen Arduino aangesloten.

De simulatie berekent geen grijpkracht of stroomverbruik en houdt geen rekening met voorwerpen die de hand zou kunnen vastpakken. Ook krijgt de hand geen terugkoppeling van echte sensoren.

## Van camerabeeld naar beweging

MediaPipe geeft 21 meetpunten van je hand door. Aan de hand van die punten berekent de code voor elke vinger hoe ver die dicht moet.

Daar hoort een servohoek bij. De nagebootste servo beweegt in kleine stappen naar die hoek en de vinger op het scherm volgt de beweging.

Naast elk schuifje zie je de huidige servohoek.

## Waar staat wat?

| Map | Inhoud |
| --- | --- |
| `app/` | Berekeningen voor de vingerstanden en servohoeken op basis van camerametingen |
| `resources/` | De pagina en de opmaak |
| `public/` | De bediening, de webcam en de robothand op het scherm |
| `scripts/` | Scripts om de site te bouwen en de lokale server te starten |
| `tests/` | Tests voor de berekeningen en de invoer |

| Bestand | Wat doet het? |
| --- | --- |
| `resources/views/index.html` | Bevat de knoppen en teksten op de pagina. |
| `resources/css/style.css` | Bepaalt de opmaak van de pagina. |
| `public/js/bediening.mjs` | Koppelt de knoppen en de camera aan de robothand. |
| `public/js/camera.mjs` | Start de webcam en laadt MediaPipe. |
| `public/js/camerapunten.mjs` | Tekent de meetpunten over het camerabeeld. |
| `app/vingers.mjs` | Berekent de stand van je vingers aan de hand van de meetpunten. |
| `app/invoer.mjs` | Vangt onderbrekingen in het camerabeeld op. |
| `app/servos.mjs` | Houdt de vijf servohoeken bij en bepaalt hoe ver en hoe snel de servo's bewegen. |
| `public/js/robothand.mjs` | Tekent het 3D-model van de hand. |
| `public/js/canvas-hand.mjs` | Tekent een vervangende hand als 3D niet werkt. |
| `tests/vingers.test.mjs` | Test de vingerstanden en bewegingen, ook als het camerabeeld wegvalt. |

Met `npm test` voer je de tests uit.

Heb je de broncode aangepast? Voer dan opnieuw `npm run bouwen` uit en vernieuw de pagina.

## Bronnen en privacy

Voor de handherkenning gebruik ik het [MediaPipe Hand Landmarker-model van Google](https://github.com/google-ai-edge/mediapipe). Het commando `npm run bouwen` haalt het officiële model op en controleert of het bestand klopt.

De site gebruikt ook [Three.js](https://github.com/mrdoob/three.js). Bij het schrijven van de websitecode heb ik AI gebruikt.

Voor de werking van de servo's en trekdraden heb ik gekeken naar [Arduino Servo](https://docs.arduino.cc/learn/electronics/servo-motors/) en [Yale OpenHand](https://www.eng.yale.edu/grablab/openhand/). De simulatie is geen kopie van een specifiek model.

De site vraagt alleen toegang tot je camera. Je microfoon blijft uit. De camerabeelden worden nergens opgeslagen of naartoe gestuurd.

## Volgende stap

Voorlopig beweegt alleen de hand op het scherm. Ik wil een fysieke robotarm bouwen en testen of ik die met dezelfde handbewegingen kan besturen.
