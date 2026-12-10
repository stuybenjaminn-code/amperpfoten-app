// Meine Daten, Zahlungsarten und Steckbrief (seit 1.3.0). Dieselben Regeln wie im Kundenbereich auf amperpfoten.de.

import React, { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { api } from './api';
import { farbe } from './theme';
import { HinterlegteKarte, KontoDaten } from './typen';
import { Feld, H2, Hinweis, Kasten, Knopf, Leise, TextLink } from './ui';

type Props = { daten: KontoDaten; neuLaden: () => Promise<void>; melde: (text: string) => void };

export const kartenName = (k: HinterlegteKarte) => `${k.name} •••• ${k.endung}`;
/** Die Karte, mit der mit einem Tipp bezahlt wird. */
export const standardKarte = (d: KontoDaten | null): HinterlegteKarte | null =>
  d?.zahlarten?.karten.find((k) => k.standard && !k.abgelaufen) ?? null;

const Zeile = ({ titel, wert }: { titel: string; wert: string }) => (
  <View style={st.zeile}>
    <Text style={st.titel}>{titel}</Text>
    <Text style={st.wert}>{wert || '–'}</Text>
  </View>
);

/** Name, Telefon und E-Mail-Adresse ändern. Die neue E-Mail-Adresse gilt erst nach dem Code, der dorthin geht. */
export function MeineDaten({ daten, neuLaden, melde }: Props) {
  const k = daten.kontakt;
  const [modus, setModus] = useState<null | 'kontakt' | 'mail'>(null);
  const [name, setName] = useState(k?.name ?? '');
  const [telefon, setTelefon] = useState(k?.telefon ?? '');
  const [neu, setNeu] = useState('');
  const [pw, setPw] = useState('');
  const [code, setCode] = useState('');
  const [fehler, setFehler] = useState<string | null>(null);
  const [laedt, setLaedt] = useState(false);
  if (!k) return null;
  const wartet = k.mailNeu || '';
  const pwNoetig = !!daten.passwort && !daten.pwOhneAlt;

  const tu = async (f: () => Promise<{ ok: boolean; text: string }>, danach?: () => void) => {
    setFehler(null); setLaedt(true);
    try {
      const a = await f();
      if (!a.ok) { setFehler(a.text || 'Das hat nicht geklappt.'); setLaedt(false); return; }
      danach?.(); setModus(null); melde(a.text); await neuLaden();
    } catch { setFehler('Bitte melde dich noch einmal an.'); }
    setLaedt(false);
  };
  const kontakt = () => {
    if (!name.trim()) { setFehler('Bitte gib deinen Namen ein.'); return; }
    if (!/^[0-9 +()\/-]{6,40}$/.test(telefon.trim())) { setFehler('Bitte gib eine Telefonnummer an (nur Ziffern, Leerzeichen und + ( ) / -).'); return; }
    tu(() => api.kontaktSpeichern(name.trim(), telefon.trim()));
  };
  const mail = () => {
    if (!/^\S+@\S+\.\S+$/.test(neu.trim())) { setFehler('Bitte gib eine gültige E-Mail-Adresse ein.'); return; }
    if (pwNoetig && !pw) { setFehler('Bitte gib zur Sicherheit dein Passwort ein.'); return; }
    tu(() => api.mailNeu(neu.trim(), pwNoetig ? pw : undefined), () => { setPw(''); setNeu(''); });
  };
  const bestaetigen = () => {
    if (!/^\d{6}$/.test(code.trim())) { setFehler('Der Code hat 6 Ziffern.'); return; }
    tu(() => api.mailBestaetigen(code.trim()), () => setCode(''));
  };

  return (
    <Kasten>
      <View style={st.kopf}>
        <H2>Meine Daten</H2>
        {modus === null && !wartet ? <TextLink text="Bearbeiten" onPress={() => { setName(k.name); setTelefon(k.telefon); setFehler(null); setModus('kontakt'); }} /> : null}
      </View>
      {modus === 'kontakt' ? (
        <>
          <Feld titel="Name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" maxLength={80} />
          <Feld titel="Telefon" zusatz="(auch für WhatsApp)" value={telefon} onChangeText={setTelefon} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={40} />
          {fehler ? <Hinweis text={fehler} fehler /> : null}
          <View style={st.knoepfe}>
            <Knopf text="Speichern" klein onPress={kontakt} laedt={laedt} />
            <Knopf text="Abbrechen" klein art="rand" onPress={() => setModus(null)} aus={laedt} />
          </View>
        </>
      ) : (
        <>
          <Zeile titel="Name" wert={k.name} />
          <Zeile titel="Telefon" wert={k.telefon} />
          <View style={st.zeile}>
            <Text style={st.titel}>E-Mail</Text>
            <Text style={st.wert}>{daten.mail}</Text>
            {modus === null && !wartet ? <TextLink text="E-Mail-Adresse ändern" onPress={() => { setFehler(null); setModus('mail'); }} /> : null}
          </View>
        </>
      )}
      {modus === 'mail' && !wartet ? (
        <>
          <Feld titel="Neue E-Mail-Adresse" value={neu} onChangeText={setNeu} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" maxLength={120} />
          {pwNoetig ? <Feld titel="Dein Passwort" zusatz="(zur Sicherheit)" value={pw} onChangeText={setPw} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" /> : null}
          <Leise klein>Ich schicke dir einen Code an die neue Adresse. Erst wenn du ihn eingibst, wird sie gespeichert.</Leise>
          {fehler ? <Hinweis text={fehler} fehler /> : null}
          <View style={st.knoepfe}>
            <Knopf text="Code schicken" klein onPress={mail} laedt={laedt} />
            <Knopf text="Abbrechen" klein art="rand" onPress={() => setModus(null)} aus={laedt} />
          </View>
        </>
      ) : null}
      {wartet ? (
        <>
          <Text style={st.wert}>Gib den Code ein, den ich an {wartet} geschickt habe.</Text>
          <Feld titel="Code aus der E-Mail" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} onSubmitEditing={bestaetigen} />
          {fehler ? <Hinweis text={fehler} fehler /> : null}
          <View style={st.knoepfe}>
            <Knopf text="Bestätigen" klein onPress={bestaetigen} laedt={laedt} />
            <Knopf text="Abbrechen" klein art="rand" onPress={() => tu(() => api.mailAbbrechen())} aus={laedt} />
          </View>
        </>
      ) : null}
      <Leise klein>Neue Telefonnummer oder neuer Name gelten auch für deine kommenden Termine.</Leise>
    </Kasten>
  );
}

/** Karte hinterlegen (auf der Seite von Stripe), löschen und festlegen, mit welcher bezahlt wird. */
export function Zahlungsarten({ daten, neuLaden, melde }: Props) {
  const z = daten.zahlarten;
  const [laedt, setLaedt] = useState<string | null>(null);
  const [weg, setWeg] = useState<string | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  if (!z || (!z.an && !z.karten.length)) return null;

  const hinterlegen = async () => {
    setFehler(null); setLaedt('neu');
    try {
      const a = await api.karteHinterlegen();
      if (a.ok && a.url) { try { await Linking.openURL(a.url); } catch { setFehler('Die Seite lässt sich auf diesem Handy nicht öffnen.'); } }
      else setFehler(a.text || 'Das hat nicht geklappt.');
    } catch { setFehler('Bitte melde dich noch einmal an.'); }
    setLaedt(null);
  };
  const tu = async (id: string, f: () => Promise<{ ok: boolean; text: string }>) => {
    setFehler(null); setLaedt(id);
    try {
      const a = await f();
      if (a.ok) { melde(a.text); await neuLaden(); } else setFehler(a.text || 'Das hat nicht geklappt.');
    } catch { setFehler('Bitte melde dich noch einmal an.'); }
    setLaedt(null); setWeg(null);
  };

  return (
    <Kasten>
      <H2>Zahlungsarten</H2>
      {z.karten.length ? z.karten.map((k) => (
        <View key={k.id} style={st.zeile}>
          <Text style={st.karte}>{kartenName(k)}</Text>
          <Text style={st.titel}>{k.abgelaufen ? 'Abgelaufen' : 'Gültig bis ' + k.ablauf}{k.standard ? ' · damit zahlst du' : ''}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
            {!k.standard && !k.abgelaufen ? <TextLink text="Damit zahlen" onPress={() => { if (!laedt) tu(k.id, () => api.karteStandard(k.id)); }} /> : null}
            <TextLink rot text={laedt === k.id ? 'Moment …' : weg === k.id ? 'Wirklich löschen? Noch einmal tippen' : 'Löschen'}
              onPress={() => { if (laedt) return; if (weg !== k.id) { setWeg(k.id); return; } tu(k.id, () => api.karteLoeschen(k.id)); }} />
          </View>
        </View>
      )) : (
        <Leise>Hinterleg eine Karte (auch Apple Pay oder Google Pay), dann bezahlst du künftig mit einem Tipp, ohne jedes Mal die Kartendaten einzugeben.</Leise>
      )}
      {fehler ? <Hinweis text={fehler} fehler /> : null}
      {z.an && z.karten.length < 5 ? <Knopf text={z.karten.length ? 'Weitere Karte hinterlegen' : 'Karte hinterlegen'} art="rand" icon="card-outline" onPress={hinterlegen} laedt={laedt === 'neu'} aus={!!laedt} /> : null}
      <Leise klein>Abgebucht wird nur, wenn du selbst auf „Bezahlen“ tippst. Die Kartendaten liegen sicher bei Stripe, nicht bei mir.</Leise>
    </Kasten>
  );
}

const SF: [string, string, number][] = [['rasse', 'Rasse', 60], ['geboren', 'Geboren oder Alter', 40], ['freilauf', 'Freilauf', 300], ['leckerli', 'Leckerli', 300],
  ['vertraeglich', 'Verträglichkeit mit Hunden und Menschen', 300], ['gesundheit', 'Gesundheit, Futter, Allergien', 500], ['tierarzt', 'Tierarzt mit Telefon', 300],
  ['notfall', 'Notfallkontakt mit Telefon', 300], ['abholung', 'Abholung und Schlüssel', 400]];

/** Steckbrief des Hundes: Was Benny unterwegs wissen muss. */
export function Steckbrief({ daten, neuLaden, melde }: Props) {
  const [offen, setOffen] = useState(false);
  const [werte, setWerte] = useState<Record<string, string>>({});
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  if (!daten.steckbrief) return null;
  const p = (daten.profil ?? {}) as Record<string, string>;
  const da = SF.filter(([f]) => p[f]);
  const speichern = async () => {
    setFehler(null); setLaedt(true);
    try {
      const a = await api.steckbriefSpeichern(werte);
      if (a.ok) { setOffen(false); melde(a.text); await neuLaden(); } else setFehler(a.text || 'Das hat nicht geklappt.');
    } catch { setFehler('Bitte melde dich noch einmal an.'); }
    setLaedt(false);
  };
  return (
    <Kasten>
      <View style={st.kopf}>
        <H2>Steckbrief{daten.hund ? ' · ' + daten.hund : ''}</H2>
        {!offen ? <TextLink text={da.length ? 'Bearbeiten' : 'Ausfüllen'} onPress={() => { setWerte(Object.fromEntries(SF.map(([f]) => [f, p[f] ?? '']))); setFehler(null); setOffen(true); }} /> : null}
      </View>
      {offen ? (
        <>
          {SF.map(([f, titel, max]) => <Feld key={f} titel={titel} value={werte[f] ?? ''} onChangeText={(v) => setWerte((w) => ({ ...w, [f]: v }))} maxLength={max} />)}
          {fehler ? <Hinweis text={fehler} fehler /> : null}
          <View style={st.knoepfe}>
            <Knopf text="Speichern" klein onPress={speichern} laedt={laedt} />
            <Knopf text="Abbrechen" klein art="rand" onPress={() => setOffen(false)} aus={laedt} />
          </View>
        </>
      ) : da.length ? da.map(([f, titel]) => <Zeile key={f} titel={titel} wert={p[f]} />)
        : <Leise>Erzähl mir etwas über deinen Hund: Freilauf, Leckerli, Tierarzt, Notfallkontakt. Dann weiß ich unterwegs Bescheid.</Leise>}
    </Kasten>
  );
}

const st = StyleSheet.create({
  kopf: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  zeile: { borderTopWidth: 1, borderTopColor: farbe.linie, paddingTop: 10, gap: 4 },
  titel: { fontSize: 13, color: farbe.leise },
  wert: { fontSize: 16, color: farbe.text, lineHeight: 22 },
  karte: { fontSize: 16, fontWeight: '700', color: farbe.text },
  knoepfe: { flexDirection: 'row', gap: 10 },
});
