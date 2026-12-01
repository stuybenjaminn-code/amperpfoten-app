import React, { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { api } from '../api';
import { euro, tagKurz } from '../datum';
import { WHATSAPP } from '../einstellungen';
import { farbe } from '../theme';
import { Karte, KontoDaten, Termin } from '../typen';
import { H2, Hinweis, Kasten, Knopf, Laden, Leise, Pille, Seite, TextLink } from '../ui';

function ZustandPille({ t, kommend }: { t: Termin; kommend: boolean }) {
  if (t.zustand === 'bezahlt') return <Pille text="Bezahlt" art="gut" />;
  if (t.zustand === 'karte') return <Pille text="10er-Karte" art="gut" />;
  if (t.zustand === 'frei') return <Pille text="Kostenlos" />;
  if (t.zustand === 'abgesagt') return <Pille text="Abgesagt" art="weg" />;
  return kommend ? <Pille text="Zahlung beim Termin" /> : <Pille text="Offen" art="offen" />;
}

function KartenKasten({ k, mehrere }: { k: Karte; mehrere: boolean }) {
  const rest = Math.max(0, k.gekauft - k.genutzt);
  const punkte = Math.max(10, Math.min(30, k.gekauft));
  return (
    <Kasten style={{ backgroundColor: farbe.gruen, borderColor: farbe.gruen }}>
      <Text style={st.karteTitel}>10er-Karte{mehrere && k.hund ? ' · ' + k.hund : ''}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }} accessible accessibilityLabel={`${rest} von ${k.gekauft} Runden übrig`}>
        <Text style={st.karteZahl}>{rest}</Text>
        <Text style={st.karteText}>von {k.gekauft} {k.gekauft === 1 ? 'Runde' : 'Runden'} übrig</Text>
      </View>
      {k.gekauft <= 30 ? (
        <View style={st.punkte} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {Array.from({ length: punkte }, (_, i) => (
            <View key={i} style={[st.punkt, i < Math.min(k.genutzt, punkte) && st.punktWeg]} />
          ))}
        </View>
      ) : null}
      <Text style={st.karteHinweis}>
        {rest === 0 ? 'Die Karte ist aufgebraucht. Sag mir einfach Bescheid, wenn du eine neue möchtest.'
          : rest <= 2 ? 'Die Karte ist bald aufgebraucht. Sag mir einfach Bescheid, wenn du eine neue möchtest.'
            : 'Schon eingeplante Runden zählen als genutzt.'}
      </Text>
    </Kasten>
  );
}

export function Termine({ daten, laedt, neuLaden, zumBuchen }: {
  daten: KontoDaten | null; laedt: boolean; neuLaden: () => Promise<void>; zumBuchen: () => void;
}) {
  const [frage, setFrage] = useState<string | null>(null);
  const [sagtAb, setSagtAb] = useState(false);
  const [meldung, setMeldung] = useState<{ text: string; fehler: boolean } | null>(null);

  if (!daten) return <Seite titel="Termine" neuLaden={neuLaden} laedt={laedt}><Laden /></Seite>;

  const absagen = async (id: string) => {
    setSagtAb(true);
    const a = await api.absagen(id);
    setSagtAb(false);
    setFrage(null);
    setMeldung({ text: a.text || 'Das hat nicht geklappt.', fehler: !a.ok });
    await neuLaden();
  };

  const vor = daten.name.trim().split(/\s+/)[0];
  const karten = daten.karten.filter((k) => k.gekauft > 0);
  const zeile = (t: Termin, kommend: boolean) => (
    <View key={t.id} style={[st.zeile, t.zustand === 'abgesagt' && { opacity: 0.6 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={st.wann}>{t.datum === daten.heute ? 'Heute' : tagKurz(t.datum)}{t.zeit ? ` · ${t.zeit} Uhr` : ''}</Text>
          <Text style={st.was}>{t.leistung}{t.anzahl > 1 ? ' × ' + t.anzahl : ''}{t.hund ? ' · ' + t.hund : ''}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          {t.zustand === 'offen' || t.zustand === 'bezahlt' ? <Text style={st.preis}>{euro(t.betrag)}</Text> : null}
          <ZustandPille t={t} kommend={kommend} />
        </View>
      </View>
      {kommend && t.quelle === 'web' && frage === t.id ? (
        <View style={{ gap: 10 }}>
          <Text style={st.was}>Termin wirklich absagen?</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Knopf text="Ja, absagen" klein onPress={() => absagen(t.id)} laedt={sagtAb} />
            <Knopf text="Nein" klein art="rand" onPress={() => setFrage(null)} aus={sagtAb} />
          </View>
        </View>
      ) : kommend && t.quelle === 'web' && t.absagbar ? (
        <TextLink text="Termin absagen" onPress={() => { setFrage(t.id); setMeldung(null); }} />
      ) : kommend ? (
        <Text style={st.klein}>
          {t.quelle === 'web' ? `Weniger als ${daten.absageStd} Stunden bis zum Termin. Absagen bitte per ` : 'Ändern oder absagen: per '}
          <Text style={st.kleinLink} accessibilityRole="link" onPress={() => Linking.openURL(WHATSAPP)}>WhatsApp</Text>.
        </Text>
      ) : null}
    </View>
  );

  return (
    <Seite titel={`Hallo${vor ? ' ' + vor : ''}!`} neuLaden={neuLaden} laedt={laedt}>
      {meldung ? <Hinweis text={meldung.text} fehler={meldung.fehler} /> : null}
      {karten.map((k, i) => <KartenKasten key={i} k={k} mehrere={karten.length > 1} />)}

      <Kasten>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <H2>Kommende Termine</H2>
          <Knopf text="Buchen" klein icon="add" onPress={zumBuchen} />
        </View>
        {daten.kommend.length ? daten.kommend.map((t) => zeile(t, true)) : <Leise>Gerade steht kein Termin an.</Leise>}
      </Kasten>

      {daten.offen > 0 ? (
        <Kasten>
          <H2>Noch offen: {euro(daten.offen)}</H2>
          <Leise>Das kannst du einfach beim nächsten Termin bezahlen, bar oder mit Karte.</Leise>
        </Kasten>
      ) : null}

      {daten.vergangen.length ? (
        <Kasten>
          <H2>Verlauf</H2>
          {daten.vergangen.map((t) => zeile(t, false))}
        </Kasten>
      ) : null}
    </Seite>
  );
}

const st = StyleSheet.create({
  karteTitel: { color: farbe.aufGruen, fontSize: 15, fontWeight: '700', opacity: 0.85 },
  karteZahl: { color: farbe.weiss, fontSize: 52, fontWeight: '800', lineHeight: 56 },
  karteText: { color: farbe.aufGruen, fontSize: 17, fontWeight: '600' },
  karteHinweis: { color: '#CFE1D7', fontSize: 13, lineHeight: 18 },
  punkte: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  punkt: { width: 20, height: 20, borderRadius: 10, backgroundColor: farbe.orange },
  punktWeg: { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#5E8A77' },
  zeile: { borderTopWidth: 1, borderTopColor: farbe.linie, paddingTop: 12, gap: 8 },
  wann: { fontSize: 16, fontWeight: '700', color: farbe.text },
  was: { fontSize: 15, color: farbe.leise },
  preis: { fontSize: 15, fontWeight: '700', color: farbe.text },
  klein: { fontSize: 13, lineHeight: 18, color: farbe.leise },
  kleinLink: { color: farbe.gruen, textDecorationLine: 'underline', fontWeight: '600' },
});
