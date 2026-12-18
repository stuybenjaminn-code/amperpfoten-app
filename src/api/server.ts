// Verbindung zum Server von amperpfoten.de.
//
// termin.php: freie Zeiten und Buchung, so wie die Webseite es benutzt.
// app.php: Anmeldung per Passwort oder Code, Passwort festlegen, Kundendaten, Absagen, Fotos, Handy für Mitteilungen,
// dazu Bennys Bereich „Mein Tag“ (runden, runde, foto). Die genaue Beschreibung liegt beim Projekt der Webseite.

import { SERVER } from '../einstellungen';
import { Adresse, Anmeldung, Antwort, Api, Buchung, FreieZeiten, KbAnsicht, KontoDaten, MeinTag } from '../typen';

let schluessel: string | null = null;
export const setzeSchluessel = (s: string | null) => { schluessel = s; };

// Die Anmeldung der App reist in einer eigenen Kopfzeile mit. Manche Server reichen „Authorization“ nicht an PHP weiter.
const kopf = (): Record<string, string> => (schluessel ? { 'X-Ampf-Schluessel': schluessel } : {});

/** Ein Foto von der Runde. Der Server gibt es nur mit dem Schlüssel heraus. */
export const serverBild = (id: string, klein: boolean) => ({
  uri: `${SERVER}/app.php?bild=${encodeURIComponent(id)}${klein ? '&klein=1' : ''}`,
  headers: kopf(),
});

const KEINE_VERBINDUNG = 'Keine Verbindung. Bitte prüf dein Internet und versuch es noch einmal.';

/** Wird geworfen, wenn der Server die Anmeldung nicht mehr kennt. */
export class NichtAngemeldet extends Error {}

async function holen<T>(pfad: string, daten?: Record<string, string>): Promise<T> {
  let r: Response;
  try {
    r = await fetch(SERVER + pfad, {
      method: daten ? 'POST' : 'GET',
      headers: {
        Accept: 'application/json',
        ...kopf(),
        ...(daten ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
      },
      body: daten ? new URLSearchParams(daten).toString() : undefined,
    });
  } catch {
    throw new Error(KEINE_VERBINDUNG);
  }
  if (r.status === 401) throw new NichtAngemeldet();
  let j: any = null;
  try { j = await r.json(); } catch { /* keine lesbare Antwort */ }
  if (!j) throw new Error('Der Server hat nicht verständlich geantwortet. Bitte versuch es später noch einmal.');
  return j as T;
}

const antwort = async (pfad: string, daten: Record<string, string>): Promise<Antwort> => {
  try {
    const j = await holen<Partial<Antwort>>(pfad, daten);
    return { ok: !!j.ok, text: j.text ?? (j.ok ? '' : 'Das hat nicht geklappt.') };
  } catch (e) {
    if (e instanceof NichtAngemeldet) throw e;
    return { ok: false, text: e instanceof Error ? e.message : KEINE_VERBINDUNG };
  }
};

export const server: Api = {
  // --- gibt es schon (termin.php) ---

  async freieZeiten(leistung, von) {
    const j = await holen<{ ok: boolean; text?: string } & Partial<FreieZeiten>>(
      `/termin.php?aktion=frei&leistung=${encodeURIComponent(leistung)}${von ? '&von=' + encodeURIComponent(von) : ''}&tage=14`,
    );
    if (!j.ok || !j.tage) throw new Error(j.text ?? 'Die freien Zeiten können gerade nicht geladen werden.');
    return { tage: j.tage, mehr: !!j.mehr, naechster: j.naechster || undefined, karte: !!(j as { karte?: boolean }).karte };
  },

  async buchen(b: Buchung) {
    // Dieselben Felder wie das Formular auf der Webseite.
    let j: { ok?: boolean; text?: string; zahl?: { id?: string; k?: string } };
    try {
      j = await holen('/termin.php?aktion=buchen', {
        aktion: 'buchen', leistung: b.leistung, datum: b.datum, uhrzeit: b.uhrzeit,
        name: b.name, hund: b.hund, telefon: b.telefon, email: b.email, adresse: b.adresse,
        ...(b.karte ? { karte: 'on' } : {}),
        ...(b.gleichZahlen && !b.karte ? { zahlart: 'karte' } : {}),
        nachricht: b.nachricht, website: '', t: String(b.geoeffnet), einwilligung: 'on',
      });
    } catch (e) {
      return { ok: false, text: e instanceof Error && e.message ? e.message : KEINE_VERBINDUNG };
    }
    let text = j.text ?? (j.ok ? '' : 'Das hat nicht geklappt.');
    if (!j.ok || !j.zahl?.id || !j.zahl.k) return { ok: !!j.ok, text };
    // Der Termin ist gebucht. Jetzt die Bezahlseite holen. Klappt das nicht, bleibt der Termin bestehen.
    try {
      const z = await holen<{ ok?: boolean; url?: string }>('/zahlen.php?aktion=buchung', { id: j.zahl.id, k: j.zahl.k });
      if (z.ok && typeof z.url === 'string' && /^https:\/\/[a-z0-9.-]+\.stripe\.com\//.test(z.url)) return { ok: true, text, url: z.url };
    } catch { /* unten steht, wie es weitergeht */ }
    text += ' Die Bezahlseite ließ sich gerade nicht öffnen. Du kannst bar beim Termin zahlen oder später hier in der App unter „Termine“ mit Karte.';
    return { ok: true, text };
  },

  // --- app.php ---

  codeAnfordern: (email) => antwort('/app.php?aktion=code', { email }),

  async anmelden(email, code): Promise<Anmeldung> {
    try {
      const j = await holen<Partial<Anmeldung>>('/app.php?aktion=anmelden', { email, code });
      return { ok: !!j.ok, text: j.text ?? '', schluessel: j.schluessel, rolle: j.rolle, passwort: j.passwort };
    } catch (e) {
      return { ok: false, text: e instanceof Error && e.message ? e.message : KEINE_VERBINDUNG };
    }
  },

  async pwAnmelden(email, passwort): Promise<Anmeldung> {
    try {
      const j = await holen<Partial<Anmeldung>>('/app.php?aktion=anmelden', { email, passwort });
      return { ok: !!j.ok, text: j.text ?? '', schluessel: j.schluessel, rolle: j.rolle, passwort: j.passwort };
    } catch (e) {
      return { ok: false, text: e instanceof Error && e.message ? e.message : KEINE_VERBINDUNG };
    }
  },
  passwortSetzen: (neu, alt) => antwort('/app.php?aktion=passwort', alt !== undefined ? { passwort: neu, alt } : { passwort: neu }),

  async daten() {
    const j = await holen<KontoDaten & { ok?: boolean; text?: string }>('/app.php?aktion=daten');
    if (!j.ok) throw new Error(j.text ?? 'Die Daten können gerade nicht geladen werden.');
    return j;
  },
  absagen: (id) => antwort('/app.php?aktion=absagen', { id }),

  // --- Abholadressen und Termine ändern (seit 1.2.0) ---
  async adresseSpeichern(a) {
    const d: Record<string, string> = {};
    if (a.id) d.id = a.id;
    if (a.name !== undefined) d.name = a.name;
    if (a.adresse !== undefined) d.adresse = a.adresse;
    if (a.weg) d.weg = '1';
    try {
      const j = await holen<{ ok?: boolean; text?: string; adressen?: Adresse[] }>('/app.php?aktion=adresse', d);
      return { ok: !!j.ok, text: j.text ?? (j.ok ? '' : 'Das hat nicht geklappt.'), adressen: Array.isArray(j.adressen) ? j.adressen : undefined };
    } catch (e) {
      if (e instanceof NichtAngemeldet) throw e;
      return { ok: false, text: e instanceof Error ? e.message : KEINE_VERBINDUNG };
    }
  },
  async abholungAendern(id, adresse) {
    try {
      const j = await holen<{ ok?: boolean; text?: string; anfrage?: boolean }>('/app.php?aktion=abholung', { id, adresse });
      return { ok: !!j.ok, text: j.text ?? (j.ok ? '' : 'Das hat nicht geklappt.'), anfrage: !!j.anfrage };
    } catch (e) {
      if (e instanceof NichtAngemeldet) throw e;
      return { ok: false, text: e instanceof Error ? e.message : KEINE_VERBINDUNG };
    }
  },
  verschieben: (id, datum, uhrzeit, adresse) => antwort('/app.php?aktion=verschieben', adresse ? { id, datum, uhrzeit, adresse } : { id, datum, uhrzeit }),
  zurueckziehen: (id) => antwort('/app.php?aktion=zurueckziehen', { id }),
  async bezahlen(was, termin, karte) {
    try {
      const d: Record<string, string> = { was };
      if (termin) d.termin = termin;
      if (karte) d.karte = karte;
      const j = await holen<{ ok?: boolean; text?: string; url?: string; bezahlt?: boolean }>('/app.php?aktion=bezahlen', d);
      // Nur eine Adresse von Stripe wird geöffnet.
      const url = typeof j.url === 'string' && /^https:\/\/[a-z0-9.-]+\.stripe\.com\//.test(j.url) ? j.url : undefined;
      // Mit hinterlegter Karte ist die Zahlung oft sofort durch, dann gibt es keinen Link.
      if (karte && j.ok && !url) return { ok: true, text: j.text ?? '', bezahlt: !!j.bezahlt };
      return { ok: !!j.ok && !!url, text: j.text ?? (url ? '' : 'Die Bezahlseite lässt sich gerade nicht öffnen.'), url };
    } catch (e) {
      if (e instanceof NichtAngemeldet) throw e;
      return { ok: false, text: e instanceof Error ? e.message : KEINE_VERBINDUNG };
    }
  },
  // --- Meine Daten, Steckbrief, Zahlungsarten (seit 1.3.0) ---
  kontaktSpeichern: (name, telefon) => antwort('/app.php?aktion=kontakt', { name, telefon }),
  mailNeu: (neu, passwort) => antwort('/app.php?aktion=mailneu', passwort ? { neu, passwort } : { neu }),
  mailBestaetigen: (code) => antwort('/app.php?aktion=mailbestaetigen', { code }),
  mailAbbrechen: () => antwort('/app.php?aktion=mailabbrechen', {}),
  steckbriefSpeichern: (felder) => antwort('/app.php?aktion=profil', felder),
  async karteHinterlegen() {
    try {
      const j = await holen<{ ok?: boolean; text?: string; url?: string }>('/app.php?aktion=hinterlegen', {});
      const url = typeof j.url === 'string' && /^https:\/\/[a-z0-9.-]+\.stripe\.com\//.test(j.url) ? j.url : undefined;
      return { ok: !!j.ok && !!url, text: j.text ?? (url ? '' : 'Die Seite zum Hinterlegen lässt sich gerade nicht öffnen.'), url };
    } catch (e) {
      if (e instanceof NichtAngemeldet) throw e;
      return { ok: false, text: e instanceof Error ? e.message : KEINE_VERBINDUNG };
    }
  },
  karteLoeschen: (id) => antwort('/app.php?aktion=kartenweg', { karte: id }),
  karteStandard: (id) => antwort('/app.php?aktion=standard', { karte: id }),
  terminAbsagen: (buchung) => antwort('/app.php?aktion=stornieren', { buchung }),
  mitteilungenAnmelden: (geraet, an) => antwort('/app.php?aktion=geraet', { geraet: geraet ?? '', an: an ? '1' : '0' }),
  zugangLoeschen: () => antwort('/app.php?aktion=loeschen', {}),
  abmelden: () => antwort('/app.php?aktion=abmelden', {}),

  // --- Bennys Bereich ---

  async meinTag() {
    const j = await holen<Partial<MeinTag> & { ok?: boolean; text?: string }>('/app.php?aktion=runden');
    if (!j.ok) throw new Error(j.text ?? 'Die Runden können gerade nicht geladen werden.');
    return { runden: j.runden ?? [], monat: j.monat ?? null, kassenbuch: j.kassenbuch || undefined };
  },
  rundeMelden: (id, stand) => antwort('/app.php?aktion=runde', { id, stand }),

  async kassenbuch() {
    const j = await holen<Partial<KbAnsicht> & { ok?: boolean; text?: string }>('/app.php?aktion=kassenbuch');
    if (!j.ok) throw new Error(j.text ?? 'Das Kassenbuch kann gerade nicht geladen werden.');
    return {
      stand: j.stand ?? '', monat: j.monat ?? { monat: '', ein: 0, aus: 0, gewinn: 0 }, faellig: j.faellig ?? 0, offen: j.offen ?? 0,
      eintraege: j.eintraege ?? [], ausgaben: j.ausgaben ?? [], kunden: j.kunden ?? [], leistungen: j.leistungen ?? [], kategorien: j.kategorien ?? [],
      zahlarten: j.zahlarten ?? ['Bar', 'Karte', 'PayPal'], unterwegs: j.unterwegs ?? 0, tage: j.tage ?? 45, link: j.link || undefined,
    };
  },
  kbNeu: (e) => {
    const f: Record<string, string> = {};
    for (const [k, v] of Object.entries(e)) if (v !== undefined && v !== null) f[k] = typeof v === 'boolean' ? (v ? '1' : '0') : String(v);
    return antwort('/app.php?aktion=kbneu', f);
  },

  async fotoSenden(rundeId, hundId, datei) {
    const fd = new FormData();
    fd.append('runde', rundeId);
    fd.append('hund', hundId);
    // So erwartet React Native eine Datei im Formular.
    fd.append('foto', { uri: datei, name: 'foto.jpg', type: 'image/jpeg' } as unknown as Blob);
    // Fotos gehen über XMLHttpRequest: Das versteht Dateien im Formular sicher, auch wenn fetch es nicht tut
    // (03.12.2026: in 1.0.0 kam beim Foto „Keine Verbindung“, obwohl der Server erreichbar war).
    const x = await new Promise<{ status: number; text: string } | { fehler: string }>((fertig) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', SERVER + '/app.php?aktion=foto');
      xhr.setRequestHeader('Accept', 'application/json');
      const k = kopf();
      for (const n of Object.keys(k)) xhr.setRequestHeader(n, k[n]);
      xhr.timeout = 120000;
      xhr.onload = () => fertig({ status: xhr.status, text: xhr.responseText || '' });
      xhr.onerror = () => fertig({ fehler: 'netz' });
      xhr.ontimeout = () => fertig({ fehler: 'zeit' });
      xhr.send(fd as any);
    });
    if ('fehler' in x) {
      return {
        ok: false,
        text: x.fehler === 'zeit'
          ? 'Das Hochladen hat zu lange gedauert. Bitte versuch es mit besserem Empfang noch einmal.'
          : 'Das Foto konnte nicht geschickt werden. Bitte versuch es noch einmal oder schick es über das Kassenbuch.',
      };
    }
    if (x.status === 401) throw new NichtAngemeldet();
    let j: any = null;
    try { j = JSON.parse(x.text); } catch { /* keine lesbare Antwort, zum Beispiel wenn das Foto dem Server zu groß war */ }
    if (!j) return { ok: false, text: `Das Foto ist nicht angekommen (Server ${x.status}). Bitte versuch es noch einmal.` };
    return { ok: !!j.ok, text: j.text ?? (j.ok ? '' : 'Das hat nicht geklappt.') };
  },
};
