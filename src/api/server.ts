// Verbindung zum Server von amperpfoten.de.
//
// termin.php: freie Zeiten und Buchung, so wie die Webseite es benutzt.
// app.php: Anmeldung per Code, Kundendaten, Absagen, Fotos, Handy für Mitteilungen,
// dazu Bennys Bereich „Mein Tag“ (runden, runde, foto). Die genaue Beschreibung liegt beim Projekt der Webseite.

import { SERVER } from '../einstellungen';
import { Anmeldung, Antwort, Api, Buchung, FreieZeiten, KontoDaten, MeinTag } from '../typen';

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
    return { tage: j.tage, mehr: !!j.mehr, naechster: j.naechster || undefined };
  },

  buchen(b: Buchung) {
    // Dieselben Felder wie das Formular auf der Webseite.
    return antwort('/termin.php?aktion=buchen', {
      aktion: 'buchen', leistung: b.leistung, datum: b.datum, uhrzeit: b.uhrzeit,
      name: b.name, hund: b.hund, telefon: b.telefon, email: b.email, adresse: b.adresse,
      ...(b.karte ? { karte: 'on' } : {}),
      nachricht: b.nachricht, website: '', t: String(b.geoeffnet), einwilligung: 'on',
    });
  },

  // --- app.php ---

  codeAnfordern: (email) => antwort('/app.php?aktion=code', { email }),

  async anmelden(email, code): Promise<Anmeldung> {
    try {
      const j = await holen<Partial<Anmeldung>>('/app.php?aktion=anmelden', { email, code });
      return { ok: !!j.ok, text: j.text ?? '', schluessel: j.schluessel, rolle: j.rolle };
    } catch (e) {
      return { ok: false, text: e instanceof Error && e.message ? e.message : KEINE_VERBINDUNG };
    }
  },

  async daten() {
    const j = await holen<KontoDaten & { ok?: boolean; text?: string }>('/app.php?aktion=daten');
    if (!j.ok) throw new Error(j.text ?? 'Die Daten können gerade nicht geladen werden.');
    return j;
  },
  absagen: (id) => antwort('/app.php?aktion=absagen', { id }),
  async bezahlen(was, termin) {
    try {
      const j = await holen<{ ok?: boolean; text?: string; url?: string }>('/app.php?aktion=bezahlen', termin ? { was, termin } : { was });
      // Nur eine Adresse von Stripe wird geöffnet.
      const url = typeof j.url === 'string' && /^https:\/\/[a-z0-9.-]+\.stripe\.com\//.test(j.url) ? j.url : undefined;
      return { ok: !!j.ok && !!url, text: j.text ?? (url ? '' : 'Die Bezahlseite lässt sich gerade nicht öffnen.'), url };
    } catch (e) {
      if (e instanceof NichtAngemeldet) throw e;
      return { ok: false, text: e instanceof Error ? e.message : KEINE_VERBINDUNG };
    }
  },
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
