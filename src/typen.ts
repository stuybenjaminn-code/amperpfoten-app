// Die Felder heißen wie in den Antworten von termin.php und konto.php.

export type Leistung = 'gruppe' | 'einzel30' | 'einzel60' | 'kennenlernen';

export const LEISTUNGEN: { id: Leistung; name: string; dauer: string; preis: string; hinweis: string }[] = [
  { id: 'gruppe', name: 'Gruppen-Gassi', dauer: '2 Stunden', preis: '18,50 €', hinweis: 'Gruppenrunden starten um 9, 11, 13, 15, 17 und 19 Uhr und dauern 2 Stunden.' },
  { id: 'einzel30', name: 'Einzel-Gassi', dauer: '30 Minuten', preis: '15 €', hinweis: '30 Minuten Gassi, plus Abholen und Zurückbringen.' },
  { id: 'einzel60', name: 'Einzel-Gassi', dauer: '60 Minuten', preis: '30 €', hinweis: '60 Minuten Gassi, plus Abholen und Zurückbringen.' },
  { id: 'kennenlernen', name: 'Kennenlernrunde', dauer: 'ca. 1 Stunde', preis: 'kostenlos', hinweis: 'Wir drehen zusammen eine Kennenlern-Gassi-Runde von etwa einer Stunde.' },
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
  // Seit 1.2.0, nur bei Online-Buchungen (quelle 'web'):
  /** Leistung als Kennung, für die freien Zeiten beim Verschieben */
  art?: Leistung;
  /** Wo der Hund abgeholt wird */
  adresse?: string;
  /** Die Abholadresse lässt sich noch ändern (bis 2 Stunden vorher). */
  adresseAenderbar?: boolean;
  /** Verschieben lässt sich noch anfragen (bis 24 Stunden vorher). */
  verschiebbar?: boolean;
  /** Offene Änderungsanfrage, über die Benny noch nicht entschieden hat */
  wunsch?: { datum: string; zeit: string; adresse: string; neueZeit: boolean; neueAdresse: boolean } | null;
};

/** Eine gespeicherte Abholadresse. nah: direkt buchbar (sonst wird es eine Anfrage). */
export type Adresse = { id: string; name: string; adresse: string; nah: boolean };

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
  /** Gespeicherte Abholadressen (seit 1.2.0, fehlt bei älteren Server-Ständen) */
  adressen?: Adresse[];
  /** So viele Stunden vorher geht Verschieben noch */
  verschiebenStd?: number;
  adressenMax?: number;
  // Seit 1.3.0 (fehlt bei älteren Server-Ständen):
  kontakt?: Kontakt;
  zahlarten?: Zahlarten;
  /** Der Steckbrief lässt sich ausfüllen. */
  steckbrief?: boolean;
  profil?: Record<string, string> | null;
};

/** Eine bei Stripe hinterlegte Karte. Hier steht nur, was man zum Wiedererkennen braucht. */
export type HinterlegteKarte = { id: string; name: string; endung: string; ablauf: string; abgelaufen: boolean; standard: boolean };
/** an: Hinterlegen ist auf dem Server eingerichtet. */
export type Zahlarten = { an: boolean; karten: HinterlegteKarte[] };
/** mailNeu: Diese neue Adresse wartet noch auf den Code. */
export type Kontakt = { name: string; telefon: string; hund?: string; mailNeu?: string };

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
  /** Nummer der Online-Buchung. Nur dann kann Benny den Termin hier absagen (seit 1.3.0). */
  buchung?: string;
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

// Kassenbuch in der App (seit 1.4.0). Stand der letzten Übertragung aus dem Kassenbuch, dazu neue Online-Buchungen und was in der App eingetragen wurde.
/** offen = Termin vorbei und nicht bezahlt (im Kassenbuch „Fällig“), geplant = kommt noch und ist nicht bezahlt */
export type KbZustand = 'bezahlt' | 'offen' | 'geplant' | 'karte' | 'frei';
export type KbEintrag = {
  id: string; datum: string; zeit: string; leistung: string; hund: string; wer: string; betrag: number; zustand: KbZustand;
  zahlart: string; bezahltAm: string;
  /** online: online gebucht, noch nicht im Kassenbuch. app: in der App eingetragen oder abgehakt, noch unterwegs ins Kassenbuch. */
  neu?: 'online' | 'app';
};
export type KbAusgabe = { id: string; datum: string; text: string; kategorie: string; betrag: number; neu?: 'app' };
/** Vorlage zum schnellen Eintragen: Kunde und Hund mit dem letzten Preis je Leistung. karte = Runden auf der 10er-Karte übrig. */
export type KbKunde = { ref: string; wer: string; hund: string; preise: Record<string, number>; karte: number };
export type KbLeistung = { key: string; name: string; preis: number };
export type KbAnsicht = {
  /** Zeitpunkt der letzten Übertragung aus dem Kassenbuch. Leer: noch nie übertragen. */
  stand: string;
  monat: { monat: string; ein: number; aus: number; gewinn: number };
  faellig: number; offen: number;
  eintraege: KbEintrag[]; ausgaben: KbAusgabe[]; kunden: KbKunde[]; leistungen: KbLeistung[]; kategorien: string[]; zahlarten: string[];
  /** So viele Einträge aus der App hat das Kassenbuch noch nicht übernommen. */
  unterwegs: number;
  tage: number;
  /** Adresse des Kassenbuchs im Browser */
  link?: string;
};
export type KbNeu =
  | { art: 'bezahlt'; doc: string; zahlart: string }
  | { art: 'termin'; wie?: string; kunde?: string; hund?: string; leistung: string; datum: string; uhrzeit?: string; betrag?: string; karte?: boolean; bezahlt?: boolean; zahlart: string }
  | { art: 'ausgabe'; datum: string; betrag: string; kategorie: string; text: string; zahlart: string };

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
  /** Abholadresse anlegen (ohne id), ändern oder mit weg löschen. Antwort mit der neuen Liste. */
  adresseSpeichern(a: { id?: string; name?: string; adresse?: string; weg?: boolean }): Promise<Antwort & { adressen?: Adresse[] }>;
  /** Abholadresse eines gebuchten Termins ändern. anfrage: weite Anfahrt, Benny muss erst zusagen. */
  abholungAendern(id: string, adresse: string): Promise<Antwort & { anfrage?: boolean }>;
  /** Verschieben anfragen (Benny nimmt an oder lehnt ab). */
  verschieben(id: string, datum: string, uhrzeit: string, adresse?: string): Promise<Antwort>;
  /** Offene Änderungsanfrage zurückziehen */
  zurueckziehen(id: string): Promise<Antwort>;
  /** was = Angebot.id oder 'offen'. Antwort mit dem Link zur Bezahlseite von Stripe. */
  /** was = 'offen' (alles auf einmal), 'termin' (ein Termin, dann mit dessen id) oder ein Angebot wie 'karte10' */
  /** karte: mit dieser hinterlegten Karte direkt bezahlen. bezahlt: schon durch. url: Bezahlseite oder Bestätigung bei der Bank. */
  bezahlen(was: string, termin?: string, karte?: string): Promise<Antwort & { url?: string; bezahlt?: boolean }>;
  // Meine Daten, Steckbrief, Zahlungsarten (seit 1.3.0)
  kontaktSpeichern(name: string, telefon: string): Promise<Antwort>;
  /** Schickt einen Code an die neue Adresse. passwort nur, wenn eins festgelegt ist. */
  mailNeu(neu: string, passwort?: string): Promise<Antwort>;
  mailBestaetigen(code: string): Promise<Antwort>;
  mailAbbrechen(): Promise<Antwort>;
  steckbriefSpeichern(felder: Record<string, string>): Promise<Antwort>;
  /** Antwort mit dem Link zur Seite von Stripe. Es wird nichts abgebucht. */
  karteHinterlegen(): Promise<Antwort & { url?: string }>;
  karteLoeschen(id: string): Promise<Antwort>;
  karteStandard(id: string): Promise<Antwort>;
  /** Nur Benny: Online-Buchung absagen. Der Kunde bekommt immer die Absage-Mail. */
  terminAbsagen(buchung: string): Promise<Antwort>;
  mitteilungenAnmelden(geraet: string | null, an: boolean): Promise<Antwort>;
  zugangLoeschen(): Promise<Antwort>;
  abmelden(): Promise<Antwort>;
  meinTag(): Promise<MeinTag>;
  rundeMelden(id: string, stand: RundenStand): Promise<Antwort>;
  /** hundId = RundenHund.id */
  fotoSenden(rundeId: string, hundId: string, datei: string): Promise<Antwort>;
  /** Nur Benny: Kassenbuch in der App (seit 1.4.0) */
  kassenbuch(): Promise<KbAnsicht>;
  kbNeu(e: KbNeu): Promise<Antwort>;
}
