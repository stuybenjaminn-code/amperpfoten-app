import { BEISPIELDATEN } from '../einstellungen';
import { Api, Bild } from '../typen';
import { beispiel, beispielZeiten } from './beispiel';
import { server, serverBild, setzeSchluessel as setzeServerSchluessel } from './server';

/**
 * Beispieldaten für die Vorschau. Freie Zeiten kommen trotzdem vom echten Server.
 * Ist er nicht erreichbar (zum Beispiel in der Browser-Vorschau), gibt es Beispielzeiten.
 * Gebucht, abgesagt oder verschickt wird hier nie etwas.
 */
const vorschau: Api = {
  ...beispiel,
  async freieZeiten(leistung, von) {
    try {
      return await server.freieZeiten(leistung, von);
    } catch {
      return beispielZeiten(leistung, von);
    }
  },
};

/** Schlüssel, mit denen man die App nur ansieht (Knöpfe „Als Kunde ansehen“ und „Als Benny ansehen“). */
const istBeispielSchluessel = (s: string | null) => !!s && s.startsWith('beispiel-');
let beispielSitzung = false;

/** Merkt sich, wer angemeldet ist. Ein Beispiel-Schlüssel geht nie an den Server. */
export const setzeSchluessel = (s: string | null) => {
  beispielSitzung = istBeispielSchluessel(s);
  setzeServerSchluessel(beispielSitzung ? null : s);
};

/** true: Gerade werden Beispieldaten gezeigt (ganze Vorschau, oder „ansehen“ in der Testversion). */
export const istBeispiel = () => BEISPIELDATEN || beispielSitzung;

const quelle = (): Api => (istBeispiel() ? vorschau : server);

/** Die App benutzt immer dieses eine Objekt. Es fragt je nach Anmeldung den Server oder die Beispieldaten. */
export const api: Api = {
  freieZeiten: (...a) => quelle().freieZeiten(...a),
  buchen: (...a) => quelle().buchen(...a),
  codeAnfordern: (...a) => quelle().codeAnfordern(...a),
  anmelden: (...a) => quelle().anmelden(...a),
  pwAnmelden: (...a) => quelle().pwAnmelden(...a),
  passwortSetzen: (...a) => quelle().passwortSetzen(...a),
  daten: (...a) => quelle().daten(...a),
  absagen: (...a) => quelle().absagen(...a),
  adresseSpeichern: (...a) => quelle().adresseSpeichern(...a),
  abholungAendern: (...a) => quelle().abholungAendern(...a),
  verschieben: (...a) => quelle().verschieben(...a),
  zurueckziehen: (...a) => quelle().zurueckziehen(...a),
  bezahlen: (...a) => quelle().bezahlen(...a),
  kontaktSpeichern: (...a) => quelle().kontaktSpeichern(...a),
  mailNeu: (...a) => quelle().mailNeu(...a),
  mailBestaetigen: (...a) => quelle().mailBestaetigen(...a),
  mailAbbrechen: (...a) => quelle().mailAbbrechen(...a),
  steckbriefSpeichern: (...a) => quelle().steckbriefSpeichern(...a),
  karteHinterlegen: (...a) => quelle().karteHinterlegen(...a),
  karteLoeschen: (...a) => quelle().karteLoeschen(...a),
  karteStandard: (...a) => quelle().karteStandard(...a),
  terminAbsagen: (...a) => quelle().terminAbsagen(...a),
  mitteilungenAnmelden: (...a) => quelle().mitteilungenAnmelden(...a),
  zugangLoeschen: (...a) => quelle().zugangLoeschen(...a),
  abmelden: (...a) => quelle().abmelden(...a),
  meinTag: (...a) => quelle().meinTag(...a),
  rundeMelden: (...a) => quelle().rundeMelden(...a),
  fotoSenden: (...a) => quelle().fotoSenden(...a),
  kassenbuch: (...a) => quelle().kassenbuch(...a),
  kbNeu: (...a) => quelle().kbNeu(...a),
};

/** Woher die App ein Foto lädt: Beispielbilder direkt, echte Fotos mit dem Schlüssel vom Server. */
export const bildFuer = (b: Bild, klein: boolean): { uri: string; headers?: Record<string, string> } =>
  b.adresse ? { uri: b.adresse } : serverBild(b.id, klein);

export { NichtAngemeldet } from './server';
export { BEISPIEL_CODE } from './beispiel';
