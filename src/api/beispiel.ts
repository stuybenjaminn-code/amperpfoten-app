// Beispieldaten für die Vorschau. Die Namen sind erfunden.
// Alles liegt nur im Speicher des Geräts und ist nach einem Neustart wieder wie am Anfang.

import { heuteIso, plusTage } from '../datum';
import {
  Adresse, Anmeldung, Antwort, Api, Buchung, FreieZeiten, FreierTag, KontoDaten, LEISTUNGEN, Leistung, MeinTag, Monat, Runde, RundenStand, Termin,
} from '../typen';

const warte = (ms = 350) => new Promise<void>((r) => setTimeout(r, ms));
const GRUPPE = ['07:00', '09:00', '11:00', '13:00', '15:00', '17:00', '19:00'];
const EINZEL = ['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
const PREIS: Record<Leistung, number> = { gruppe: 18.5, einzel30: 15, einzel60: 30, kennenlernen: 0 };

export const BEISPIEL_CODE = '123456';
export const BEISPIEL_PASSWORT = 'gassi2026';

/** Die letzten 30 Tage, wie das Kassenbuch sie überträgt. Erfundene Zahlen. */
function beispielMonat(): Monat {
  const h = heuteIso();
  const z = (tage: number, zeit: string, leistung: string, wer: string, betrag: number, zustand: 'bezahlt' | 'offen' | 'karte') =>
    ({ datum: plusTage(h, tage), zeit, leistung, wer, betrag, zustand });
  const zeilen = [
    z(0, '09:00', 'Gruppen-Gassi', 'Nala (Jonas)', 18.5, 'offen'),
    z(0, '09:00', 'Gruppen-Gassi', 'Emil (Petra)', 18.5, 'bezahlt'),
    z(-2, '13:00', 'Gruppen-Gassi', 'Balu (Anna)', 0, 'karte'),
    z(-2, '17:00', 'Einzel-Gassi 30 Min.', 'Oskar (Lea)', 15, 'bezahlt'),
    z(-5, '09:00', 'Gruppen-Gassi', 'Frieda (Tom)', 18.5, 'offen'),
    z(-9, '', '10er-Karte Gruppe', 'Balu (Anna)', 150, 'bezahlt'),
    z(-14, '13:00', 'Gruppen-Gassi', 'Nala (Jonas)', 18.5, 'bezahlt'),
  ];
  const summe = (zustand: string) => zeilen.filter((x) => x.zustand === zustand).reduce((n, x) => n + x.betrag, 0);
  return { tage: 30, von: plusTage(h, -30), stand: new Date().toISOString(), eingenommen: summe('bezahlt'), offen: summe('offen'), zeilen };
}

function anfang(): { konto: KontoDaten; runden: Runde[] } {
  const h = heuteIso();
  const termin = (id: string, tage: number, zeit: string, zustand: Termin['zustand'], quelle: Termin['quelle'] = 'web'): Termin => ({
    id, datum: plusTage(h, tage), zeit, leistung: 'Gruppen-Gassi', anzahl: 1, hund: 'Balu', zustand,
    betrag: zustand === 'karte' ? 0 : 18.5, quelle, absagbar: tage >= 1,
    ...(quelle === 'web' ? { art: 'gruppe' as Leistung, adresse: 'Musterweg 1, 82140 Olching', adresseAenderbar: true, verschiebbar: tage >= 1, wunsch: null } : {}),
  });
  return {
    konto: {
      name: 'Anna Beispiel',
      mail: 'anna@beispiel.de',
      telefon: '0170 0000000',
      adresse: 'Musterweg 1, 82140 Olching',
      hund: 'Balu',
      heute: h,
      passwort: true, pwOhneAlt: false, pwMin: 8,
      absageStd: 24,
      verschiebenStd: 24,
      adressenMax: 10,
      adressen: [
        { id: 'a1', name: 'Zuhause', adresse: 'Musterweg 1, 82140 Olching', nah: true },
        { id: 'a2', name: 'Arbeit', adresse: 'Industriestraße 7, 82194 Gröbenzell', nah: true },
      ],
      karten: [{ hund: 'Balu', gekauft: 10, genutzt: 6 }],
      kommend: [termin('t1', 0, '13:00', 'karte'), termin('t2', 2, '09:00', 'karte'), termin('t3', 6, '13:00', 'offen', 'kb')],
      vergangen: [termin('v1', -2, '13:00', 'karte'), termin('v2', -5, '09:00', 'karte'), termin('v3', -9, '13:00', 'bezahlt')],
      offen: 0,
      bilder: [
        { id: 'b1', datum: plusTage(h, -2), art: 'notiz', text: 'Balu war heute richtig gut drauf und ist viel mit Nala gerannt.' },
        { id: 'b2', datum: plusTage(h, -2), art: 'foto', adresse: 'https://amperpfoten.de/bilder/hero-900.jpg' },
        { id: 'b3', datum: plusTage(h, -5), art: 'foto', adresse: 'https://amperpfoten.de/bilder/gebiet-1100.jpg' },
      ],
      fotoTage: 92,
      kontakt: { name: 'Anna Beispiel', telefon: '0170 0000000', hund: 'Balu', mailNeu: '' },
      zahlarten: { an: true, karten: [{ id: 'k1', name: 'Visa', endung: '4242', ablauf: '08/29', abgelaufen: false, standard: true }] },
      steckbrief: true,
      profil: { rasse: 'Labrador-Mix', freilauf: 'Ja, hört gut', abholung: 'Schlüssel liegt beim Nachbarn' },
      zahlen: {
        an: true,
        termine: true,
        angebote: [{ id: 'karte10', name: '10er-Karte Gruppen-Gassi', betrag: 166.5, hinweis: '10 Gruppenrunden, 10 % günstiger als einzeln' }],
        bezahlt: [],
        karteNeu: false,
      },
    },
    runden: [
      {
        id: 'r1', datum: h, zeit: '09:00', leistung: 'Gruppen-Gassi', stand: 'beendet',
        hunde: [
          { id: 'h2', hund: 'Nala', halter: 'Jonas Muster', adresse: 'Amperstraße 3, Olching', foto: true },
          { id: 'h3', hund: 'Emil', halter: 'Petra Probe', adresse: 'Ringweg 12, Esting', foto: true },
        ],
      },
      {
        id: 'r2', datum: h, zeit: '13:00', leistung: 'Gruppen-Gassi', stand: 'geplant',
        hunde: [
          { id: 'h4', hund: 'Balu', halter: 'Anna Beispiel', adresse: 'Musterweg 1, Olching', hinweis: 'Schlüssel liegt beim Nachbarn. Kein Freilauf.' },
          { id: 'h5', hund: 'Nala', halter: 'Jonas Muster', adresse: 'Amperstraße 3, Olching' },
          { id: 'h6', hund: 'Frieda', halter: 'Tom Test', adresse: 'Feldweg 8, Geiselbullach', hinweis: 'Verträgt kein Rind.' },
        ],
      },
      {
        id: 'r3', datum: h, zeit: '17:00', leistung: 'Einzel-Gassi 30 Min.', stand: 'geplant',
        hunde: [{ id: 'h7', hund: 'Oskar', halter: 'Lea Vorlage', adresse: 'Hauptstraße 40, Gröbenzell', telefon: '0170 1111111', hinweis: 'Senior, langsames Tempo.', buchung: 'b7' }],
      },
      {
        id: 'r4', datum: plusTage(h, 1), zeit: '09:00', leistung: 'Gruppen-Gassi', stand: 'geplant',
        hunde: [
          { id: 'h8', hund: 'Emil', halter: 'Petra Probe', adresse: 'Ringweg 12, Esting' },
          { id: 'h9', hund: 'Frieda', halter: 'Tom Test', adresse: 'Feldweg 8, Geiselbullach' },
        ],
      },
    ],
  };
}

let stand = anfang();
let nr = 100;

/** Freie Zeiten für die Vorschau, falls der Server nicht erreichbar ist. */
export function beispielZeiten(leistung: Leistung, von?: string): FreieZeiten {
  const start = von ?? heuteIso();
  const jetzt = new Date();
  const tage: FreierTag[] = [];
  for (let i = 0; i < 14; i++) {
    const datum = plusTage(start, i);
    const raster = leistung === 'gruppe' ? GRUPPE : EINZEL;
    const zeiten = raster
      .filter((z) => datum !== heuteIso() || Number(z.slice(0, 2)) >= jetzt.getHours() + 2)
      .map((zeit) => {
        const belegt = stand.konto.kommend.filter((t) => t.datum === datum && t.zeit === zeit && t.zustand !== 'abgesagt').length;
        return { zeit, plaetze: leistung === 'gruppe' ? 4 - belegt : 1 - belegt };
      })
      .filter((z) => z.plaetze > 0);
    tage.push({ datum, zeiten });
  }
  return { tage, mehr: plusTage(start, 14) <= plusTage(heuteIso(), 60), naechster: plusTage(start, 14), karte: true };
}

export const beispiel: Api = {
  async freieZeiten(leistung, von) {
    await warte();
    return beispielZeiten(leistung, von);
  },

  async buchen(b: Buchung): Promise<Antwort> {
    await warte(600);
    const l = LEISTUNGEN.find((x) => x.id === b.leistung)!;
    const karte = stand.konto.karten[0];
    const mitKarte = b.karte && b.leistung === 'gruppe' && karte && karte.gekauft - karte.genutzt > 0;
    if (mitKarte) karte.genutzt += 1;
    stand.konto.kommend.push({
      id: 'n' + ++nr, datum: b.datum, zeit: b.uhrzeit,
      leistung: b.leistung === 'gruppe' || b.leistung === 'kennenlernen' ? l.name : `${l.name} ${l.dauer.replace('Minuten', 'Min.')}`,
      anzahl: 1, hund: b.hund,
      zustand: b.leistung === 'kennenlernen' ? 'frei' : mitKarte ? 'karte' : 'offen',
      betrag: mitKarte ? 0 : PREIS[b.leistung], quelle: 'web', absagbar: true,
    });
    stand.konto.kommend.sort((x, y) => (x.datum + x.zeit).localeCompare(y.datum + y.zeit));
    return { ok: true, text: 'Gebucht! Die Bestätigung kommt per E-Mail. (Vorschau: Es wurde nichts verschickt.)' + (b.gleichZahlen && !mitKarte ? ' In der echten App öffnet sich jetzt die Bezahlseite.' : '') };
  },

  async codeAnfordern(email) {
    await warte();
    return { ok: true, text: `Vorschau: Es wurde keine E-Mail an ${email} verschickt. Der Code lautet ${BEISPIEL_CODE}.` };
  },

  async anmelden(_email, code): Promise<Anmeldung> {
    await warte();
    if (code.trim() !== BEISPIEL_CODE) return { ok: false, text: 'Der Code stimmt nicht. Bitte prüf ihn noch einmal.' };
    stand.konto.pwOhneAlt = true;   // wie auf dem Server: nach dem Code geht ein neues Passwort ohne das alte
    return { ok: true, text: '', schluessel: 'beispiel-kunde', rolle: 'kunde', passwort: stand.konto.passwort };
  },

  async pwAnmelden(_email, passwort): Promise<Anmeldung> {
    await warte();
    if (passwort !== BEISPIEL_PASSWORT) return { ok: false, text: `E-Mail-Adresse oder Passwort stimmt nicht. (Vorschau: Das Passwort lautet ${BEISPIEL_PASSWORT}.)` };
    return { ok: true, text: '', schluessel: 'beispiel-kunde', rolle: 'kunde', passwort: true };
  },

  async passwortSetzen(neu) {
    await warte();
    if (neu.length < 8) return { ok: false, text: 'Das Passwort braucht mindestens 8 Zeichen.' };
    stand.konto.passwort = true;
    stand.konto.pwOhneAlt = false;
    return { ok: true, text: 'Dein Passwort ist gespeichert. (Vorschau: Es wurde nichts gespeichert.)' };
  },

  async daten() {
    await warte(200);
    return JSON.parse(JSON.stringify(stand.konto)) as KontoDaten;
  },

  async absagen(id) {
    await warte();
    const t = stand.konto.kommend.find((x) => x.id === id);
    if (!t) return { ok: false, text: 'Den Termin gibt es nicht mehr.' };
    if (!t.absagbar) return { ok: false, text: 'Weniger als 24 Stunden bis zum Termin. Bitte sag per WhatsApp ab.' };
    if (t.zustand === 'karte' && stand.konto.karten[0]) stand.konto.karten[0].genutzt -= 1;
    stand.konto.kommend = stand.konto.kommend.filter((x) => x.id !== id);
    stand.konto.vergangen.unshift({ ...t, zustand: 'abgesagt', absagbar: false });
    return { ok: true, text: 'Der Termin ist abgesagt.' };
  },

  async adresseSpeichern(a) {
    await warte();
    const L: Adresse[] = stand.konto.adressen ?? [];
    if (a.weg) { stand.konto.adressen = L.filter((x) => x.id !== a.id); return { ok: true, text: 'Die Adresse ist gelöscht.', adressen: stand.konto.adressen }; }
    if (!/\d{5}/.test(a.adresse ?? '')) return { ok: false, text: 'Bitte gib die Adresse mit Postleitzahl an, z. B. „Musterweg 1, 82140 Olching“.' };
    const neu: Adresse = { id: a.id || 'a' + Date.now(), name: a.name ?? '', adresse: a.adresse ?? '', nah: true };
    stand.konto.adressen = [neu, ...L.filter((x) => x.id !== neu.id)];
    return { ok: true, text: 'Die Adresse ist gespeichert.', adressen: stand.konto.adressen };
  },

  async abholungAendern(id, adresse) {
    await warte();
    const t = stand.konto.kommend.find((x) => x.id === id);
    if (!t) return { ok: false, text: 'Den Termin gibt es nicht mehr.' };
    t.adresse = adresse;
    return { ok: true, text: 'Die Abholadresse ist geändert. (Vorschau: Es wurde nichts verschickt.)' };
  },

  async verschieben(id, datum, uhrzeit, adresse) {
    await warte();
    const t = stand.konto.kommend.find((x) => x.id === id);
    if (!t) return { ok: false, text: 'Den Termin gibt es nicht mehr.' };
    t.wunsch = { datum, zeit: uhrzeit, adresse: adresse || t.adresse || '', neueZeit: true, neueAdresse: !!adresse && adresse !== t.adresse };
    return { ok: true, text: 'Anfrage gesendet. Bis ich zusage, bleibt dein bisheriger Termin bestehen. (Vorschau: Es wurde nichts verschickt.)' };
  },

  async zurueckziehen(id) {
    await warte();
    const t = stand.konto.kommend.find((x) => x.id === id);
    if (t) t.wunsch = null;
    return { ok: true, text: 'Die Anfrage ist zurückgezogen.' };
  },

  async mitteilungenAnmelden(_geraet, an) {
    await warte(150);
    stand.konto.mitteilungen = an;
    return { ok: true, text: '' };
  },

  async bezahlen() {
    await warte();
    return { ok: false, text: 'In der Vorschau wird nichts bezahlt. In der echten App öffnet sich hier die Bezahlseite.' };
  },

  async kontaktSpeichern(name, telefon) {
    await warte();
    stand.konto.kontakt = { ...(stand.konto.kontakt ?? { name: '', telefon: '' }), name, telefon };
    stand.konto.name = name; stand.konto.telefon = telefon;
    return { ok: true, text: 'Deine Daten sind gespeichert.' };
  },
  async mailNeu(neu) {
    await warte();
    if (stand.konto.kontakt) stand.konto.kontakt.mailNeu = neu;
    return { ok: true, text: `Ich habe dir einen Code an ${neu} geschickt. (Vorschau: Der Code ist ${BEISPIEL_CODE}.)` };
  },
  async mailBestaetigen(code) {
    await warte();
    const neu = stand.konto.kontakt?.mailNeu;
    if (!neu || code !== BEISPIEL_CODE) return { ok: false, text: 'Der Code stimmt nicht.' };
    stand.konto.mail = neu; stand.konto.kontakt!.mailNeu = '';
    return { ok: true, text: `Deine neue E-Mail-Adresse ist gespeichert: ${neu}.` };
  },
  async mailAbbrechen() {
    await warte(100);
    if (stand.konto.kontakt) stand.konto.kontakt.mailNeu = '';
    return { ok: true, text: 'Es bleibt bei deiner bisherigen E-Mail-Adresse.' };
  },
  async steckbriefSpeichern(felder) {
    await warte();
    stand.konto.profil = Object.fromEntries(Object.entries(felder).filter(([, v]) => v.trim() !== ''));
    return { ok: true, text: 'Der Steckbrief ist gespeichert. Danke!' };
  },
  async karteHinterlegen() {
    await warte();
    return { ok: false, text: 'In der Vorschau wird keine Karte hinterlegt. In der echten App öffnet sich hier die Seite von Stripe.' };
  },
  async karteLoeschen(id) {
    await warte();
    if (stand.konto.zahlarten) stand.konto.zahlarten.karten = stand.konto.zahlarten.karten.filter((k) => k.id !== id);
    return { ok: true, text: 'Die Karte ist gelöscht.' };
  },
  async karteStandard(id) {
    await warte();
    stand.konto.zahlarten?.karten.forEach((k) => { k.standard = k.id === id; });
    return { ok: true, text: 'Mit dieser Karte zahlst du ab jetzt.' };
  },
  async terminAbsagen(buchung) {
    await warte();
    for (const r of stand.runden) r.hunde = r.hunde.filter((h) => h.buchung !== buchung);
    stand.runden = stand.runden.filter((r) => r.hunde.length);
    return { ok: true, text: 'Abgesagt. Der Kunde bekommt die Absage per E-Mail, die Zeit ist wieder frei. (Vorschau: Es wurde nichts verschickt.)' };
  },

  async abmelden() {
    await warte(100);
    return { ok: true, text: 'Du bist abgemeldet.' };
  },

  async zugangLoeschen() {
    await warte();
    stand = anfang();
    return { ok: true, text: 'Dein Zugang ist gelöscht. Gebuchte Termine bleiben bestehen.' };
  },

  async meinTag(): Promise<MeinTag> {
    await warte(200);
    return { runden: JSON.parse(JSON.stringify(stand.runden)) as Runde[], monat: beispielMonat() };
  },

  async rundeMelden(id, neu: RundenStand) {
    await warte();
    const r = stand.runden.find((x) => x.id === id);
    if (!r) return { ok: false, text: 'Die Runde gibt es nicht mehr.' };
    r.stand = neu;
    const namen = r.hunde.map((h) => h.halter.split(' ')[0]).join(', ');
    return { ok: true, text: `Mitteilung geschickt an: ${namen}.` };
  },

  async fotoSenden(rundeId, hundId) {
    await warte(500);
    const h = stand.runden.find((x) => x.id === rundeId)?.hunde.find((x) => x.id === hundId);
    if (!h) return { ok: false, text: 'Der Hund ist nicht in dieser Runde.' };
    h.foto = true;
    return { ok: true, text: `Foto von ${h.hund} an ${h.halter.split(' ')[0]} geschickt.` };
  },
};
