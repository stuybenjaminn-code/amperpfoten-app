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
/** karte: Bezahlen mit Karte ist auf dem Server eingerichtet (dann gibt es „Gleich mit Karte zahlen“ beim Buchen). */
export type FreieZeiten = { tage: FreierTag[]; mehr: boolean; naechster?: string; karte?: boolean };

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
  /** false: online gebucht und vom Kassenbuch noch nicht bestätigt (Betrag kann sich noch ändern). */
  sicher?: boolean;
};

export type Karte = { hund?: string; gekauft: number; genutzt: number };

export type Bild = { id: string; datum: string; art: 'foto' | 'tracker' | 'notiz'; text?: string; adresse?: string };

/** Bezahlen mit Karte. Kommt vom Server, die Preise stehen nur dort. */
export type Angebot = { id: string; name: string; betrag: number; hinweis?: string };
export type KartenZahlung = { datum: string; name: string; betrag: number; eingetragen: boolean };
export type Zahlen = {
  /** false: Bezahlen mit Karte ist auf dem Server nicht eingerichtet. */
  an: boolean;
  /** Einzelne Termine lassen sich bezahlen (vorab oder nachträglich). */
  termine?: boolean;
  angebote: Angebot[];
  bezahlt: KartenZahlung[];
  /** Eine 10er-Karte ist bezahlt, steht aber noch nicht im Kassenbuch. */
  karteNeu: boolean;
};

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
  /** Fehlt bei älteren Server-Ständen und im Test-Zugang: dann gibt es kein Bezahlen in der App. */
  zahlen?: Zahlen;
  /** Ist dieses Handy für Mitteilungen angemeldet? */
  mitteilungen?: boolean;
  /** Ist ein Passwort festgelegt? Fehlt bei älteren Server-Ständen. */
  passwort?: boolean;
  /** Per Code angemeldet (kurz her): Ein neues Passwort geht ohne das alte. */
  pwOhneAlt?: boolean;
  /** Mindestlänge für ein Passwort */
  pwMin?: number;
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
  /** Gleich nach dem Buchen mit Karte zahlen (Bezahlseite von Stripe). Nicht bei 10er-Karte und Kennenlernrunde. */
  gleichZahlen?: boolean;
  nachricht: string;
  /** Zeitpunkt, an dem das Formular geöffnet wurde (Schutz gegen Automaten, wie auf der Webseite). */
  geoeffnet: number;
};

export type Antwort = { ok: boolean; text: string };

export type Rolle = 'kunde' | 'inhaber';
export type Anmeldung = Antwort & { schluessel?: string; rolle?: Rolle; passwort?: boolean };

// Bennys Bereich
export type RundenStand = 'geplant' | 'unterwegs' | 'beendet';
export type RundenHund = {
  /** Kennung des Hundes in dieser Runde (zwei Hunde können gleich heißen). */
  id: string;
  hund: string;
  halter: string;
  /** Leer, wenn der Server sie nicht kennt (Termin aus dem Kassenbuch ohne Online-Buchung). */
  adresse: string;
  telefon?: string;
  hinweis?: string;
  /** Heute wurde schon ein Foto geschickt. */
  foto?: boolean;
  /** false: Der Halter steht noch nicht im Kundenbereich, ein Foto kann nirgends hin. */
  fotoGeht?: boolean;
  /** Der Halter hat die App und bekommt Mitteilungen. */
  app?: boolean;
};
export type Runde = { id: string; datum: string; zeit: string; leistung: string; stand: RundenStand; hunde: RundenHund[] };

/** Eine Buchung aus dem Kassenbuch, so wie Benny sie in den letzten 30 Tagen sieht. */
export type MonatsZeile = { datum: string; zeit: string; leistung: string; wer: string; betrag: number; zustand: Zustand };
export type Monat = { tage: number; von: string; stand: string; eingenommen: number; offen: number; zeilen: MonatsZeile[] };
export type MeinTag = {
  runden: Runde[];
  /** null: Das Kassenbuch hat die letzten 30 Tage noch nicht übertragen. */
  monat: Monat | null;
  /** Adresse des Kassenbuchs. Kommt vom Server und nur für Benny. */
  kassenbuch?: string;
};

export interface Api {
  freieZeiten(leistung: Leistung, von?: string): Promise<FreieZeiten>;
  /** url: Bezahlseite von Stripe, wenn gleich mit Karte gezahlt werden soll. Der Termin ist dann schon gebucht. */
  buchen(b: Buchung): Promise<Antwort & { url?: string }>;
  codeAnfordern(email: string): Promise<Antwort>;
  anmelden(email: string, code: string): Promise<Anmeldung>;
  pwAnmelden(email: string, passwort: string): Promise<Anmeldung>;
  /** Passwort festlegen oder ändern. alt nur, wenn schon eins da ist und die Anmeldung per Code länger her ist. */
  passwortSetzen(neu: string, alt?: string): Promise<Antwort>;
  daten(): Promise<KontoDaten>;
  absagen(id: string): Promise<Antwort>;
  /** was = Angebot.id oder 'offen'. Antwort mit dem Link zur Bezahlseite von Stripe. */
  /** was = 'offen' (alles auf einmal), 'termin' (ein Termin, dann mit dessen id) oder ein Angebot wie 'karte10' */
  bezahlen(was: string, termin?: string): Promise<Antwort & { url?: string }>;
  mitteilungenAnmelden(geraet: string | null, an: boolean): Promise<Antwort>;
  zugangLoeschen(): Promise<Antwort>;
  abmelden(): Promise<Antwort>;
  meinTag(): Promise<MeinTag>;
  rundeMelden(id: string, stand: RundenStand): Promise<Antwort>;
  /** hundId = RundenHund.id */
  fotoSenden(rundeId: string, hundId: string, datei: string): Promise<Antwort>;
}
