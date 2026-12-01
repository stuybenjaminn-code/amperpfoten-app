import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { bildFuer } from '../api';
import { tagLang } from '../datum';
import { farbe, radius } from '../theme';
import { Bild, KontoDaten } from '../typen';
import { Kasten, Laden, Leise, Seite } from '../ui';

function Foto({ b, datum, oeffnen }: { b: Bild; datum: string; oeffnen: () => void }) {
  const [kaputt, setKaputt] = useState(false);
  const name = `${b.art === 'tracker' ? 'Route der Runde' : 'Foto von der Runde'} am ${tagLang(datum)}`;
  return (
    <Pressable onPress={oeffnen} disabled={kaputt} accessibilityRole="imagebutton" accessibilityLabel={name} style={st.foto}>
      {!kaputt
        ? <Image source={bildFuer(b, true)} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setKaputt(true)} />
        : <Ionicons name={b.art === 'tracker' ? 'map-outline' : 'image-outline'} size={34} color={farbe.fluss} />}
      {b.art === 'tracker' ? <View style={st.marke}><Text style={st.markeText}>Route</Text></View> : null}
    </Pressable>
  );
}

export function Runden({ daten, laedt, neuLaden }: { daten: KontoDaten | null; laedt: boolean; neuLaden: () => Promise<void> }) {
  const [gross, setGross] = useState<Bild | null>(null);
  if (!daten) return <Seite titel="Von euren Runden" neuLaden={neuLaden} laedt={laedt}><Laden /></Seite>;

  const tage = [...new Set(daten.bilder.map((b) => b.datum))].sort().reverse();
  const runden = daten.vergangen.filter((t) => t.zustand !== 'abgesagt').length;

  return (
    <Seite
      titel="Von euren Runden" neuLaden={neuLaden} laedt={laedt}
      unter={runden >= 3 ? `Schon ${runden >= 60 ? 'über 60' : runden} gemeinsame Runden. Schön, dass ihr dabei seid!` : undefined}
    >
      {tage.length === 0 ? (
        <Kasten><Leise>Nach jeder Runde findest du hier ein Foto und ein paar Worte dazu.</Leise></Kasten>
      ) : tage.map((d) => (
        <Kasten key={d}>
          <Text style={st.tag}>{tagLang(d)}</Text>
          {daten.bilder.filter((b) => b.datum === d && b.art === 'notiz').map((b) => <Text key={b.id} style={st.notiz}>{b.text}</Text>)}
          <View style={st.raster}>
            {daten.bilder.filter((b) => b.datum === d && b.art !== 'notiz').map((b) => <Foto key={b.id} b={b} datum={d} oeffnen={() => setGross(b)} />)}
          </View>
        </Kasten>
      ))}
      {tage.length ? (
        <Leise klein>Tipp auf ein Bild, um es groß zu sehen. Die Einträge bleiben {Math.round(daten.fotoTage / 30)} Monate hier, danach werden sie gelöscht.</Leise>
      ) : null}

      <Modal visible={!!gross} transparent animationType="fade" onRequestClose={() => setGross(null)}>
        <Pressable style={st.dunkel} onPress={() => setGross(null)} accessibilityRole="button" accessibilityLabel="Bild schließen">
          {gross ? <Image source={bildFuer(gross, false)} style={st.grossBild} resizeMode="contain" /> : null}
          <Text style={st.schliessen}>Tippen zum Schließen</Text>
        </Pressable>
      </Modal>
    </Seite>
  );
}

const st = StyleSheet.create({
  tag: { fontSize: 16, fontWeight: '700', color: farbe.text },
  notiz: { fontSize: 15, lineHeight: 22, color: farbe.text },
  raster: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  foto: {
    width: 150, height: 150, borderRadius: radius.mittel, overflow: 'hidden', backgroundColor: '#E6EFE9', alignItems: 'center', justifyContent: 'center',
  },
  marke: { position: 'absolute', left: 8, bottom: 8, backgroundColor: farbe.gruen, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  markeText: { color: farbe.weiss, fontSize: 12, fontWeight: '700' },
  dunkel: { flex: 1, backgroundColor: 'rgba(15,25,20,0.92)', alignItems: 'center', justifyContent: 'center', padding: 16, gap: 12 },
  grossBild: { width: '100%', height: '80%' },
  schliessen: { color: '#CFE1D7', fontSize: 14 },
});
