// Die Felder heißen wie in den Antworten von termin.php und konto.php.

export type Leistung = 'gruppe' | 'einzel30' | 'einzel60' | 'kennenlernen';

export const LEISTUNGEN: { id: Leistung; name: string; dauer: string; preis: string; hinweis: string }[] = [
  { id: 'gruppe', name: 'Gruppen-Gassi', dauer: '2 Stunden', preis: '18,50 €', hinweis: 'Gruppenrunden starten um 7, 9, 11, 13, 15, 17 und 19 Uhr und dauern 2 Stunden.' },
  { id: 'einzel30', name: 'Einzel-Gassi', dauer: '30 Minuten', preis: '15 €', hinweis: '30 Minuten Gassi, plus Abholen und Zurückbringen.' },
  { id: 'einzel60', name: 'Einzel-Gassi', dauer: '60 Minuten', preis: '30 €', hinweis: '60 Minuten Gassi, plus Abholen und Zurückbringen.' },
  { id: 'kennenlernen', name: 'Kennenlernrunde', dauer: 'ca. 1 Stunde', preis: 'kostenlos', hinweis: 'Ich komme zu dir, wir lernen uns etwa eine Stunde kennen.' },
];

export type FreieZeit = { zeit: string; plaetze: number };
export type FreierTag = { datum: string; zeiten: FreieZeit[] };
export type FreieZeiten = { tage: FreierTag[]; mehr: boolean; naechster?: string };

export type Zustand = 'offen' | 'bezahlt' | 'karte' | 'frei' | 'abgesagt';

export type Termin = {
  id: string;
  datum: string; // 2026-12-03
  zeit?: string; // 13:00
  leistung: string;
  anzahl: number;
  hund?: string;
  zustand: Zustand;
  betrag: number;
  /** web = online gebucht (absagbar), kb = aus dem Kassenbuch (per WhatsApp ausgemacht) */
  quelle: 'web' | 'kb';
  absagbar: boolean;
};

export type Karte = { hund?: string; gekauft: number; genutzt: number };

export type Bild = { id: string; datum: string; art: 'foto' | 'tracker' | 'notiz'; text?: string; adresse?: string };

export type KontoDaten = {
  name: string;
  mail: string;
  telefon?: string;
  adresse?: string;
  hund?: string;
  heute: string;
  absageStd: number;
  karten: Karte[];
  kommend: Termin[];
  vergangen: Termin[];
  offen: number;
  bilder: Bild[];
  fotoTage: number;
  /** Ist dieses Handy für Mitteilungen angemeldet? */
  mitteilungen?: boolean;
};

export type Buchung = {
  leistung: Leistung;
  datum: string;
  uhrzeit: string;
  name: string;
  hund: string;
  telefon: string;
  email: string;
  adresse: string;
  karte: boolean;
  nachricht: string;
  /** Zeitpunkt, an dem das Formular geöffnet wurde (Schutz gegen Automaten, wie auf der Webseite). */
  geoeffnet: number;
};

export type Antwort = { ok: boolean; text: string };

export type Rolle = 'kunde' | 'inhaber';
export type Anmeldung = Antwort & { schluessel?: string; rolle?: Rolle };

// Bennys Bereich
export type RundenStand = 'geplant' | 'unterwegs' | 'beendet';
export type RundenHund = { hund: string; halter: string; adresse: string; telefon?: string; hinweis?: string; foto?: boolean };
export type Runde = { id: string; datum: string; zeit: string; leistung: string; stand: RundenStand; hunde: RundenHund[] };

export interface Api {
  freieZeiten(leistung: Leistung, von?: string): Promise<FreieZeiten>;
  buchen(b: Buchung): Promise<Antwort>;
  codeAnfordern(email: string): Promise<Antwort>;
  anmelden(email: string, code: string): Promise<Anmeldung>;
  daten(): Promise<KontoDaten>;
  absagen(id: string): Promise<Antwort>;
  mitteilungenAnmelden(geraet: string | null, an: boolean): Promise<Antwort>;
  zugangLoeschen(): Promise<Antwort>;
  abmelden(): Promise<Antwort>;
  runden(): Promise<Runde[]>;
  rundeMelden(id: string, stand: RundenStand): Promise<Antwort>;
  fotoSenden(rundeId: string, hund: string, datei: string): Promise<Antwort>;
}
