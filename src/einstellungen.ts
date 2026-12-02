// Zentrale Schalter der App. Hier wird umgestellt, sobald der Server so weit ist.

/** Adresse der Webseite. Von hier kommen freie Zeiten, Buchung und Kundenbereich. */
export const SERVER = 'https://amperpfoten.de';

/**
 * Welche Fassung der App das ist:
 * - 'vorschau': alles mit Beispieldaten (die Vorschau im Browser). Es wird nichts gebucht.
 * - 'test': die Testversion fürs Handy. Anmelden, Termine, Absagen, Fotos und Buchen laufen echt
 *   über den Server. Zusätzlich gibt es auf der Anmeldeseite einen Kasten, um die App mit
 *   Beispieldaten anzusehen. Bennys Bereich („Mein Tag“) kommt echt vom Server, sobald Benny sich mit seiner Adresse anmeldet.
 * - 'echt': die Fassung für den App Store. Wie 'test', aber ohne den Kasten mit Beispieldaten.
 */
export type Modus = 'vorschau' | 'test' | 'echt';
export const MODUS = 'test' as Modus;

/** true: Die ganze App läuft mit Beispieldaten. */
export const BEISPIELDATEN = MODUS === 'vorschau';

/** true: Auf der Anmeldeseite steht der Kasten „Mit Beispieldaten ansehen“. */
export const BEISPIEL_KASTEN = MODUS !== 'echt';

/** true: Bennys Bereich („Mein Tag“) lässt sich mit Beispieldaten ansehen. Nur in der Vorschau im Browser,
 *  nie in einer Fassung, die Kunden oder Tester bekommen. Echt sieht ihn nur, wem der Server die Rolle „inhaber“ gibt. */
export const INHABER_ANSICHT = MODUS === 'vorschau';

export const TELEFON = '+491773830227';
export const TELEFON_ANZEIGE = '0177 3830227';
export const WHATSAPP = 'https://wa.me/491773830227';
export const MAIL = 'amperpfoten@gmail.com';
