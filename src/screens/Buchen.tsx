import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AdressWahl } from '../aendern';
import { api } from '../api';
import { tagLang, tagTeile } from '../datum';
import { SERVER, TELEFON_ANZEIGE } from '../einstellungen';
import { farbe, radius } from '../theme';
import { FreierTag, KontoDaten, LEISTUNGEN, Leistung } from '../typen';
import { Feld, H2, Haken, Hinweis, Kasten, Knopf, Laden, Leise, Seite } from '../ui';

export function Buchen({ daten, gebucht, zurueck }: {
  daten: KontoDaten | null; gebucht: () => Promise<void> | void; zurueck?: () => void;
}) {
  const [leistung, setLeistung] = useState<Leistung>(daten ? 'gruppe' : 'kennenlernen');
  const [tage, setTage] = useState<FreierTag[] | null>(null);
  const [starts, setStarts] = useState<string[]>([]);
  const [naechster, setNaechster] = useState<string | undefined>();
  const [tag, setTag] = useState<string | null>(null);
  const [zeit, setZeit] = useState<string | null>(null);
  const [ladefehler, setLadefehler] = useState<string | null>(null);

  const [name, setName] = useState(daten?.name ?? '');
  const [hund, setHund] = useState(daten?.hund ?? '');
  const [telefon, setTelefon] = useState(daten?.telefon ?? '');
  const [email, setEmail] = useState(daten?.mail ?? '');
  const [adresse, setAdresse] = useState(daten?.adressen?.[0]?.adresse ?? daten?.adresse ?? '');
  const [karte, setKarte] = useState(false);
  const [kartenzahlung, setKartenzahlung] = useState(false);   // Der Server bietet Bezahlen mit Karte an
  const [gleichZahlen, setGleichZahlen] = useState(true);
  const [nachricht, setNachricht] = useState('');
  const [ok, setOk] = useState(false);
  const [schickt, setSchickt] = useState(false);
  const [meldung, setMeldung] = useState<{ text: string; fehler: boolean } | null>(null);
  const geoeffnet = useRef(Date.now());
  const anfrage = useRef(0);

  const lade = useCallback(async (l: Leistung, von?: string) => {
    const nr = ++anfrage.current;
    setTage(null);
    setLadefehler(null);
    try {
      const j = await api.freieZeiten(l, von);
      if (nr !== anfrage.current) return;
      setTage(j.tage);
      setKartenzahlung(!!j.karte);
      setNaechster(j.mehr ? j.naechster : undefined);
      setStarts((alt) => (von ? (alt.includes(von) ? alt.slice(0, alt.indexOf(von) + 1) : [...alt, von]) : ['']));
      setTag(j.tage.find((t) => t.zeiten.length)?.datum ?? j.tage[0]?.datum ?? null);
      setZeit(null);
    } catch (e) {
      if (nr !== anfrage.current) return;
      setTage([]);
      setLadefehler(`${e instanceof Error ? e.message : 'Die freien Zeiten können gerade nicht geladen werden.'} Schreib mir gern per WhatsApp: ${TELEFON_ANZEIGE}`);
    }
  }, []);

  useEffect(() => { lade(leistung); }, [lade, leistung]);

  const l = LEISTUNGEN.find((x) => x.id === leistung)!;
  const restKarte = daten?.karten.reduce((n, k) => n + Math.max(0, k.gekauft - k.genutzt), 0) ?? 0;
  const karteMoeglich = leistung === 'gruppe' && restKarte > 0;
  const zeiten = tage?.find((t) => t.datum === tag)?.zeiten ?? [];
  const gewaehlt = !!(tag && zeit);
  const ueberKarte = karte && karteMoeglich;
  const zahlWahl = kartenzahlung && leistung !== 'kennenlernen' && !ueberKarte;
  const zahltGleich = zahlWahl && gleichZahlen;
  const kosten = leistung === 'kennenlernen' ? 'Kostenlos'
    : ueberKarte ? 'Über deine 10er-Karte'
      : zahltGleich ? `Gesamtpreis ${l.preis}, du zahlst gleich mit Karte`
        : `Gesamtpreis ${l.preis}, zahlbar beim Termin (bar oder Karte)${kartenzahlung ? ' oder später in der App' : ''}`;

  const senden = async () => {
    if (!tag || !zeit) { setMeldung({ text: 'Bitte wähle einen Tag und eine Uhrzeit.', fehler: true }); return; }
    const fehlt = ([[name, 'deinen Namen'], [hund, 'den Namen deines Hundes'], [telefon, 'deine Telefonnummer'], [email, 'deine E-Mail-Adresse']] as const)
      .find(([w]) => !w.trim());
    if (fehlt) { setMeldung({ text: `Bitte trag ${fehlt[1]} ein.`, fehler: true }); return; }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setMeldung({ text: 'Bitte prüf deine E-Mail-Adresse.', fehler: true }); return; }
    if (!ok) { setMeldung({ text: 'Bitte bestätige noch den Hinweis zum Datenschutz.', fehler: true }); return; }
    setSchickt(true);
    const a = await api.buchen({
      leistung, datum: tag, uhrzeit: zeit, name: name.trim(), hund: hund.trim(), telefon: telefon.trim(), email: email.trim(),
      adresse: adresse.trim(), karte: ueberKarte, gleichZahlen: zahltGleich, nachricht: nachricht.trim(), geoeffnet: geoeffnet.current,
    });
    setSchickt(false);
    let text = a.text || (a.ok ? 'Gebucht!' : 'Die Buchung hat nicht geklappt.');
    if (a.ok && a.url) {
      // Der Termin ist gebucht. Bezahlt wird auf der Seite von Stripe im Browser.
      try { await Linking.openURL(a.url); text += ' Die Bezahlseite ist jetzt offen.'; }
      catch { text += ' Die Bezahlseite lässt sich auf diesem Handy nicht öffnen. Du kannst unter „Termine“ mit Karte zahlen oder bar beim Termin.'; }
    }
    setMeldung({ text, fehler: !a.ok });
    if (a.ok) {
      setNachricht(''); setKarte(false); geoeffnet.current = Date.now();
      await gebucht();
    }
    await lade(leistung, starts[starts.length - 1] || undefined);
  };

  return (
    <Seite titel="Termin buchen" unter="Such dir eine freie Zeit aus. Du siehst nur Zeiten, die wirklich frei sind.">
      {zurueck ? <Knopf text="Zurück zur Anmeldung" art="rand" klein icon="chevron-back" onPress={zurueck} /> : null}

      <Kasten>
        <H2>1. Was möchtest du buchen?</H2>
        <View style={{ gap: 8 }} accessibilityRole="radiogroup">
          {LEISTUNGEN.map((x) => {
            const an = x.id === leistung;
            return (
              <Pressable
                key={x.id} onPress={() => { setLeistung(x.id); setMeldung(null); }}
                accessibilityRole="radio" accessibilityState={{ selected: an }}
                style={[st.wahl, an && st.wahlAn]}
              >
                <Ionicons name={an ? 'radio-button-on' : 'radio-button-off'} size={22} color={an ? farbe.gruen : '#9BA89F'} />
                <View style={{ flex: 1 }}>
                  <Text style={st.wahlName}>{x.name}</Text>
                  <Text style={st.wahlUnter}>{x.dauer} · {x.preis}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </Kasten>

      <Kasten>
        <H2>2. Tag und Uhrzeit</H2>
        {tage === null ? <Laden /> : ladefehler ? <Hinweis text={ladefehler} fehler /> : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
              {starts.length > 1 ? (
                <Pressable style={st.blaettern} accessibilityRole="button" accessibilityLabel="Frühere Tage" onPress={() => lade(leistung, starts[starts.length - 2] || undefined)}>
                  <Ionicons name="chevron-back" size={20} color={farbe.text} />
                </Pressable>
              ) : null}
              {tage.map((t) => {
                const n = t.zeiten.length, an = t.datum === tag, teil = tagTeile(t.datum);
                return (
                  <Pressable
                    key={t.datum} disabled={!n} onPress={() => { setTag(t.datum); setZeit(null); }}
                    accessibilityRole="button" accessibilityState={{ selected: an, disabled: !n }}
                    accessibilityLabel={`${tagLang(t.datum)}, ${n ? n + ' frei' : 'belegt'}`}
                    style={[st.tag, an && st.tagAn, !n && { opacity: 0.45 }]}
                  >
                    <Text style={[st.tagWt, an && { color: farbe.aufGruen }]}>{teil.wt.toUpperCase()}</Text>
                    <Text style={[st.tagDatum, an && { color: farbe.weiss }]}>{teil.tag}</Text>
                    <Text style={[st.tagFrei, an && { color: '#CFE1D7' }]}>{n ? `${n} frei` : 'belegt'}</Text>
                  </Pressable>
                );
              })}
              {naechster ? (
                <Pressable style={st.blaettern} accessibilityRole="button" accessibilityLabel="Spätere Tage" onPress={() => lade(leistung, naechster)}>
                  <Ionicons name="chevron-forward" size={20} color={farbe.text} />
                </Pressable>
              ) : null}
            </ScrollView>

            {zeiten.length ? (
              <View style={st.zeiten}>
                {zeiten.map((z) => {
                  const an = z.zeit === zeit;
                  return (
                    <Pressable
                      key={z.zeit} onPress={() => { setZeit(z.zeit); setMeldung(null); }}
                      accessibilityRole="button" accessibilityState={{ selected: an }} accessibilityLabel={`${z.zeit} Uhr`}
                      style={[st.zeit, an && st.zeitAn]}
                    >
                      <Text style={[st.zeitText, an && { color: farbe.weiss }]}>{z.zeit}</Text>
                      {leistung === 'gruppe' && z.plaetze < 4 ? (
                        <Text style={[st.zeitPlatz, an && { color: farbe.orangeHell }]}>noch {z.plaetze} {z.plaetze === 1 ? 'Platz' : 'Plätze'}</Text>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            ) : <Leise>An diesem Tag ist leider nichts mehr frei.</Leise>}
          </>
        )}
        <Leise klein>{l.hinweis}</Leise>
      </Kasten>

      <Kasten>
        <H2>3. Deine Angaben</H2>
        {!gewaehlt ? <Leise>Bitte wähle zuerst eine Uhrzeit.</Leise> : (
          <>
            <Text style={st.auswahl}>{tagLang(tag!)}, {zeit} Uhr · {l.name}{leistung.startsWith('einzel') ? ' ' + l.dauer.replace('Minuten', 'Min.') : ''}</Text>
            <Feld titel="Dein Name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" />
            <Feld titel="Name des Hundes" value={hund} onChangeText={setHund} />
            <Feld titel="Telefon / WhatsApp" value={telefon} onChangeText={setTelefon} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
            <Feld titel="E-Mail" zusatz="(für die Bestätigung)" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
            {daten?.adressen?.length
              ? <AdressWahl adressen={daten.adressen} wert={adresse} setWert={setAdresse} titel="Wo soll ich deinen Hund abholen?" />
              : <Feld titel="Abholadresse" value={adresse} onChangeText={setAdresse} placeholder="Straße, Hausnummer, PLZ Ort" autoComplete="street-address" textContentType="fullStreetAddress" />}
            {karteMoeglich ? (
              <Haken an={karte} onPress={() => setKarte(!karte)}>
                Über meine 10er-Karte abrechnen (noch {restKarte} {restKarte === 1 ? 'Runde' : 'Runden'} übrig).
              </Haken>
            ) : null}
            {zahlWahl ? (
              <View style={{ gap: 8 }} accessibilityRole="radiogroup">
                <Text style={st.zahlTitel}>Wie möchtest du bezahlen?</Text>
                {([[true, 'Gleich mit Karte zahlen', 'Sicher über Stripe, auch mit Apple Pay und Google Pay.'],
                  [false, 'Beim Termin oder später', 'Bar oder mit Karte beim Termin, oder später hier in der App.']] as const).map(([wert, titel, unter]) => {
                  const an = gleichZahlen === wert;
                  return (
                    <Pressable key={titel} onPress={() => setGleichZahlen(wert)} accessibilityRole="radio" accessibilityState={{ selected: an }} style={[st.wahl, an && st.wahlAn]}>
                      <View style={{ flex: 1 }}>
                        <Text style={st.zahlName}>{titel}</Text>
                        <Text style={st.zahlUnter}>{unter}</Text>
                      </View>
                      <Ionicons name={an ? 'radio-button-on' : 'radio-button-off'} size={22} color={an ? farbe.gruen : '#9BA89F'} />
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
            <Feld titel="Nachricht" zusatz="(optional, z. B. Besonderheiten deines Hundes)" value={nachricht} onChangeText={setNachricht} multiline />
            <Haken an={ok} onPress={() => setOk(!ok)}>
              Ich bin einverstanden, dass meine Angaben für die Buchung gespeichert und per E-Mail verschickt werden. Mehr dazu in der{' '}
              <Text style={st.link} accessibilityRole="link" onPress={() => Linking.openURL(SERVER + '/#datenschutz')}>Datenschutzerklärung</Text>.
            </Haken>
            <View style={st.summe}>
              <Text style={st.summeTitel}>{l.name} am {tagLang(tag!)}, {zeit} Uhr</Text>
              <Text style={st.summeText}>{kosten}. Absagen kannst du bis 24 Stunden vorher.</Text>
            </View>
          </>
        )}
        {meldung ? <Hinweis text={meldung.text} fehler={meldung.fehler} /> : null}
        {gewaehlt ? (
          <Knopf text={leistung === 'kennenlernen' ? 'Kostenlos buchen' : zahltGleich ? 'Buchen und mit Karte zahlen' : 'Zahlungspflichtig buchen'} icon={zahltGleich ? 'card-outline' : undefined} onPress={senden} laedt={schickt} />
        ) : null}
      </Kasten>
    </Seite>
  );
}

const st = StyleSheet.create({
  wahl: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.mittel, borderWidth: 1.5, borderColor: farbe.linie,
    backgroundColor: farbe.flaeche,
  },
  wahlAn: { borderColor: farbe.gruen, backgroundColor: '#EDF4EF' },
  wahlName: { fontSize: 16, fontWeight: '700', color: farbe.text },
  wahlUnter: { fontSize: 14, color: farbe.leise, marginTop: 2 },
  tag: {
    width: 78, paddingVertical: 10, borderRadius: radius.mittel, borderWidth: 1.5, borderColor: farbe.linie, backgroundColor: farbe.flaeche,
    alignItems: 'center', gap: 2,
  },
  tagAn: { backgroundColor: farbe.gruen, borderColor: farbe.gruen },
  tagWt: { fontSize: 12, fontWeight: '700', color: farbe.leise, letterSpacing: 0.5 },
  tagDatum: { fontSize: 15, fontWeight: '700', color: farbe.text },
  tagFrei: { fontSize: 12, color: farbe.leise },
  blaettern: {
    width: 44, borderRadius: radius.mittel, borderWidth: 1.5, borderColor: farbe.linie, backgroundColor: farbe.flaeche, alignItems: 'center', justifyContent: 'center',
  },
  zeiten: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  zeit: {
    minWidth: 96, minHeight: 48, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.klein, borderWidth: 1.5, borderColor: farbe.linie,
    backgroundColor: farbe.flaeche, alignItems: 'center', justifyContent: 'center',
  },
  zeitAn: { backgroundColor: farbe.orange, borderColor: farbe.orange },
  zeitText: { fontSize: 16, fontWeight: '700', color: farbe.text },
  zeitPlatz: { fontSize: 12, color: '#9A4A12' },
  auswahl: { fontSize: 15, fontWeight: '700', color: farbe.gruen },
  zahlTitel: { fontSize: 14, fontWeight: '700', color: farbe.text },
  zahlName: { fontSize: 16, fontWeight: '700', color: farbe.text },
  zahlUnter: { fontSize: 13, lineHeight: 18, color: farbe.leise },
  link: { color: farbe.gruen, textDecorationLine: 'underline', fontWeight: '600' },
  summe: { borderRadius: radius.klein, backgroundColor: '#F4EFE4', padding: 12, gap: 4 },
  summeTitel: { fontSize: 15, fontWeight: '700', color: farbe.text },
  summeText: { fontSize: 14, lineHeight: 20, color: farbe.leise },
});
