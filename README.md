# Dart Zähler

Eine installierbare, offline nutzbare Dart-PWA. Spieler, Einstellungen und Spielverlauf werden lokal auf dem Gerät gespeichert.

## Funktionen

- X01 mit 301, 501, 701 oder 901 Punkten, Double Out und Bust-Prüfung
- Cricket mit 20 bis 15 und Bull, Markierungen, Punkten und Siegerermittlung
- Spieler verwalten, Statistiken und Spielverlauf
- Undo für einzelne Darts und abgeschlossene Aufnahmen
- Dunkles und helles Theme

## Starten

Die Dateien über einen Webserver mit HTTPS oder lokal über `localhost` bereitstellen. Ein Doppelklick auf `index.html` reicht für Offline-/Installationsfunktionen nicht aus.

Auf iPhone oder iPad die Seite in Safari öffnen, auf „Teilen“ tippen und „Zum Home-Bildschirm“ auswählen. Danach startet die App im Vollbild und kann nach dem ersten Laden offline verwendet werden.

## Lokal testen

```sh
python3 -m http.server 8123
```

Anschließend `http://localhost:8123` im Browser öffnen.