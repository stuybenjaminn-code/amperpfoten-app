import React, { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { AdressenKasten, TerminAendern } from '../aendern';
import { api } from '../api';
import { euro, tagKurz } from '../datum';
import { WHATSAPP } from '../einstellungen';
import { farbe } from '../theme';
import { Angebot, Karte, KontoDaten, Termin } from '../typen';
import { kartenName, standardKarte } from '../konto';
import { H2, Hinweis, Kasten, Knopf, Laden, Leise, Pille, Seite, TextLink } from '../ui';

function ZustandPille({ t, kommend }: { t: Termin; kommend: boolean }) {
  if (t.zustand === 'bezahlt') return <Pille text="Bezahlt" art="gut" />;
  if (t.zustand === 'karte') return <Pille text="10er-Karte" art="gut" />;
  if (t.zustand === 'frei') return <Pille text="Kostenlos" />;
  if (t.zustand === 'abgesagt') return <Pille text="Abgesagt" art="weg" />;
  return kommend ? <Pille text="Zahlung beim Termin" /> : <Pille text="Offen" art="offen" />;
}

function KartenKasten({ k, mehrere, kaufen }: { k: Karte; mehrere: boolean; kaufen?: React.ReactNode }) {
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
        {rest === 0 ? (kaufen ? 'Die Karte ist aufgebraucht. Eine neue kannst du gleich hier kaufen.' : 'Die Karte ist aufgebraucht. Sag mir einfach Bescheid, wenn du eine neue möchtest.')
          : rest <= 2 ? (kaufen ? 'Die Karte ist bald aufgebraucht. Eine neue kannst du gleich hier kaufen.' : 'Die Karte ist bald aufgebraucht. Sag mir einfach Bescheid, wenn du eine neue möchtest.')
            : 'Schon eingeplante Runden zählen als genutzt.'}
      </Text>
      {rest <= 2 ? kaufen : null}
    </Kasten>
  );
}

export function Termine({ daten, laedt, neuLaden, zumBuchen }: {
  daten: KontoDaten | null; laedt: boolean; neuLaden: () => Promise<void>; zumBuchen: () => void;
}) {
  const [frage, setFrage] = useState<string | null>(null);
  const [sagtAb, setSagtAb] = useState(false);
  const [meldung, setMeldung] = useState<{ text: string; fehler: boolean } | null>(null);
  const [zahlt, setZahlt] = useState<string | null>(null);
  const [aendert, setAendert] = useState<{ id: string; modus: 'adresse' | 'zeit' } | null>(null);
  const [zieht, setZieht] = useState<string | null>(null);

  if (!daten) return <Seite titel="Termine" neuLaden={neuLaden} laedt={laedt}><Laden /></Seite>;

  const absagen = async (id: string) => {
    setSagtAb(true);
    const a = await api.absagen(id);
    setSagtAb(false);
    setFrage(null);
    setMeldung({ text: a.text || 'Das hat nicht geklappt.', fehler: !a.ok });
    await neuLaden();
  };

  // Bezahlt wird auf der Seite von Stripe im Browser. Kommt die App wieder nach vorn, lädt sie den neuen Stand.
  // Mit hinterlegter Karte (karte) wird direkt abgebucht. Nur wenn die Bank eine Bestätigung will, öffnet sich deren Seite.
  const bezahlen = async (was: string, termin?: string, karte?: string) => {
    setZahlt(termin ? 'termin:' + termin : was);
    setMeldung(null);
    const a = await api.bezahlen(was, termin, karte);
    if (a.ok && !a.url) { setMeldung({ text: a.text || 'Danke, bezahlt!', fehler: false }); await neuLaden(); }
    else if (a.ok && a.url) {
      try { await Linking.openURL(a.url); } catch { setMeldung({ text: 'Die Bezahlseite lässt sich auf diesem Handy nicht öffnen.', fehler: true }); }
    } else setMeldung({ text: a.text || 'Das hat nicht geklappt.', fehler: true });
    setZahlt(null);
  };
  const zahlen = daten.zahlen?.an ? daten.zahlen : null;
  const sk = standardKarte(daten);
  // Ein Bezahl-Knopf: mit hinterlegter Karte ein Tipp, darunter der Weg über die Bezahlseite
  const zahlKnopf = (text: string, was: string, termin?: string, klein?: boolean, art?: 'voll' | 'rand') => {
    const laeuft = zahlt === (termin ? 'termin:' + termin : was);
    return sk ? (
      <View style={{ gap: 8 }}>
        <Knopf text={text} klein={klein} art={art} icon="card-outline" onPress={() => bezahlen(was, termin, sk.id)} laedt={laeuft} aus={!!zahlt} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14 }}>
          <Text style={st.klein}>mit {kartenName(sk)}</Text>
          <TextLink text="Andere Karte" onPress={() => { if (!zahlt) bezahlen(was, termin); }} />
        </View>
      </View>
    ) : <Knopf text={text} klein={klein} art={art} icon="card-outline" onPress={() => bezahlen(was, termin)} laedt={laeuft} aus={!!zahlt} />;
  };
  const karteNeu = !!daten.zahlen?.karteNeu;
  const angebot: Angebot | undefined = zahlen?.angebote.find((x) => x.id === 'karte10');
  const kaufKnopf = angebot && !karteNeu
    ? zahlKnopf(`Neue Karte kaufen · ${euro(angebot.betrag)}`, angebot.id)
    : undefined;

  const zurueckziehen = async (id: string) => {
    setZieht(id);
    const a = await api.zurueckziehen(id);
    setZieht(null);
    setMeldung({ text: a.text || 'Das hat nicht geklappt.', fehler: !a.ok });
    await neuLaden();
  };
  const geaendert = async (text: string, fehler: boolean) => { setAendert(null); setMeldung({ text, fehler }); await neuLaden(); };

  const vor = daten.name.trim().split(/\s+/)[0];
  const karten = daten.karten.filter((k) => k.gekauft > 0);
  const zeile = (t: Termin, kommend: boolean) => (
    <View key={t.id} style={[st.zeile, t.zustand === 'abgesagt' && { opacity: 0.6 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={st.wann}>{t.datum === daten.heute ? 'Heute' : tagKurz(t.datum)}{t.zeit ? ` · ${t.zeit} Uhr` : ''}</Text>
          <Text style={st.was}>{t.leistung}{t.anzahl > 1 ? ' × ' + t.anzahl : ''}{t.hund ? ' · ' + t.hund : ''}</Text>
          {kommend && t.adresse ? <Text style={st.was}>Abholung: {t.adresse}</Text> : null}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          {t.zustand === 'offen' || t.zustand === 'bezahlt' ? <Text style={st.preis}>{euro(t.betrag)}</Text> : null}
          <ZustandPille t={t} kommend={kommend} />
        </View>
      </View>
      {kommend && t.quelle === 'web' && t.wunsch ? (
        <View style={st.wunsch}>
          <Text style={st.wunschText}>
            Änderung angefragt: {[t.wunsch.neueZeit ? `${tagKurz(t.wunsch.datum)} · ${t.wunsch.zeit} Uhr` : '', t.wunsch.neueAdresse ? 'Abholung ' + t.wunsch.adresse : ''].filter(Boolean).join(', ')}.
            {' '}Ich melde mich per E-Mail, bis dahin bleibt alles wie oben.
          </Text>
          <TextLink text={zieht === t.id ? 'Wird zurückgezogen …' : 'Anfrage zurückziehen'} onPress={() => { if (!zieht) zurueckziehen(t.id); }} />
        </View>
      ) : null}
      {kommend && t.quelle === 'web' && aendert?.id === t.id ? (
        <TerminAendern t={t} daten={daten} modus={aendert.modus} fertig={geaendert} abbrechen={() => setAendert(null)} />
      ) : kommend && t.quelle === 'web' && frage !== t.id && (t.adresseAenderbar || (t.verschiebbar && !t.wunsch)) ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18 }}>
          {t.adresseAenderbar ? <TextLink text="Abholadresse ändern" onPress={() => { setAendert({ id: t.id, modus: 'adresse' }); setFrage(null); setMeldung(null); }} /> : null}
          {t.verschiebbar && !t.wunsch && t.art ? <TextLink text="Termin verschieben" onPress={() => { setAendert({ id: t.id, modus: 'zeit' }); setFrage(null); setMeldung(null); }} /> : null}
        </View>
      ) : null}
      {kommend && t.quelle === 'web' && aendert?.id === t.id ? null : kommend && t.quelle === 'web' && frage === t.id ? (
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
          {t.quelle === 'web' ? `Weniger als ${daten.absageStd} Stunden bis zum Termin. Verschieben oder absagen bitte per ` : 'Ändern oder absagen: per '}
          <Text style={st.kleinLink} accessibilityRole="link" onPress={() => Linking.openURL(WHATSAPP)}>WhatsApp</Text>.
        </Text>
      ) : null}
      {zahlen?.termine && t.zustand === 'offen' && t.betrag > 0 && (kommend || t.sicher) ? (
        zahlKnopf(`Jetzt bezahlen · ${euro(t.betrag)}`, 'termin', t.id, true)
      ) : null}
    </View>
  );

  return (
    <Seite titel={`Hallo${vor ? ' ' + vor : ''}!`} neuLaden={neuLaden} laedt={laedt}>
      {meldung ? <Hinweis text={meldung.text} fehler={meldung.fehler} /> : null}
      {karten.map((k, i) => <KartenKasten key={i} k={k} mehrere={karten.length > 1} kaufen={kaufKnopf} />)}

      {karteNeu ? (
        <Kasten>
          <H2>Neue 10er-Karte ist bezahlt</H2>
          <Leise>Danke! Ich trage sie gleich ein, dann siehst du sie hier.</Leise>
        </Kasten>
      ) : null}

      <Kasten>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <H2>Kommende Termine</H2>
          <Knopf text="Buchen" klein icon="add" onPress={zumBuchen} />
        </View>
        {daten.kommend.length ? daten.kommend.map((t) => zeile(t, true)) : <Leise>Gerade steht kein Termin an.</Leise>}
      </Kasten>

      {daten.adressen ? <AdressenKasten daten={daten} neuLaden={neuLaden} melde={(text, fehler) => setMeldung({ text, fehler })} /> : null}

      {daten.offen > 0 ? (
        <Kasten>
          <H2>Noch offen: {euro(daten.offen)}</H2>
          {zahlen ? (
            <>
              <Leise>Das kannst du gleich hier mit Karte bezahlen oder wie bisher beim nächsten Termin. Alles auf einmal oder unten im Verlauf jeden Termin einzeln.</Leise>
              {zahlKnopf(`Alles bezahlen · ${euro(daten.offen)}`, 'offen')}
            </>
          ) : <Leise>Das kannst du einfach beim nächsten Termin bezahlen, bar oder mit Karte.</Leise>}
        </Kasten>
      ) : null}

      {zahlen && angebot && !karteNeu && !karten.some((k) => k.gekauft - k.genutzt <= 2) ? (
        <Kasten>
          <H2>{angebot.name}</H2>
          <Leise>{euro(angebot.betrag)}{angebot.hinweis ? ' · ' + angebot.hinweis : ''}. {karten.length ? 'Du kannst schon jetzt die nächste kaufen.' : 'Bezahlt wird sicher mit Karte, Apple Pay oder Google Pay.'}</Leise>
          {zahlKnopf(`10er-Karte kaufen · ${euro(angebot.betrag)}`, angebot.id, undefined, false, 'rand')}
        </Kasten>
      ) : null}

      {daten.zahlen?.bezahlt.length ? (
        <Kasten>
          <H2>Mit Karte bezahlt</H2>
          {daten.zahlen.bezahlt.map((z, i) => (
            <View key={i} style={[st.zeile, { flexDirection: 'row', justifyContent: 'space-between', gap: 10 }]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={st.wann}>{tagKurz(z.datum)}</Text>
                <Text style={st.was}>{z.name}</Text>
              </View>
              <Text style={st.preis}>{euro(z.betrag)}</Text>
            </View>
          ))}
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
  wunsch: { backgroundColor: '#E4F0E9', borderRadius: 10, padding: 10, gap: 6 },
  wunschText: { fontSize: 14, lineHeight: 20, color: farbe.text },
});
