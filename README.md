# Amperpfoten App

Die App von [Amperpfoten Olching](https://amperpfoten.de), dem Gassi-Service an der Amper. Für iPhone und Android.

## Was die App kann

- Anmelden mit E-Mail-Adresse und Code, ohne Passwort
- Termine sehen und bis 24 Stunden vorher absagen
- Termin buchen: Angebot, Tag, Uhrzeit, Angaben
- 10er-Karte: wie viele Runden noch übrig sind
- Fotos und Notizen von den Runden
- Mitteilungen aufs Handy ein- und ausschalten
- Zugang löschen

Dazu kommt ein eigener Bereich für den Inhaber („Mein Tag“): die Runden von heute und morgen, den Haltern mit einem Tipp Bescheid geben, Fotos schicken und die Buchungen der letzten 30 Tage mit den Summen.

## Aufbau

- `App.tsx`: Rahmen, Reiterleiste, wer sieht was
- `src/screens/`: die Seiten (Anmelden, Termine, Buchen, Runden, Mehr, Heute)
- `src/api/`: `server.ts` spricht mit amperpfoten.de, `beispiel.ts` liefert Beispieldaten, `index.ts` wählt aus
- `src/typen.ts`: alle Datenformen
- `src/ui.tsx`, `src/theme.ts`: Bausteine und Farben
- `src/mitteilungen.ts`, `src/sitzung.tsx`: Mitteilungen und Anmeldung
- `src/einstellungen.ts`: welche Fassung gebaut wird (`vorschau`, `test` oder `echt`)

Gebaut mit Expo SDK 58 (React Native 0.88).

## Starten und prüfen

```bash
npm install
npx expo start            # Entwicklung
npx tsc --noEmit          # Code prüfen
```

Alle Namen und Daten in `src/api/beispiel.ts` sind erfunden.
