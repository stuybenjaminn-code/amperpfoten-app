// Bennys Bereich: die Runden von heute und morgen, mit einem Tipp Bescheid geben und Fotos schicken.
// Darunter die Buchungen der letzten 30 Tage aus dem Kassenbuch und der Weg ins Kassenbuch.

import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { api, istBeispiel, NichtAngemeldet } from '../api';
import { euro, heuteIso, tagKurz, tagLang } from '../datum';
import { zeigeAufDiesemGeraet } from '../mitteilungen';
import { useSitzung } from '../sitzung';
import { farbe, radius } from '../theme';
import { MeinTag, Monat, MonatsZeile, Runde, RundenHund } from '../typen';
import { H2, Hinweis, Kasten, Knopf, Laden, Leise, Pille, Seite, TextLink } from '../ui';

const karte = (adresse: string) =>
  Linking.openURL((Platform.OS === 'ios' ? 'http://maps.apple.com/?q=' : 'https://www.google.com/maps/search/?api=1&query=') + encodeURIComponent(adresse));
const anrufen = (nummer: string) => Linking.openURL('tel:' + nummer.replace(/[^0-9+]/g, ''));

/** 01.12., 20:15 Uhr aus einem Zeitpunkt des Servers. */
const standText = (s: string) => {
  const d = new Date(s);
  if (!s || isNaN(d.getTime())) return '';
  const z = (n: number) => String(n).padStart(2, '0');
  return `${z(d.getDate())}.${z(d.getMonth() + 1)}., ${z(d.getHours())}:${z(d.getMinutes())} Uhr`;
};

const ZUSTAND: Record<string, { text: string; art: 'gut' | 'neutral' | 'offen' | 'weg' }> = {
  bezahlt: { text: 'Bezahlt', art: 'gut' },
  offen: { text: 'Offen', art: 'offen' },
  karte: { text: '10er-Karte', art: 'neutral' },
  frei: { text: 'Kostenlos', art: 'neutral' },
};

function Zeile({ z }: { z: MonatsZeile }) {
  const zu = ZUSTAND[z.zustand] ?? { text: z.zustand, art: 'neutral' as const };
  return (
    <View style={st.zeile}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={st.zeileWer}>{z.wer || 'Ohne Namen'}</Text>
        <Text style={st.zeileUnter}>{tagKurz(z.datum)}{z.zeit ? ` · ${z.zeit}` : ''} · {z.leistung}</Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <Text style={st.zeileBetrag}>{z.zustand === 'karte' || z.zustand === 'frei' ? '–' : euro(z.betrag)}</Text>
        <Pille text={zu.text} art={zu.art} />
      </View>
    </View>
  );
}

function LetzteTage({ monat }: { monat: Monat | null }) {
  const [offen, setOffen] = useState(false);
  if (!monat) {
    return (
      <Kasten>
        <H2>Letzte 30 Tage</H2>
        <Leise>Hier stehen deine Buchungen mit den Summen, sobald das Kassenbuch sie übertragen hat. Tipp dafür im Kassenbuch einmal auf „Kundenbereich aktualisieren“.</Leise>
      </Kasten>
    );
  }
  const stand = standText(monat.stand);
  return (
    <Kasten>
      <H2>Letzte {monat.tage} Tage</H2>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={st.summe} accessible accessibilityLabel={`Eingenommen ${euro(monat.eingenommen)}`}>
          <Text style={st.summeTitel}>Eingenommen</Text>
          <Text style={st.summeZahl}>{euro(monat.eingenommen)}</Text>
        </View>
        <View style={[st.summe, monat.offen > 0 && { backgroundColor: farbe.orangeHell }]} accessible accessibilityLabel={`Noch offen ${euro(monat.offen)}`}>
          <Text style={st.summeTitel}>Noch offen</Text>
          <Text style={st.summeZahl}>{euro(monat.offen)}</Text>
        </View>
      </View>
      <Leise klein>
        {monat.zeilen.length === 1 ? '1 Buchung' : `${monat.zeilen.length} Buchungen`} seit {tagKurz(monat.von)}
        {stand ? ` Stand aus dem Kassenbuch: ${stand}.` : ''}
      </Leise>
      {monat.zeilen.length > 0 ? (
        <TextLink text={offen ? 'Buchungen ausblenden' : 'Buchungen zeigen'} onPress={() => setOffen(!offen)} />
      ) : null}
      {offen ? monat.zeilen.map((z, i) => <Zeile key={i} z={z} />) : null}
    </Kasten>
  );
}

export function Heute() {
  const { abmelden, melde } = useSitzung();
  const [tag, setTag] = useState<MeinTag | null>(null);
  const [laedt, setLaedt] = useState(false);
  const [beschaeftigt, setBeschaeftigt] = useState<string | null>(null);
  const [fragt, setFragt] = useState<string | null>(null);
  const [meldung, setMeldung] = useState<{ text: string; fehler: boolean } | null>(null);

  const raus = useCallback(async () => { await abmelden(); melde('Bitte melde dich noch einmal an.'); }, [abmelden, melde]);

  const lade = useCallback(async () => {
    setLaedt(true);
    try { setTag(await api.meinTag()); } catch (e) {
      if (e instanceof NichtAngemeldet) { await raus(); return; }
      setTag((alt) => alt ?? { runden: [], monat: null });
      setMeldung({ text: e instanceof Error && e.message ? e.message : 'Die Runden können gerade nicht geladen werden.', fehler: true });
    }
    setLaedt(false);
  }, [raus]);
  useEffect(() => { lade(); }, [lade]);

  const melden = async (r: Runde, stand: 'unterwegs' | 'beendet') => {
    setBeschaeftigt(r.id);
    try {
      const a = await api.rundeMelden(r.id, stand);
      setMeldung({ text: a.text, fehler: !a.ok });
      if (a.ok && istBeispiel()) {
        // In der Vorschau zeigt dieses Handy, was die Kunden bekommen würden.
        const erster = r.hunde[0].hund;
        await zeigeAufDiesemGeraet('Amperpfoten', stand === 'unterwegs' ? `${erster} ist abgeholt. Die Runde geht los!` : `Die Runde ist zu Ende. ${erster} ist wieder zu Hause.`);
      }
    } catch (e) {
      if (e instanceof NichtAngemeldet) { await raus(); return; }
    }
    setBeschaeftigt(null);
    await lade();
  };

  // Online-Buchung absagen: gilt sofort auf dem Server, der Kunde bekommt immer die Absage-Mail.
  const absagen = async (h: RundenHund) => {
    if (!h.buchung) return;
    if (fragt !== h.buchung) { setFragt(h.buchung); return; }
    setBeschaeftigt('ab' + h.buchung);
    try {
      const a = await api.terminAbsagen(h.buchung);
      setMeldung({ text: a.text, fehler: !a.ok });
    } catch (e) {
      if (e instanceof NichtAngemeldet) { await raus(); return; }
      setMeldung({ text: 'Das hat nicht geklappt. Bitte versuch es noch einmal.', fehler: true });
    }
    setBeschaeftigt(null); setFragt(null);
    await lade();
  };

  const foto = async (r: Runde, h: RundenHund) => {
    const wahl = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (wahl.canceled || !wahl.assets[0]) return;
    setBeschaeftigt(r.id + h.id);
    try {
      const a = await api.fotoSenden(r.id, h.id, wahl.assets[0].uri);
      setMeldung({ text: a.text, fehler: !a.ok });
    } catch (e) {
      if (e instanceof NichtAngemeldet) { await raus(); return; }
      setMeldung({ text: 'Das Foto konnte nicht geschickt werden. Bitte versuch es noch einmal.', fehler: true });
    }
    setBeschaeftigt(null);
    await lade();
  };

  if (!tag) return <Seite titel="Mein Tag"><Laden /></Seite>;

  const runden = tag.runden;
  const heute = heuteIso();
  const tage = [...new Set(runden.map((r) => r.datum))].sort();
  const rundenHeute = runden.filter((r) => r.datum === heute);
  const hundeHeute = rundenHeute.reduce((n, r) => n + r.hunde.length, 0);
  const kassenbuch = tag.kassenbuch;

  return (
    <Seite
      titel="Mein Tag" neuLaden={lade} laedt={laedt}
      unter={`${tagLang(heute)} · ${rundenHeute.length === 1 ? '1 Runde' : `${rundenHeute.length} Runden`}, ${hundeHeute === 1 ? '1 Hund' : `${hundeHeute} Hunde`}`}
    >
      {meldung?.text ? <Hinweis text={meldung.text} fehler={meldung.fehler} /> : null}
      {runden.length === 0 ? <Kasten><Leise>Heute und morgen steht nichts an.</Leise></Kasten> : null}

      {tage.map((d) => (
        <View key={d} style={{ gap: 12 }}>
          {d !== heute ? <Text style={st.tag}>{tagLang(d)}</Text> : null}
          {runden.filter((r) => r.datum === d).map((r) => (
            <Kasten key={r.id} style={r.stand === 'unterwegs' ? { borderColor: farbe.orange, borderWidth: 2 } : r.stand === 'beendet' ? { opacity: 0.75 } : undefined}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                  <Text style={st.zeit}>{r.zeit} Uhr</Text>
                  <Text style={st.leistung}>{r.leistung} · {r.hunde.length} {r.hunde.length === 1 ? 'Hund' : 'Hunde'}</Text>
                </View>
                <Pille text={r.stand === 'geplant' ? 'Geplant' : r.stand === 'unterwegs' ? 'Unterwegs' : 'Beendet'} art={r.stand === 'unterwegs' ? 'offen' : r.stand === 'beendet' ? 'gut' : 'neutral'} />
              </View>

              {r.hunde.map((h) => (
                <View key={h.id} style={st.hund}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={st.pfote}><Ionicons name="paw" size={18} color={farbe.gruen} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={st.hundName}>{h.hund}</Text>
                      {h.halter || h.app === false ? (
                        <Text style={st.halter}>{[h.halter, h.app === false ? 'ohne App' : ''].filter(Boolean).join(' · ')}</Text>
                      ) : null}
                    </View>
                    {h.foto ? <Ionicons name="checkmark-circle" size={22} color={farbe.gruen2} accessibilityLabel="Foto geschickt" /> : null}
                    {r.stand !== 'geplant' && d === heute && h.fotoGeht !== false ? (
                      <Knopf text={h.foto ? 'Noch eins' : 'Foto'} klein art="rand" icon="camera-outline" onPress={() => foto(r, h)} laedt={beschaeftigt === r.id + h.id} />
                    ) : null}
                  </View>
                  {h.adresse ? (
                    <Pressable onPress={() => karte(h.adresse)} accessibilityRole="link" accessibilityLabel={`${h.adresse} in der Karte öffnen`} style={st.adresse}>
                      <Ionicons name="location-outline" size={16} color={farbe.leise} />
                      <Text style={st.adresseText}>{h.adresse}</Text>
                    </Pressable>
                  ) : null}
                  {h.telefon ? (
                    <Pressable onPress={() => anrufen(h.telefon!)} accessibilityRole="link" accessibilityLabel={`${h.halter || h.hund} anrufen, ${h.telefon}`} style={st.adresse}>
                      <Ionicons name="call-outline" size={16} color={farbe.leise} />
                      <Text style={st.adresseText}>{h.telefon}</Text>
                    </Pressable>
                  ) : null}
                  {h.hinweis ? <Text style={st.hinweis}>{h.hinweis}</Text> : null}
                  {h.buchung && r.stand === 'geplant' ? (fragt === h.buchung ? (
                    <View style={{ gap: 8 }}>
                      <Leise klein>Termin von {h.hund} wirklich absagen? {h.halter || 'Der Kunde'} bekommt sofort eine Absage per E-Mail, die Zeit wird wieder frei.</Leise>
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <Knopf text="Ja, absagen" klein onPress={() => absagen(h)} laedt={beschaeftigt === 'ab' + h.buchung} />
                        <Knopf text="Nein" klein art="rand" onPress={() => setFragt(null)} aus={beschaeftigt === 'ab' + h.buchung} />
                      </View>
                    </View>
                  ) : <TextLink rot text="Termin absagen" onPress={() => absagen(h)} />) : null}
                  {r.stand !== 'geplant' && d === heute && h.fotoGeht === false ? (
                    <Leise klein>Fotos gehen erst, wenn {h.halter || 'der Halter'} im Kundenbereich steht (im Kassenbuch „Kundenbereich aktualisieren“).</Leise>
                  ) : null}
                </View>
              ))}

              {d === heute && r.stand === 'geplant' ? (
                <Knopf text="Alle abgeholt, Runde startet" icon="play" onPress={() => melden(r, 'unterwegs')} laedt={beschaeftigt === r.id} />
              ) : null}
              {r.stand === 'unterwegs' ? (
                <Knopf text="Runde beendet, alle zu Hause" art="gruen" icon="home-outline" onPress={() => melden(r, 'beendet')} laedt={beschaeftigt === r.id} />
              ) : null}
            </Kasten>
          ))}
        </View>
      ))}

      {runden.length > 0 ? <Leise klein>Mit jedem Knopf bekommen die Halter dieser Runde, die die App haben, eine Mitteilung aufs Handy.</Leise> : null}

      <LetzteTage monat={tag.monat} />

      {kassenbuch ? (
        <Kasten>
          <H2>Kassenbuch</H2>
          <Leise>Buchungen eintragen, Zahlungen abhaken, stornieren: Das machst du weiter im Kassenbuch. Es öffnet sich im Browser.</Leise>
          <Knopf text="Kassenbuch öffnen" art="rand" icon="book-outline" onPress={() => Linking.openURL(kassenbuch)} />
        </Kasten>
      ) : null}
    </Seite>
  );
}

const st = StyleSheet.create({
  tag: { fontSize: 17, fontWeight: '700', color: farbe.text, marginTop: 8 },
  zeit: { fontSize: 22, fontWeight: '800', color: farbe.text },
  leistung: { fontSize: 14, color: farbe.leise },
  hund: { borderTopWidth: 1, borderTopColor: farbe.linie, paddingTop: 12, gap: 6 },
  pfote: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#E4F0E9', alignItems: 'center', justifyContent: 'center' },
  hundName: { fontSize: 17, fontWeight: '700', color: farbe.text },
  halter: { fontSize: 14, color: farbe.leise },
  adresse: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32 },
  adresseText: { fontSize: 14, color: farbe.leise, textDecorationLine: 'underline' },
  hinweis: { fontSize: 14, lineHeight: 20, color: '#7A3D10', backgroundColor: farbe.orangeHell, borderRadius: radius.klein, padding: 10, overflow: 'hidden' },
  summe: { flex: 1, backgroundColor: '#E4F0E9', borderRadius: radius.mittel, padding: 12, gap: 2 },
  summeTitel: { fontSize: 13, fontWeight: '600', color: farbe.leise },
  summeZahl: { fontSize: 22, fontWeight: '800', color: farbe.text },
  zeile: { flexDirection: 'row', gap: 12, alignItems: 'center', borderTopWidth: 1, borderTopColor: farbe.linie, paddingTop: 10 },
  zeileWer: { fontSize: 15, fontWeight: '700', color: farbe.text },
  zeileUnter: { fontSize: 13, color: farbe.leise },
  zeileBetrag: { fontSize: 15, fontWeight: '700', color: farbe.text },
});
