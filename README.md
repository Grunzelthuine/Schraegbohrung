# Schrägbohrung

Web-App (PWA) zum Ausrichten der Bohrmaschine bei schrägen Durchbrüchen.

1. **Planung:** Wanddicke + Versatz des Austritts (oder Winkel / Bezugskante) eingeben → Winkel, Bohrweg, Neigungsrichtung.
2. **Ausrichten:** Handy flach an die Wand → kalibrieren → in den Halter → Punkt in den grünen Kreis bringen (optional mit Ton).
3. **Abgerutscht:** tatsächlichen Versatz des Ansatzes eingeben → neuer Winkel zum selben Zielpunkt.
4. **Einstellungen:** Montageart, Toleranz, Achs-Kalibrierung (Bohrer im Loch um die eigene Achse drehen), Sensor-Test.

`?demo=1` simuliert Sensoren am Desktop. Version in `sw.js` und `index.html` bei Änderungen erhöhen.

`halter/` – parametrischer OpenSCAD-Handyhalter (Klemmring für den Spannhals).
