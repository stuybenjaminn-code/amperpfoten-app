// Bennys Kassenbuch in der App (seit 1.4.0): das Wichtigste sehen und schnell etwas eintragen oder abhaken.
// Die ausführliche Auswertung (Monate, Jahr, Export, Stornieren) bleibt im Kassenbuch im Browser.
// Was hier eingetragen wird, geht per Mail ins Kassenbuch und steht bis dahin mit dem Hinweis „unterwegs“ da.

import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { api, NichtAngemeldet } from '../api';
import { euro, heuteIso, plusTage, tagKurz } from '../datum';
import { useSitzung } from '../sitzung';
import { farbe, radius } from '../theme';
import { KbAnsicht, KbEintrag, KbKunde, KbNeu } from '../typen';
import { Feld, H2, Haken, Hinweis, Kasten, Knopf, Laden, Leise, Pille, Seite, TextLink } from '../ui';

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const monatName = (m: string) => MONATE[Number(m.slice(5, 7)) - 1] ?? '';

/** 18.12., 07:40 Uhr */
const standText = (s: string) => {
  const d = new Date(s);
  if (!s || isNaN(d.getTime())) return '';
  const z = (n: number) => String(n).padStart(2, '0');
  return `${z(d.getDate())}.${z(d.getMonth() + 1)}., ${z(d.getHours())}:${z(d.getMinutes())} Uhr`;
};

/** „24.12.“ oder „24.12.2026“ → 2026-12-24. Ohne Jahr: das nächste passende Datum ab vor einem Monat. */
export function datumLesen(t: string): string | null {
  const m = t.trim().match(/^(\d{1,2})\.(\d{1,2})\.?(\d{2,4})?$/);
  if (!m) return null;
  const heute = heuteIso();
  let jahr = m[3] ? Number(m[3].length === 2 ? '20' + m[3] : m[3]) : Number(heute.slice(0, 4));
  const z = (n: number) => String(n).padStart(2, '0');
  let iso = `${jahr}-${z(Number(m[2]))}-${z(Number(m[1]))}`;
  if (!m[3] && iso < plusTage(heute, -31)) { jahr++; iso = `${jahr}-${z(Number(m[2]))}-${z(Number(m[1]))}`; }
  const d = new Date(iso + 'T12:00:00');
  return isNaN(d.getTime()) || d.getDate() !== Number(m[1]) ? null : iso;
}
const betragText = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','));

const ZUSTAND: Record<string, { text: string; art: 'gut' | 'neutral' | 'offen' | 'weg' }> = {
  bezahlt: { text: 'Bezahlt', art: 'gut' },
  offen: { text: 'Fällig', art: 'offen' },
  geplant: { text: 'Offen', art: 'neutral' },
  karte: { text: '10er-Karte', art: 'neutral' },
  frei: { text: 'Kostenlos', art: 'neutral' },
};

function Wahl<T extends string>({ werte, wert, setWert, text }: { werte: T[]; wert: T | ''; setWert: (w: T) => void; text?: (w: T) => string }) {
  return (
    <View style={st.chips}>
      {werte.map((w) => {
        const an = w === wert;
        return (
          <Pressable key={w} onPress={() => setWert(w)} accessibilityRole="radio" accessibilityState={{ selected: an }} style={[st.chip, an && st.chipAn]}>
            <Text style={[st.chipText, an && { color: farbe.weiss }]}>{text ? text(w) : w}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Zeile({ e, zahlarten, abhaken, laedt }: { e: KbEintrag; zahlarten: string[]; abhaken?: (e: KbEintrag, zahlart: string) => void; laedt: boolean }) {
  const [auf, setAuf] = useState(false);
  const z = ZUSTAND[e.zustand] ?? { text: e.zustand, art: 'neutral' as const };
  const kannAbhaken = !!abhaken && (e.zustand === 'offen' || e.zustand === 'geplant') && e.betrag > 0;
  return (
    <View style={st.zeile}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={st.zeileWer}>{e.hund || e.wer || 'Ohne Namen'}{e.hund && e.wer ? <Text style={st.zeileWerLeise}> · {e.wer}</Text> : null}</Text>
          <Text style={st.zeileUnter}>{tagKurz(e.datum)}{e.zeit ? ` · ${e.zeit}` : ''} · {e.leistung}</Text>
          {e.neu === 'online' ? <Text style={st.neu}>Online gebucht, noch nicht im Kassenbuch</Text> : null}
          {e.neu === 'app' ? <Text style={st.neu}>Aus der App, unterwegs ins Kassenbuch</Text> : null}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Text style={st.zeileBetrag}>{e.zustand === 'karte' || e.zustand === 'frei' ? '–' : euro(e.betrag)}</Text>
          <Pille text={e.zustand === 'bezahlt' && e.zahlart ? `${z.text} · ${e.zahlart}` : z.text} art={z.art} />
        </View>
      </View>
      {kannAbhaken && !auf ? (
        <View style={{ flexDirection: 'row' }}>
          <Knopf text="Bezahlt" klein art="rand" icon="checkmark-circle-outline" onPress={() => setAuf(true)} />
        </View>
      ) : null}
      {kannAbhaken && auf ? (
        <View style={{ gap: 8 }}>
          <Leise klein>Wie hat {e.wer || 'der Kunde'} bezahlt?</Leise>
          <View style={st.chips}>
            {zahlarten.map((za) => (
              <Knopf key={za} text={za} klein art="gruen" onPress={() => abhaken!(e, za)} laedt={laedt} />
            ))}
            <Knopf text="Abbrechen" klein art="rand" onPress={() => setAuf(false)} aus={laedt} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function TerminForm({ kb, fertig, abbrechen }: { kb: KbAnsicht; fertig: (e: KbNeu) => Promise<boolean>; abbrechen: () => void }) {
  const heute = heuteIso();
  const [kunde, setKunde] = useState<KbKunde | null>(kb.kunden[0] ?? null);
  const [neuName, setNeuName] = useState('');
  const [neuHund, setNeuHund] = useState('');
  const [leistung, setLeistung] = useState('');
  const [tag, setTag] = useState<'heute' | 'morgen' | 'anders'>('heute');
  const [anders, setAnders] = useState('');
  const [uhr, setUhr] = useState('');
  const [betrag, setBetrag] = useState('');
  const [karte, setKarte] = useState(false);
  const [bezahlt, setBezahlt] = useState(false);
  const [zahlart, setZahlart] = useState(kb.zahlarten[0] ?? 'Bar');
  const [fehler, setFehler] = useState('');
  const [laedt, setLaedt] = useState(false);

  // Leistung und Preis vorschlagen: die zuletzt gebuchte Leistung des Kunden mit seinem letzten Preis
  const vorschlag = (k: KbKunde | null, l?: string) => {
    const key = l ?? (k && Object.keys(k.preise)[0]) ?? 'gruppe';
    setLeistung(key);
    const p = k?.preise[key] ?? kb.leistungen.find((x) => x.key === key)?.preis ?? 0;
    setBetrag(betragText(p));
    setKarte(!!k && key === 'gruppe' && k.karte > 0);
  };
  useEffect(() => { vorschlag(kb.kunden[0] ?? null); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const datum = tag === 'heute' ? heute : tag === 'morgen' ? plusTage(heute, 1) : datumLesen(anders);
  const leistungen = kb.leistungen.filter((l) => l.key !== 'abo');
  const kannKarte = !!kunde && leistung === 'gruppe';

  const los = async () => {
    setFehler('');
    if (!datum) { setFehler('Bitte gib das Datum als TT.MM. ein, zum Beispiel 24.12.'); return; }
    if (uhr.trim() && !/^\d{1,2}:\d{2}$/.test(uhr.trim())) { setFehler('Bitte gib die Uhrzeit als HH:MM ein, zum Beispiel 09:30.'); return; }
    const u = uhr.trim() ? uhr.trim().padStart(5, '0') : '';
    setLaedt(true);
    await fertig({
      art: 'termin', ...(kunde ? { wie: kunde.ref } : { kunde: neuName.trim(), hund: neuHund.trim() }),
      leistung, datum, uhrzeit: u, betrag: karte && kannKarte ? '0' : betrag.replace(',', '.'), karte: karte && kannKarte, bezahlt: bezahlt && !(karte && kannKarte), zahlart,
    });
    setLaedt(false);
  };

  return (
    <Kasten>
      <H2>Termin eintragen</H2>
      <Text style={st.titel}>Wer?</Text>
      <View style={st.chips}>
        {kb.kunden.map((k) => {
          const an = kunde?.ref === k.ref;
          return (
            <Pressable key={k.ref} onPress={() => { setKunde(k); vorschlag(k); }} accessibilityRole="radio" accessibilityState={{ selected: an }} style={[st.chip, an && st.chipAn]}>
              <Text style={[st.chipText, an && { color: farbe.weiss }]}>{k.hund || k.wer}</Text>
              {k.hund ? <Text style={[st.chipKlein, an && { color: farbe.aufGruen }]}>{k.wer}</Text> : null}
            </Pressable>
          );
        })}
        <Pressable onPress={() => { setKunde(null); vorschlag(null, leistung || 'gruppe'); }} accessibilityRole="radio" accessibilityState={{ selected: !kunde }} style={[st.chip, !kunde && st.chipAn]}>
          <Text style={[st.chipText, !kunde && { color: farbe.weiss }]}>+ Neu</Text>
        </Pressable>
      </View>
      {!kunde ? (
        <>
          <Feld titel="Name des Kunden" value={neuName} onChangeText={setNeuName} placeholder="Vor- und Nachname" autoCapitalize="words" />
          <Feld titel="Hund" value={neuHund} onChangeText={setNeuHund} placeholder="Name des Hundes" autoCapitalize="words" />
        </>
      ) : null}

      <Text style={st.titel}>Was?</Text>
      <Wahl werte={leistungen.map((l) => l.key)} wert={leistung} setWert={(l) => vorschlag(kunde, l)} text={(k) => leistungen.find((l) => l.key === k)?.name.replace(' (2 Std.)', '') ?? k} />

      <Text style={st.titel}>Wann?</Text>
      <Wahl werte={['heute', 'morgen', 'anders'] as ('heute' | 'morgen' | 'anders')[]} wert={tag} setWert={setTag}
        text={(w) => (w === 'heute' ? 'Heute' : w === 'morgen' ? 'Morgen' : 'Anderer Tag')} />
      {tag === 'anders' ? <Feld titel="Datum" zusatz="TT.MM." value={anders} onChangeText={setAnders} placeholder="24.12." keyboardType="numbers-and-punctuation" /> : null}
      <Feld titel="Uhrzeit" zusatz="freiwillig" value={uhr} onChangeText={setUhr} placeholder="09:00" keyboardType="numbers-and-punctuation" />

      {kannKarte ? (
        <Haken an={karte} onPress={() => setKarte(!karte)}>
          Über die 10er-Karte{kunde && kunde.karte > 0 ? ` (noch ${kunde.karte} ${kunde.karte === 1 ? 'Runde' : 'Runden'})` : ''}
        </Haken>
      ) : null}
      {!(karte && kannKarte) ? (
        <>
          <Feld titel="Betrag in €" value={betrag} onChangeText={setBetrag} keyboardType="decimal-pad" />
          <Haken an={bezahlt} onPress={() => setBezahlt(!bezahlt)}>Schon bezahlt</Haken>
          {bezahlt ? <Wahl werte={kb.zahlarten} wert={zahlart} setWert={setZahlart} /> : null}
        </>
      ) : null}

      {fehler ? <Hinweis text={fehler} fehler /> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Knopf text="Eintragen" icon="checkmark" onPress={los} laedt={laedt} /></View>
        <Knopf text="Abbrechen" art="rand" onPress={abbrechen} aus={laedt} />
      </View>
    </Kasten>
  );
}

function AusgabeForm({ kb, fertig, abbrechen }: { kb: KbAnsicht; fertig: (e: KbNeu) => Promise<boolean>; abbrechen: () => void }) {
  const heute = heuteIso();
  const [betrag, setBetrag] = useState('');
  const [text, setText] = useState('');
  const [kategorie, setKategorie] = useState(kb.kategorien[0] ?? 'Sonstiges');
  const [tag, setTag] = useState<'heute' | 'gestern' | 'anders'>('heute');
  const [anders, setAnders] = useState('');
  const [zahlart, setZahlart] = useState(kb.zahlarten[0] ?? 'Bar');
  const [fehler, setFehler] = useState('');
  const [laedt, setLaedt] = useState(false);
  const datum = tag === 'heute' ? heute : tag === 'gestern' ? plusTage(heute, -1) : datumLesen(anders);
  const los = async () => {
    setFehler('');
    if (!datum) { setFehler('Bitte gib das Datum als TT.MM. ein, zum Beispiel 17.12.'); return; }
    setLaedt(true);
    await fertig({ art: 'ausgabe', datum, betrag: betrag.replace(',', '.'), kategorie, text, zahlart });
    setLaedt(false);
  };
  return (
    <Kasten>
      <H2>Ausgabe eintragen</H2>
      <Feld titel="Betrag in €" value={betrag} onChangeText={setBetrag} keyboardType="decimal-pad" placeholder="0,00" />
      <Feld titel="Wofür?" value={text} onChangeText={setText} placeholder="zum Beispiel Tanken" />
      <Text style={st.titel}>Kategorie</Text>
      <Wahl werte={kb.kategorien} wert={kategorie} setWert={setKategorie} />
      <Text style={st.titel}>Wann?</Text>
      <Wahl werte={['heute', 'gestern', 'anders'] as ('heute' | 'gestern' | 'anders')[]} wert={tag} setWert={setTag}
        text={(w) => (w === 'heute' ? 'Heute' : w === 'gestern' ? 'Gestern' : 'Anderer Tag')} />
      {tag === 'anders' ? <Feld titel="Datum" zusatz="TT.MM." value={anders} onChangeText={setAnders} placeholder="17.12." keyboardType="numbers-and-punctuation" /> : null}
      <Text style={st.titel}>Bezahlt mit</Text>
      <Wahl werte={kb.zahlarten} wert={zahlart} setWert={setZahlart} />
      {fehler ? <Hinweis text={fehler} fehler /> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Knopf text="Eintragen" icon="checkmark" onPress={los} laedt={laedt} /></View>
        <Knopf text="Abbrechen" art="rand" onPress={abbrechen} aus={laedt} />
      </View>
    </Kasten>
  );
}

export function Kassenbuch() {
  const { abmelden, melde } = useSitzung();
  const [kb, setKb] = useState<KbAnsicht | null>(null);
  const [laedt, setLaedt] = useState(false);
  const [form, setForm] = useState<'termin' | 'ausgabe' | null>(null);
  const [meldung, setMeldung] = useState<{ text: string; fehler: boolean } | null>(null);
  const [beschaeftigt, setBeschaeftigt] = useState<string | null>(null);
  const [alleLetzten, setAlleLetzten] = useState(false);

  const raus = useCallback(async () => { await abmelden(); melde('Bitte melde dich noch einmal an.'); }, [abmelden, melde]);
  const lade = useCallback(async () => {
    setLaedt(true);
    try { setKb(await api.kassenbuch()); } catch (e) {
      if (e instanceof NichtAngemeldet) { await raus(); return; }
      setMeldung({ text: e instanceof Error && e.message ? e.message : 'Das Kassenbuch kann gerade nicht geladen werden.', fehler: true });
    }
    setLaedt(false);
  }, [raus]);
  useEffect(() => { lade(); }, [lade]);

  const senden = async (e: KbNeu): Promise<boolean> => {
    try {
      const a = await api.kbNeu(e);
      setMeldung({ text: a.text, fehler: !a.ok });
      if (a.ok) { setForm(null); await lade(); }
      return a.ok;
    } catch (x) {
      if (x instanceof NichtAngemeldet) { await raus(); return false; }
      setMeldung({ text: 'Das hat nicht geklappt. Bitte versuch es noch einmal.', fehler: true });
      return false;
    }
  };
  const abhaken = async (e: KbEintrag, zahlart: string) => {
    setBeschaeftigt(e.id);
    await senden({ art: 'bezahlt', doc: e.id, zahlart });
    setBeschaeftigt(null);
  };

  if (!kb) return <Seite titel="Kassenbuch">{meldung ? <Hinweis text={meldung.text} fehler={meldung.fehler} /> : <Laden />}</Seite>;

  const heute = heuteIso();
  const faellig = kb.eintraege.filter((e) => e.zustand === 'offen').sort((a, b) => (a.datum + a.zeit).localeCompare(b.datum + b.zeit));
  const kommend = kb.eintraege.filter((e) => e.datum >= heute && e.zustand !== 'offen').slice(0, 20);
  const letzte = kb.eintraege.filter((e) => e.datum < heute && e.zustand !== 'offen' && e.zustand !== 'geplant').reverse();
  const stand = standText(kb.stand);

  return (
    <Seite titel="Kassenbuch" neuLaden={lade} laedt={laedt}
      unter={stand ? `Stand aus dem Kassenbuch: ${stand}` + (kb.unterwegs ? ` · ${kb.unterwegs} aus der App unterwegs` : '') : 'Noch kein Stand aus dem Kassenbuch'}>
      {meldung?.text ? <Hinweis text={meldung.text} fehler={meldung.fehler} /> : null}

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={st.summe} accessible accessibilityLabel={`${monatName(kb.monat.monat)} eingenommen ${euro(kb.monat.ein)}`}>
          <Text style={st.summeTitel}>{monatName(kb.monat.monat)} eingenommen</Text>
          <Text style={st.summeZahl}>{euro(kb.monat.ein)}</Text>
        </View>
        <View style={[st.summe, kb.faellig > 0 && { backgroundColor: farbe.orangeHell }]} accessible accessibilityLabel={`Fällig ${euro(kb.faellig)}`}>
          <Text style={st.summeTitel}>Fällig</Text>
          <Text style={st.summeZahl}>{euro(kb.faellig)}</Text>
        </View>
      </View>
      <Leise klein>
        Ausgaben {euro(kb.monat.aus)} · Gewinn {euro(kb.monat.gewinn)}{kb.offen > kb.faellig ? ` · noch ${euro(kb.offen - kb.faellig)} für kommende Termine offen` : ''}
      </Leise>

      {form === 'termin' ? <TerminForm kb={kb} fertig={senden} abbrechen={() => setForm(null)} /> : null}
      {form === 'ausgabe' ? <AusgabeForm kb={kb} fertig={senden} abbrechen={() => setForm(null)} /> : null}
      {!form ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Knopf text="Termin" icon="add" onPress={() => { setMeldung(null); setForm('termin'); }} /></View>
          <View style={{ flex: 1 }}><Knopf text="Ausgabe" icon="remove" art="rand" onPress={() => { setMeldung(null); setForm('ausgabe'); }} /></View>
        </View>
      ) : null}

      <Kasten>
        <H2>{faellig.length ? `Fällig (${faellig.length})` : 'Fällig'}</H2>
        {faellig.length ? faellig.map((e) => <Zeile key={e.id} e={e} zahlarten={kb.zahlarten} abhaken={abhaken} laedt={beschaeftigt === e.id} />)
          : <Leise>Alles bezahlt. Gut so!</Leise>}
      </Kasten>

      <Kasten>
        <H2>Kommt noch</H2>
        {kommend.length ? kommend.map((e) => <Zeile key={e.id} e={e} zahlarten={kb.zahlarten} abhaken={abhaken} laedt={beschaeftigt === e.id} />)
          : <Leise>Keine kommenden Termine eingetragen.</Leise>}
      </Kasten>

      <Kasten>
        <H2>Zuletzt</H2>
        {letzte.length ? (alleLetzten ? letzte : letzte.slice(0, 5)).map((e) => <Zeile key={e.id} e={e} zahlarten={kb.zahlarten} laedt={false} />)
          : <Leise>In den letzten {kb.tage} Tagen ist nichts bezahlt eingetragen.</Leise>}
        {letzte.length > 5 ? <TextLink text={alleLetzten ? 'Weniger zeigen' : `Alle ${letzte.length} zeigen`} onPress={() => setAlleLetzten(!alleLetzten)} /> : null}
      </Kasten>

      <Kasten>
        <H2>Ausgaben</H2>
        {kb.ausgaben.length ? kb.ausgaben.slice(0, 5).map((a) => (
          <View key={a.id} style={[st.zeile, { flexDirection: 'row', gap: 12, alignItems: 'center' }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={st.zeileWer}>{a.text}</Text>
              <Text style={st.zeileUnter}>{tagKurz(a.datum)} · {a.kategorie}</Text>
              {a.neu === 'app' ? <Text style={st.neu}>Aus der App, unterwegs ins Kassenbuch</Text> : null}
            </View>
            <Text style={st.zeileBetrag}>{euro(a.betrag)}</Text>
          </View>
        )) : <Leise>Keine Ausgaben in den letzten {kb.tage} Tagen.</Leise>}
      </Kasten>

      <Kasten>
        <H2>Ausführlich im Browser</H2>
        <Leise>Monate und Jahr auswerten, Einträge ändern oder stornieren, exportieren: Das machst du im Kassenbuch im Browser. Was du hier einträgst, übernimmt es beim nächsten Öffnen von selbst.</Leise>
        {kb.link ? <Knopf text="Kassenbuch öffnen" art="rand" icon="book-outline" onPress={() => Linking.openURL(kb.link!)} /> : null}
      </Kasten>
    </Seite>
  );
}

const st = StyleSheet.create({
  summe: { flex: 1, backgroundColor: '#E4F0E9', borderRadius: radius.mittel, padding: 12, gap: 2 },
  summeTitel: { fontSize: 13, fontWeight: '600', color: farbe.leise },
  summeZahl: { fontSize: 22, fontWeight: '800', color: farbe.text },
  zeile: { borderTopWidth: 1, borderTopColor: farbe.linie, paddingTop: 10, gap: 8 },
  zeileWer: { fontSize: 15, fontWeight: '700', color: farbe.text },
  zeileWerLeise: { fontWeight: '400', color: farbe.leise },
  zeileUnter: { fontSize: 13, color: farbe.leise },
  zeileBetrag: { fontSize: 15, fontWeight: '700', color: farbe.text },
  neu: { fontSize: 12.5, color: '#9A4A12', fontWeight: '600' },
  titel: { fontSize: 14, fontWeight: '700', color: farbe.text, marginBottom: -4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 40, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.klein, borderWidth: 1.5, borderColor: farbe.linie,
    backgroundColor: farbe.flaeche, alignItems: 'center', justifyContent: 'center',
  },
  chipAn: { backgroundColor: farbe.gruen, borderColor: farbe.gruen },
  chipText: { fontSize: 15, fontWeight: '700', color: farbe.text },
  chipKlein: { fontSize: 11.5, color: farbe.leise },
});
