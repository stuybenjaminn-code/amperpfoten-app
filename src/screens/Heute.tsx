// Bennys Bereich: die Runden von heute und morgen, mit einem Tipp Bescheid geben und Fotos schicken.

import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { api, istBeispiel } from '../api';
import { heuteIso, tagLang } from '../datum';
import { zeigeAufDiesemGeraet } from '../mitteilungen';
import { farbe, radius } from '../theme';
import { Runde, RundenHund } from '../typen';
import { Hinweis, Kasten, Knopf, Laden, Leise, Pille, Seite } from '../ui';

const karte = (adresse: string) =>
  Linking.openURL((Platform.OS === 'ios' ? 'http://maps.apple.com/?q=' : 'https://www.google.com/maps/search/?api=1&query=') + encodeURIComponent(adresse));

export function Heute() {
  const [runden, setRunden] = useState<Runde[] | null>(null);
  const [laedt, setLaedt] = useState(false);
  const [beschaeftigt, setBeschaeftigt] = useState<string | null>(null);
  const [meldung, setMeldung] = useState<{ text: string; fehler: boolean } | null>(null);

  const lade = useCallback(async () => {
    setLaedt(true);
    try { setRunden(await api.runden()); } catch (e) {
      setRunden([]);
      setMeldung({ text: e instanceof Error ? e.message : 'Die Runden können gerade nicht geladen werden.', fehler: true });
    }
    setLaedt(false);
  }, []);
  useEffect(() => { lade(); }, [lade]);

  const melden = async (r: Runde, stand: 'unterwegs' | 'beendet') => {
    setBeschaeftigt(r.id);
    const a = await api.rundeMelden(r.id, stand);
    setBeschaeftigt(null);
    setMeldung({ text: a.text, fehler: !a.ok });
    if (a.ok && istBeispiel()) {
      // In der Vorschau zeigt dieses Handy, was die Kunden bekommen würden.
      const erster = r.hunde[0].hund;
      await zeigeAufDiesemGeraet('Amperpfoten', stand === 'unterwegs' ? `${erster} ist abgeholt. Die Runde geht los!` : `Die Runde ist zu Ende. ${erster} ist wieder zu Hause.`);
    }
    await lade();
  };

  const foto = async (r: Runde, h: RundenHund) => {
    const wahl = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (wahl.canceled || !wahl.assets[0]) return;
    setBeschaeftigt(r.id + h.hund);
    const a = await api.fotoSenden(r.id, h.hund, wahl.assets[0].uri);
    setBeschaeftigt(null);
    setMeldung({ text: a.text, fehler: !a.ok });
    await lade();
  };

  if (!runden) return <Seite titel="Mein Tag"><Laden /></Seite>;

  const heute = heuteIso();
  const tage = [...new Set(runden.map((r) => r.datum))].sort();
  const hundeHeute = runden.filter((r) => r.datum === heute).reduce((n, r) => n + r.hunde.length, 0);

  return (
    <Seite
      titel="Mein Tag" neuLaden={lade} laedt={laedt}
      unter={`${tagLang(heute)} · ${runden.filter((r) => r.datum === heute).length} Runden, ${hundeHeute} Hunde`}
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
                <View key={h.hund} style={st.hund}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={st.pfote}><Ionicons name="paw" size={18} color={farbe.gruen} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={st.hundName}>{h.hund}</Text>
                      <Text style={st.halter}>{h.halter}</Text>
                    </View>
                    {h.foto ? <Ionicons name="checkmark-circle" size={22} color={farbe.gruen2} accessibilityLabel="Foto geschickt" /> : null}
                    {r.stand !== 'geplant' && d === heute ? (
                      <Knopf text={h.foto ? 'Noch eins' : 'Foto'} klein art="rand" icon="camera-outline" onPress={() => foto(r, h)} laedt={beschaeftigt === r.id + h.hund} />
                    ) : null}
                  </View>
                  <Pressable onPress={() => karte(h.adresse)} accessibilityRole="link" accessibilityLabel={`${h.adresse} in der Karte öffnen`} style={st.adresse}>
                    <Ionicons name="location-outline" size={16} color={farbe.leise} />
                    <Text style={st.adresseText}>{h.adresse}</Text>
                  </Pressable>
                  {h.hinweis ? <Text style={st.hinweis}>{h.hinweis}</Text> : null}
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

      <Leise klein>Mit jedem Knopf bekommen die Halter dieser Runde eine Mitteilung aufs Handy.</Leise>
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
});
