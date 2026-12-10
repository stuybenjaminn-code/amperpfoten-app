// Abholadressen und Termine ändern (seit 1.2.0).
// Die Regeln stehen auf dem Server: Abholadresse im Nahbereich ändert der Kunde selbst, weite Anfahrt und neue Zeiten gehen als Anfrage an Benny.

import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from './api';
import { heuteIso, plusTage, tagLang, tagTeile } from './datum';
import { farbe, radius } from './theme';
import { Adresse, FreierTag, KontoDaten, Termin } from './typen';
import { Feld, H2, Hinweis, Kasten, Knopf, Laden, Leise, TextLink } from './ui';

export const hatPlz = (a: string) => /(^|\D)\d{5}(\D|$)/.test(a);
const PLZ_FEHLT = 'Bitte gib die Adresse mit Postleitzahl an, z. B. „Musterweg 1, 82140 Olching“.';

/** Auswahl aus den gespeicherten Adressen, dazu „Andere Adresse“ mit Eingabefeld. */
export function AdressWahl({ adressen, wert, setWert, titel }: { adressen: Adresse[]; wert: string; setWert: (a: string) => void; titel?: string }) {
  const bekannt = adressen.some((a) => a.adresse === wert);
  const [andere, setAndere] = useState(!bekannt);
  const zeile = (an: boolean, onPress: () => void, oben: string, unten?: string) => (
    <Pressable key={oben + (unten ?? '')} onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected: an }} style={[st.wahl, an && st.wahlAn]}>
      <Ionicons name={an ? 'radio-button-on' : 'radio-button-off'} size={22} color={an ? farbe.gruen : '#9BA89F'} />
      <View style={{ flex: 1 }}>
        <Text style={st.wahlName}>{oben}</Text>
        {unten ? <Text style={st.wahlUnter}>{unten}</Text> : null}
      </View>
    </Pressable>
  );
  return (
    <View style={{ gap: 8 }} accessibilityRole="radiogroup">
      {titel ? <Text style={st.titel}>{titel}</Text> : null}
      {adressen.map((a) => zeile(!andere && a.adresse === wert, () => { setAndere(false); setWert(a.adresse); }, a.name || a.adresse, a.name ? a.adresse : undefined))}
      {zeile(andere, () => { if (!andere) { setAndere(true); setWert(''); } }, 'Andere Adresse')}
      {andere ? <Feld titel="Abholadresse" value={wert} onChangeText={setWert} placeholder="Straße, Hausnummer, PLZ Ort" autoComplete="street-address" textContentType="fullStreetAddress" /> : null}
    </View>
  );
}

/** Unter einem Online-Termin: Abholadresse ändern oder Verschieben anfragen. */
export function TerminAendern({ t, daten, modus, fertig, abbrechen }: {
  t: Termin; daten: KontoDaten; modus: 'adresse' | 'zeit'; fertig: (text: string, fehler: boolean) => void; abbrechen: () => void;
}) {
  const adressen = daten.adressen ?? [];
  const [adresse, setAdresse] = useState(t.adresse ?? '');
  const [woanders, setWoanders] = useState(false);
  const [tage, setTage] = useState<FreierTag[] | null>(modus === 'zeit' ? null : []);
  const [tag, setTag] = useState<string | null>(null);
  const [zeit, setZeit] = useState<string | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [schickt, setSchickt] = useState(false);

  const ab = Date.now() + (daten.verschiebenStd ?? 24) * 3600e3;
  const laden = async () => {
    if (!t.art) return;
    setTage(null);
    try {
      const j = await api.freieZeiten(t.art, plusTage(heuteIso(), 1));
      const gut = j.tage.map((d) => ({ ...d, zeiten: d.zeiten.filter((z) => new Date(`${d.datum}T${z.zeit}:00`).getTime() >= ab) }));
      setTage(gut);
      setTag((alt) => alt ?? gut.find((d) => d.zeiten.length)?.datum ?? null);
    } catch (e) {
      setTage([]);
      setFehler(e instanceof Error ? e.message : 'Die freien Zeiten können gerade nicht geladen werden.');
    }
  };
  useEffect(() => { if (modus === 'zeit') laden(); }, [modus]); // eslint-disable-line react-hooks/exhaustive-deps

  const senden = async () => {
    setFehler(null);
    if (modus === 'adresse' || woanders) { if (!hatPlz(adresse)) { setFehler(PLZ_FEHLT); return; } }
    setSchickt(true);
    const a = modus === 'adresse'
      ? await api.abholungAendern(t.id, adresse.trim())
      : await api.verschieben(t.id, tag!, zeit!, woanders ? adresse.trim() : undefined);
    setSchickt(false);
    if (!a.ok) { setFehler(a.text || 'Das hat nicht geklappt.'); if (modus === 'zeit') { setZeit(null); laden(); } return; }
    fertig(a.text, false);
  };

  const zeiten = tage?.find((d) => d.datum === tag)?.zeiten ?? [];
  return (
    <View style={st.form}>
      {modus === 'adresse' ? (
        <>
          <AdressWahl adressen={adressen} wert={adresse} setWert={setAdresse} titel={`Wo soll ich ${t.hund || 'deinen Hund'} abholen?`} />
          <Leise klein>Liegt die Adresse weiter weg, schaue ich zuerst, ob ich die Fahrt einplanen kann. Bis ich zusage, bleibt alles wie bisher.</Leise>
        </>
      ) : (
        <>
          <Text style={st.titel}>Auf wann möchtest du verschieben?</Text>
          {tage === null ? <Laden /> : (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
                {tage.map((d) => {
                  const n = d.zeiten.length, an = d.datum === tag, teil = tagTeile(d.datum);
                  return (
                    <Pressable key={d.datum} disabled={!n} onPress={() => { setTag(d.datum); setZeit(null); }}
                      accessibilityRole="button" accessibilityState={{ selected: an, disabled: !n }} accessibilityLabel={`${tagLang(d.datum)}, ${n ? n + ' frei' : 'belegt'}`}
                      style={[st.tag, an && st.tagAn, !n && { opacity: 0.45 }]}>
                      <Text style={[st.tagWt, an && { color: farbe.aufGruen }]}>{teil.wt.toUpperCase()}</Text>
                      <Text style={[st.tagDatum, an && { color: farbe.weiss }]}>{teil.tag}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              {zeiten.length ? (
                <View style={st.zeiten}>
                  {zeiten.map((z) => {
                    const an = z.zeit === zeit;
                    return (
                      <Pressable key={z.zeit} onPress={() => setZeit(z.zeit)} accessibilityRole="button" accessibilityState={{ selected: an }} accessibilityLabel={`${z.zeit} Uhr`}
                        style={[st.zeit, an && st.zeitAn]}>
                        <Text style={[st.zeitText, an && { color: farbe.weiss }]}>{z.zeit}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : <Leise klein>{tag ? 'An diesem Tag ist leider nichts mehr frei.' : 'In den nächsten Tagen ist leider nichts frei. Schreib mir gern per WhatsApp.'}</Leise>}
            </>
          )}
          {woanders
            ? <AdressWahl adressen={adressen} wert={adresse} setWert={setAdresse} titel="Abholung am neuen Termin" />
            : <TextLink text="Abholung woanders?" onPress={() => setWoanders(true)} />}
          <Leise klein>Die neue Zeit halte ich dir frei und bestätige sie per E-Mail. Bis dahin bleibt dein Termin, wie er ist.</Leise>
        </>
      )}
      {fehler ? <Hinweis text={fehler} fehler /> : null}
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        <Knopf text={modus === 'adresse' ? 'Speichern' : 'Verschiebung anfragen'} klein onPress={senden} laedt={schickt} aus={modus === 'zeit' && !(tag && zeit)} />
        <Knopf text="Abbrechen" klein art="rand" onPress={abbrechen} aus={schickt} />
      </View>
    </View>
  );
}

/** „Meine Abholadressen“: anlegen, benennen, ändern, löschen. */
export function AdressenKasten({ daten, neuLaden, melde }: { daten: KontoDaten; neuLaden: () => Promise<void>; melde: (text: string, fehler: boolean) => void }) {
  const L = daten.adressen ?? [];
  const [bearb, setBearb] = useState<string | null>(null);   // Adress-Kennung, 'neu' oder 'weg:<id>'
  const [name, setName] = useState('');
  const [adresse, setAdresse] = useState('');
  const [fehler, setFehler] = useState<string | null>(null);
  const [schickt, setSchickt] = useState(false);
  const hund = daten.kommend.find((t) => t.hund)?.hund;

  const oeffne = (a: Adresse | null) => { setBearb(a ? a.id : 'neu'); setName(a?.name ?? ''); setAdresse(a?.adresse ?? ''); setFehler(null); };
  const speichern = async (weg?: string) => {
    if (!weg && !hatPlz(adresse)) { setFehler(PLZ_FEHLT); return; }
    setSchickt(true);
    const a = weg ? await api.adresseSpeichern({ id: weg, weg: true })
      : await api.adresseSpeichern({ id: bearb && bearb !== 'neu' ? bearb : undefined, name: name.trim(), adresse: adresse.trim() });
    setSchickt(false);
    if (!a.ok) { setFehler(a.text || 'Das hat nicht geklappt.'); if (weg) melde(a.text, true); return; }
    setBearb(null);
    melde(a.text, false);
    await neuLaden();
  };
  const form = (
    <View style={st.form}>
      <Feld titel="Name" zusatz="(z. B. Zuhause, Arbeit, Eltern)" value={name} onChangeText={setName} maxLength={40} />
      <Feld titel="Adresse mit Postleitzahl" value={adresse} onChangeText={setAdresse} placeholder="Straße, Hausnummer, PLZ Ort" autoComplete="street-address" textContentType="fullStreetAddress" maxLength={160} />
      {fehler ? <Hinweis text={fehler} fehler /> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Knopf text="Speichern" klein onPress={() => speichern()} laedt={schickt} />
        <Knopf text="Abbrechen" klein art="rand" onPress={() => setBearb(null)} aus={schickt} />
      </View>
    </View>
  );
  return (
    <Kasten>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <H2>Meine Abholadressen</H2>
        {bearb === null && L.length < (daten.adressenMax ?? 10) ? <Knopf text="Dazu" klein art="rand" icon="add" onPress={() => oeffne(null)} /> : null}
      </View>
      {L.length ? L.map((a) => bearb === a.id ? <View key={a.id}>{form}</View> : (
        <View key={a.id} style={st.zeile}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={st.wahlName}>{a.name || 'Ohne Namen'}</Text>
            <Text style={st.wahlUnter}>{a.adresse}</Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 10 }}>
            <TextLink text="Bearbeiten" onPress={() => oeffne(a)} />
            {bearb === 'weg:' + a.id
              ? <TextLink text="Wirklich löschen?" rot onPress={() => speichern(a.id)} />
              : <TextLink text="Löschen" onPress={() => setBearb('weg:' + a.id)} />}
          </View>
        </View>
      )) : <Leise>Noch keine Adresse gespeichert. Jede Abholadresse, die du beim Buchen angibst, merke ich mir hier.</Leise>}
      {bearb === 'neu' ? form : null}
      <Leise klein>Beim Buchen und bei jedem Termin wählst du einfach aus, wo ich {hund || 'deinen Hund'} abholen soll.</Leise>
    </Kasten>
  );
}

const st = StyleSheet.create({
  form: { gap: 12, backgroundColor: '#F4EFE4', borderRadius: radius.mittel, padding: 12 },
  titel: { fontSize: 15, fontWeight: '700', color: farbe.text },
  wahl: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.mittel, borderWidth: 1.5, borderColor: farbe.linie, backgroundColor: farbe.flaeche },
  wahlAn: { borderColor: farbe.gruen, backgroundColor: '#EDF4EF' },
  wahlName: { fontSize: 15, fontWeight: '700', color: farbe.text },
  wahlUnter: { fontSize: 14, color: farbe.leise, marginTop: 2 },
  zeile: { flexDirection: 'row', gap: 10, borderTopWidth: 1, borderTopColor: farbe.linie, paddingTop: 12 },
  tag: { width: 70, paddingVertical: 10, borderRadius: radius.mittel, borderWidth: 1.5, borderColor: farbe.linie, backgroundColor: farbe.flaeche, alignItems: 'center', gap: 2 },
  tagAn: { backgroundColor: farbe.gruen, borderColor: farbe.gruen },
  tagWt: { fontSize: 12, fontWeight: '700', color: farbe.leise, letterSpacing: 0.5 },
  tagDatum: { fontSize: 14, fontWeight: '700', color: farbe.text },
  zeiten: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  zeit: { minWidth: 76, minHeight: 44, paddingHorizontal: 12, borderRadius: radius.klein, borderWidth: 1.5, borderColor: farbe.linie, backgroundColor: farbe.flaeche, alignItems: 'center', justifyContent: 'center' },
  zeitAn: { backgroundColor: farbe.orange, borderColor: farbe.orange },
  zeitText: { fontSize: 15, fontWeight: '700', color: farbe.text },
});
